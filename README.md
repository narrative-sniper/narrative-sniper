<div align="center">

# narrative-sniper

**Turn a tweet into a Solana token in ~8 seconds. Built for AI agents. Keys stay client-side.**

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![npm sdk](https://img.shields.io/npm/v/@narrative-sniper/sdk?label=sdk)](https://www.npmjs.com/package/@narrative-sniper/sdk)
[![npm cli](https://img.shields.io/npm/v/@narrative-sniper/cli?label=cli)](https://www.npmjs.com/package/@narrative-sniper/cli)
[![Site](https://img.shields.io/badge/site-narrative--sniper.vercel.app-black)](https://narrative-sniper.vercel.app)

</div>

---

This repo holds the **open-source client surfaces** for the narrative-sniper service:

- 🧠 **[SKILL.md](SKILL.md)** — drop-in skill for 40+ AI agents (Claude Code, Cursor, Cline, Copilot, …) via `npx skills add`
- 📦 **[@narrative-sniper/sdk](packages/sdk)** — TypeScript SDK; private keys never leave your process
- 🛠 **[@narrative-sniper/cli](packages/cli)** — `narrative-sniper snipe <tweet-url>`
- 📚 **[examples/](examples)** — runnable code samples

The backend API service is not open source today. The roadmap includes a self-hostable server (Apache-2.0, separate repo) in a later phase.

## How it works

```
tweet URL  →  X API fetch  →  AI narrative (Claude/GPT)  →  DexScreener dedup
           →  logo (Replicate)  →  IPFS pin (Pinata)
           →  unsigned VersionedTransaction (Pump.fun / Meteora DBC)
           →  ★ you sign locally ★  →  Solana mainnet
```

Server **builds** the transaction. You **sign and broadcast** it. The service never sees your private key — same trust boundary as Jupiter or Hyperdrive aggregators.

## Quick start

### 1. Get an API key

The hosted endpoint is in private beta. Request access at [narrative-sniper.vercel.app](https://narrative-sniper.vercel.app).

### 2a. Use the Skill (agents)

```bash
npx skills add narrative-sniper/narrative-sniper
```

Then ask your agent: *"Snipe this tweet: https://x.com/elonmusk/status/12345"*

See **[SKILL.md](SKILL.md)** for the full agent contract.

### 2b. Use the SDK (Node / TypeScript)

```bash
npm i @narrative-sniper/sdk @solana/web3.js
```

```ts
import { NarrativeSniper } from "@narrative-sniper/sdk";
import { Keypair } from "@solana/web3.js";

const sniper = new NarrativeSniper({
  apiKey: process.env.NARRATIVE_SNIPER_API_KEY!,
  wallet: Keypair.fromSecretKey(/* secret bytes */),
  rpcUrl: process.env.SOLANA_RPC_URL,            // optional
  apiBaseUrl: process.env.NARRATIVE_SNIPER_API_URL, // optional override
});

const signatures = await sniper.snipeAndSign({
  tweetUrl: "https://x.com/elonmusk/status/12345",
});
console.log(signatures); // tx signatures on Solana
```

See [examples/](examples) for more.

### 2c. Use the CLI

```bash
npm i -g @narrative-sniper/cli

export NARRATIVE_SNIPER_API_KEY=ns_...
export SOLANA_PRIVATE_KEY=~/keypair.json    # or base64 secret
export SOLANA_RPC_URL=https://...           # optional

narrative-sniper analyze "https://x.com/elonmusk/status/12345"
narrative-sniper snipe   "https://x.com/elonmusk/status/12345" --sign
```

## Configuration

| Env var | Purpose | Required |
|---|---|---|
| `NARRATIVE_SNIPER_API_KEY` | API key (`ns_...`) | yes |
| `SOLANA_PRIVATE_KEY` | Path to JSON keypair **or** base64 secret. Local-only. | yes (CLI) |
| `SOLANA_RPC_URL` | RPC endpoint. Default: `https://api.mainnet-beta.solana.com` | no |
| `NARRATIVE_SNIPER_API_URL` | API base URL override (self-hosted / staging) | no |

## Model choices

| AI model | Cost (in/out per 1M tok) | Speed | When to pick |
|---|---|---|---|
| `gpt-5.4` (default) | $2.50 / $15 | medium | Balanced |
| `gpt-5.4-mini` | $0.75 / $4.50 | fast | Bulk, cheap |
| `claude-opus` | $5 / $25 | slow | Best quality |

| Image model | Cost / image | Speed |
|---|---|---|
| `z-image-turbo` (default) | $0.003 | ~1–2 s |
| `seedream-5-lite` | $0.035 | ~37 s |
| `nano-banana-pro` | $0.15 | ~110 s |

## Status

| Surface | Status |
|---|---|
| SDK | ✅ public beta |
| CLI | ✅ public beta |
| Skill (`SKILL.md`) | ✅ public beta |
| MCP server | 🚧 in design |
| OpenClaw plugin | 🚧 in design |
| Watchdog (Filtered Stream auto-launch) | 🗓 Phase 2 |
| Meteora DBC provider | 🗓 Phase 2 |
| Self-hostable server | 🗓 Phase 3 |

## Repository layout

```
narrative-sniper/
├── SKILL.md            agent contract
├── LICENSE             Apache-2.0
├── packages/
│   ├── sdk/            @narrative-sniper/sdk
│   └── cli/            @narrative-sniper/cli
└── examples/           runnable samples
```

## Contributing

Issues and PRs welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Apache License 2.0. See [LICENSE](LICENSE).
