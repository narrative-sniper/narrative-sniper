import {
  Connection,
  Keypair,
  VersionedTransaction,
} from "@solana/web3.js";

export interface NarrativeSniperConfig {
  apiKey: string;
  wallet: Keypair;
  rpcUrl?: string;
  apiBaseUrl?: string;
}

export interface SnipeOptions {
  tweetUrl: string;
  aiModel?: string;
  imageModel?: string;
  provider?: string;
  mayhemMode?: boolean;
  maxTokens?: number;
}

export interface AnalyzeOptions {
  tweetUrl: string;
  aiModel?: string;
  maxTokens?: number;
}

export interface TokenResult {
  name: string;
  symbol: string;
  description: string;
  imageUrl: string;
  metadataUri: string;
  unsignedTx: string;
  mintPublicKey: string;
  mintSecretKey: string;
}

export interface SnipeResult {
  tokens: TokenResult[];
  message?: string;
}

export interface TokenNarrative {
  name: string;
  symbol: string;
  description: string;
  reasoning: string;
}

export interface AnalyzeResult {
  tweet: Record<string, unknown>;
  narratives: TokenNarrative[];
  unique: TokenNarrative[];
}

export class NarrativeSniper {
  private apiKey: string;
  private wallet: Keypair;
  private connection: Connection;
  private apiBaseUrl: string;

  constructor(config: NarrativeSniperConfig) {
    this.apiKey = config.apiKey;
    this.wallet = config.wallet;
    this.connection = new Connection(
      config.rpcUrl ?? "https://api.mainnet-beta.solana.com",
    );
    this.apiBaseUrl = config.apiBaseUrl ?? "https://api.narrative-sniper.com";
  }

  async snipe(options: SnipeOptions): Promise<SnipeResult> {
    const body = {
      tweetUrl: options.tweetUrl,
      walletAddress: this.wallet.publicKey.toBase58(),
      aiModel: options.aiModel ?? "gpt-5.4",
      imageModel: options.imageModel ?? "z-image-turbo",
      provider: options.provider ?? "pumpfun",
      mayhemMode: options.mayhemMode ?? false,
      maxTokens: options.maxTokens ?? 3,
    };

    const result = await this.request<SnipeResult>("/v1/pipeline/snipe", body);
    return result;
  }

  async snipeAndSign(options: SnipeOptions): Promise<string[]> {
    const result = await this.snipe(options);

    const signatures: string[] = [];
    for (const token of result.tokens) {
      const mintKeypair = Keypair.fromSecretKey(
        Buffer.from(token.mintSecretKey, "base64"),
      );
      const sig = await this.signAndSend(token.unsignedTx, [mintKeypair]);
      signatures.push(sig);
    }

    return signatures;
  }

  async analyze(options: AnalyzeOptions): Promise<AnalyzeResult> {
    const body = {
      tweetUrl: options.tweetUrl,
      aiModel: options.aiModel ?? "gpt-5.4",
      maxTokens: options.maxTokens ?? 3,
    };

    return this.request<AnalyzeResult>("/v1/pipeline/analyze", body);
  }

  async signAndSend(unsignedTxBase64: string, extraSigners: Keypair[] = []): Promise<string> {
    const txBytes = Buffer.from(unsignedTxBase64, "base64");
    const tx = VersionedTransaction.deserialize(txBytes);

    tx.sign([this.wallet, ...extraSigners]);

    const signature = await this.connection.sendRawTransaction(tx.serialize(), {
      skipPreflight: false,
      maxRetries: 3,
    });

    await this.connection.confirmTransaction(signature, "confirmed");

    return signature;
  }

  private async request<T>(path: string, body: unknown): Promise<T> {
    const url = `${this.apiBaseUrl}${path}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Unknown error" }));
      throw new Error(
        `API request failed (${response.status}): ${(error as Record<string, string>).error ?? response.statusText}`,
      );
    }

    return response.json() as Promise<T>;
  }
}
