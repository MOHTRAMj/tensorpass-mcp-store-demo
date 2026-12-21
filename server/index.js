import { pathToFileURL } from 'node:url';
import express from 'express';
import cors from 'cors';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';

const app = express();
const PORT = process.env.PORT || 3001;

// ---------------------------------------------------------------------------
// Mock data (module-level so stateful tools share state across requests)
// ---------------------------------------------------------------------------

const PRODUCTS = [
  {
    id: 'P101',
    name: 'TensorBook Pro 14',
    category: 'laptops',
    price: 1299,
    currency: 'USD',
    description: '14-inch ultrabook with 16GB RAM, 512GB SSD, and all-day battery life.',
  },
  {
    id: 'P102',
    name: 'TensorPhone X',
    category: 'phones',
    price: 899,
    currency: 'USD',
    description: '6.5-inch OLED smartphone with 256GB storage and AI camera features.',
  },
  {
    id: 'P103',
    name: 'TensorBuds ANC',
    category: 'audio',
    price: 179,
    currency: 'USD',
    description: 'Wireless earbuds with active noise cancellation and 30-hour battery case.',
  },
  {
    id: 'P104',
    name: 'TensorWatch 2',
    category: 'wearables',
    price: 349,
    currency: 'USD',
    description: 'Fitness smartwatch with GPS, heart-rate tracking, and 7-day battery.',
  },
  {
    id: 'P105',
    name: 'TensorPad 11',
    category: 'tablets',
    price: 649,
    currency: 'USD',
    description: '11-inch tablet with stylus support, 128GB storage, and 120Hz display.',
  },
];

const INVENTORY = {
  P101: { productId: 'P101', stock: 12, warehouse: 'Riyadh-1', restockEta: null },
  P102: { productId: 'P102', stock: 0, warehouse: 'Riyadh-1', restockEta: '2026-12-28' },
  P103: { productId: 'P103', stock: 47, warehouse: 'Jeddah-2', restockEta: null },
  P104: { productId: 'P104', stock: 5, warehouse: 'Dammam-1', restockEta: null },
  P105: { productId: 'P105', stock: 21, warehouse: 'Riyadh-1', restockEta: null },
};

const ORDERS = {
  'ORD-501': {
    orderId: 'ORD-501',
    customer: 'Demo Customer',
    productId: 'P101',
    status: 'shipped',
    carrier: 'Aramex',
    eta: '2026-12-24',
    total: 1299,
    currency: 'USD',
  },
  'ORD-502': {
    orderId: 'ORD-502',
    customer: 'Demo Customer',
    productId: 'P103',
    status: 'processing',
    carrier: null,
    eta: '2026-12-27',
    total: 179,
    currency: 'USD',
  },
  'ORD-503': {
    orderId: 'ORD-503',
    customer: 'Demo Customer',
    productId: 'P104',
    status: 'delivered',
    carrier: 'SMSA',
    eta: '2026-12-18',
    total: 349,
    currency: 'USD',
  },
};

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'mcp-session-id', 'mcp-method', 'mcp-name', 'authorization'],
    exposedHeaders: ['mcp-session-id', 'www-authenticate'],
  }),
);

app.use(express.json({ limit: '1mb' }));

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// ---------------------------------------------------------------------------
// MCP tool registration (fresh server per request)
// ---------------------------------------------------------------------------

