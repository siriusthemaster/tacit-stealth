// Offline tests: the PR's stealth code against an independent ERC-5564 implementation (ScopeLift stealth-address-sdk),
// metadata and announcement encoding, the leader's announcement checks, and the network guard. No RPC, no keys on disk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { privateKeyToAccount } from 'viem/accounts';
import { decodeFunctionData, parseAbi, encodeAbiParameters } from 'viem';
import { TACIT_REPO } from '../lib/common.mjs';

// the ScopeLift build uses extensionless ESM imports; resolve them as .js or /index.js
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) { if (!/scopelift/.test(c.parentURL || '') || !s.startsWith('.')) throw e;
    try { return await next(s + '.js', c); } catch { return next(s + '/index.js', c); } } }`));
const { generateStealthAddress, computeStealthKey } = await import('@scopelift/stealth-address-sdk');

const SW = await import(`${TACIT_REPO}/dapp/stealth-withdraw.js`);
const AN = await import(`${TACIT_REPO}/tacit-leader/announce.mjs`);
const { secp } = await import(`${TACIT_REPO}/dapp/vendor/tacit-deps.min.js`);
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (h) => Uint8Array.from(h.replace(/^0x/, '').match(/../g), (x) => parseInt(x, 16));
const keys = () => { const s = secp.utils.randomPrivateKey(), v = secp.utils.randomPrivateKey(); return { pSpend: '0x' + hex(s), pView: '0x' + hex(v), meta: '0x' + hex(secp.getPublicKey(s, true)) + hex(secp.getPublicKey(v, true)) }; };
const ANN = parseAbi(['function announce(uint256 schemeId, address stealthAddress, bytes ephemeralPubKey, bytes metadata)']);
const logOf = (to, epk, md, caller = '0x' + '11'.repeat(20)) => ({
  topics: [SW.T_ANNOUNCE, SW.SCHEME_TOPIC, '0x' + '0'.repeat(24) + to.slice(2).toLowerCase(), '0x' + '0'.repeat(24) + caller.slice(2)],
  data: encodeAbiParameters([{ type: 'bytes' }, { type: 'bytes' }], [epk, md]),
});

test('derivation matches ScopeLift for 50 random meta-addresses and ephemeral keys', () => {
  for (let i = 0; i < 50; i++) {
    const k = keys(), e = secp.utils.randomPrivateKey();
    const mine = SW.deriveStealth(k.meta, '0x' + hex(e));
    const theirs = generateStealthAddress({ stealthMetaAddressURI: 'st:eth:' + k.meta, ephemeralPrivateKey: e });
    assert.equal(mine.stealthAddress, theirs.stealthAddress);
    assert.equal(mine.ephemeralPublicKey, theirs.ephemeralPublicKey.toLowerCase());
    assert.equal(mine.viewTag, theirs.viewTag.toLowerCase());
  }
});

test('the scanner recovers the same key as ScopeLift, and it controls the address', () => {
  for (let i = 0; i < 20; i++) {
    const k = keys(), d = SW.deriveStealth(k.meta);
    const md = SW.ethMetadata(d.viewTag, 123n);
    const [hit] = SW.scanStealth([logOf(d.stealthAddress, d.ephemeralPublicKey, md)], k);
    assert.ok(hit);
    const theirs = computeStealthKey({ viewingPrivateKey: k.pView, spendingPrivateKey: k.pSpend, ephemeralPublicKey: d.ephemeralPublicKey, schemeId: 1 });
    assert.equal(BigInt(hit.stealthPrivateKey), BigInt(theirs));
    assert.equal(privateKeyToAccount(hit.stealthPrivateKey).address, d.stealthAddress);
  }
});

test('a wrong viewing key or a tampered address opens nothing', () => {
  const k = keys(), d = SW.deriveStealth(k.meta), md = SW.ethMetadata(d.viewTag, 1n);
  assert.equal(SW.scanStealth([logOf(d.stealthAddress, d.ephemeralPublicKey, md)], { ...k, pView: keys().pView }).length, 0);
  assert.equal(SW.scanStealth([logOf('0x' + '22'.repeat(20), d.ephemeralPublicKey, md)], k).length, 0);
});

test('ERC-20 and ETH metadata are 57 bytes and parse back', () => {
  const tok = '0x3d18d6db21b1ab0bbbfe108011196f001ebb80fc';
  const m20 = SW.erc20Metadata('0xab', tok, 25n * 10n ** 18n), mEth = SW.ethMetadata('0xcd', 5n);
  assert.equal((m20.length - 2) / 2, 57); assert.equal((mEth.length - 2) / 2, 57);
  assert.equal(m20, AN.metadataOf('0xab', 25n * 10n ** 18n, tok));
  const k = keys(), d = SW.deriveStealth(k.meta);
  const a = SW.parseAnnouncement(logOf(d.stealthAddress, d.ephemeralPublicKey, SW.erc20Metadata(d.viewTag, tok, 7n)));
  assert.equal(a.token, SW.checksum(tok)); assert.equal(a.amount, 7n); assert.equal(a.viewTag, d.viewTag);
});

test('announce calldata from the wallet and from the leader decode to the same call', () => {
  const k = keys(), d = SW.deriveStealth(k.meta), tok = '0x' + '33'.repeat(20);
  const w = decodeFunctionData({ abi: ANN, data: SW.announceCalldata(d.stealthAddress, d.ephemeralPublicKey, SW.erc20Metadata(d.viewTag, tok, 9n)) });
  const l = decodeFunctionData({ abi: ANN, data: '0x' + hex(AN.announceCalldata(d.stealthAddress, { ephemeralPublicKey: d.ephemeralPublicKey, viewTag: d.viewTag }, 9n, tok)) });
  assert.deepEqual(w.args.map(String), l.args.map(String));
  assert.equal(w.args[0], 1n);
});

test('the leader refuses malformed announcements and scheme 3 unless enabled', () => {
  const good = { ephemeralPublicKey: '0x02' + '11'.repeat(32), viewTag: '0x01' };
  assert.ok(AN.cleanAnnounce(good));
  assert.equal(AN.cleanAnnounce({ ...good, viewTag: '0x0102' }), null);
  assert.equal(AN.cleanAnnounce({ ...good, ephemeralPublicKey: '0x04' + '11'.repeat(32) }), null);
  const pq = { scheme: 3, ephemeralPublicKey: '0x02' + '11'.repeat(1120), viewTag: '0x01' };
  assert.equal(AN.cleanAnnounce(pq), null);
  assert.ok(AN.cleanAnnounce(pq, { pq: true }));
});

test('meta-address parsing: st:eth: prefix, bad curve points refused', () => {
  const k = keys();
  assert.equal(SW.parseMeta('st:eth:' + k.meta).meta, k.meta);
  assert.throws(() => SW.parseMeta('0x02' + '00'.repeat(32) + k.meta.slice(68)));
  assert.throws(() => SW.parseMeta('0x1234'));
});

test('the demos refuse mainnet and unknown chains', async () => {
  const { ALLOWED } = await import('../lib/common.mjs');
  assert.ok(!ALLOWED.has(1)); assert.ok(ALLOWED.has(11155111));
});
