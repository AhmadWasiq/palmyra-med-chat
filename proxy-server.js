const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const cors = require('cors');
const app = express();
const port = 3001;

// Enable CORS for all routes
app.use(cors());

// Serve static files from the current directory
app.use(express.static('./'));

// Proxy API requests to NVIDIA API
app.use('/api', createProxyMiddleware({
  target: 'https://integrate.api.nvidia.com',
  changeOrigin: true,
  pathRewrite: {
    '^/api': '/v1'
  },
  onProxyReq: (proxyReq, req, res) => {
    // Log request info for debugging
    console.log(`Proxying request to: ${req.method} ${proxyReq.path}`);
  },
  onProxyRes: (proxyRes, req, res) => {
    // Log response info for debugging
    console.log(`Received response from API: ${proxyRes.statusCode}`);
  },
  onError: (err, req, res) => {
    console.error('Proxy error:', err);
    res.status(500).send(`Proxy Error: ${err.message}`);
  }
}));

app.listen(port, () => {
  console.log(`Proxy server running at http://localhost:${port}`);
  console.log(`To use the application with proxy:
  1. Open http://localhost:${port} in your browser
  2. The API calls will be proxied through this server to avoid CORS issues`);
}); 