function buildMcpServer() {
  const server = new McpServer({
    name: 'tensorpass-demo-store',
    version: '1.0.0',
  });

  server.tool(
    'search_products',
    'Search the demo tech catalog by keyword and/or category. Returns matching products with prices.',
    {
      query: z
        .string()
        .trim()
        .min(1)
        .describe('Keyword to match against product name, description, or category (e.g. "laptop", "audio", "Tensor").'),
      category: z
        .string()
        .trim()
        .optional()
        .describe('Optional category filter: laptops, phones, audio, wearables, or tablets.'),
    },
    { readOnlyHint: true },
    async ({ query, category }) => {
      const q = query.toLowerCase();
      const cat = category ? category.toLowerCase() : null;

      const matches = PRODUCTS.filter((p) => {
        const haystack = `${p.name} ${p.category} ${p.description}`.toLowerCase();
        const matchesQuery = haystack.includes(q);
        const matchesCategory = cat ? p.category.toLowerCase() === cat : true;
        return matchesQuery && matchesCategory;
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                query,
                category: category ?? null,
                count: matches.length,
                products: matches,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    'check_availability',
    'Check live stock availability for a product by its product ID (e.g., P101).',
    {
      productId: z
        .string()
        .trim()
        .min(1)
        .describe('Product ID to check (examples: P101, P102, P103, P104, P105).'),
    },
    { readOnlyHint: true },
    async ({ productId }) => {
      const key = productId.toUpperCase();
      const record = INVENTORY[key];
      const product = PRODUCTS.find((p) => p.id === key);

      if (!record || !product) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  found: false,
                  productId: key,
                  message: `No product found for ID "${key}". Known IDs: ${PRODUCTS.map((p) => p.id).join(', ')}.`,
                },
                null,
                2,
              ),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                found: true,
                productId: key,
                name: product.name,
                inStock: record.stock > 0,
                stock: record.stock,
                warehouse: record.warehouse,
                restockEta: record.restockEta,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.tool(
    'get_order_status',
    'Look up the current shipping status and ETA for an order by order ID (e.g., ORD-501).',
    {
      orderId: z
        .string()
        .trim()
        .min(1)
        .describe('Order ID to look up (examples: ORD-501, ORD-502, ORD-503).'),
    },
    { readOnlyHint: true },
    async ({ orderId }) => {
      const key = orderId.toUpperCase();
      const order = ORDERS[key];

      if (!order) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  found: false,
                  orderId: key,
                  message: `No order found for ID "${key}". Known IDs: ${Object.keys(ORDERS).join(', ')}.`,
                },
                null,
                2,
              ),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ found: true, ...order }, null, 2),
          },
        ],
      };
    },
  );

  server.tool(
    'cancel_order',
    'Cancel an order that has not shipped yet. This mutates order state and should require explicit user confirmation.',
    {
      orderId: z
        .string()
        .trim()
        .min(1)
        .describe('Order ID to cancel (examples: ORD-501, ORD-502).'),
      reason: z
        .string()
        .trim()
        .min(1)
        .max(300)
        .optional()
        .describe('Optional short reason for the cancellation.'),
    },
    { readOnlyHint: false },
    async ({ orderId, reason }) => {
      const key = orderId.toUpperCase();
      const order = ORDERS[key];

      if (!order) {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  ok: false,
                  orderId: key,
                  error: 'ORDER_NOT_FOUND',
                  message: `No order found for ID "${key}". Known IDs: ${Object.keys(ORDERS).join(', ')}.`,
                },
                null,
                2,
              ),
            },
          ],
          isError: true,
        };
      }

      if (order.status === 'shipped') {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  ok: false,
                  orderId: key,
                  status: order.status,
                  error: 'ORDER_ALREADY_SHIPPED',
                  message: `Order ${key} has already shipped (carrier: ${order.carrier ?? 'n/a'}, ETA: ${order.eta ?? 'n/a'}) and cannot be cancelled.`,
                },
                null,
                2,
              ),
            },
          ],
          isError: true,
        };
      }

      if (order.status === 'delivered') {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  ok: false,
                  orderId: key,
                  status: order.status,
                  error: 'ORDER_ALREADY_DELIVERED',
                  message: `Order ${key} was already delivered and cannot be cancelled.`,
                },
                null,
                2,
              ),
            },
          ],
          isError: true,
        };
      }

      if (order.status === 'cancelled') {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  ok: false,
                  orderId: key,
                  status: order.status,
                  error: 'ORDER_ALREADY_CANCELLED',
                  message: `Order ${key} is already cancelled.`,
                },
                null,
                2,
              ),
            },
          ],
          isError: true,
        };
      }

      // Mutate state (safe: only non-shipped, non-delivered orders reach here).
      order.status = 'cancelled';
      order.cancelledAt = new Date().toISOString();
      order.cancellationReason = reason ?? null;

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ok: true,
                orderId: key,
                status: order.status,
                cancelledAt: order.cancelledAt,
                cancellationReason: order.cancellationReason,
                message: `Order ${key} was cancelled successfully.`,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  return server;
}

// ---------------------------------------------------------------------------
// Streamable HTTP MCP endpoint (stateless, fresh transport per request)
// ---------------------------------------------------------------------------

app.post('/api/mcp', async (req, res) => {
  const server = buildMcpServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  const cleanup = () => {
    Promise.resolve(transport.close()).catch(() => {});
    Promise.resolve(server.close()).catch(() => {});
  };

  res.on('close', cleanup);

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('MCP request error:', error);
    cleanup();
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal server error' },
        id: null,
      });
    }
  }
});

// Handle unsupported methods on the MCP endpoint with a clear response.
app.all('/api/mcp', (_req, res) => {
  res.status(405).json({
    error: 'Method Not Allowed',
    message: 'Use POST /api/mcp for Streamable HTTP MCP requests.',
  });
});

// ---------------------------------------------------------------------------
// Export app (for Vercel serverless) and start when run directly
// ---------------------------------------------------------------------------

export default app;

const isDirectRun =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  app.listen(PORT, () => {
    console.log(`TensorPass demo MCP server listening on http://localhost:${PORT}`);
    console.log(`MCP endpoint: http://localhost:${PORT}/api/mcp`);
    console.log(`Health check: http://localhost:${PORT}/health`);
  });
}
