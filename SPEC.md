Stealth address withdrawals for Tacit
=====================================

- Author: Sirius
- Status: draft for community review, 4 December 2026
- Tacit governance proposal: "Stealth address withdrawals (ERC-5564) for tacit", id c793d70ad2688035c87a1bc54b90b6d0cbd62122b42803651e314b0201850429, on the vote page at https://tacit.finance/govern/
- Code: z0r0z/tacit pull requests 221 (Tacit chain exits) and 224 (ETH pool exits and the post-quantum option), both open, nothing merged.
- Prototype and tests: the prototype folder next to this file. Every transaction listed below is on Sepolia.


Summary
-------

Today a withdrawal from Tacit names a public Ethereum address, and that address is where privacy leaks: whoever watches the exit sees which wallet received it. This spec adds one option to the withdraw form: "withdraw to a one-time address".

1. The sender gives the recipient's normal 0x address, or pastes a stealth meta-address (st:eth:0x...).
2. The wallet reads the meta-address from the ERC-6538 registry, derives a fresh ERC-5564 one-time address, and uses it as the exit address.
3. The withdrawal is announced on the canonical ERC-5564 Announcer with a one-byte view tag and the token and amount as metadata.
4. The recipient scans announcements with a viewing key, recovers the one-time private key, and spends. For TAC this works with no ETH at the one-time address, through an ERC-2612 permit and a relayer paid in TAC.

Version 1 needs no contract change and no circuit change, on either the Tacit chain or the ETH pool. It is wallet, node and leader code. An optional post-quantum hybrid (ERC-8441 scheme 3, ML-KEM-768 plus secp256k1) is behind flags.

What it hides: which wallet receives a withdrawal. What it does not hide: the amount, the time, and that a stealth withdrawal happened. The threat model below is explicit about this.


What Tacit does today (checked against the code)
------------------------------------------------

Checked on 4 December 2026 against github.com/z0r0z/tacit at main 110e13f, on Ethereum mainnet and Sepolia with read only calls, and against the Tacit governance API. Each line names where it was checked. Items marked UNVERIFIED could not be confirmed from public code or docs.

Tacit chain (the TAC zk rollup)

- A payment body that owners sign is "tacit-block-body-v1" plus chain, output leaves, memo hashes, exit address, deposit amount, exit amount and salt. Checked: docs/TACIT-BLOCKS.md (body layout) and bodyBytes in dapp/tacit-chain-wallet.js. So the exit address is fixed by the signer and no one between the wallet and the block can change it.
- The client accepts any 20 byte exit address. Checked: prepareWithdraw in dapp/tacit-chain-client.js.
- A landed exit credits owed[to] += out * UNIT with UNIT = 1e10, and withdraw(to) can be sent by anyone. Checked: contracts/src/TacitBlocks.sol, and UNIT() on mainnet TacitBlocks 0x00000000000a9147ffd8d41d152d730ca5f84e6c returns 1e10.
- The leader sends withdraw(to) right after landing and retries until nothing is owed. Checked: tacit-leader/exits.mjs.
- Exits pay a fee: EXIT_FEE_BPS = 10 (0.1 percent, rounded up), at least 0.002 TAC. Checked: docs/TACIT-BLOCKS.md. The fee is enforced by the block program, not in TacitBlocks.sol.
- Exits, with their amounts, are in calldata, so amount and time of an exit are public. Checked: docs/TACIT-BLOCKS.md (data availability section) and the exits list in TacitBlocks.land.
- Leaders rotate by seat (TacitSeats), and anyone may land after WINDOW (600 s) with no block or after a forced entry has waited FORCE_DELAY (3600 s) plus WINDOW. Checked: docs/TACIT-BLOCKS.md and docs/DEPLOYMENTS.md.
- The node takes spends on POST /spend and serves POST /forced for a spend no leader takes. Checked: header of contracts/sp1/confidential/tacit-block/node/src/serve.rs.
- A shield can be paid with no ETH: the holder signs an ERC-2612 permit and anyone sends TacitBlocks.sweepWithPermit, taking a fee in TAC. Checked: TacitBlocks.sol and docs/TACIT-BLOCKS.md.
- TAC (0xA1313eb9f3A445606D9583bcAc3ebeB56a858279) has nonces() and DOMAIN_SEPARATOR(), name "Tacit Token". Checked by eth_call on mainnet. That it follows ERC-2612 exactly is inferred from those calls and from sweepWithPermit calling permit (selector 0xd505accf).
- TacitGasRelay (0x000000197E8f0B64463B2010e568fF42090Af88d) pays a solver in TAC or the token spent, from a signed order. Checked: docs/DEPLOYMENTS.md and docs/TAC.md.
- TacitBlocks has no owner, upgrade path or pause. Checked: docs/DEPLOYMENTS.md. A contract change therefore means a successor contract (the lineage process), which is why version 1 avoids one.
- There is no Tacit chain deployment on Sepolia. Checked: no code at the TacitBlocks address on Sepolia, and DEPLOYMENTS.md lists mainnet only. UNVERIFIED: whether a private testnet exists.

