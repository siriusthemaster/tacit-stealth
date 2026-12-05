// Shared helpers for the demos: network guard, throwaway keys, a small sender, logging.
// Testnets only. A chain id other than Sepolia (11155111) or a local anvil (31337) is refused.
import { createPublicClient, createWalletClient, http, parseEther, formatEther } from 'viem';
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts';
import { sepolia } from 'viem/chains';
import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HERE = join(dirname(fileURLToPath(import.meta.url)), '..');
export const TACIT_REPO = process.env.TACIT_REPO || '/workspace/tacit_stealth_spec/repo';
export const TACIT_COMMIT = '1098757404c59f41ba888d7fcc69938c8360beb1'; // head of z0r0z/tacit PR 224 (built on PR 221)
export const ALLOWED = new Set([11155111, 31337]);

export function checkRepo() {
  let head = '';
  try { head = execFileSync('git', ['-C', TACIT_REPO, 'rev-parse', 'HEAD']).toString().trim(); } catch {}
  if (head !== TACIT_COMMIT) console.log(`! TACIT_REPO is at ${head || 'unknown'}, the demo was written against ${TACIT_COMMIT.slice(0, 7)}`);
  return head;
}

export async function connect(rpcUrl) {
  if (!rpcUrl) throw new Error('set RPC (a Sepolia endpoint, or a local anvil)');
  const probe = createPublicClient({ transport: http(rpcUrl) });
  const chainId = await probe.getChainId();
  const local = /^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(rpcUrl);
  if (!ALLOWED.has(chainId) || (chainId === 31337 && !local)) throw new Error(`refusing chain id ${chainId}: Sepolia or a local anvil only`);
  if (local) { try { await probe.request({ method: 'anvil_nodeInfo' }); } catch { throw new Error('a localhost RPC must be anvil (a Sepolia fork or a fresh chain)'); } }
  const chain = { ...sepolia, id: chainId, rpcUrls: { default: { http: [rpcUrl] } } };
  const pub = createPublicClient({ chain, transport: http(rpcUrl, { retryCount: 6, retryDelay: 1500 }), pollingInterval: 2000 });
  // eth_getLogs can go to its own endpoint (LOG_RPC): many free Sepolia nodes prune old logs or cap the block range
  const logUrl = local ? rpcUrl : (process.env.LOG_RPC || rpcUrl);   // a local run never reads logs from a public node
  const logs = logUrl === rpcUrl ? pub : createPublicClient({ chain, transport: http(logUrl, { retryCount: 6, retryDelay: 1500 }) });
  if (logUrl !== rpcUrl && (await logs.getChainId()) !== chainId) throw new Error('LOG_RPC is on another chain');
  const rpc = async (method, params = []) => (method === 'eth_getLogs' ? logs : pub).request({ method, params });
  return { chainId, chain, pub, rpc, rpcUrl, local };
}

// Throwaway keys for one run, kept in .keys/ (mode 600, ignored by git) and never printed.
export function runKeys(runId, names) {
  const dir = join(HERE, '.keys'); mkdirSync(dir, { recursive: true, mode: 0o700 });
  const file = join(dir, `${runId}.json`);
  const k = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  for (const n of names) k[n] ??= generatePrivateKey();
  writeFileSync(file, JSON.stringify(k, null, 1), { mode: 0o600 });
  return k;
}

