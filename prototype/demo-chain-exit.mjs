#!/usr/bin/env node
// Stealth exit from the Tacit chain (the TAC zk-rollup), on Sepolia. TacitBlocks is on mainnet only, so its exit side runs here as
// MockTacitBlocks (same owed[to] / withdraw(to) / UNIT accounting; `land` stands in for an SP1-proven block) with a worthless TAC stand-in.
// Real code: the sender wallet and receiver of z0r0z/tacit PR 221 (dapp/stealth-withdraw.js), the leader's exit pass with announcements
// (tacit-leader/announce.mjs + exits.mjs), and the canonical ERC-5564 Announcer and ERC-6538 registry on Sepolia.
//
//   RPC=<sepolia url> FUNDER_KEY=<throwaway sepolia key> node demo-chain-exit.mjs
//   RPC=http://127.0.0.1:8545 node demo-chain-exit.mjs        (anvil --fork-url <sepolia> --chain-id 11155111)
import { readFileSync, existsSync } from 'node:fs';
import { encodeFunctionData, parseAbi, toHex } from 'viem';
import { TACIT_REPO, HERE, until, checkRepo, connect, runKeys, makeSender, fund, refund, addr, makeLog, parseEther, formatEther } from './lib/common.mjs';

const R = TACIT_REPO;
const SW = await import(`${R}/dapp/stealth-withdraw.js`);
const { makeAnnounceBook, withAnnounce } = await import(`${R}/tacit-leader/announce.mjs`);
const { makeExitLedger, payExits } = await import(`${R}/tacit-leader/exits.mjs`);
const { secp, keccak_256 } = await import(`${R}/dapp/vendor/tacit-deps.min.js`);
// the production receive side (feat/stealth-exits-review): the permit signed under the token's own DOMAIN_SEPARATOR(), read from the chain
const SR = existsSync(`${R}/dapp/stealth-receive.js`) && process.env.RECEIVE !== 'raw' ? await import(`${R}/dapp/stealth-receive.js`) : null;