ETH pool (TacitEvmPool, Groth16, separate from the Tacit chain)

- The pool and router are on Ethereum, Base, Robinhood Chain, MegaETH, Fraxtal and Sepolia at the same addresses (pool 0x000000c2A20657CE25f2Ba99737933D031AFBEE9, router 0x0000006C96Afa6f1cD4DF8FE19bc0d8B6A6Cd7B5). Checked: docs/DEPLOYMENTS.md, contracts/deployments/evm-pool.json, and code present at both addresses on Sepolia.
- The withdrawal recipient is bound by extDataHash, so a relayer cannot change it. Checked: contracts/src/TacitEvmPool.sol.
- router.withdrawAndCall(tx, intent) withdraws into an escrow address derived from a CallIntent and runs its calls in the same transaction; the proof binds the calls. Checked: docs/EVM-POOL.md.
- On mainnet a keeper relays spends so the user's address does not send them. On Sepolia there is no keeper, so spends are sent by the user's own account. Checked: docs/DEPLOYMENTS.md and docs/EVM-POOL.md.
- Sepolia also has TacitPaymaster (0xAC99d6ef0DFc4c1B9e6D5A1862aCc0a1646E9BD0), an ERC-4337 paymaster that lets a note pay the gas of its own withdrawal. Unaudited and not on mainnet. Checked: docs/DEPLOYMENTS.md and code present on Sepolia.
- Tacit already uses the canonical ERC-5564 Announcer (0x55649E01B5Df198D18D95b5cc5051630cfD45564) for its own ML-KEM payee keys, under a private scheme topic sha256("tacit-evm-pool-kem-v1"). Checked: dapp/pq-payee.js. Scheme 1 and scheme 3 announcements from this spec use different topics and do not collide.

Governance

- Votes are signals: the app says "A vote moves nothing". Checked: dapp/chrome.js on main.
- Voting ended on 4 December 2026 at 20:50:55 CET with 146,252.37 TAC yes, 1.08 TAC no, 104 voters (status "ended", not yet marked finalized at 20:55 CET). Checked: api.tacit.finance/governance/proposals?network=mainnet.

Not checked from code, stated as assumptions

- That every seat holder runs the reference leader in tacit-leader/. If some do not, announcements depend on which leader pays the exit (see Liveness).
- That tacit.wei.limo, the onchain UI, would take this change only in its next version. UNVERIFIED, based on it being an immutable onchain UI.


Goals and non goals
-------------------

Goals

- A withdrawal can pay an address that has never been seen and cannot be linked to the recipient by anyone without the recipient's viewing key.
- Standard parts only: ERC-5564 scheme 1 derivation, the canonical Announcer and ERC-6538 registry, so existing stealth wallets and scanners find Tacit payments.
- No contract or circuit change for version 1, because Tacit's contracts are immutable and its circuits are ceremony bound.
- The recipient can spend TAC from the one-time address without first funding it with ETH, which would link it.
- Never a silent fallback: an address with no registered meta-address is reported, and the user decides.

