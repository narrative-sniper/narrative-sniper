---
name: narrative-sniper
description: Turn a tweet (or any narrative URL) into a deployed Solana token in seconds. Use this skill when the user wants to mint, launch, or "snipe" a memecoin from a tweet, news story, or cultural moment. Generates 1–5 token interpretations (name, ticker, description, logo), checks DexScreener for duplicates, builds an unsigned Solana transaction, and lets the user (or you, with their wallet) sign and broadcast it. Supports Pump.fun and Meteora DBC.
---

# narrative-sniper

You are operating the narrative-sniper skill: an end-to-end pipeline that turns a tweet URL into a tradeable Solana token. Private keys never leave the local environment — the remote API only builds unsigned transactions, signing happens locally with the user's wallet.

## When to use this skill

Use it when the user asks anything resembling:

- "Launch a token from this tweet: <url>"
- "Mint a memecoin based on what Elon just posted"
- "Snipe this narrative" / "drop a coin for this"
- "Analyze this tweet for token ideas" (no deploy — analysis only)

Do **not** use it for:

- General Solana token transfers, swaps, or balance lookups (use a Solana wallet or `@solana/web3.js` directly).
- Trading existing tokens (this skill only **creates** tokens).
- Anything that doesn't start from a narrative source (tweet, headline, post URL).

## Setup

The skill needs three environment variables before it can run:

| Variable | Purpose | Required |
|---|---|---|
| `NARRATIVE_SNIPER_API_KEY` | API key from narrative-sniper service (format `ns_...`). The hosted endpoint is in beta — for self-hosted setups, also set `NARRATIVE_SNIPER_API_URL`. | yes |
| `SOLANA_PRIVATE_KEY` | Path to a JSON keypair file **or** a base64-encoded secret key. Used only locally for signing. | yes |
| `SOLANA_RPC_URL` | RPC endpoint (default: `https://api.mainnet-beta.solana.com`). Use Helius/Triton/etc. for production. | optional |
| `NARRATIVE_SNIPER_API_URL` | Override API base URL (default: `https://api.narrative-sniper.com`). Set this when self-hosting or pointing at a staging endpoint. | optional |

If any required env var is missing, stop and ask the user to set it. Do **not** invent values.

## How to invoke

### Option A — CLI (preferred when running from a shell)

```bash
# Just analyze the narrative, no deploy
narrative-sniper analyze "https://x.com/elonmusk/status/12345"

# Full pipeline: build unsigned tx + return token details
narrative-sniper snipe "https://x.com/elonmusk/status/12345"

# Full pipeline + auto-sign + broadcast to Solana
narrative-sniper snipe "https://x.com/elonmusk/status/12345" --sign
```

Useful flags:

- `--ai-model <id>` — `claude-opus`, `gpt-5.4` (default), `gpt-5.4-mini`
- `--image-model <id>` — `z-image-turbo` (default, fast/cheap), `seedream-5-lite`, `nano-banana-pro`
- `--provider <id>` — `pumpfun` (default) or `meteora`
- `--max-tokens <n>` — number of interpretations to generate, 1–5 (default 3)
- `--mayhem` — enable Pump.fun Mayhem Mode (randomized bonding curve)

### Option B — SDK (preferred when calling from TypeScript/Node code)

```ts
import { NarrativeSniper } from "@narrative-sniper/sdk";
import { Keypair } from "@solana/web3.js";

const wallet = Keypair.fromSecretKey(/* user's secret key bytes */);

const sniper = new NarrativeSniper({
  apiKey: process.env.NARRATIVE_SNIPER_API_KEY!,
  wallet,
  rpcUrl: process.env.SOLANA_RPC_URL,
  apiBaseUrl: process.env.NARRATIVE_SNIPER_API_URL, // optional
});

// Returns unsigned transactions — caller signs and broadcasts.
const { tokens } = await sniper.snipe({
  tweetUrl: "https://x.com/elonmusk/status/12345",
  aiModel: "gpt-5.4",
  imageModel: "z-image-turbo",
  provider: "pumpfun",
  maxTokens: 3,
});

// Or: build, sign, and broadcast in one call.
const signatures = await sniper.snipeAndSign({
  tweetUrl: "https://x.com/elonmusk/status/12345",
});
// signatures: string[] of transaction signatures
```

