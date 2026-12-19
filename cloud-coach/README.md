# Cloudflare coach for the browser edition

Use a Workers **Free** account only. Cloudflare's [pricing page](https://developers.cloudflare.com/workers-ai/platform/pricing/) describes the shared 10,000-neuron daily allowance. Do not upgrade the account or add billing to work around limits. The Worker uses the [Granite 4.0 H Micro](https://developers.cloudflare.com/workers-ai/models/granite-4.0-h-micro/) binding, with no API key in the site.

The GitHub Pages version asks for consent per report. A preview shows the report excerpt, job text and recent conversation. The user's question is sent as typed. Basic filtering of email, URLs and phone numbers in the excerpt cannot guarantee anonymity. No PDF bytes are sent. This Worker does not log request bodies or store messages. Cloudflare handles inference. The local Django app is independent.

To validate from the repository root, run

    npm ci --prefix browser-app --ignore-scripts
    npm ci --prefix cloud-coach --ignore-scripts
    python browser-app/build.py
    node --test browser-app/check.mjs cloud-coach/check.mjs

In cloud-coach, use Wrangler login on the Free account, then run `npx wrangler deploy --dry-run` and `npx wrangler deploy`. Keep the Worker private to your own Cloudflare account for administration. Its public /chat route checks the GitHub Pages origin and limits requests per visitor IP. Origin checks reduce unwanted browser calls but cannot authenticate non-browser callers. The shared allowance may run out sooner if there is heavy use.

Run `node cloud-coach/live-check.mjs https://resumeai-coach-73.YOUR-SUBDOMAIN.workers.dev/chat` from the root before enabling the feature. Set the verified public HTTPS /chat URL in browser-app/endpoint.js, rebuild and publish only the generated static files. With an empty endpoint the browser stays local. No model assets are downloaded by this edition.
