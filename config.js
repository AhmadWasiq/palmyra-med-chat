// NVIDIA API Configuration
// Set your API key in a .env file (see .env.example)
window.config = {
  apiKey: "", // Set via .env file — do NOT hardcode your key here
  baseUrl: "https://integrate.api.nvidia.com/v1",
  model: "writer/palmyra-med-70b-32k",
  // Set to true to use the proxy server (recommended if you get CORS errors)
  useProxy: true,
  // Proxy server URL (change if your proxy is running on a different port)
  proxyUrl: "http://localhost:3001/api"
}; 