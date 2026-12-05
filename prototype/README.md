Tacit stealth withdrawals: Sepolia prototype
============================================

Author: Sirius. Spec: ../SPEC.md. Testnets only: the scripts refuse any chain but Sepolia (11155111) and a local anvil.

Two demos. Both use the code of z0r0z/tacit pull requests 221 and 224 (commit 1098757, the head of 224) for the wallet, the leader and the receiver.

1. demo-eth-pool.mjs: the real Tacit ETH pool on Sepolia (TacitEvmPool 0x000000c2A20657CE25f2Ba99737933D031AFBEE9, router 0x0000006C96Afa6f1cD4DF8FE19bc0d8B6A6Cd7B5). Nothing mocked. Real Groth16 proofs are made on your machine with the pool's production zkey.
   - The recipient registers a scheme 1 meta-address in ERC-6538, and with PQ=1 also an ERC-8441 scheme 3 meta-address.
   - The sender deposits into the pool, then calls withdrawStealth with the recipient's public 0x address. The wallet reads ERC-6538. One withdrawAndCall pays a one-time address and announces it, both in the same transaction, from the escrow.
   - The recipient scans the Announcer with the viewing key, recovers the one-time key, and spends to a fresh address.
2. demo-chain-exit.mjs: a Tacit chain (TAC rollup) exit. TacitBlocks is on mainnet only, so its exit logic runs as contracts/src/MockTacitBlocks.sol, with a worthless ERC-2612 stand-in for TAC. Mock and real share owed[to] += out * UNIT and withdraw(to) by anyone. The mock's land() replaces an SP1-proven block, and its sweepWithPermit keeps only the shape of the real one.
   - The sender wallet resolves the recipient's 0x address through ERC-6538 and exits to a one-time address.
   - The block lands. The leader's exit pass (tacit-leader/announce.mjs and exits.mjs) announces, then calls withdraw(one-time).
   - The recipient scans and finds 25 tTAC at an address that holds 0 ETH. It signs a permit, and a relayer sends sweepWithPermit, re-shields 24.5 and keeps 0.5 tTAC as its fee.

Each demo prints a line per step and an ok or FAIL per check. It saves the run, with every transaction hash, to runs/. Keys are fresh for every run. They are kept in .keys/ (mode 600, git ignored) and never printed. What is left on the run's accounts goes back to the funder at the end.

Setup
-----

```
git clone https://github.com/z0r0z/tacit.git && cd tacit
git fetch origin pull/224/head:pr224 && git checkout pr224     (commit 1098757)
npm install                                                    (snarkjs and poseidon-lite are used for the pool proofs)
cd ../prototype && npm install
export TACIT_REPO=/path/to/tacit
```

Foundry (anvil, forge) is needed for the local tests and to rebuild contracts/out with `npm run build:contracts`. The built artifacts are included.

Run
---

Offline tests (no network): the PR code is cross-checked against an independent ERC-5564 implementation (ScopeLift stealth-address-sdk). The tests also cover metadata and announcement encoding, the leader's checks and the chain guard.

```
npm test
```

Local end to end, twice, each round on a fresh anvil fork of Sepolia, so the real pool contracts are there. No keys or ETH needed:

```
npm run test:e2e
```

Live on Sepolia, with a throwaway key that holds a little Sepolia ETH. One run costs well under 0.0001 ETH in gas at today's Sepolia fees. The demo funds its throwaway accounts with about 0.003 ETH and sends the rest back at the end. 0.0001 ETH stays as a note in the pool.

```
export RPC=https://ethereum-sepolia-rpc.publicnode.com
export LOG_RPC=https://sepolia.gateway.tenderly.co      (keeps full log history: the pool wallet syncs from the pool's deploy block)
export FUNDER_KEY=0x...                                 (throwaway Sepolia key, never a real one)
node demo-chain-exit.mjs
PQ=1 node demo-eth-pool.mjs
node scripts/gas.mjs runs/<run>.json                    (gas and ETH per transaction)
```

What the runs found
-------------------

- On Sepolia, a first transfer from a one-time address to a fresh address used 204,600 gas, not 21,000. That is 21,000 plus the new-account state gas of EIP-8037. A wallet that hard codes 21,000 fails. The demo estimates the gas.
- Public Sepolia RPCs are load balanced, so a read straight after a write can come from a node a block behind. The first attempt at a second live run failed on this: the registry read returned nothing just after the registration was mined. The demos now wait until each write can be read. A production wallet should do the same before it reports "no meta-address registered".
- Sepolia has no keeper, so the ETH pool withdrawal is sent by the sender's own account (via self). The announcement's caller is still the escrow. On mainnet the keeper route keeps the sender's account out of it.

Results and transaction hashes: TXS.md. Terminal transcripts: runs/*.log and runs/terminal-*.png.

Files
-----

- demo-eth-pool.mjs, demo-chain-exit.mjs: the demos
- lib/common.mjs: chain guard, throwaway keys, sender, funding and refunds, run logs
- contracts/src/MockTacitBlocks.sol: TacStandIn (ERC-2612) and MockTacitBlocks
- test/offline.test.mjs, test/e2e-anvil.sh: tests
- scripts/gas.mjs, scripts/refund-run.mjs, scripts/txs.mjs: gas per transaction, refund of a failed run, TXS.md from the saved runs
- runs/: saved runs (JSON) and terminal transcripts
