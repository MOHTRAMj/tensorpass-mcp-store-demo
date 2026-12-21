# Ureed Pitch Draft — Job 108360

> Status: DRAFT prepared automatically. Replace the pending placeholders (GitHub repo URL, Render URL, TensorPass site key) with the final live values before submitting if they are still pending.

## Budget / Payment (Fixed Price)

- **Total:** $1,200 USD (Fixed Price)
- **Milestone 1 — $600:** Chat widget & all MCP tools (including confirmation gate for state-mutating actions) working seamlessly on the client's staging environment across desktop and mobile, passing lint and build.
- **Milestone 2 — $600:** Final production deployment, verified security policies (CORS/CSP), and complete README.md documentation handover.

## Timeline

- **1 Month (30 days)**

## Proposal / Cover Letter

Hello,

I built a complete, working demo for this exact requirement: a React 19 frontend integrated with TensorPass AI Connect (`@tensorpass/aiconnect` + `@tensorpass/aiconnect-react`) and a custom Node.js Streamable HTTP MCP server.

**Live demo:** https://client-kappa-flax-96.vercel.app
**TensorPass site key:** `tpk_uk6t56lJiSptKMkGItp4P4YV`
**Source code (GitHub):** https://github.com/MOHTRAMj/tensorpass-mcp-store-demo
**Backend MCP endpoint (Render):** <PENDING_RENDER_URL>/api/mcp

### 1) Project built with TensorPass SDK & MCP Server
- **Live Website:** https://client-kappa-flax-96.vercel.app
- **Source Code (GitHub):** https://github.com/MOHTRAMj/tensorpass-mcp-store-demo
- **MCP Tools Built:**
  - `search_products` (read-only, `readOnlyHint: true`) — searches a demo tech catalog by keyword/category.
  - `check_availability` (read-only, `readOnlyHint: true`) — checks stock for a product ID.
  - `get_order_status` (read-only, `readOnlyHint: true`) — returns shipping status/ETA for an order ID.
  - `cancel_order` (state-mutating, `readOnlyHint: false`) — cancels a non-shipped order only after explicit UI confirmation, enforced by `approval: { mode: 'auto', rules: [{ tool: 'cancel_order', effect: 'ask' }] }`.

### 2) What I Built
I built **both** parts:
- **React 19 frontend:** Vite + TypeScript app using `@tensorpass/aiconnect` and `@tensorpass/aiconnect-react`, with `AiConnectProvider` + `AiChatPopup` connected to the MCP endpoint, a confirmation gate for state-mutating actions, helpful suggestions/tool labels, and custom widget styling via official `--aic-*` CSS variables.
- **Node.js MCP server:** Express + `@modelcontextprotocol/sdk` Streamable HTTP transport (`/api/mcp`) with a fresh `McpServer` + `StreamableHTTPServerTransport({ sessionIdGenerator: undefined })` per request (closed on response close), Zod-validated tool schemas, `readOnlyHint` annotations, and TensorPass browser CORS headers (`mcp-session-id`, `mcp-method`, `mcp-name`, `authorization` / exposed `mcp-session-id`, `www-authenticate`).

### 3) Working Languages & Time Zone
- **Languages:** English (Fluent/Professional) and Arabic (Native)
- **Time Zone:** EET (UTC+2, Cairo)

### 4) Start Date
- **Immediately upon contract initiation.**

### Verification / Quality
- Client `npm run lint` and `npm run build` pass (zero TypeScript/ESLint errors).
- Server `npm run lint` (`node --check index.js`) passes and server starts cleanly (`/health` returns OK).

I can deploy the same structure to your staging/production environment, wire your TensorPass site key, and hand over clean README documentation.

Best regards,
Abdelrahman Mubarak
