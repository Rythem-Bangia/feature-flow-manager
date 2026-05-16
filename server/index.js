import { createApp } from "./app.js";
import { env } from "./env.js";

const app = createApp();

app.listen(env.port, () => {
  console.log(`flow-space backend listening on http://localhost:${env.port}`);
  console.log(`  storage driver: ${env.storageDriver}`);
});
