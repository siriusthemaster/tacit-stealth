#!/usr/bin/env node
// Gas used and ETH paid by each transaction of a saved run: node scripts/gas.mjs runs/<file>.json  (RPC=<sepolia url>)
import { readFileSync } from 'node:fs';
const RPC = process.env.RPC || 'https://ethereum-sepolia-rpc.publicnode.com';
const call = async (method, params) => (await (await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) })).json()).result;
let total = 0n;
for (const f of process.argv.slice(2)) {
  const run = JSON.parse(readFileSync(f, 'utf8'));
  console.log(`${f}`);
  for (const t of run.txs) {
    const r = await call('eth_getTransactionReceipt', [t.hash]);
    if (!r) { console.log(`  ${t.hash}  (no receipt here)  ${t.what}`); continue; }
    const gas = BigInt(r.gasUsed), paid = gas * BigInt(r.effectiveGasPrice);
    total += paid;
    console.log(`  ${String(gas).padStart(9)} gas  ${(Number(paid) / 1e18).toFixed(9)} ETH  ${t.what.slice(0, 110)}`);
  }
}
console.log(`total paid: ${(Number(total) / 1e18).toFixed(9)} ETH`);
