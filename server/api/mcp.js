import app from '../index.js';

// Vercel serverless entry point for the Streamable HTTP MCP endpoint.
// The Express app mounts its routes at /api/mcp, so normalize the path if
// the platform invokes the function with a root path.
export default function handler(req, res) {
  if (!req.url || req.url === '/' || req.url === '') {
    req.url = '/api/mcp';
  }
  return app(req, res);
}
