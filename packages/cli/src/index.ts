#!/usr/bin/env node

import { Command } from "commander";
import { Keypair } from "@solana/web3.js";
import { NarrativeSniper } from "@narrative-sniper/sdk";
import fs from "node:fs";

function loadWallet(): Keypair {
  const keyPath = process.env.SOLANA_PRIVATE_KEY;
  if (!keyPath) {
    console.error("Error: SOLANA_PRIVATE_KEY env var not set");
    console.error("Set it to a path to a JSON keypair file or a base64-encoded secret key");
    process.exit(1);
  }

  // Try as file path first
  if (fs.existsSync(keyPath)) {
    const raw = JSON.parse(fs.readFileSync(keyPath, "utf-8")) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(raw));
  }

  // Try as base64 secret key
  try {
    const decoded = Buffer.from(keyPath, "base64");
    return Keypair.fromSecretKey(decoded);
  } catch {
    console.error("Error: Could not parse SOLANA_PRIVATE_KEY. Provide a JSON keypair file path or base64-encoded secret key.");
    process.exit(1);
  }
}

function createClient(): NarrativeSniper {
  const apiKey = process.env.NARRATIVE_SNIPER_API_KEY;
  if (!apiKey) {
    console.error("Error: NARRATIVE_SNIPER_API_KEY env var not set");
    process.exit(1);
  }

  return new NarrativeSniper({
    apiKey,
    wallet: loadWallet(),
    rpcUrl: process.env.SOLANA_RPC_URL,
    apiBaseUrl: process.env.NARRATIVE_SNIPER_API_URL,
  });
}

const program = new Command();

program
  .name("narrative-sniper")
  .description("AI-powered token launchpad on Solana")
  .version("0.1.0");

program
  .command("snipe")
  .description("Full pipeline: tweet → analyze → generate → deploy")
  .argument("<tweet-url>", "Tweet URL to snipe")
  .option("--ai-model <model>", "AI model (claude-opus, gpt-5.4, gpt-5.4-mini)", "gpt-5.4")
  .option("--image-model <model>", "Image model (z-image-turbo, seedream-5-lite, nano-banana-pro)", "z-image-turbo")
  .option("--provider <provider>", "Launch provider (pumpfun, meteora)", "pumpfun")
  .option("--mayhem", "Enable Mayhem Mode (randomized bonding curve)", false)
  .option("--max-tokens <n>", "Max token interpretations (1-5)", "3")
  .option("--sign", "Auto-sign and submit transactions", false)
  .action(async (tweetUrl: string, opts: Record<string, string | boolean>) => {
    const client = createClient();

    console.log(`Sniping: ${tweetUrl}`);
    console.log(`AI: ${opts.aiModel} | Image: ${opts.imageModel} | Provider: ${opts.provider}`);

    if (opts.sign) {
      const signatures = await client.snipeAndSign({
        tweetUrl,
        aiModel: opts.aiModel as string,
        imageModel: opts.imageModel as string,
        provider: opts.provider as "pumpfun" | "meteora",
        mayhemMode: opts.mayhem as boolean,
        maxTokens: parseInt(opts.maxTokens as string, 10),
      });
      console.log("\nDeployed tokens:");
      for (const sig of signatures) {
        console.log(`  https://solscan.io/tx/${sig}`);
      }
    } else {
      const result = await client.snipe({
        tweetUrl,
        aiModel: opts.aiModel as string,
        imageModel: opts.imageModel as string,
        provider: opts.provider as "pumpfun" | "meteora",
        mayhemMode: opts.mayhem as boolean,
        maxTokens: parseInt(opts.maxTokens as string, 10),
      });
      console.log("\nGenerated tokens:");
      for (const token of result.tokens) {
        console.log(`  ${token.name} ($${token.symbol})`);
        console.log(`    ${token.description}`);
        console.log(`    Image: ${token.imageUrl}`);
        console.log(`    Unsigned TX: ${token.unsignedTx.slice(0, 40)}...`);
      }
    }
  });

program
  .command("analyze")
  .description("Analyze tweet narrative without deploying")
  .argument("<tweet-url>", "Tweet URL to analyze")
  .option("--ai-model <model>", "AI model", "gpt-5.4")
  .option("--max-tokens <n>", "Max interpretations (1-5)", "3")
  .action(async (tweetUrl: string, opts: Record<string, string>) => {
    const client = createClient();

    console.log(`Analyzing: ${tweetUrl}`);

    const result = await client.analyze({
      tweetUrl,
      aiModel: opts.aiModel,
      maxTokens: parseInt(opts.maxTokens, 10),
    });

    console.log(`\nTweet by @${(result.tweet as Record<string, string>).authorUsername}:`);
    console.log(`  ${(result.tweet as Record<string, string>).text}\n`);

    console.log(`Narratives (${result.narratives.length} total, ${result.unique.length} unique):`);
    for (const n of result.unique) {
      console.log(`  ${n.name} ($${n.symbol})`);
      console.log(`    ${n.description}`);
      console.log(`    Reasoning: ${n.reasoning}\n`);
    }
  });

program.parse();
