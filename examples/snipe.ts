// Full pipeline: tweet → analysis → image → IPFS → unsigned tx → sign locally → broadcast.
// Run: ts-node examples/snipe.ts <tweet-url>
//
// Requires env:
//   NARRATIVE_SNIPER_API_KEY
//   SOLANA_PRIVATE_KEY    path to JSON keypair file or base64 secret
//   SOLANA_RPC_URL        (optional)
//   NARRATIVE_SNIPER_API_URL (optional)

import { NarrativeSniper } from "@narrative-sniper/sdk";
import { Keypair } from "@solana/web3.js";
import fs from "node:fs";

async function main() {
  const tweetUrl = process.argv[2];
  if (!tweetUrl) {
    console.error("Usage: ts-node examples/snipe.ts <tweet-url>");
    process.exit(1);
  }

  const sniper = new NarrativeSniper({
    apiKey: requireEnv("NARRATIVE_SNIPER_API_KEY"),
    wallet: loadWallet(requireEnv("SOLANA_PRIVATE_KEY")),
    rpcUrl: process.env.SOLANA_RPC_URL,
    apiBaseUrl: process.env.NARRATIVE_SNIPER_API_URL,
  });

  console.log(`Sniping: ${tweetUrl}`);

  const signatures = await sniper.snipeAndSign({
    tweetUrl,
    aiModel: "gpt-5.4",
    imageModel: "z-image-turbo",
    provider: "pumpfun",
    maxTokens: 1,
  });

  console.log("\nDeployed:");
  for (const sig of signatures) {
    console.log(`  https://solscan.io/tx/${sig}`);
  }
}

function loadWallet(keyOrPath: string): Keypair {
  if (fs.existsSync(keyOrPath)) {
    const raw = JSON.parse(fs.readFileSync(keyOrPath, "utf-8")) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(raw));
  }
  return Keypair.fromSecretKey(Buffer.from(keyOrPath, "base64"));
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
