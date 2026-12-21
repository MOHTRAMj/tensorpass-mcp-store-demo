# TensorPass AI Connect + MCP Store Demo

A complete, production-ready full-stack demo that connects a **React** chat widget powered by [TensorPass AI Connect](https://www.npmjs.com/package/@tensorpass/aiconnect) to a custom **Node.js Streamable HTTP MCP server**.

The assistant can search a demo tech catalog, check stock, look up orders, and (with explicit user confirmation) cancel an order that has not shipped.

## What this demo shows

- `@tensorpass/aiconnect` + `@tensorpass/aiconnect-react` integrated in a React 19 / Vite app.
- A custom MCP server built with `@modelcontextprotocol/sdk` (Streamable HTTP transport) and `zod`.
- Four realistic e-commerce tools with read-only / mutating annotations.
- A mandatory confirmation gate: `cancel_order` is configured as `ask` so the UI prompts the user before the tool runs.
- CORS headers configured for TensorPass browser connections.

## Project structure

```text
.
├── client/                 # React 19 + TypeScript (Vite) frontend
│   ├── src/
│   │   ├── App.tsx         # AiConnectProvider + AiChatPopup integration
│   │   ├── main.tsx        # React entry point
│   │   └── index.css       # Landing page + TensorPass widget theme variables
│   ├── .env.example
│   └── package.json
├── server/                 # Node.js + Express Streamable HTTP MCP server
│   ├── index.js            # MCP endpoint, tools, CORS, health check
│   ├── api/                # Vercel Serverless entry points (mcp.js, health.js)
│   ├── .env.example
│   └── package.json
├── render.yaml             # Optional Render Blueprint for the backend
├── .gitignore
└── README.md
```

## Live demo

- **Frontend (Vercel):** https://client-kappa-flax-96.vercel.app
- **MCP endpoint (Vercel Serverless):** https://server-nine-snowy-69.vercel.app/api/mcp
- **Health check:** https://server-nine-snowy-69.vercel.app/health
- **Source code:** https://github.com/MOHTRAMj/tensorpass-mcp-store-demo
- **TensorPass site key:** `tpk_uk6t56lJiSptKMkGItp4P4YV` (verification file served at `/.well-known/tensorpass-site.txt`)

## Prerequisites

- Node.js **18+** (Node 20 LTS recommended)
- npm

## 1) Run the MCP server

```bash
cd server
npm install
cp .env.example .env   # optional (defaults work)
npm start
```

The server listens on `http://localhost:3001` by default.

Endpoints:

- `POST /api/mcp` — Streamable HTTP MCP endpoint (stateless; fresh transport per request)
- `GET /health` — health check (`{"status":"ok"}`)

### Server environment variables (`server/.env`)

| Variable | Required | Default | Description |
|---|---:|---|---|
| `PORT` | No | `3001` | Port the Express server listens on. |

See [`server/.env.example`](server/.env.example).

## 2) Run the React client

Open a second terminal:

```bash
cd client
npm install
cp .env.example .env   # optional (defaults work for local demo)
npm run dev
```

Vite will print the local URL (typically `http://localhost:5173`). Open it and use the chat bubble in the bottom-right corner.

### Client environment variables (`client/.env`)

| Variable | Required | Default | Description |
|---|---:|---|---|
| `VITE_TENSORPASS_SITE_KEY` | For production | `undefined` | TensorPass site key passed to `new AiConnect({ siteKey })`. Optional for local demo. |
| `VITE_MCP_URL` | No | `http://localhost:3001/api/mcp` | MCP server URL passed to `<AiChatPopup mcp={...} />`. |

See [`client/.env.example`](client/.env.example).

## MCP tools

The server registers four demo e-commerce tools (mock in-memory data):

| Tool | Read-only | Purpose | Example input |
|---|:---:|---|---|
| `search_products` | Yes | Search the catalog by keyword/category | `{ "query": "laptop" }` |
| `check_availability` | Yes | Check stock for a product ID | `{ "productId": "P102" }` |
| `get_order_status` | Yes | Look up shipping status/ETA for an order | `{ "orderId": "ORD-501" }` |
| `cancel_order` | No (mutating) | Cancel a non-shipped order (requires confirmation) | `{ "orderId": "ORD-502", "reason": "Ordered by mistake" }` |

### Demo data

- Products: `P101` TensorBook Pro 14, `P102` TensorPhone X, `P103` TensorBuds ANC, `P104` TensorWatch 2, `P105` TensorPad 11
- Orders: `ORD-501` (shipped), `ORD-502` (processing, cancellable), `ORD-503` (delivered)

## Sample prompts (test all 4 tools)

Paste these into the chat widget:

1. `Search for laptops in the catalog.` (uses `search_products`)
2. `Is product P102 in stock?` (uses `check_availability`)
3. `What's the status of order ORD-501?` (uses `get_order_status`)
4. `Cancel order ORD-502 because I ordered the wrong item.` (uses `cancel_order` and should trigger a confirmation prompt)

Useful edge case: ask to cancel `ORD-501` (already shipped) to see a safe business-rule error.

## Confirmation gate (important)

The frontend is configured with:

```tsx
<AiChatPopup
  mcp={mcpUrl}
  system={systemPrompt}
  approval={{
    mode: 'auto',
    rules: [{ tool: 'cancel_order', effect: 'ask' }],
  }}
  suggestions={suggestions}
  toolLabels={toolLabels}
/>
```

This means mutating actions for `cancel_order` require explicit user approval in the UI before execution. Read-only tools run normally.

## Backend implementation notes

- **CORS** is configured for TensorPass browser connections with:
  - `origin: '*'`
  - `methods: ['GET', 'POST', 'DELETE', 'OPTIONS']`
  - `allowedHeaders: ['Content-Type', 'mcp-session-id', 'mcp-method', 'mcp-name', 'authorization']`
  - `exposedHeaders: ['mcp-session-id', 'www-authenticate']`
- **Stateless MCP transport:** every `POST /api/mcp` request creates a fresh `McpServer` and `StreamableHTTPServerTransport({ sessionIdGenerator: undefined })`, connects them, handles the request, and closes both on response close to avoid memory leaks / transport collisions.
- **Tool safety:** read tools are annotated with `readOnlyHint: true`; `cancel_order` is annotated with `readOnlyHint: false` and validates business rules before mutating state.

## Verification (quality gates)

Run these before deploying:

```bash
# Server syntax check
cd server
npm run lint

# Client lint + production build
cd ../client
npm run lint
npm run build
```

Expected result: all commands exit with code 0 (no TypeScript or ESLint errors).

Quick server smoke test:

```bash
cd server
npm start
# in another terminal:
curl http://localhost:3001/health
# => {"status":"ok"}
```

## Deploy

The live demo uses Vercel for **both** the frontend and the backend (Serverless Functions). Render is also supported through `render.yaml` or a manual Web Service.

### Server on Vercel (Serverless Functions)

1. From `server/`, deploy with `npx vercel --prod` (the entry points live in `server/api/`: `mcp.js` → `/api/mcp`, `health.js` → `/health`).
2. Verify:
   - `https://<your-server-deployment>/health` returns `{"status":"ok"}`
   - `POST https://<your-server-deployment>/api/mcp` accepts MCP Streamable HTTP requests

> Note: Vercel Serverless Functions are stateless between cold starts, so the demo order data resets when a new instance spins up. That is fine for a demo; for persistent data, connect a database.

### Server on Render (optional Web Service or Blueprint)

1. Push this repository to GitHub.
2. Either apply the root `render.yaml` Blueprint (service `tensorpass-mcp-server`, root directory `server`, health check `/health`), or create a new **Web Service** manually:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. Add env var `PORT` only if needed; Render provides `PORT` automatically.
4. Deploy and verify `https://<your-render-service>.onrender.com/health` and `/api/mcp`.

> Note: Render requires payment information on file even for free instances. Render free instances also sleep when idle, so the first request can take a short wake-up delay.

### Client on Vercel

1. In Vercel, import the same GitHub repo.
2. Set **Root Directory** to `client`.
3. Framework preset: **Vite** (auto-detected).
4. Build command: `npm run build` (default).
5. Output directory: `dist` (default).
6. Add environment variables:
   - `VITE_MCP_URL` = `https://<your-server-deployment>/api/mcp`
   - `VITE_TENSORPASS_SITE_KEY` = your TensorPass site key
7. Deploy.

After deployment, open the Vercel URL and confirm the chat widget can call the live MCP endpoint. If you add a TensorPass site key, also publish the verification file at `client/public/.well-known/tensorpass-site.txt` containing `tensorpass-key=<your site key>`.

## Local troubleshooting

- **Widget opens but tool calls fail:** make sure the server is running and `VITE_MCP_URL` points to the correct `/api/mcp` URL.
- **CORS / browser network errors:** confirm you are calling the MCP endpoint (POST) and that the server is the one from this repo (it exposes the required MCP headers).
- **Port already in use:** change `PORT` in `server/.env` and update `VITE_MCP_URL` in `client/.env`.
- **`cancel_order` not asking for confirmation:** confirm the client config still includes the `approval` rule for `cancel_order` with `effect: 'ask'`.

## License

Demo code provided as-is for integration/reference use.
