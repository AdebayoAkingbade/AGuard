import type { ManifestV3Export } from "@crxjs/vite-plugin";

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
  ],
  host_permissions: [hostPermissionFor(process.env.VITE_AGUARD_API_BASE_URL)],
  options_page: "src/options/options.html",
  permissions: ["alarms", "storage"],
};

export default manifest;

function hostPermissionFor(apiBaseUrl: string | undefined): string {
  try {
    return `${new URL(apiBaseUrl ?? DEFAULT_API_BASE_URL).origin}/*`;
  } catch {
    return `${new URL(DEFAULT_API_BASE_URL).origin}/*`;
  }
}
