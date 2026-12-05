// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// TAC stand-in for Sepolia: an 18 decimal ERC-20 with ERC-2612 permit. Only the deployer mints. Not TAC, worth nothing.
contract TacStandIn {
    string public constant name = "TAC stand-in (Sepolia test, worthless)";
    string public constant symbol = "tTAC";
    string public constant version = "1";
    uint8 public constant decimals = 18;
    address public immutable minter;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => uint256) public nonces;
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor() { minter = msg.sender; }

    function mint(address to, uint256 v) external {
        require(msg.sender == minter, "minter");
        balanceOf[to] += v;
        emit Transfer(address(0), to, v);
    }
    function transfer(address to, uint256 v) external returns (bool) {
        balanceOf[msg.sender] -= v; balanceOf[to] += v; emit Transfer(msg.sender, to, v); return true;
    }
    function transferFrom(address f, address to, uint256 v) external returns (bool) {
        allowance[f][msg.sender] -= v; balanceOf[f] -= v; balanceOf[to] += v; emit Transfer(f, to, v); return true;
    }
    function approve(address s, uint256 v) external returns (bool) { allowance[msg.sender][s] = v; emit Approval(msg.sender, s, v); return true; }
    function DOMAIN_SEPARATOR() public view returns (bytes32) {
        return keccak256(abi.encode(keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"), keccak256(bytes(name)), keccak256(bytes(version)), block.chainid, address(this)));
    }
    function permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s) external {
        require(block.timestamp <= deadline, "expired");
        bytes32 st = keccak256(abi.encode(keccak256("Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)"), owner, spender, value, nonces[owner]++, deadline));
        address got = ecrecover(keccak256(abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR(), st)), v, r, s);
        require(got != address(0) && got == owner, "bad permit");
        allowance[owner][spender] = value;
        emit Approval(owner, spender, value);
    }
}

/// The exit side of Tacit's TacitBlocks (contracts/src/TacitBlocks.sol), for a Sepolia demo. What is the same as TacitBlocks:
///   UNIT = 1e10; a landed exit credits owed[to] += out * UNIT; withdraw(to) may be sent by anyone, refuses this contract and the token,
///   pays owed[to] and emits Withdrawn(to, amount).
/// What stands in: `land` is the leader crediting exits directly (TacitBlocks.land checks an SP1 proof of the block, which a demo cannot make),
/// and `sweepWithPermit` keeps only its shape: the owner's ERC-2612 permit pulls amount * UNIT + fee, the sender of the call takes `fee`,
/// and the rest is recorded as a deposit for the commitment `back` (TacitBlocks creates a per-deposit inbox as the permit's spender and the
/// deposit is taken into the chain by a later proven block).
contract MockTacitBlocks {
    uint256 public constant UNIT = 1e10;
    address public immutable TAC;
    address public immutable leader;
    mapping(address => uint256) public owed;
    mapping(bytes32 => uint256) public deposits;
    event Landed(uint256 indexed height, uint256 exits);
    event Withdrawn(address indexed to, uint256 amount);
    event Deposited(uint256 amount, bytes32 indexed back, address indexed from);
    uint256 public height;

    constructor(address tac) { TAC = tac; leader = msg.sender; }

    function land(address[] calldata tos, uint256[] calldata outs) external {
        require(msg.sender == leader, "leader");
        require(tos.length == outs.length, "len");
        for (uint256 i; i < tos.length; ++i) {
            require(tos[i] != address(0), "zero");
            owed[tos[i]] += outs[i] * UNIT;
        }
        emit Landed(++height, tos.length);
    }

    function withdraw(address to) external {
        require(to != address(this) && to != TAC, "bad address");
        uint256 amount = owed[to];
        owed[to] = 0;
        require(TacStandIn(TAC).transfer(to, amount));
        emit Withdrawn(to, amount);
    }

    function sweepWithPermit(uint256 amount, bytes32 back, address owner, uint256 fee, uint256 deadline, uint8 v, bytes32 r, bytes32 s) external {
        uint256 pull = amount * UNIT + fee;
        TacStandIn(TAC).permit(owner, address(this), pull, deadline, v, r, s);
        require(TacStandIn(TAC).transferFrom(owner, address(this), pull));
        deposits[back] += amount;
        if (fee != 0) require(TacStandIn(TAC).transfer(msg.sender, fee));
        emit Deposited(amount, back, owner);
    }
}
