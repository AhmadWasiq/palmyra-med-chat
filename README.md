# Palmyra Med Chat Interface

A ChatGPT-style web interface for interacting with NVIDIA's Palmyra Med-70B-32K medical AI model.

## Tech Stack

- **Vanilla JS/HTML/CSS** -- No framework, no build step
- **NVIDIA API** -- Palmyra Med 70B-32K model
- **Node.js** -- Optional proxy server for CORS handling

## Features

- Conversational chat interface with message history
- Markdown rendering (code blocks, bold, italic)
- Copy message function
- Configuration panel for API settings
- Proxy server toggle for CORS handling
- Responsive design (desktop and mobile)

## Setup

1. Copy `.env.example` to `.env` and add your own NVIDIA API key (get one at https://build.nvidia.com):
   ```
   api_key=your_nvidia_api_key_here
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run with the proxy server (recommended):
   ```bash
   npm start
   ```
   Then open http://localhost:3001 in your browser.

   Alternatively, run without the proxy (`npx serve`, then set `useProxy: false` in the settings panel).

## License

MIT
