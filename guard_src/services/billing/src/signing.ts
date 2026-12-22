import { createPrivateKey, createPublicKey, createSign, createVerify, generateKeyPairSync } from "node:crypto";

export interface SigningKeyPair {
  privateKeyPem: string;
  publicKeySpkiBase64: string;
}

export function generateSigningKeyPair(): SigningKeyPair {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  return {
    privateKeyPem: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    publicKeySpkiBase64: publicKey.export({ type: "spki", format: "der" }).toString("base64"),
  };
}

export function publicKeyFromPrivatePem(privateKeyPem: string): string {
  return createPublicKey(createPrivateKey(privateKeyPem)).export({ type: "spki", format: "der" }).toString("base64");
}

const b64url = (buffer: Buffer): string => buffer.toString("base64url");

/** ES256 (raw r||s) so the browser can verify with WebCrypto: `${payload}.${signature}` base64url. */
export function signPayload(payload: object, privateKeyPem: string): string {
  const body = b64url(Buffer.from(JSON.stringify(payload)));
  const signer = createSign("SHA256");
  signer.update(body);
  const signature = signer.sign({ key: privateKeyPem, dsaEncoding: "ieee-p1363" });
  return `${body}.${b64url(signature)}`;
}

export function verifyPayload<T>(token: string, publicKeySpkiBase64: string): T | null {
  const [body, signature, extra] = token.split(".");
  if (!body || !signature || extra !== undefined) return null;
  try {
    const verifier = createVerify("SHA256");
    verifier.update(body);
    const key = createPublicKey({ key: Buffer.from(publicKeySpkiBase64, "base64"), format: "der", type: "spki" });
    const valid = verifier.verify({ key, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url"));
    return valid ? (JSON.parse(Buffer.from(body, "base64url").toString()) as T) : null;
  } catch {
    return null;
  }
}
