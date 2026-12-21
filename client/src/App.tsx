import { AiConnect } from '@tensorpass/aiconnect';
import { AiChatPopup, AiConnectProvider } from '@tensorpass/aiconnect-react';
import '@tensorpass/aiconnect-react/styles.css';

const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY || undefined;
const mcpUrl = import.meta.env.VITE_MCP_URL || 'http://localhost:3001/api/mcp';

const client = new AiConnect({
  siteKey,
});

const suggestions = [
  'Search for laptops under audio accessories? Try: search for "audio" products.',
  'Is the TensorPhone X in stock? (P102)',
  "What's the status of order ORD-502?",
  'Cancel order ORD-502 (you will be asked to confirm before it runs).',
];

const toolLabels: Record<string, string> = {
  search_products: 'Search catalog',
  check_availability: 'Check stock',
  get_order_status: 'Track order',
  cancel_order: 'Cancel order (requires confirmation)',
};

const systemPrompt = [
  'You are a helpful storefront assistant for the TensorPass demo store.',
  'You can help customers search products, check stock availability, and look up order status using the available MCP tools.',
  'Only use cancel_order when the user clearly asks to cancel a specific order.',
  'Never claim an order was cancelled unless the cancel_order tool result confirms it.',
  'If a tool returns an error or "not found", explain it plainly and suggest the known demo IDs when relevant.',
  'Keep answers concise, factual, and based on tool results.',
].join(' ');

const samplePrompts = [
  {
    title: 'Search products',
    prompt: 'Search for laptops in the catalog.',
    tool: 'search_products',
    tone: 'read',
  },
  {
    title: 'Check availability',
    prompt: 'Is product P102 in stock?',
    tool: 'check_availability',
    tone: 'read',
  },
  {
    title: 'Track an order',
    prompt: "What's the status of order ORD-501?",
    tool: 'get_order_status',
    tone: 'read',
  },
  {
    title: 'Cancel an order',
    prompt: 'Cancel order ORD-502 because I ordered the wrong item.',
    tool: 'cancel_order',
    tone: 'write',
  },
] as const;

function App() {
  return (
    <AiConnectProvider client={client} locale="en">
      <div className="app">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              TP
            </div>
            <div>
              <p className="brand-name">TensorPass Store Demo</p>
              <p className="brand-sub">AI Connect + MCP</p>
            </div>
          </div>
          <a className="topbar-link" href="#try-it">
            Try the assistant
          </a>
        </header>

        <main>
          <section className="hero">
            <p className="eyebrow">Full-stack MCP demo</p>
            <h1>
              A storefront assistant that
              <span className="accent"> actually uses your tools.</span>
            </h1>
            <p className="hero-lead">
              This demo connects a React chat widget powered by <strong>TensorPass AI Connect</strong> to a
              custom Node.js <strong>Streamable HTTP MCP server</strong>. The assistant can search products,
              check stock, track orders, and request a confirmed cancellation.
            </p>
            <div className="hero-actions">
              <a className="button primary" href="#try-it">
                See sample prompts
              </a>
              <div className="endpoint-pill" title="Configured MCP endpoint">
                <span className="endpoint-label">MCP endpoint</span>
                <code>{mcpUrl}</code>
              </div>
            </div>

            <div className="trust-row">
              <div className="trust-item">
                <span className="trust-dot" aria-hidden="true" />
                Read tools run instantly
              </div>
              <div className="trust-item">
                <span className="trust-dot warn" aria-hidden="true" />
                <strong>cancel_order</strong> requires explicit confirmation
              </div>
            </div>
          </section>

          <section className="grid" aria-label="Demo features">
            <article className="card">
              <p className="card-kicker">1. Connect</p>
              <h2>Real MCP transport</h2>
              <p>
                The widget talks to a live <code>/api/mcp</code> Streamable HTTP endpoint, created fresh per
                request on the server for safe, stateless handling.
              </p>
            </article>
            <article className="card">
              <p className="card-kicker">2. Discover</p>
              <h2>Four e-commerce tools</h2>
              <p>
                Search the catalog, check availability, look up an order, and cancel an order that has not
                shipped yet.
              </p>
            </article>
            <article className="card">
              <p className="card-kicker">3. Trust</p>
              <h2>Human confirmation gate</h2>
              <p>
                State-changing actions are protected. The assistant must ask before running{' '}
                <code>cancel_order</code>.
              </p>
            </article>
          </section>

          <section className="prompts" id="try-it">
            <div className="section-head">
              <p className="eyebrow">Try it yourself</p>
              <h2>Sample prompts for every tool</h2>
              <p className="section-lead">
                Open the chat bubble in the bottom-right corner and paste any prompt below. The assistant will
                pick the right MCP tool.
              </p>
            </div>

            <div className="prompt-grid">
              {samplePrompts.map((item) => (
                <article className="prompt-card" key={item.tool}>
                  <div className="prompt-card-top">
                    <span className={`badge ${item.tone === 'write' ? 'badge-warn' : 'badge-ok'}`}>
                      {item.tone === 'write' ? 'Mutating' : 'Read-only'}
                    </span>
                    <span className="tool-name">{item.tool}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="prompt-text">“{item.prompt}”</p>
                </article>
              ))}
            </div>

            <div className="note">
              <strong>Tip:</strong> Try cancelling <code>ORD-501</code> (shipped) to see a safe business-rule
              error, then cancel <code>ORD-502</code> (processing) to see the confirmation-gated mutation.
            </div>
          </section>
        </main>

        <footer className="footer">
          <p>
            Built for the TensorPass AI Connect demo. Frontend: React + Vite. Backend: Node.js + Express +
            MCP Streamable HTTP.
          </p>
        </footer>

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
      </div>
    </AiConnectProvider>
  );
}

export default App;
