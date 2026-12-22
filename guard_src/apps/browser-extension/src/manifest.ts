import type { ManifestV3Export } from "@crxjs/vite-plugin";
import { BLOCK_PRESETS } from "@aguard/domain";

declare const process: {
  env: Record<string, string | undefined>;
};

const DEFAULT_API_BASE_URL = "http://localhost:8080";

const manifest: ManifestV3Export = {
  manifest_version: 3,
  name: "AGuard AI",
  version: "0.1.0",
  description: "Privacy-first local content filtering.",
  action: {
    default_icon: {
      "16": "icons/icon-16.png",
      "32": "icons/icon-32.png",
      "48": "icons/icon-48.png",
      "128": "icons/icon-128.png",
    },
    default_popup: "src/popup/popup.html",
    default_title: "AGuard AI",
  },
  background: {
    service_worker: "src/background/service-worker.ts",
    type: "module",
  },
  content_scripts: [
    {
      js: ["src/content/content-script.ts"],
      matches: ["https://*/*", "http://*/*"],
      run_at: "document_idle",
    },
    {
      js: ["src/content/chat-guard.ts"],
      matches: ["https://web.whatsapp.com/*"],
      run_at: "document_idle",
    },
  ],
  icons: {
    "16": "icons/icon-16.png",
    "32": "icons/icon-32.png",
    "48": "icons/icon-48.png",
    "128": "icons/icon-128.png",
  },
  host_permissions: [
    ...hostPermissionsFor([
      process.env.VITE_AGUARD_API_BASE_URL,
      process.env.VITE_AGUARD_AUTH_ISSUER,
      process.env.VITE_AGUARD_BILLING_URL,
    ]),
    // Needed so blocked sites can be redirected to the friendly "blocked" page.
    ...BLOCK_PRESETS.flatMap((preset) => preset.domains.map((domain) => `*://*.${domain}/*`)),
  ],
  web_accessible_resources: [{ resources: ["src/blocked/blocked.html"], matches: ["<all_urls>"] }],
  options_page: "src/options/options.html",
  permissions: ["alarms", "declarativeNetRequest", "identity", "storage"],
};

export default manifest;

function hostPermissionsFor(urls: readonly (string | undefined)[]): string[] {
  return Array.from(new Set(urls.map(hostPermissionFor)));
}

function hostPermissionFor(url: string | undefined): string {
  if (url === undefined) return `${new URL(DEFAULT_API_BASE_URL).origin}/*`;
  try {
    return `${new URL(url ?? DEFAULT_API_BASE_URL).origin}/*`;
  } catch {
    return `${new URL(DEFAULT_API_BASE_URL).origin}/*`;
  }
}
