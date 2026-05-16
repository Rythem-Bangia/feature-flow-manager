// Vercel serverless entrypoint.
//
// The `vercel.json` `rewrites` block sends every `/api/*` request to this
// single function. Express's `app(req, res)` signature matches the Node.js
// handler shape, so we hand the request straight to the Express app.
//
// The createApp() call runs once per warm container; subsequent invocations
// reuse the same instance and the cached libSQL client / blob client.
import { createApp } from "../server/app.js";

const app = createApp({ logger: false });

export const config = {
  // Vercel platform-level limits. On the Hobby plan the body cap is ~4.5 MB
  // and maxDuration is 10 s; the Pro plan allows the values below. Adjust
  // to your subscription tier.
  maxDuration: 30,
};

export default function handler(req, res) {
  return app(req, res);
}
