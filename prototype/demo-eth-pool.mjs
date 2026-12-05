#!/usr/bin/env node
// Stealth withdrawal from the real Tacit ETH pool on Sepolia (TacitEvmPool + TacitEvmPoolRouter, same addresses as mainnet).
// Real code: the wallet of z0r0z/tacit PR 224 (dapp/evm-pool-wallet.js api.withdrawStealth), real Groth16 proofs made here with the pool's
// production zkey, the canonical ERC-5564 Announcer and ERC-6538 registry on Sepolia. Nothing is mocked.
//
//   RPC=<sepolia url> FUNDER_KEY=<throwaway sepolia key> node demo-eth-pool.mjs        (PQ=1 adds an ERC-8441 scheme 3 exit)
//   RPC=http://127.0.0.1:8545 node demo-eth-pool.mjs        (anvil --fork-url <sepolia> --chain-id 11155111: the pool's asset field binds the chain id)
import { readFileSync, existsSync } from 'node:fs';
import { createRequire, register } from 'node:module';
import { encodeFunctionData, parseAbi } from 'viem';
import { TACIT_REPO, until, checkRepo, connect, runKeys, makeSender, fund, refund, addr, makeLog, parseEther, formatEther } from './lib/common.mjs';

register('data:text/javascript,' + encodeURIComponent(`const D = ${JSON.stringify('file://' + TACIT_REPO + '/dapp')};
export async function resolve(spec, ctx, next) { if (spec.startsWith('/') && !spec.startsWith('//') && !spec.startsWith('/workspace') && !spec.startsWith('/home') && !spec.startsWith('/tmp')) return next(D + spec.split('?')[0], ctx); return next(spec, ctx); }`));
const require = createRequire(TACIT_REPO + '/package.json');
const snarkjs = require('snarkjs');
const { poseidon1, poseidon2, poseidon3, poseidon4, poseidon5, poseidon6, poseidon7 } = require('poseidon-lite');
const R = TACIT_REPO;
const { makeEvmPoolWallet, evmPoolKeys } = await import(`${R}/dapp/evm-pool-wallet.js`);
const { makeEvmPoolZk } = await import(`${R}/dapp/evm-pool-zk.js`);
const { proveTransact } = await import(`${R}/dapp/evm-pool-zk-prover.js`);
const SW = await import(`${R}/dapp/stealth-withdraw.js`);
const PQ = await import(`${R}/dapp/stealth-pq.js`);
const { secp, keccak_256 } = await import(`${R}/dapp/vendor/tacit-deps.min.js`);
const { ml_kem768 } = await import(`${R}/dapp/vendor/tacit-pq.min.js`);
// the production receive side (feat/stealth-exits-review): keys from a Tacit key, registration calldata, the ranged scan, the ETH sweep it signs
const SR = existsSync(`${R}/dapp/stealth-receive.js`) && process.env.RECEIVE !== 'raw' ? await import(`${R}/dapp/stealth-receive.js`) : null;