Non goals

- Hiding amounts or timing of exits. That needs changes to how exits are published and is out of scope.
- Changing deposits or in-rollup transfers, which are already private.


Design
------

**1. Who to pay**

The withdraw form takes either

- a meta-address, "st:eth:0x" followed by 66 bytes (compressed spending key then compressed viewing key), or 1250 bytes for scheme 3, or
- a 0x address with the toggle "withdraw to a one-time address" on. The wallet calls ERC-6538 stealthMetaAddressOf(address, 1) on 0x6538E6bf4B0eBd30A8Ea093027Ac2422ce5d6538. With the post-quantum option on it asks for scheme 3 first.

If nothing is registered the wallet says so and offers an ordinary withdrawal. It never derives anything from a public key it guessed.

**2. Deriving the one-time address (ERC-5564 scheme 1)**

The wallet picks an ephemeral key e, computes the shared secret S = e * P_view, h = keccak256(S), view tag = first byte of h, and the one-time address is the address of P_spend + h * G. It keeps (ephemeral public key, view tag) to announce. The prototype checks this against an independent implementation (ScopeLift stealth-address-sdk) for random keys.

**3a. Tacit chain exits**

- The spend is built as today with exitTo = the one-time address. The body, proof and block format do not change.
- The spend carries an optional field to the node: announce = { ephemeralPublicKey (33 bytes), viewTag (1 byte) }. The node checks the format and that the spend has an exit to an address, and returns the field with exitTo on /pending.
- When the leader pays that exit it first sends Announcer.announce(1, oneTimeAddress, ephemeralPublicKey, metadata) and then withdraw(oneTimeAddress). Metadata follows the ERC-5564 token convention, 57 bytes: view tag, the transfer selector 0xa9059cbb, the TAC address, and the amount owed in token units. If the announcement fails, the payout is retried later and is not announced twice. An operator switch turns it off.
- Liveness fallback: the sender's wallet keeps the announcement fields, and anyone may send the same announce call. A leader that skips it delays discovery; it cannot touch the TAC, which is owed to an address only the recipient can spend from. A wallet can also derive its ephemeral key from its own seed, so a withdrawal to oneself is found again by rescanning even with no announcement (a recommendation, not in the pull requests yet).

**3b. ETH pool exits**

One withdrawAndCall. The CallIntent has two calls: pay the amount to the one-time address, then Announcer.announce with ETH metadata (view tag, 0xeeeeeeee, 20 bytes of 0xee, amount in wei). Both run from the escrow in the same transaction, so

- the announcement's caller is the escrow, never an account of the sender,
- the ETH is never at the one-time address without its announcement,
- the proof binds both calls, so a relayer cannot change them.

Token pools refuse it for now.

**4. Receiving**

