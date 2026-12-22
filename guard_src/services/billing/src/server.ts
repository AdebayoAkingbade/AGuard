import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { BillingConfig } from "./config.js";
import { BillingError, type BillingService } from "./service.js";
import { publicKeyFromPrivatePem } from "./signing.js";

const MAX_BODY_BYTES = 16 * 1024;
const CREATE_LIMIT_PER_HOUR = 20;

export function createBillingServer(service: BillingService, config: BillingConfig): Server {
  const publicKey = publicKeyFromPrivatePem(config.signingPrivateKeyPem);
  const createHits = new Map<string, { count: number; resetAt: number }>();

  return createServer((req, res) => {
    void handle(req, res).catch((error: unknown) => {
      if (error instanceof BillingError) {
        send(res, error.status, { error: error.code, message: error.message });
      } else {
        console.error("billing error", error instanceof Error ? error.message : error);
        send(res, 500, { error: "INTERNAL", message: "Something went wrong." });
      }
    });
  });

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    cors(req, res, config);
    if (req.method === "OPTIONS") {
      res.writeHead(204).end();
      return;
    }
    const url = new URL(req.url ?? "/", "http://localhost");
    const path = url.pathname;
    const method = req.method ?? "GET";

    if (method === "GET" && path === "/healthz") return send(res, 200, { ok: true });
    if (method === "GET" && path === "/v1/signing-key") return send(res, 200, { publicKeySpkiBase64: publicKey });

    if (method === "POST" && path === "/v1/webhooks/paystack") {
      const raw = await readBody(req);
      const ok = await service.handleWebhook(raw, header(req, "x-paystack-signature"));
      return send(res, ok ? 200 : 401, { ok });
    }

    if (method === "POST" && path === "/v1/locks") {
      rateLimit(createHits, req.socket.remoteAddress ?? "unknown");
      const body = JSON.parse((await readBody(req)) || "{}") as { endsAt?: string };
      if (typeof body.endsAt !== "string") throw new BillingError(400, "INVALID_LOCK", "endsAt is required.");
      return send(res, 201, service.createLock({ endsAt: body.endsAt }));
    }

    const match = /^\/v1\/locks\/([0-9a-f-]{36})\/(status|release-checkout)$/.exec(path);
    if (match) {
      const lockId = match[1] ?? "";
      const token = (header(req, "authorization") ?? "").replace(/^Bearer\s+/i, "");
      if (method === "GET" && match[2] === "status") {
        return send(res, 200, { signedStatus: await service.status(lockId, token) });
      }
      if (method === "POST" && match[2] === "release-checkout") {
        const body = JSON.parse((await readBody(req)) || "{}") as { email?: string };
        return send(res, 200, await service.startReleaseCheckout(lockId, token, body.email ?? ""));
      }
    }
    send(res, 404, { error: "NOT_FOUND", message: "Unknown route." });
  }
}

function rateLimit(hits: Map<string, { count: number; resetAt: number }>, key: string): void {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + 3_600_000 });
    return;
  }
  entry.count += 1;
  if (entry.count > CREATE_LIMIT_PER_HOUR) {
    throw new BillingError(429, "RATE_LIMITED", "Too many locks created. Try again later.");
  }
}

function header(req: IncomingMessage, name: string): string | undefined {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

function cors(req: IncomingMessage, res: ServerResponse, config: BillingConfig): void {
  const origin = header(req, "origin");
  if (origin && (origin.startsWith("chrome-extension://") || config.allowedOrigins.includes(origin))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "authorization, content-type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Vary", "Origin");
  }
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new BillingError(413, "TOO_LARGE", "Request body too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