The SDK also exposes `analyze()` (no deploy) and `signAndSend()` (low-level signing helper).

## Pipeline stages (what happens under the hood)

The remote API runs this pipeline. You don't need to orchestrate it — one call gets you everything.

1. **Fetch** — X API v2 lookup (text, author, metrics, media)
2. **Analyze** — Claude / GPT-5.4 generates 1–5 token narratives (name, ticker, description)
3. **Dedup** — DexScreener check; existing tokens are filtered out
4. **Image** — Replicate generates a logo per token (`z-image-turbo` by default)
5. **Pin** — Image + metadata JSON pinned to IPFS via Pinata
6. **Build** — Unsigned `VersionedTransaction` constructed for Pump.fun (or Meteora DBC)
7. **Sign & submit** — Done locally by the SDK/CLI with the user's keypair

End-to-end target latency: ~8 seconds for `z-image-turbo`; slower image models add 30–110 seconds.

## Decision rules for you (the agent)

- **Default to `analyze` first** when the user is exploring. Don't deploy until they confirm a name/ticker. Show the generated narratives and ask which to launch.
- **Always confirm before `--sign`** or before calling `snipeAndSign()`. Deploying a token costs SOL (gas + Pump.fun rent ~0.02 SOL) and is irreversible. Show the user the token list first.
- **Default `aiModel`**: `gpt-5.4` (balanced cost/speed). Use `claude-opus` only if the user explicitly wants premium quality or the tweet is unusually nuanced.
- **Default `imageModel`**: `z-image-turbo` (~$0.003, ~1–2 s). Only switch to `nano-banana-pro` (~$0.15) if the user asks for best quality.
- **Default `provider`**: `pumpfun`. Switch to `meteora` only if the user wants USDC/JUP as quote, anti-snipe protection, or a custom curve.
- **Max tokens**: 1 if the user named a specific angle; 3 (default) for exploration; 5 only on explicit request.
- **Don't retry on dedup-empty results.** If the API returns `tokens: []` with a "duplicates" message, stop and tell the user — re-running won't help, the names already exist on-chain.

## Errors and what to do

| Error pattern | What it means | What to do |
|---|---|---|
| `API request failed (401)` | API key missing/invalid | Ask user to set `NARRATIVE_SNIPER_API_KEY` |
| `API request failed (429)` | Rate-limited | Wait and retry, or reduce `maxTokens` |
| `API request failed (500)` and "Tweet not found" | Tweet was deleted or is from a protected account | Ask user for a different tweet URL |
| `Insufficient SOL balance` | Wallet too low to deploy | Tell user the wallet address and required ~0.02 SOL |
| Network timeout | RPC or API down | Retry once; if still failing, surface the error |

Never swallow errors silently. If a deploy fails after signing, surface the signature so the user can inspect on Solscan.

## What this skill does NOT do

- It does **not** buy or sell existing tokens (use Jupiter or Raydium SDKs).
- It does **not** monitor accounts in real time — that's "Watchdog", a Phase-2 feature not in the public SDK yet.
- It does **not** transfer the user's funds anywhere except as gas/rent for the token launch they explicitly authorize.
- It does **not** export, log, or transmit the user's private key — signing is always local.

## Reference

- Repository: https://github.com/narrative-sniper/narrative-sniper
- Site: https://narrative-sniper.vercel.app
- npm: [`@narrative-sniper/sdk`](https://www.npmjs.com/package/@narrative-sniper/sdk), [`@narrative-sniper/cli`](https://www.npmjs.com/package/@narrative-sniper/cli)
- License: Apache-2.0
