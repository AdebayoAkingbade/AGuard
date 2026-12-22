import { createHmac, timingSafeEqual } from "node:crypto";

export interface PaystackInitResult {
  authorizationUrl: string;
  reference: string;
}

export interface PaystackVerifyResult {
  status: string;
  amountKobo: number;
  currency: string;
  reference: string;
  lockId?: string;
}

export interface PaystackGateway {
  initialize(input: {
    email: string;
    amountKobo: number;
    currency: string;
    reference: string;
    callbackUrl: string;
    lockId: string;
  }): Promise<PaystackInitResult>;
  verify(reference: string): Promise<PaystackVerifyResult>;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export class HttpPaystackGateway implements PaystackGateway {
  constructor(
    private readonly secretKey: string,
    private readonly baseUrl = "https://api.paystack.co",
    private readonly fetcher: FetchLike = fetch,
  ) {}

  async initialize(input: Parameters<PaystackGateway["initialize"]>[0]): Promise<PaystackInitResult> {
    const response = await this.fetcher(`${this.baseUrl}/transaction/initialize`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        email: input.email,
        amount: input.amountKobo,
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: { lockId: input.lockId },
      }),
    });
    const json = (await response.json()) as { status?: boolean; data?: { authorization_url?: string; reference?: string } };
    if (!response.ok || !json.status || !json.data?.authorization_url) {
      throw new Error("Paystack could not start the payment.");
    }
    return { authorizationUrl: json.data.authorization_url, reference: json.data.reference ?? input.reference };
  }

  async verify(reference: string): Promise<PaystackVerifyResult> {
    const response = await this.fetcher(`${this.baseUrl}/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: this.headers(),
    });
    const json = (await response.json()) as {
      status?: boolean;
      data?: { status?: string; amount?: number; currency?: string; reference?: string; metadata?: { lockId?: string } | null };
    };
    if (!response.ok || !json.status || !json.data) {
      throw new Error("Paystack could not verify the payment.");
    }
    const lockId = json.data.metadata?.lockId;
    return {
      status: json.data.status ?? "unknown",
      amountKobo: json.data.amount ?? 0,
      currency: (json.data.currency ?? "").toUpperCase(),
      reference: json.data.reference ?? reference,
      ...(lockId ? { lockId } : {}),
    };
  }

  private headers(): Record<string, string> {
    return { Authorization: `Bearer ${this.secretKey}`, "Content-Type": "application/json" };
  }
}

/** Paystack signs the raw request body with HMAC-SHA512 using the secret key. */
export function isValidPaystackSignature(rawBody: string, signature: string | undefined, secretKey: string): boolean {
  if (!signature) return false;
  const expected = createHmac("sha512", secretKey).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
