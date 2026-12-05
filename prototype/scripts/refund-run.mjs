#!/usr/bin/env node
// Sends what is left on a run's throwaway accounts back to FUNDER_KEY: node scripts/refund-run.mjs .keys/<run>.json   (RPC=<sepolia url>)
import { readFileSync } from 'node:fs';
import { connect, makeSender, refund } from '../lib/common.mjs';
const net = await connect(process.env.RPC);
const S = makeSender(net);
for (const f of process.argv.slice(2)) await refund(net, S, Object.values(JSON.parse(readFileSync(f, 'utf8'))));
console.log('done');
