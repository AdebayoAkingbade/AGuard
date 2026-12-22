export interface BillingConfig {
  port: number;
  paystackSecretKey: string;
  paystackBaseUrl: string;
  /** Where Paystack sends the customer after paying. */
  callbackUrl: string;
  signingPrivateKeyPem: string;
  dbPath: string;
  allowedOrigins: string[];
  fee: { minKobo: number; perDayKobo: number; maxKobo: number; currency: string };
}

export function loadConfig(env: Record<string, string | undefined>): BillingConfig {
  const required = ["PAYSTACK_SECRET_KEY", "BILLING_CALLBACK_URL", "BILLING_SIGNING_PRIVATE_KEY_PEM"] as const;
  const missing = required.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  const secret = env.PAYSTACK_SECRET_KEY ?? "";
  if (!/^sk_(live|test)_/.test(secret)) {
    throw new Error("PAYSTACK_SECRET_KEY must start with sk_live_ or sk_test_.");
  }
  const callbackUrl = env.BILLING_CALLBACK_URL ?? "";
  if (!callbackUrl.startsWith("https://")) {
    throw new Error("BILLING_CALLBACK_URL must be an https:// URL.");
  }
  return {
    port: Number(env.PORT ?? 8787),
    paystackSecretKey: secret,
    paystackBaseUrl: env.PAYSTACK_BASE_URL ?? "https://api.paystack.co",
    callbackUrl,
    signingPrivateKeyPem: (env.BILLING_SIGNING_PRIVATE_KEY_PEM ?? "").replace(/\\n/g, "\n"),
    dbPath: env.BILLING_DB_PATH ?? "./data/billing.sqlite",
    allowedOrigins: (env.BILLING_ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
    fee: {
      minKobo: Number(env.RELEASE_FEE_MIN_KOBO ?? 200_000),
      perDayKobo: Number(env.RELEASE_FEE_PER_DAY_KOBO ?? 10_000),
      maxKobo: Number(env.RELEASE_FEE_MAX_KOBO ?? 5_000_000),
      currency: "NGN",
    },
  };
}
