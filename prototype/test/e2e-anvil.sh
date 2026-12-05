#!/usr/bin/env bash
# Runs both demos on a fresh local anvil fork of Sepolia, twice, each from a clean fork (no keys, no state carried over).
set -euo pipefail
cd "$(dirname "$0")/.."
FORK=${FORK_URL:-https://sepolia.gateway.tenderly.co}
PORT=${PORT:-8622}
for round in 1 2; do
  anvil --port "$PORT" --fork-url "$FORK" --chain-id 11155111 --silent & A=$!
  trap 'kill $A 2>/dev/null || true' EXIT
  for i in $(seq 1 60); do curl -s -X POST -H 'content-type: application/json' "http://127.0.0.1:$PORT" -d '{"jsonrpc":"2.0","id":1,"method":"eth_chainId"}' >/dev/null && break; sleep 0.5; done
  echo "== round $round: chain exit"; RPC=http://127.0.0.1:$PORT node demo-chain-exit.mjs | tail -2
  echo "== round $round: ETH pool, scheme 1 and 3"; PQ=1 RPC=http://127.0.0.1:$PORT node demo-eth-pool.mjs | tail -2
  kill $A; wait $A 2>/dev/null || true
done
echo "E2E (anvil fork) OK"
