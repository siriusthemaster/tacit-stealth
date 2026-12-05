#!/usr/bin/env node
// Writes TXS.md from the saved Sepolia runs (runs/*-sepolia-*.json) that passed every check, with gas per transaction.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const RPC = process.env.RPC || 'https://ethereum-sepolia-rpc.publicnode.com';
const call = async (method, params) => (await (await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()).result;
const files = readdirSync('runs').filter((f) => /-sepolia-.*\.json$/.test(f)).sort();
const tz = (iso) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Europe/Bratislava', dateStyle: 'medium', timeStyle: 'short' }) + ' CET';
let out = 'Sepolia transactions of the prototype runs\n==========================================\n\nEvery run that passed all its checks, newest last. Gas is gasUsed from the receipt. Links go to sepolia.etherscan.io.\n';
for (const f of files) {
  const run = JSON.parse(readFileSync('runs/' + f, 'utf8'));
  const ok = run.checks.every(([, v]) => v);
  if (!ok) continue;
  out += `\n${run.name === 'chain-exit' ? 'Tacit chain exit (mock exit contract)' : 'Tacit ETH pool, real contracts' + (run.name.includes('pq') ? ', scheme 1 and scheme 3' : '')}, ${tz(run.at)}, ${run.checks.length} of ${run.checks.length} checks\n${'-'.repeat(60)}\n\n`;
  out += '| Step | Gas | Transaction |\n| --- | ---: | --- |\n';
  for (const t of run.txs) {
    const r = await call('eth_getTransactionReceipt', [t.hash]);
    out += `| ${t.what.replace(/\|/g, '/')} | ${r ? BigInt(r.gasUsed).toLocaleString('en-US') : 'n/a'} | [${t.hash.slice(0, 10)}...${t.hash.slice(-6)}](https://sepolia.etherscan.io/tx/${t.hash}) |\n`;
  }
  out += `\nRun file: runs/${f}\n`;
}
writeFileSync('TXS.md', out);
console.log('TXS.md written');
