# Self-host remote transcription

From the repository root, install the dependencies with `npm ci`. Use Node.js 22 or newer, npm and Python 3.

The example Wrangler configuration uses Cloudflare Workers, Durable Objects, Containers, D1 and a private R2 bucket. Enable these services in your account and install Docker for the initial image deployment. The Node demo server serves the frontend and uses process-local state. Use the Worker for durable account history.

1. Authenticate with `npx wrangler login`. Create the database and bucket with `npx wrangler d1 create yt-guitar-tabs-library` and `npx wrangler r2 bucket create yt-guitar-tabs-library`.
2. Set the generated D1 database ID in [wrangler.jsonc](../wrangler.jsonc). Adjust resource names there if your account already uses them. Keep the R2 bucket private. The internal container origin in that file is routed by the Worker.
3. Generate two independent random secrets and pipe them directly to Wrangler.

   ```sh
   openssl rand -base64 32 | npx wrangler secret put SESSION_ENCRYPTION_KEY
   openssl rand -base64 32 | npx wrangler secret put RUNNER_SECRET
   ```

4. Run `npx wrangler d1 migrations apply yt-guitar-tabs-library --remote`, then `npm run build` and `npm run deploy:image`. Visit the deployment URL printed by Wrangler. Subsequent application changes can use `npm run deploy`. Rebuild the image when changing native or Python dependencies.
5. Try a preview through the deployed site. OpenRouter supplies a user-authorized spending key through PKCE. The origin must stay stable for users returning to their saved tabs. Account-backed scores, videos, exports and cost records persist through D1 and R2. If the provider omits an account identifier, the generated tab stays associated with that browser session.

The remote runner uses yt-dlp to fetch the source video. Download availability varies by region, video and hosting provider. Charges shown during consent are estimates. The final breakdown reports known provider charges and identifies missing receipts.