const art = (n) => JSON.parse(readFileSync(`${HERE}/contracts/out/MockTacitBlocks.sol/${n}.json`, 'utf8'));
const head = checkRepo();
const net = await connect(process.env.RPC);
const S = makeSender(net);
const L = makeLog('chain-exit', net);
const checks = [];
const check = (name, ok) => { checks.push([name, !!ok]); console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}`); };
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h) => Uint8Array.from(h.replace(/^0x/, '').match(/../g), (x) => parseInt(x, 16));
const addrOfKey = (k) => SW.checksum('0x' + hex(keccak_256(secp.getPublicKey(unhex(k), false).slice(1)).slice(12)));
const tokAbi = parseAbi(['function balanceOf(address) view returns (uint256)', 'function nonces(address) view returns (uint256)', 'function name() view returns (string)', 'function version() view returns (string)', 'function mint(address,uint256)']);
const blkAbi = parseAbi(['function land(address[] tos, uint256[] outs)', 'function withdraw(address to)', 'function owed(address) view returns (uint256)', 'function deposits(bytes32) view returns (uint256)', 'function sweepWithPermit(uint256 amount, bytes32 back, address owner, uint256 fee, uint256 deadline, uint8 v, bytes32 r, bytes32 s)']);
const read = (address, abi, functionName, args = []) => net.pub.readContract({ address, abi, functionName, args });

L.log('network', `chain ${net.chainId}${net.local ? ' (local anvil)' : ' (Sepolia)'}, tacit code ${head.slice(0, 7)}`);
for (const a of [SW.ANNOUNCER, SW.REGISTRY]) if ((await net.rpc('eth_getCode', [a, 'latest'])).length < 10) throw new Error(`no code at ${a}: not Sepolia or not a Sepolia fork`);

// 0. throwaway keys, funding
const K = runKeys(`chain-exit-${Date.now()}`, ['leader', 'recipient', 'spend', 'view', 'relayer', 'ordinary']);
const LEADER = addr(K.leader), RECIP = addr(K.recipient), RELAYER = addr(K.relayer), PLAIN = addr(K.ordinary);
await fund(net, S, [[LEADER, parseEther('0.0015')], [RECIP, parseEther('0.0003')], [RELAYER, parseEther('0.0003')]]);
L.log('funded throwaway accounts', `leader ${LEADER}, recipient (public) ${RECIP}, relayer ${RELAYER}`);

// 1. the exit side of TacitBlocks and a TAC stand-in, deployed by the leader
let r = await S.deploy(K.leader, { abi: art('TacStandIn').abi, bytecode: art('TacStandIn').bytecode.object });
const TAC = r.contractAddress; L.tx(`deployed the TAC stand-in (ERC-2612) ${TAC}`, r.transactionHash);
r = await S.deploy(K.leader, { abi: art('MockTacitBlocks').abi, bytecode: art('MockTacitBlocks').bytecode.object, args: [TAC] });
const BLOCKS = r.contractAddress; L.tx(`deployed MockTacitBlocks ${BLOCKS}`, r.transactionHash);
r = await S.send(K.leader, { to: TAC, data: encodeFunctionData({ abi: tokAbi, functionName: 'mint', args: [BLOCKS, parseEther('1000')] }) });
L.tx('the chain holds 1000 stand-in TAC', r.transactionHash);

// 2. the recipient registers a scheme 1 meta-address from its public account
const META = '0x' + hex(secp.getPublicKey(unhex(K.spend), true)) + hex(secp.getPublicKey(unhex(K.view), true));
r = await S.send(K.recipient, { to: SW.REGISTRY, data: encodeFunctionData({ abi: parseAbi(['function registerKeys(uint256,bytes)']), functionName: 'registerKeys', args: [1n, META] }) });
L.tx('recipient registered a scheme 1 meta-address (ERC-6538)', r.transactionHash);

// 3. the sender's Tacit wallet: the withdraw form got the recipient's PUBLIC address with "one-time address" on
const target = await until('the registration to be readable', async () => { const t = await SW.resolveTarget(RECIP, net.rpc); return t.meta ? t : null; });
check('the wallet read the meta-address from ERC-6538', target.meta === META);
const exit = SW.stealthExit(target.meta);
const UNITS = 2_500_000_000n, AMOUNT = UNITS * SW.TAC_UNIT;               // 25 TAC in chain units (1e-8)
L.log('wallet', `exit to one-time ${exit.to}; the spend carries announce ${JSON.stringify(exit.announce)}`);
const unregistered = await SW.resolveTarget(addr(K.relayer), net.rpc);
check('an address with no registration gives no meta-address (no silent fallback)', unregistered.meta === null);

// 4. the block lands: one stealth exit and one ordinary exit beside it
r = await S.send(K.leader, { to: BLOCKS, data: encodeFunctionData({ abi: blkAbi, functionName: 'land', args: [[exit.to, PLAIN], [UNITS, 100_000_000n]] }) });
L.tx('block landed (stand-in for an SP1-proven block): owed[one-time] = 25 TAC, owed[ordinary] = 1 TAC', r.transactionHash);

await until('the landed exits to be readable', async () => (await read(BLOCKS, blkAbi, 'owed', [exit.to])) === AMOUNT);

// 5. the leader's exit pass (PR 221 code): /pending handed over the spend's announce with its exitTo; announce, then withdraw(to)
const book = makeAnnounceBook();
check('the leader book took the announcement', book.take([{ id: 'spend-1', exitTo: exit.to.toLowerCase(), announce: exit.announce }, { id: 'spend-2' }]) === 1);
const owed = async (to) => read(BLOCKS, blkAbi, 'owed', [to]);
const ledger = makeExitLedger({ rest: 0 });
ledger.owe([exit.to.toLowerCase(), PLAIN.toLowerCase()], { fresh: false });
const hashes = {};
const pay = withAnnounce({
  book, owed, token: TAC,
  announce: async (data) => { const rc = await S.send(K.leader, { to: SW.ANNOUNCER, data: toHex(data) }); hashes.announce = rc.transactionHash; return rc.transactionHash; },
  pay: async (to) => { const rc = await S.send(K.leader, { to: BLOCKS, data: encodeFunctionData({ abi: blkAbi, functionName: 'withdraw', args: [to] }) }); (hashes.withdraw ||= []).push([to, rc.transactionHash]); return rc.transactionHash; },
});
const res = await payExits({ ledger, owed, pay, log: () => {} });
L.tx('leader announced the one-time address (ERC-5564, TAC metadata with view tag)', hashes.announce);
for (const [to, h] of hashes.withdraw) L.tx(`leader sent withdraw(${to.toLowerCase() === exit.to.toLowerCase() ? 'one-time' : 'ordinary'})`, h);
check('the exit pass paid both exits', res.paid === 2 && res.left === 0);

// 6. the recipient scans with the viewing key (no server, view tag first), recovers the one-time key
const from = Number(r.blockNumber) - 5;
const logs = await until('the announcement in the logs', async () => { const l = await net.rpc('eth_getLogs', [SW.announceFilter(from)]); return SW.scanStealth(l, { pView: K.view, pSpend: K.spend }, { token: TAC }).length ? l : null; });
const hits = SW.scanStealth(logs, { pView: K.view, pSpend: K.spend }, { token: TAC });
const f = hits.find((h) => h.stealthAddress === exit.to);
const tacAt = await until('the TAC at the one-time address', async () => { const b = await read(TAC, tokAbi, 'balanceOf', [exit.to]); return b === AMOUNT ? b : null; }), ethAt = await net.pub.getBalance({ address: exit.to });
L.log('recipient scanned', `${logs.length} scheme 1 announcements since block ${from}, opened ${hits.length}; ${formatEther(tacAt)} tTAC and ${formatEther(ethAt)} ETH at the one-time address`);
check('found, with the stand-in token and the exact amount in metadata', f && f.token === SW.checksum(TAC) && f.amount === AMOUNT);
check('the recovered key controls the one-time address', f && addrOfKey(f.stealthPrivateKey) === exit.to);
check('the announcement caller is the leader, not the sender', f && f.caller === SW.checksum(LEADER));
check('the TAC is at the one-time address, which has no ETH', tacAt === AMOUNT && ethAt === 0n);
check('the ordinary exit has no announcement', !logs.some((l) => l.topics[2].toLowerCase().endsWith(PLAIN.slice(2).toLowerCase())));
check('a different viewing key opens nothing', SW.scanStealth(logs, { pView: '0x' + hex(secp.utils.randomPrivateKey()), pSpend: K.spend }).length === 0);

// 7. spend with no ETH: the one-time key signs an ERC-2612 permit; a relayer sends sweepWithPermit, takes its fee in TAC, and the rest goes
//    back into the chain as a deposit for the recipient's commitment `back` (stand-in: recorded, a later block would take it in)
const FEE = parseEther(process.env.FEE_TAC || '0.5');
const back = '0x' + hex(keccak_256(unhex(K.spend + K.view.slice(2) + 'b0'.repeat(1))));
const sweepUnits = (AMOUNT - FEE) / SW.TAC_UNIT;
const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);
const domain = { name: await read(TAC, tokAbi, 'name'), version: await read(TAC, tokAbi, 'version'), chainId: net.chainId, verifyingContract: TAC };
let sig;
if (SR) {
  const pf = await SR.permitFields(net.rpc, exit.to, TAC);
  const fields = { owner: exit.to, spender: BLOCKS, value: sweepUnits * SW.TAC_UNIT + FEE, nonce: pf.nonce, deadline };
  check('stealth-receive.js: the digest under the chain\'s DOMAIN_SEPARATOR() equals the one from name and version', Buffer.from(SR.permitDigestWith(pf.domainSeparator, fields)).equals(Buffer.from(SW.permitDigest({ domain, ...fields }))));
  sig = await SR.signPermitWith(f.stealthPrivateKey, pf.domainSeparator, fields);
} else sig = await SW.signPermit(f.stealthPrivateKey, { domain, owner: exit.to, spender: BLOCKS, value: sweepUnits * SW.TAC_UNIT + FEE, nonce: await read(TAC, tokAbi, 'nonces', [exit.to]), deadline });
r = await S.send(K.relayer, { to: BLOCKS, data: encodeFunctionData({ abi: blkAbi, functionName: 'sweepWithPermit', args: [sweepUnits, back, exit.to, FEE, deadline, sig.v, sig.r, sig.s] }) });
L.tx(`relayer sent sweepWithPermit${SR ? ' (permit signed by stealth-receive.js)' : ''}: ${formatEther(sweepUnits * SW.TAC_UNIT)} tTAC re-shielded, ${formatEther(FEE)} tTAC fee to the relayer, 0 ETH at the one-time address`, r.transactionHash);
await until('the sweep to be readable', async () => (await read(BLOCKS, blkAbi, 'deposits', [back])) === sweepUnits);
check('the one-time address is empty and never held ETH', (await read(TAC, tokAbi, 'balanceOf', [exit.to])) === 0n && (await net.pub.getBalance({ address: exit.to })) === 0n);
check('the deposit for the recipient\u2019s commitment is recorded', (await read(BLOCKS, blkAbi, 'deposits', [back])) === sweepUnits);
check('the relayer was paid in TAC', (await read(TAC, tokAbi, 'balanceOf', [RELAYER])) === FEE);
const replay = await S.send(K.relayer, { to: BLOCKS, data: encodeFunctionData({ abi: blkAbi, functionName: 'sweepWithPermit', args: [sweepUnits, back, exit.to, FEE, deadline, sig.v, sig.r, sig.s] }), gas: 200000n }).then(() => false, () => true);
check('the same permit cannot be used twice', replay);

await refund(net, S, [K.leader, K.recipient, K.relayer]);
const bad = checks.filter(([, ok]) => !ok);
const file = L.save({ tacitCommit: head, checks, contracts: { TAC, BLOCKS }, oneTime: exit.to, leader: LEADER, recipientPublic: RECIP });
console.log(`${checks.length - bad.length}/${checks.length} checks, run saved to ${file.replace(process.cwd() + '/', '')}`);
console.log(bad.length ? 'DEMO FAILED' : 'DEMO OK');
process.exit(bad.length ? 1 : 0);
