Sepolia transactions of the prototype runs
==========================================

Every run that passed all its checks, newest last. Gas is gasUsed from the receipt. Links go to sepolia.etherscan.io.

Tacit chain exit (mock exit contract), 4 Dec 2026, 20:30 CET, 14 of 14 checks
------------------------------------------------------------

| Step | Gas | Transaction |
| --- | ---: | --- |
| deployed the TAC stand-in (ERC-2612) 0x03a02ab1f5a8ff2c14bded6670e813f8806aec93 | 4,345,758 | [0xde94b096...87ac1c](https://sepolia.etherscan.io/tx/0xde94b096dc4bcf7c6efbd1aaaa832801dff419d5231f2b32ec9e69060a87ac1c) |
| deployed MockTacitBlocks 0x972414b6f5144bb771ab3164992ea1a0bdaaee6d | 4,016,821 | [0xbe4d0bee...a1f739](https://sepolia.etherscan.io/tx/0xbe4d0bee691ac7b2cbfa4cbfcc86714f1c7ece33b7d15a7d9743b1041ea1f739) |
| the chain holds 1000 stand-in TAC | 128,245 | [0xe45ea41f...274616](https://sepolia.etherscan.io/tx/0xe45ea41fa709e8bd79506dcedee2e2582874340237a2d080f2aae6724c274616) |
| recipient registered a scheme 1 meta-address (ERC-6538) | 461,090 | [0x8b26f441...c44f69](https://sepolia.etherscan.io/tx/0x8b26f4413ae4af9b0c3fc4c2849ac3b4d0afbc28720d4dfbca38f5a894c44f69) |
| block landed (stand-in for an SP1-proven block): owed[one-time] = 25 TAC, owed[ordinary] = 1 TAC | 351,130 | [0x73a8f7cd...f5c570](https://sepolia.etherscan.io/tx/0x73a8f7cddb3cc5c9990408124a721070b55dbca56c22622b679b88a98af5c570) |
| leader announced the one-time address (ERC-5564, TAC metadata with view tag) | 35,736 | [0xdd387de2...603b18](https://sepolia.etherscan.io/tx/0xdd387de20b1464b0845f28b78512f8fb5e03954658190b8f96544d4384603b18) |
| leader sent withdraw(one-time) | 146,307 | [0x5a0b62c3...a1a51e](https://sepolia.etherscan.io/tx/0x5a0b62c3ca8632dc66b563cebff3750aa08c006ee7603c89059cc19366a1a51e) |
| leader sent withdraw(ordinary) | 146,307 | [0xac7a2330...f61b2f](https://sepolia.etherscan.io/tx/0xac7a2330acd831db5ba8a548fd8727a36fa63272b155b2c07fb360e9f3f61b2f) |
| relayer sent sweepWithPermit: 24.5 tTAC re-shielded, 0.5 tTAC fee to the relayer, 0 ETH at the one-time address | 383,295 | [0x6c8439a3...e3ed90](https://sepolia.etherscan.io/tx/0x6c8439a3f54fb10ef5eee277e8c7aa21ef21982004b4bef8677bffdf02e3ed90) |

Run file: runs/chain-exit-sepolia-2026-12-04T19-30-38-074Z.json

Tacit chain exit (mock exit contract), 4 Dec 2026, 20:45 CET, 14 of 14 checks
------------------------------------------------------------

| Step | Gas | Transaction |
| --- | ---: | --- |
| deployed the TAC stand-in (ERC-2612) 0x3dacec3b7609451dc012f19e5ded063b79807bc8 | 4,345,758 | [0x113cd309...bcaeda](https://sepolia.etherscan.io/tx/0x113cd309eee3b28d5766ac66cdcb9253035cc5a6ba2a6954c44a1c3cf6bcaeda) |
| deployed MockTacitBlocks 0x8372afc848fbb5c75eb3dd5ce9351d91de23b14f | 4,016,821 | [0x1129ee27...21b049](https://sepolia.etherscan.io/tx/0x1129ee2794e51ed82f594afd9da0f334c7efcb811ad0b2b198d3510c1a21b049) |
| the chain holds 1000 stand-in TAC | 128,245 | [0x5f0bd1f4...0a4181](https://sepolia.etherscan.io/tx/0x5f0bd1f4cfc0f7e95ae6f093ba1baf9fdcdbb3eb3afcc2943a88399e350a4181) |
| recipient registered a scheme 1 meta-address (ERC-6538) | 461,090 | [0xdb0f30bc...6f59c4](https://sepolia.etherscan.io/tx/0xdb0f30bcc8154b409c00cfb095053b7e6b6be975c8524ebbc1b3bbaf8c6f59c4) |
| block landed (stand-in for an SP1-proven block): owed[one-time] = 25 TAC, owed[ordinary] = 1 TAC | 351,130 | [0xb0a326e7...64a502](https://sepolia.etherscan.io/tx/0xb0a326e7b4918807576d68eb0186a946a9b6e10f5509182f0b6de1558564a502) |
| leader announced the one-time address (ERC-5564, TAC metadata with view tag) | 35,736 | [0x761ae657...7930a6](https://sepolia.etherscan.io/tx/0x761ae6578943182bf7a87093c9316d28198dd82d89daac1f511ce2ced67930a6) |
| leader sent withdraw(one-time) | 146,307 | [0x2487e9b2...f3615a](https://sepolia.etherscan.io/tx/0x2487e9b2957d39207dc9a2cb7087b4db34f5a0851c98f5ca699dd5d248f3615a) |
| leader sent withdraw(ordinary) | 146,307 | [0xdcbc0a3f...920cdf](https://sepolia.etherscan.io/tx/0xdcbc0a3ffdfe2070c22d2e7d134018fd993439ea5b2dc063207883dd85920cdf) |
| relayer sent sweepWithPermit: 24.5 tTAC re-shielded, 0.5 tTAC fee to the relayer, 0 ETH at the one-time address | 383,295 | [0xc15f6351...d71d94](https://sepolia.etherscan.io/tx/0xc15f635168aaeabf8eb0b2d0d8a0b0c84c0095eaf18c5d804bbc493a13d71d94) |

Run file: runs/chain-exit-sepolia-2026-12-04T19-45-26-232Z.json

Tacit chain exit (mock exit contract), 4 Dec 2026, 20:52 CET, 14 of 14 checks
------------------------------------------------------------

| Step | Gas | Transaction |
| --- | ---: | --- |
| deployed the TAC stand-in (ERC-2612) 0xc9ef2eacb571102d2cf6478b01cd1e3ebaf595ec | 4,345,758 | [0x0c2e4372...3f94ba](https://sepolia.etherscan.io/tx/0x0c2e437209d880f13640d0e7eae03c5342343239fe8fd859ce36ff263f3f94ba) |
| deployed MockTacitBlocks 0xbf93d4c92dc279da4852ee315d4954febe655468 | 4,016,821 | [0x356b32ed...b05c18](https://sepolia.etherscan.io/tx/0x356b32edc88c5862f93c5f17037cc98ac0c44146bf26ebaf985f1c7721b05c18) |
| the chain holds 1000 stand-in TAC | 128,245 | [0xe8107368...96b71d](https://sepolia.etherscan.io/tx/0xe8107368d3b48aa97e73e9b0627b82a4356cf31c5c2ad4cd89b535c6ec96b71d) |
| recipient registered a scheme 1 meta-address (ERC-6538) | 461,090 | [0x4fc3f367...ec7ce1](https://sepolia.etherscan.io/tx/0x4fc3f3676d5c93f072c052bd3bbe01fbbce686d942c2975bab45f0cb76ec7ce1) |
| block landed (stand-in for an SP1-proven block): owed[one-time] = 25 TAC, owed[ordinary] = 1 TAC | 351,130 | [0x9c6d7ae6...589cb6](https://sepolia.etherscan.io/tx/0x9c6d7ae69dee1e9772fe3f84c4da0f879774d17ba318cbe73d88bf4f30589cb6) |
| leader announced the one-time address (ERC-5564, TAC metadata with view tag) | 35,736 | [0xcb6f7e28...0a0b28](https://sepolia.etherscan.io/tx/0xcb6f7e2828241e49b0662c1edbfa840e0dc69fb396033b6255bf6cbc2c0a0b28) |
| leader sent withdraw(one-time) | 146,307 | [0xecc3362e...716daf](https://sepolia.etherscan.io/tx/0xecc3362e058bb86e6b4af7113222756e60f24e1c9f64e81e27e4ba7012716daf) |
| leader sent withdraw(ordinary) | 146,307 | [0x4aff6dc1...e6de7a](https://sepolia.etherscan.io/tx/0x4aff6dc1a7f01974dc5b628526ef57ec9cfb5bf123804be5d99dc24acde6de7a) |
| relayer sent sweepWithPermit: 24.5 tTAC re-shielded, 0.5 tTAC fee to the relayer, 0 ETH at the one-time address | 383,271 | [0x704a695a...380ee8](https://sepolia.etherscan.io/tx/0x704a695aefb24baee35004ff69e9c8b5e69b7b51282fab20d156ecb548380ee8) |

Run file: runs/chain-exit-sepolia-2026-12-04T19-52-26-450Z.json

Tacit chain exit (mock exit contract), 4 Dec 2026, 21:55 CET, 15 of 15 checks
------------------------------------------------------------

| Step | Gas | Transaction |
| --- | ---: | --- |
| deployed the TAC stand-in (ERC-2612) 0xcfdd4a5c3a2eb6f3286a21337e9d6aed9558d065 | 4,345,758 | [0xc097ccfc...791743](https://sepolia.etherscan.io/tx/0xc097ccfce0e04598a88e695b8e5bcad10cd5ac049ca0b7d2233a602f21791743) |
| deployed MockTacitBlocks 0xd4d69a3986bbfeff1ad43de71bd7888d78d17e97 | 4,016,821 | [0x10f2cffc...7574e8](https://sepolia.etherscan.io/tx/0x10f2cffc2b189e0f73acf3bf70d853c7e8e0ce9473f21f48cf45c752107574e8) |
| the chain holds 1000 stand-in TAC | 128,245 | [0x9e4b4dc7...dda9c7](https://sepolia.etherscan.io/tx/0x9e4b4dc77d8e6c296bfedc6c974de12843e4217b7c60ca24fcc20dbc7cdda9c7) |
| recipient registered a scheme 1 meta-address (ERC-6538) | 461,090 | [0x7a05af21...306668](https://sepolia.etherscan.io/tx/0x7a05af211521932c893f006ff3b530fd6ccda2029206dd65d7f103f18f306668) |
| block landed (stand-in for an SP1-proven block): owed[one-time] = 25 TAC, owed[ordinary] = 1 TAC | 351,130 | [0xa2ffb074...a00a2b](https://sepolia.etherscan.io/tx/0xa2ffb0748080fab752ebee2df9e0628b620c8059615f957c5d0bad6ae3a00a2b) |
| leader announced the one-time address (ERC-5564, TAC metadata with view tag) | 35,736 | [0xb17d67b3...8bfcd3](https://sepolia.etherscan.io/tx/0xb17d67b3424559f61fe54038be67a2a3d97da43a901a8db344c917843d8bfcd3) |
| leader sent withdraw(one-time) | 146,307 | [0xa9dad6a0...d601e1](https://sepolia.etherscan.io/tx/0xa9dad6a0619831b8b16e5a7a6394b5f7f5179a4d037a3015e7e20c6c7cd601e1) |
| leader sent withdraw(ordinary) | 146,307 | [0x065e3b1f...9272cf](https://sepolia.etherscan.io/tx/0x065e3b1f7b1244e1b47dd66fc80166d131c0bc80862c2ba584ea626de79272cf) |
| relayer sent sweepWithPermit (permit signed by stealth-receive.js): 24.5 tTAC re-shielded, 0.5 tTAC fee to the relayer, 0 ETH at the one-time address | 383,295 | [0x6e391d06...7ae6bc](https://sepolia.etherscan.io/tx/0x6e391d069bca96bba8f57c66fa18c4614edee0434cdfbc2c66c19b30ce7ae6bc) |

Run file: runs/chain-exit-sepolia-2026-12-04T20-55-26-243Z.json

Tacit ETH pool, real contracts, scheme 1 and scheme 3, 4 Dec 2026, 20:34 CET, 14 of 14 checks
------------------------------------------------------------

| Step | Gas | Transaction |
| --- | ---: | --- |
| recipient registered a scheme 1 meta-address (ERC-6538 registerKeys) | 461,090 | [0x97a6a11c...48e2bf](https://sepolia.etherscan.io/tx/0x97a6a11c7ad4fed45e809cec015e597319ccbb5fc61d6fffbcaa785bba48e2bf) |
| recipient registered an ERC-8441 scheme 3 meta-address (1250 B) | 4,563,545 | [0x99fa82b7...fb7e02](https://sepolia.etherscan.io/tx/0x99fa82b75bb362204666b591deb24c74a1215539e46385e7ba84af3b07fb7e02) |
| sender deposited 0.0011 ETH into the Tacit pool (proof made here in 13 s) | 644,602 | [0x14daf296...9b7efa](https://sepolia.etherscan.io/tx/0x14daf296e47cbe5e9e945ac36cb4ec24717a6683cd644090faa7bd090d9b7efa) |
| stealth withdrawal, scheme 1: 0.0005 ETH from the pool to one-time 0x0bb59BC17b0cb0dEB8d494B3A478126D98F398F7, announced in the same transaction | 1,263,929 | [0x9bcf7656...014d8c](https://sepolia.etherscan.io/tx/0x9bcf76563a7b7745a41061ac17740c36e7bd17108495fb7ba1476a28d2014d8c) |
| stealth withdrawal, ERC-8441 scheme 3: 0.0005 ETH to one-time 0x3075c5C1d1d85fd2e70d2119B996Fb01Cf2B0923 (ephemeral key 1121 B) | 1,186,636 | [0xffe29caa...36b1b2](https://sepolia.etherscan.io/tx/0xffe29caaadba4c5c77f3785cb7b89b424b67057117f64fdc389e39be3b36b1b2) |
| scheme 1: spent from the one-time address with the recovered key, 0.00049997534918472 ETH to a fresh address 0x7Ef21883746EcB03715cD8bf99e4F17eC2AE8099 | 204,600 | [0x5c2b7590...9d7440](https://sepolia.etherscan.io/tx/0x5c2b7590d2181c0ba3cdd73891235c1a00a0c226b7b57275b030213d9a9d7440) |
| scheme 3: spent from the one-time address with the recovered key, 0.00049997543678664 ETH to a fresh address 0x8ba007AE0182246225E19190c0E6abd8613Fb9CE | 204,600 | [0x074cfd22...12c05a](https://sepolia.etherscan.io/tx/0x074cfd22bc7bb1f399c0c34fe20a06a7458b8b7f4e90a070748a15f1dd12c05a) |

Run file: runs/eth-pool-pq-sepolia-2026-12-04T19-34-02-532Z.json

Tacit ETH pool, real contracts, scheme 1 and scheme 3, 4 Dec 2026, 20:48 CET, 14 of 14 checks
------------------------------------------------------------

| Step | Gas | Transaction |
| --- | ---: | --- |
| recipient registered a scheme 1 meta-address (ERC-6538 registerKeys) | 461,090 | [0x6db2c428...b73dd0](https://sepolia.etherscan.io/tx/0x6db2c428fe4c581309bc99b75ed846ec03c85b49010f9fa2366cce880db73dd0) |
| recipient registered an ERC-8441 scheme 3 meta-address (1250 B) | 4,563,569 | [0x346ff3ac...557dc6](https://sepolia.etherscan.io/tx/0x346ff3acca7544e924ed75836530a0ab3f06c281f2846b3f9be12349e5557dc6) |
| sender deposited 0.0011 ETH into the Tacit pool (proof made here in 12 s) | 644,614 | [0x1b386fc1...76f821](https://sepolia.etherscan.io/tx/0x1b386fc105e1703b2cefb9baa92afdd10058bd3faaf6de5f88fa49dc3576f821) |
| stealth withdrawal, scheme 1: 0.0005 ETH from the pool to one-time 0x1A8159fF5c1a98C05E9ed4beA323586DB1576123, announced in the same transaction | 1,156,009 | [0x6e139965...f5bed0](https://sepolia.etherscan.io/tx/0x6e139965a1f5fb4a69a0ee18602b2854aedea15bd3cf48a9eb759cb9d4f5bed0) |
| stealth withdrawal, ERC-8441 scheme 3: 0.0005 ETH to one-time 0x3C7063e8498A23D811E87253Cd6a07D519770410 (ephemeral key 1121 B) | 1,186,636 | [0x186b103b...1232b7](https://sepolia.etherscan.io/tx/0x186b103b094f3ee4d71cc57187f34d713e22ca34090236a0d1eb4b5fad1232b7) |
| scheme 1: spent from the one-time address with the recovered key, 0.00049997695521992 ETH to a fresh address 0x0037670490CD4888D02913d90353376F9281B64B | 204,600 | [0x253e9df5...a4a239](https://sepolia.etherscan.io/tx/0x253e9df538cef70a0603c3e36fcd08be8ca90e8b4341eb3979ca95b329a4a239) |
| scheme 3: spent from the one-time address with the recovered key, 0.00049997696388886 ETH to a fresh address 0xCAb998Fff6cde03d37fbf8A2a784B1cfFD40a68C | 204,600 | [0x665c7f7a...45b4d7](https://sepolia.etherscan.io/tx/0x665c7f7a1ecb690e87509f9f3e54cac2338e1da8489a2e2b094829f4c845b4d7) |

Run file: runs/eth-pool-pq-sepolia-2026-12-04T19-48-26-533Z.json

Tacit ETH pool, real contracts, scheme 1 and scheme 3, 4 Dec 2026, 20:55 CET, 14 of 14 checks
------------------------------------------------------------

| Step | Gas | Transaction |
| --- | ---: | --- |
| recipient registered a scheme 1 meta-address (ERC-6538 registerKeys) | 461,090 | [0xfc30bdef...9cdbd8](https://sepolia.etherscan.io/tx/0xfc30bdefc1e188f7cbcc46f9a3b974f0d8ea910a999e8c502864633dc09cdbd8) |
| recipient registered an ERC-8441 scheme 3 meta-address (1250 B) | 4,563,569 | [0x44a17362...a4b96c](https://sepolia.etherscan.io/tx/0x44a17362738ba23742718d5d74592d5a626ecaf3135dd0a0f6d10d1d2aa4b96c) |
| sender deposited 0.0011 ETH into the Tacit pool (proof made here in 12 s) | 644,602 | [0xdab14d7d...46d300](https://sepolia.etherscan.io/tx/0xdab14d7df9c5c6b48b313e7382afb6ea8af0d037bea88df0c12222935946d300) |
| stealth withdrawal, scheme 1: 0.0005 ETH from the pool to one-time 0x70e56Ba43B2F96bB0020322B0c1c049830CDc531, announced in the same transaction | 1,156,009 | [0x7dfd209f...db925a](https://sepolia.etherscan.io/tx/0x7dfd209f319a0f7a16b8dbae873cbd6175e121ecbdf7fd86f8a55a597edb925a) |
| stealth withdrawal, ERC-8441 scheme 3: 0.0005 ETH to one-time 0x7448E17A9238DF7ABbec98252C141c5bd3cf095d (ephemeral key 1121 B) | 1,186,600 | [0x9976767d...1269ad](https://sepolia.etherscan.io/tx/0x9976767d22b4e3fe4f65918da0b83c794bb4e409b8429f79b3515283b31269ad) |
| scheme 1: spent from the one-time address with the recovered key, 0.00049997708799158 ETH to a fresh address 0xDE29aFD8B5f5AFA2E57623167d047369fD82a239 | 204,600 | [0x9f0a8405...bfe99f](https://sepolia.etherscan.io/tx/0x9f0a840536faf4db72440c9be00da5c8dea06f4bdbf141e923c6eca798bfe99f) |
| scheme 3: spent from the one-time address with the recovered key, 0.00049997709209792 ETH to a fresh address 0x2c133A3eb55Fda3305725ba745Ec48E624CB91ca | 204,600 | [0x518fb504...db8ad2](https://sepolia.etherscan.io/tx/0x518fb5048ea8f94195c0306fea6e05895c12c24f39750ce64330018726db8ad2) |

Run file: runs/eth-pool-pq-sepolia-2026-12-04T19-55-39-557Z.json

Tacit ETH pool, real contracts, scheme 1 and scheme 3, 4 Dec 2026, 21:51 CET, 18 of 18 checks
------------------------------------------------------------

| Step | Gas | Transaction |
| --- | ---: | --- |
| recipient registered a scheme 1 meta-address (ERC-6538 registerKeys, keys derived from its Tacit key by stealth-receive.js) | 461,078 | [0x08418bb7...be5896](https://sepolia.etherscan.io/tx/0x08418bb7e6a9ca895549f657abee5b8da1cbe45474a92e4c46b6c1d10ebe5896) |
| recipient registered an ERC-8441 scheme 3 meta-address (1250 B) | 4,563,581 | [0xca18ae4e...c85f56](https://sepolia.etherscan.io/tx/0xca18ae4e9de957ea05570ec8d9452aef20fef00eb89e1be2181ef41ffdc85f56) |
| sender deposited 0.0011 ETH into the Tacit pool (proof made here in 14 s) | 644,590 | [0x1e4b5acb...448144](https://sepolia.etherscan.io/tx/0x1e4b5acb75a8921e03fc555edf77053063e7ad29900e73f5eb232e09a8448144) |
| stealth withdrawal, scheme 1: 0.0005 ETH from the pool to one-time 0x022289a393A86E42ef1f42e64e28E50FF4684f1b, announced in the same transaction | 1,156,021 | [0xcc34a74c...9eb152](https://sepolia.etherscan.io/tx/0xcc34a74c3f4123cefd23b90a25edda88e66d0820c4311c97b7017b71479eb152) |
| stealth withdrawal, ERC-8441 scheme 3: 0.0005 ETH to one-time 0xa9A43aDC9bBC61B8eCE4A03B5DcccD4b3E7D4FA0 (ephemeral key 1121 B) | 1,186,564 | [0xd137b579...3e2104](https://sepolia.etherscan.io/tx/0xd137b5793f7d93492ca1c970257d7531fe1df5e4152ef67ba49280bf893e2104) |
| scheme 1: stealth-receive.js sweepEthTx sent 0.000479069602126818 ETH from the one-time address to a fresh address 0x964d65dE5FCDBEC19Fd9ab198f27C63031fD8f34 (gas 207391) | 204,600 | [0x78106365...3847ca](https://sepolia.etherscan.io/tx/0x7810636500d1867ad8cf167b9d3b3a49821b9ee742cd2bd2e55559e5143847ca) |
| scheme 3: spent from the one-time address with the recovered key, 0.00049977468375542 ETH to a fresh address 0x03458F3EDcA2FC01A1b8BDCB9422e23e3f385050 | 204,600 | [0xd7721125...580bd3](https://sepolia.etherscan.io/tx/0xd7721125b5f98128ac2c4815b64eb00f5ff6b24844cbaab7fcc0803fcd580bd3) |

Run file: runs/eth-pool-pq-sepolia-2026-12-04T20-51-13-844Z.json
