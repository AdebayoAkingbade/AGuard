import { crx } from "@crxjs/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import manifest from "./src/manifest";

export default defineConfig(({ command, mode }) => {
  if (command === "build" && mode === "production") {
    const env = loadEnv(mode, process.cwd(), "VITE_");
    const apiUrl = env.VITE_AGUARD_API_BASE_URL ?? "";
    if (!/^https:\/\//.test(apiUrl) || /localhost|127\.0\.0\.1/.test(apiUrl)) {
      throw new Error(
        "Production builds require VITE_AGUARD_API_BASE_URL to be a public https:// URL (got: " +
          (apiUrl || "unset") +
          "). Refusing to ship an extension pointed at localhost.",
      );
    }
  }
  return { plugins: [react(), crx({ manifest })] };
});
