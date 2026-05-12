# examples

Runnable samples for `@narrative-sniper/sdk`.

## Setup

```bash
# from repo root
npm install
npm run build

# install ts-node to run the examples
npm i -g ts-node

# env
export NARRATIVE_SNIPER_API_KEY=ns_...
export SOLANA_PRIVATE_KEY=~/keypair.json
export SOLANA_RPC_URL=https://...                  # optional
export NARRATIVE_SNIPER_API_URL=https://...        # optional
```

## Files

- [analyze.ts](analyze.ts) — generate token narratives without deploying. Safe to run, no SOL spent.
- [snipe.ts](snipe.ts) — full pipeline, signs and broadcasts. **Costs SOL.**

## Run

```bash
ts-node examples/analyze.ts "https://x.com/elonmusk/status/12345"
ts-node examples/snipe.ts   "https://x.com/elonmusk/status/12345"
```
