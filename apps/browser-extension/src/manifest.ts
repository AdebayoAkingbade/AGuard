import type { ManifestV3Export } from "@crxjs/vite-plugin";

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
  host_permissions: ["http://localhost:8080/*"],
  options_page: "src/options/options.html",
  permissions: ["alarms", "storage"],
};

export default manifest;
