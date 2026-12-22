// Run once: node scripts/gen-signing-key.mjs
// Put BILLING_SIGNING_PRIVATE_KEY_PEM on the server (secret). Put the public key in the extension build.
import { generateKeyPairSync } from "node:crypto";

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString().trim().replace(/\n/g, "\\n");
const spki = publicKey.export({ type: "spki", format: "der" }).toString("base64");
console.log(`BILLING_SIGNING_PRIVATE_KEY_PEM="${pem}"`);
console.log(`VITE_AGUARD_BILLING_PUBLIC_KEY=${spki}`);