The recipient fetches Announcement logs for scheme 1 (topic 1) or scheme 3 (topic 3), compares the view tag first (255 of 256 strangers' payments are dropped with one point multiplication), then derives the full key and checks the address. The stealth private key is spending key + h mod n. Scanning needs only logs from a public node and the viewing key; the spending key can stay offline until a spend.

**5. Spending from a fresh address: the gas problem**

A one-time address has no ETH. Funding it from a known wallet links the two, which defeats the purpose. Options, in the order this spec recommends them:

| Option | Asset | Who pays gas | Trust | Status |
| --- | --- | --- | --- | --- |
| A. Permit and re-shield: the one-time key signs an ERC-2612 permit, a relayer or the leader sends sweepWithPermit and takes a fee in TAC | TAC | relayer, paid in TAC from the permit | none beyond liveness: the permit names the spender and amount, and in TacitBlocks the spender is an inbox that fixes the shield | exists in TacitBlocks today; shown in the prototype |
| B. TacitGasRelay: a signed order pays a solver in TAC to do a swap or call | TAC | solver, paid in TAC | as for any TacitGasRelay order | exists on mainnet; not shown in the prototype |
| C. The withdrawal carries its own gas: ETH exits arrive as ETH, so the address pays for its first transaction | ETH | the one-time address | none | works today; shown in the prototype |
| D. Fee deducted from the withdrawal: the exit pays an extra tip that funds a relayer's first transaction for the recipient | TAC or ETH | relayer | relayer could withhold service, cannot take funds | needs a convention, no contract change for the ETH pool (a third call in the intent); for the Tacit chain it is option A with the fee set by the sender |
| E. ERC-4337 paymaster: Tacit's TacitPaymaster on Sepolia lets a note pay for its own withdrawal's gas | ETH | paymaster | unaudited, Sepolia only | exists on Sepolia; extending it to a stealth address's first spend is open |

Measured on Sepolia: a plain ETH transfer from a one-time address to a fresh address used 204,600 gas, not 21,000. That is exactly 21,000 plus the new-account state gas of EIP-8037 (120 x 1530), so Sepolia already charges it. Wallets must estimate, not assume 21,000, or the spend fails. The demo's first version failed on exactly this.

Recommendation: A for TAC (the TAC goes straight back into the rollup, private again, and the one-time address never touches ETH), C for ETH, D as the general fallback.

**6. Optional post-quantum hybrid (ERC-8441 scheme 3)**

Scheme 1 is secp256k1 only: an attacker who records announcements now and later has a quantum computer can link them to the meta-address. Scheme 3 adds ML-KEM-768: meta-address 1250 bytes (spending key, viewing key, 1184 byte encapsulation key), ephemeral public key 1121 bytes (33 byte ephemeral key plus 1088 byte ciphertext), hybrid secret combined with SHA3-256. It reuses the ML-KEM-768 that Tacit already ships for pool memos.

Gated by three flags: the client asks for it (pq: true), the node accepts a 1121 byte announce only with TACIT_PQ_EXITS=1 and advertises pqExits on GET /state, and the leader announces scheme 3 only with ANNOUNCE_PQ=1. A scheme 3 meta-address is never read as scheme 1.

Costs measured on Sepolia over three runs (see the prototype): registering a scheme 3 meta-address used about 4,563,550 gas against 461,090 for scheme 1, because 1250 bytes of storage are charged as state gas. The ETH pool stealth withdrawal used 1,156,009 gas for scheme 1 and 1,186,636 for scheme 3 in the second and third runs, so the post-quantum premium per withdrawal is about 30,600 gas, the larger announcement. The first run's scheme 1 withdrawal used 1,263,929. Spending from the one-time address is the same for both: 204,600 gas.

The address itself stays secp256k1: the hybrid protects the link between announcement and recipient, not the funds at the one-time address.


Threat model
------------

What stealth withdrawals protect: an observer, including the sender after the fact for later payments to other people, cannot link the receiving address to the recipient's public address or to other one-time addresses of the same recipient, without the viewing key.

**Amount correlation.** Exit amounts are public, in calldata and in the announcement metadata. A unique amount that later shows up elsewhere links the two. The exit fee changes the amount slightly but deterministically, so it does not help. Mitigations: round amounts, splitting into several exits to several one-time addresses, and re-shielding instead of spending in public. Metadata could leave out the amount (scanners then read the balance), but the amount is already public in the exit, so this gains nothing on the Tacit chain.

**Timing correlation.** An exit lands in a known block, and the announcement follows within the same leader pass. A recipient who spends right away, or a sender whose deposit and exit are close together, can be linked by time. Mitigations: wait before spending, keep notes in the rollup for a while before exiting. The design does not add any delay of its own.

**Announcement leakage.** Each announcement reveals: that a stealth withdrawal happened, the one-time address, the token and amount, the view tag, and the caller. On the Tacit chain the caller is the leader; in the ETH pool it is the per-intent escrow. The view tag reveals one byte of the shared secret; ERC-5564 states this lowers the privacy margin from 128 to 124 bits and does not affect how the address is generated. With scheme 1 a future quantum adversary can link all past announcements to a published meta-address; scheme 3 removes that link.

**Registry and meta-address.** Registering in ERC-6538 says publicly that an address can receive stealth payments. Nothing more. A recipient who prefers not to can hand out the st:eth: string instead.

**Relayer and leader trust.** The leader cannot redirect an exit: the address is in the body the owner signed. It can skip the announcement, which only delays discovery; the sender or anyone can announce from the kept fields, and a self withdrawal is found by rescanning. A permit relayer can only do what the permit allows: TacitBlocks pulls exactly amount plus fee into an inbox that fixes the shield, and pays the fee to whoever sends the call. A relayer can refuse service; the recipient can then use another relayer, or option C or D.

**ETH pool sender visibility.** With a keeper the user's account does not send the withdrawal. Without one (Sepolia, or "via self") the sender's account is the transaction sender. The announcement caller is still the escrow, but the sender is public. The prototype runs this way because Sepolia has no keeper; on mainnet the keeper route is the one to use.

**Scanning privacy.** Fetching all announcements in a block range reveals nothing about the recipient. Asking a node about one specific one-time address (balance, nonce) before spending does reveal interest to that node. Use a full log range or your own node.

**Spending relinks.** Sweeping several one-time addresses into one public wallet links them to each other and to that wallet. Re-shielding (option A) avoids this. The prototype sends the scheme 1 and scheme 3 payments to two different destinations for this reason.

**Leader software.** Leaders rotate by seat. A leader not running the announcing code pays the exit without announcing it. The recipient can still be told off chain, the sender can announce, or the wallet can wait for an announcing leader before submitting. This is the main operational question for Ross and the seat holders.


Changes needed
--------------

Version 1, as in pull requests 221 and 224:

| Layer | Change | Size |
| --- | --- | --- |
| Contracts | none | 0 |
| Circuits, block program | none | 0 |
| Wallet | new module stealth-withdraw.js (registry lookup, derivation, announce data, scan, permit), prepareWithdraw stealth option, Send form toggle and field | 169 new lines, plus 21 and 55 changed |
| Node (serve.rs) | optional announce field on POST /spend, checked, returned on /pending; pqExits on GET /state | 65 lines |
| Leader | announce.mjs: announce then withdraw, retry safe, switch to turn off | 76 new lines, 17 changed in leader.mjs |
| ETH pool wallet | withdrawStealth: one CallIntent with the payment and the announcement | 27 lines |
| Post-quantum (flagged) | stealth-pq.js using the ML-KEM-768 Tacit already bundles, sha3.js for the SHA3-256 combiner | 131 and 52 lines |

Alternatives considered

1. Bind the announcement into the signed body. The block program would check it and TacitBlocks would emit it. Removes the leader trust point entirely, but changes the body format, the program and the contract, so it needs a successor contract. Worth it later if announcement liveness is a real problem.
2. TacitBlocks emits the announcement inside withdraw(to). Same: a contract change, and withdraw(to) does not know the ephemeral key without a new storage slot per exit.
3. Announce inside the rollup only (encrypted memo to the recipient) and skip the L1 Announcer. Cheaper, but standard stealth wallets would not find the payment, and the recipient must scan Tacit specifically.
4. Deliver the ephemeral key off chain (sender messages the recipient). No on-chain trace of the stealth relation at all, but the payment is lost if the message is.
5. Have the sender's own account send the announcement. Simple, but the caller field then names the sender, which links the sender to the withdrawal.


Prototype
---------

Both demos run against Sepolia with throwaway keys, and the same scripts run against a local anvil fork of Sepolia for tests. On 4 December 2026 each demo ran three times live on Sepolia and twice more on fresh local forks, every run from a clean state (new keys, new contracts), and every run passed all its checks. Run steps are in prototype/README.md.

1. Real Tacit ETH pool on Sepolia, nothing mocked. A Tacit pool wallet (the pull request code) deposits into TacitEvmPool with a Groth16 proof made on the machine, then withdrawStealth pays the recipient by their public address: the wallet reads ERC-6538, the escrow pays a one-time address and announces in the same transaction. The recipient scans, recovers the key and spends. Scheme 1 and scheme 3. 14 of 14 checks.
2. Tacit chain exit on Sepolia. TacitBlocks is mainnet only, so its exit accounting runs as MockTacitBlocks (same owed and withdraw(to) logic, a stand-in for the proven landing) with a worthless TAC stand-in token. The sender wallet, the leader's announce and payout pass, and the receiver are the pull request code. The recipient finds 25 stand-in TAC at a one-time address with 0 ETH there, signs a permit, and a relayer re-shields 24.5 and takes 0.5 as its fee. 14 of 14 checks.

Transactions from the first live run on Sepolia (all on sepolia.etherscan.io):

ETH pool, real contracts

- deposit into TacitEvmPool: 0x14daf296e47cbe5e9e945ac36cb4ec24717a6683cd644090faa7bd090d9b7efa
- stealth withdrawal, scheme 1, payment and announcement in one transaction: 0x9bcf76563a7b7745a41061ac17740c36e7bd17108495fb7ba1476a28d2014d8c
- stealth withdrawal, scheme 3: 0xffe29caaadba4c5c77f3785cb7b89b424b67057117f64fdc389e39be3b36b1b2
- spend from the scheme 1 one-time address: 0x5c2b7590d2181c0ba3cdd73891235c1a00a0c226b7b57275b030213d9a9d7440
- spend from the scheme 3 one-time address: 0x074cfd22bc7bb1f399c0c34fe20a06a7458b8b7f4e90a070748a15f1dd12c05a

Tacit chain exit, mock exit contract

- leader announcement: 0xdd387de20b1464b0845f28b78512f8fb5e03954658190b8f96544d4384603b18
- withdraw to the one-time address: 0x5a0b62c3ca8632dc66b563cebff3750aa08c006ee7603c89059cc19366a1a51e
- sweepWithPermit from the one-time address, relayer paid in TAC: 0x6c8439a3f54fb10ef5eee277e8c7aa21ef21982004b4bef8677bffdf02e3ed90

All three live runs with gas per transaction are in prototype/TXS.md; the run files and terminal transcripts are in prototype/runs.


Open questions for Ross and the community
-----------------------------------------

1. Is an optional announce field on POST /spend acceptable for the node and the leader, or should the announcement go somewhere else?
2. Do all seat holders run the reference leader? If not, should a wallet only submit stealth exits when the current leader advertises announcing, or is the sender re-announcing enough?
3. Should the announcement eventually be bound into the body (alternative 1), with the next contract in the lineage?
4. Is TacitBlocks.sweepWithPermit fine with a one-time address as the permit owner and the leader sweeping for a TAC fee? Is the current sweepFee the right relayer reward for this?
5. Which gas path should the wallet show by default for TAC: re-shield by permit (A), TacitGasRelay (B), or a sender paid tip (D)?
6. For ETH pool exits on mainnet, should withdrawStealth require the keeper route and refuse "via self", so the sender's account never sends it?
7. Should scheme 3 be on by default when a recipient registered a scheme 3 meta-address, or stay opt in until ERC-8441 is final?
8. Should Tacit register its own users' meta-addresses (a register button in the app), or leave that to wallets?
9. Is a Sepolia deployment of the Tacit chain planned? The chain exit prototype uses a mock only because there is none.
10. Should the announcement metadata include the amount, given that the exit already publishes it, or should it be minimal (view tag only) to match other privacy tools?


References
----------

- ERC-5564 Stealth Addresses, ERC-6538 Stealth Meta-Address Registry, ERC-2612 Permit.
- ERC-8441 draft, hybrid ML-KEM-768 and secp256k1 stealth scheme (scheme 3).
- EIP-8037 state gas (measured on Sepolia: 204,600 gas for a first transfer to a new account, which matches its new-account charge).
- Tacit: docs/TACIT-BLOCKS.md, docs/DEPLOYMENTS.md, docs/EVM-POOL.md, contracts/src/TacitBlocks.sol, contracts/src/TacitEvmPool.sol in github.com/z0r0z/tacit.