const DEP = JSON.parse(readFileSync(`${R}/contracts/deployments/evm-pool.json`, 'utf8')).chains['11155111'];
const WANT_PQ = process.env.PQ === '1';
const head = checkRepo();
const net = await connect(process.env.RPC);
const S = makeSender(net);
const L = makeLog('eth-pool' + (WANT_PQ ? '-pq' : ''), net);
const checks = [];
const check = (name, ok) => { checks.push([name, !!ok]); console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}`); };
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h) => Uint8Array.from(h.replace(/^0x/, '').match(/../g), (x) => parseInt(x, 16));
const addrOfKey = (k) => SW.checksum('0x' + hex(keccak_256(secp.getPublicKey(unhex(k), false).slice(1)).slice(12)));
const bal = (a) => net.pub.getBalance({ address: a });

L.log('network', `chain ${net.chainId}${net.local ? ' (local anvil)' : ' (Sepolia)'}, tacit code ${head.slice(0, 7)}`);
L.log('contracts', `TacitEvmPool ${DEP.pool}, router ${DEP.router}, Announcer ${SW.ANNOUNCER}, ERC-6538 ${SW.REGISTRY}`);
for (const a of [DEP.pool, DEP.router, SW.ANNOUNCER, SW.REGISTRY]) if ((await net.rpc('eth_getCode', [a, 'latest'])).length < 10) throw new Error(`no code at ${a}: not Sepolia or not a Sepolia fork`);

// 0. throwaway keys for this run (kept in .keys/, never printed)
const runId = `eth-pool-${Date.now()}`;
const K = runKeys(runId, ['sender', 'recipient', 'spend', 'view', 'qspend', 'qview', 'qseed', 'poolId', 'dest', 'dest3', 'tacit']);
if (SR) { const k = SR.stealthKeys(K.tacit); K.spend = k.pSpend; K.view = k.pView; }   // the recipient's scheme 1 keys come from its Tacit key
const SENDER = addr(K.sender), RECIP = addr(K.recipient);
const AMOUNT = parseEther(process.env.AMOUNT || '0.0005');
const DEPOSIT = AMOUNT * (WANT_PQ ? 2n : 1n) + parseEther('0.0001');
await fund(net, S, [[SENDER, DEPOSIT + parseEther('0.0005')], [RECIP, parseEther(WANT_PQ ? '0.0012' : '0.0003')]]);
L.log('funded throwaway accounts', `sender ${SENDER}, recipient (public) ${RECIP}`);

// 1. recipient: scheme 1 keys (and scheme 3 with PQ=1), registered in ERC-6538 from its public account
const META1 = '0x' + hex(secp.getPublicKey(unhex(K.spend), true)) + hex(secp.getPublicKey(unhex(K.view), true));
const regAbi = parseAbi(['function registerKeys(uint256 schemeId, bytes stealthMetaAddress)']);
if (SR) check('stealth-receive.js: the meta-address from the Tacit key, and its registerKeys calldata, match', SR.stealthKeys(K.tacit).meta === META1 && SR.registerCalldata(META1) === encodeFunctionData({ abi: regAbi, functionName: 'registerKeys', args: [1n, META1] }));
let r = await S.send(K.recipient, { to: SW.REGISTRY, data: SR ? SR.registerCalldata(META1) : encodeFunctionData({ abi: regAbi, functionName: 'registerKeys', args: [1n, META1] }) });
L.tx(`recipient registered a scheme 1 meta-address (ERC-6538 registerKeys${SR ? ', keys derived from its Tacit key by stealth-receive.js' : ''})`, r.transactionHash);
if (SR) check('stealth-receive.js: registration reads back as the same meta-address', await until('the registration', async () => (await SR.registration(RECIP, META1, net.rpc)) === 'same').catch(() => false));
let TRACK, META3;
if (WANT_PQ) {
  const dz = unhex(K.qseed + hex(keccak_256(unhex(K.qseed))).slice(0));   // 64 bytes of seed from the run's keys
  const { publicKey: ek } = ml_kem768.keygen(dz);
  META3 = '0x' + hex(secp.getPublicKey(unhex(K.qspend), true)) + hex(secp.getPublicKey(unhex(K.qview), true)) + hex(ek);
  TRACK = '0x' + K.qview.slice(2) + hex(dz);
  r = await S.send(K.recipient, { to: SW.REGISTRY, data: encodeFunctionData({ abi: regAbi, functionName: 'registerKeys', args: [3n, META3] }) });
  L.tx(`recipient registered an ERC-8441 scheme 3 meta-address (${(META3.length - 2) / 2} B)`, r.transactionHash);
}

await until('the registration to be readable', async () => (await SW.resolveTarget(RECIP, net.rpc)).meta === META1);
if (WANT_PQ) await until('the scheme 3 registration to be readable', async () => (await SW.resolveTarget(RECIP, net.rpc, { pq: true })).scheme === 3);

// 2. sender: a Tacit pool wallet over the live Sepolia pool, proofs made on this machine
const PO = { 1: poseidon1, 2: poseidon2, 3: poseidon3, 4: poseidon4, 5: poseidon5, 6: poseidon6, 7: poseidon7 };
const zk = makeEvmPoolZk({ poseidon: (xs) => PO[xs.length](xs) });
const wasm = readFileSync(`${R}/dapp/evm-pool/transact.wasm`), zkey = readFileSync(`${R}/dapp/evm-pool/transact_final.zkey`);
const kept = new Map(), store = { get: (k) => kept.get(k) ?? null, set: (k, v) => kept.set(k, v) };
const W = makeEvmPoolWallet({
  zk, keys: evmPoolKeys(zk, unhex(K.poolId)), keeper: null, store, feed: false, signer: S.poolSigner(K.sender),
  prove: (input) => proveTransact(input, { wasm, zkey, snarkjs }),
  chain: { chainId: net.chainId, pool: DEP.pool, router: DEP.router, rpc: net.rpc, deployBlock: DEP.deployBlock, confirmations: 0, logChunk: 45000 },
});
const t0 = Date.now();
const depHash = await W.deposit({ amount: DEPOSIT, onStep: (s) => process.stdout.write(`    (${s})\n`) });
L.tx(`sender deposited ${formatEther(DEPOSIT)} ETH into the Tacit pool (proof made here in ${((Date.now() - t0) / 1000).toFixed(0)} s)`, depHash);
check('the note is in the sender\u2019s pool wallet', W.summary().balance >= DEPOSIT);

// 3. the stealth withdrawal: the form got the recipient's PUBLIC address; the wallet reads ERC-6538 and pays a one-time address
const startBlock = Number(await net.pub.getBlockNumber());
async function exitOnce(pq) {
  const before = Number(await net.pub.getBlockNumber());
  const out = await W.withdrawStealth({ to: RECIP, amount: AMOUNT, pq, via: 'self', onStep: (s) => process.stdout.write(`    (${s})\n`) });
  const rc = await net.pub.getTransactionReceipt({ hash: out.hash });
  return { ...out, rc, before };
}
const e1 = await exitOnce(false);
L.tx(`stealth withdrawal, scheme 1: ${formatEther(AMOUNT)} ETH from the pool to one-time ${e1.to}, announced in the same transaction`, e1.hash);
check('the one-time address is not the recipient\u2019s public address', e1.to.toLowerCase() !== RECIP.toLowerCase());
check('the one-time address holds the amount', !!(await until('the payment at the one-time address', async () => (await bal(e1.to)) === AMOUNT, { ms: 60_000 }).catch(() => false)));
check('one transaction: the pool withdrawal and the Announcement are in the same receipt', e1.rc.logs.some((l) => l.address.toLowerCase() === SW.ANNOUNCER.toLowerCase()));
let e3 = null;
if (WANT_PQ) {
  e3 = await exitOnce(true);
  L.tx(`stealth withdrawal, ERC-8441 scheme 3: ${formatEther(AMOUNT)} ETH to one-time ${e3.to} (ephemeral key ${(e3.announce.ephemeralPublicKey.length - 2) / 2} B)`, e3.hash);
}

// 4. recipient: scan the Announcer with the viewing key only (view tag first), recover the one-time key
const scanFrom = Math.max(startBlock - Number(process.env.SCAN_BACK || 2000), 0);
const logs1 = await until('the announcement in the logs', async () => { const l = await net.rpc('eth_getLogs', [SW.announceFilter(scanFrom)]); return SW.scanStealth(l, { pView: K.view, pSpend: K.spend }).some((h) => h.stealthAddress === e1.to) ? l : null; });
const v1 = logs1.filter((l) => { const a = SW.parseAnnouncement(l); return a && a.viewTag.toLowerCase() === '0x' + hex(keccak_256(secp.getSharedSecret(unhex(K.view), a.ephemeralPublicKey.slice(2), true)).slice(0, 1)); }).length;
let h1 = SW.scanStealth(logs1, { pView: K.view, pSpend: K.spend }, { token: 'ETH' });
if (SR) {
  const head = Number(await net.pub.getBlockNumber());
  const sc = await until('the ranged scan to find it', async () => { const x = await SR.scanAnnouncements({ rpcCall: net.rpc, keys: { pView: K.view, pSpend: K.spend }, from: scanFrom, to: head, step: 500, token: 'ETH' }); return x.hits.some((h) => h.stealthAddress === e1.to) ? x : null; });
  check('stealth-receive.js: the ranged scan (500 blocks a call) finds the same payments as one getLogs', sc.hits.map((h) => h.stealthAddress).sort().join() === h1.map((h) => h.stealthAddress).sort().join() && sc.next === head + 1);
  h1 = sc.hits;
}
L.log('recipient scanned scheme 1 announcements', `${logs1.length} in blocks ${scanFrom}+, ${v1} passed the view tag, ${h1.length} opened`);
const f1 = h1.find((h) => h.stealthAddress === e1.to);
check('the recipient found the payment', !!f1);
check('metadata says ETH and the exact amount', f1?.token === 'ETH' && f1?.amount === AMOUNT);
check('the announcement caller is the pool\u2019s call escrow, not the sender', f1 && f1.caller.toLowerCase() !== SENDER.toLowerCase() && f1.caller.toLowerCase() !== DEP.pool.toLowerCase());
check('the recovered key controls the one-time address', f1 && addrOfKey(f1.stealthPrivateKey) === e1.to);
const stranger = SW.scanStealth(logs1, { pView: '0x' + hex(secp.utils.randomPrivateKey()), pSpend: K.spend });
check('a different viewing key opens nothing', !stranger.some((h) => h.stealthAddress === e1.to));

// 5. spend: the one-time address received ETH, so it pays its own gas; sweep it to a fresh address
async function spend(stealthKey, from, label, DEST) {
  // a transfer to a fresh account costs more than 21,000 gas where new-account state gas applies (EIP-8037 on Sepolia), so it is estimated
  const gas = (await net.pub.estimateGas({ account: from, to: DEST, value: 1n })) * 11n / 10n;
  const f = await S.fees(), cost = gas * f.maxFeePerGas, b = await bal(from);
  const rc = await S.send(stealthKey, { to: DEST, value: b - cost, gas });
  L.tx(`${label}: spent from the one-time address with the recovered key, ${formatEther(b - cost)} ETH to a fresh address ${DEST}`, rc.transactionHash);
  check(`${label}: the spend left the one-time address with only dust`, !!(await until('the spend to be readable', async () => (await bal(from)) < cost * 2n, { ms: 60_000 }).catch(() => false)));
}
if (SR) {
  // stealth-receive.js sweepEthTx: the one-time key signs, gas estimated, all but the gas money to a fresh address
  const DEST = addr(K.dest), tx = await SR.sweepEthTx({ rpcCall: net.rpc, hit: f1, to: DEST });
  const h = await net.rpc('eth_sendRawTransaction', [tx.raw]);
  const rc = await net.pub.waitForTransactionReceipt({ hash: h });
  L.tx(`scheme 1: stealth-receive.js sweepEthTx sent ${formatEther(tx.value)} ETH from the one-time address to a fresh address ${DEST} (gas ${tx.gas})`, h);
  check('stealth-receive.js: the sweep landed, sent by the one-time address', rc.status === 'success' && rc.from.toLowerCase() === e1.to.toLowerCase());
  check('stealth-receive.js: the fresh address got exactly the value signed', !!(await until('the sweep to be readable', async () => (await bal(DEST)) === tx.value, { ms: 60_000 }).catch(() => false)));
} else await spend(f1.stealthPrivateKey, e1.to, 'scheme 1', addr(K.dest));

if (WANT_PQ) {
  const sc = PQ.pqScanner(TRACK, '0x' + hex(secp.getPublicKey(unhex(K.qspend), true)));
  const logs3 = await until('the scheme 3 announcement in the logs', async () => { const l = await net.rpc('eth_getLogs', [{ address: SW.ANNOUNCER, topics: [SW.T_ANNOUNCE, PQ.PQ_SCHEME_TOPIC], fromBlock: '0x' + scanFrom.toString(16), toBlock: 'latest' }]); return PQ.scanStealthPq(l, sc, K.qspend).some((h) => h.stealthAddress === e3.to) ? l : null; });
  const h3 = PQ.scanStealthPq(logs3, sc, K.qspend);
  const f3 = h3.find((h) => h.stealthAddress === e3.to);
  L.log('recipient scanned scheme 3 announcements', `${logs3.length} in range, ${h3.length} opened`);
  check('scheme 3: found, ETH and amount in metadata', f3 && f3.token === 'ETH' && f3.amount === AMOUNT);
  check('scheme 3: the recovered key controls the one-time address', f3 && addrOfKey(f3.stealthPrivateKey) === e3.to);
  check('scheme 3: a scheme 1 scan does not see it', !SW.scanStealth(logs3, { pView: K.view, pSpend: K.spend }).length);
  await spend(f3.stealthPrivateKey, e3.to, 'scheme 3', addr(K.dest3));   // its own destination: one shared sink would link the two
}

// 6. leftovers back to the funder (Sepolia), result file
await refund(net, S, [K.sender, K.recipient, K.dest, ...(WANT_PQ ? [K.dest3] : [])]);
const bad = checks.filter(([, ok]) => !ok);
const file = L.save({ tacitCommit: head, receive: SR ? 'stealth-receive.js' : 'raw', checks, oneTime: [e1.to, e3?.to].filter(Boolean), announcementCaller: f1?.caller, sender: SENDER, recipientPublic: RECIP });
console.log(`${checks.length - bad.length}/${checks.length} checks, run saved to ${file.replace(process.cwd() + '/', '')}`);
console.log(bad.length ? 'DEMO FAILED' : 'DEMO OK');
process.exit(bad.length ? 1 : 0);