export function makeSender(net) {
  const wallets = new Map();
  const walletOf = (key) => { if (!wallets.has(key)) wallets.set(key, createWalletClient({ account: privateKeyToAccount(key), chain: net.chain, transport: http(net.rpcUrl) })); return wallets.get(key); };
  const fees = async () => {
    const b = await net.pub.getBlock();
    let tip = 0n; try { tip = BigInt(await net.rpc('eth_maxPriorityFeePerGas')); } catch {}
    if (tip < 100_000n) tip = 100_000n;                              // 0.0001 gwei floor: Sepolia blocks are far from full
    if (tip > 10_000_000n) tip = 10_000_000n;                        // and a cap (a local anvil suggests 1 gwei)
    return { maxPriorityFeePerGas: tip, maxFeePerGas: (b.baseFeePerGas ?? 0n) * 2n + tip };
  };
  // → receipt (throws on a revert)
  async function send(key, { to, data = '0x', value = 0n, gas }) {
    const w = walletOf(key);
    const hash = await w.sendTransaction({ to, data, value, gas, ...(await fees()) });
    const r = await net.pub.waitForTransactionReceipt({ hash, timeout: 240_000 });
    if (r.status !== 'success') throw new Error(`tx ${hash} reverted`);
    return r;
  }
  async function deploy(key, { abi, bytecode, args = [] }) {
    const w = walletOf(key);
    const hash = await w.deployContract({ abi, bytecode, args, ...(await fees()) });
    const r = await net.pub.waitForTransactionReceipt({ hash, timeout: 240_000 });
    if (r.status !== 'success') throw new Error(`deploy ${hash} reverted`);
    return r;
  }
  // signer for the Tacit pool wallet: send({to,data,value}) → tx hash
  const poolSigner = (key) => ({ address: privateKeyToAccount(key).address, send: async (tx) => (await send(key, { to: tx.to, data: tx.data, value: BigInt(tx.value || 0) })).transactionHash });
  return { send, deploy, poolSigner, fees };
}

export const addr = (key) => privateKeyToAccount(key).address;
export { parseEther, formatEther };

// Public RPCs are load balanced: a node may answer from a block before a receipt another node just gave. Reads that must see a write wait for it.
export async function until(what, fn, { ms = 120_000, every = 2000 } = {}) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn().catch(() => null);
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, every));
  }
}

// Funds the run's accounts from FUNDER_KEY (Sepolia) or from anvil's balance cheat (local).
export async function fund(net, sender, list) {
  for (const [a, wei] of list) {
    if (net.local) { await net.rpc('anvil_setBalance', [a, '0x' + wei.toString(16)]); continue; }
    const fk = process.env.FUNDER_KEY;
    if (!fk) throw new Error('set FUNDER_KEY (a Sepolia throwaway key with test ETH)');
    await sender.send(fk, { to: a, value: wei });
  }
  for (const [a, wei] of list) await until(`the balance of ${a}`, async () => (await net.pub.getBalance({ address: a })) >= wei);
}

// Sends what is left on the run's accounts back to the funder (Sepolia only).
export async function refund(net, sender, keys) {
  if (net.local || !process.env.FUNDER_KEY) return;
  const back = addr(process.env.FUNDER_KEY);
  for (const k of keys) {
    const a = addr(k), bal = await net.pub.getBalance({ address: a });
    const gas = (await net.pub.estimateGas({ account: a, to: back, value: 1n }).catch(() => 30000n)) * 11n / 10n;
    const f = await sender.fees(); const cost = gas * f.maxFeePerGas;
    if (bal > cost * 2n) await sender.send(k, { to: back, value: bal - cost, gas }).catch(() => {});
  }
}

export function makeLog(name, net) {
  const lines = [];
  const ex = !net.local ? 'https://sepolia.etherscan.io/tx/' : 'local:';
  const log = (s, x = '') => { const l = `* ${s}${x ? ': ' + x : ''}`; lines.push(l); console.log(l); };
  const txs = [];
  const tx = (what, hash) => { txs.push({ what, hash }); log(what, ex + hash); };
  const save = (extra = {}) => {
    mkdirSync(join(HERE, 'runs'), { recursive: true });
    const id = new Date().toISOString().replace(/[:.]/g, '-');
    const f = join(HERE, 'runs', `${name}-${net.local ? 'anvil' : 'sepolia'}-${id}.json`);
    writeFileSync(f, JSON.stringify({ name, chainId: net.chainId, at: new Date().toISOString(), txs, lines, ...extra }, (k, v) => (typeof v === 'bigint' ? v.toString() : v), 1));
    return f;
  };
  return { log, tx, save, txs };
}
