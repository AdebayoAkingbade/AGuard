import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { loadConfig } from "./config.js";
import { HttpPaystackGateway } from "./paystack.js";
import { createBillingServer } from "./server.js";
import { BillingService } from "./service.js";
import { SqliteStore } from "./store.js";

const config = loadConfig(process.env);
mkdirSync(dirname(config.dbPath), { recursive: true });
const service = new BillingService({
  config,
  store: new SqliteStore(config.dbPath),
  paystack: new HttpPaystackGateway(config.paystackSecretKey, config.paystackBaseUrl),
});
createBillingServer(service, config).listen(config.port, () => {
  console.log(`AGuard billing listening on :${config.port}`);
});
