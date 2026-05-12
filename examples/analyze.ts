// Generate token narratives from a tweet — no deploy, no signing.
// Run: ts-node examples/analyze.ts <tweet-url>

import { NarrativeSniper } from "@narrative-sniper/sdk";
import { Keypair } from "@solana/web3.js";

async function main() {
  const tweetUrl = process.argv[2];
  if (!tweetUrl) {
    console.error("Usage: ts-node examples/analyze.ts <tweet-url>");
    process.exit(1);
  }

  const sniper = new NarrativeSniper({
    apiKey: requireEnv("NARRATIVE_SNIPER_API_KEY"),
    wallet: Keypair.generate(), // analyze doesn't sign — any wallet works
    apiBaseUrl: process.env.NARRATIVE_SNIPER_API_URL,
  });

  const result = await sniper.analyze({ tweetUrl, maxTokens: 3 });

  console.log(`\n${result.narratives.length} narratives, ${result.unique.length} unique:\n`);
  for (const n of result.unique) {
    console.log(`  ${n.name} ($${n.symbol})`);
    console.log(`  → ${n.description}`);
    console.log(`  why: ${n.reasoning}\n`);
  }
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
