#!/usr/bin/env node
/**
 * CDP Screenshot Script for Electron apps (e.g. Wave Terminal)
 *
 * Usage:
 *   node cdp-screenshot.cjs [options]
 *
 * Options:
 *   --port=8315       CDP port (default: 8315)
 *   --output=out.png  Output file path (default: screenshot.png)
 *   --format=png      Image format: png, jpeg, webp (default: png)
 *   --quality=90     JPEG quality 0-100 (default: 90)
 *   --target=0        Target index from /json list (default: 0 = first page)
 *   --eval="..."      Execute JS in renderer before screenshot (e.g. theme switch)
 *   --wait=500        Ms to wait after --eval before capture (default: 300)
 *
 * Prerequisites:
 *   npm install ws
 *
 * Electron must be started with:
 *   app.commandLine.appendSwitch('remote-debugging-port', '8315');
 *   app.commandLine.appendSwitch('remote-allow-origins', '*');
 */

const http = require('http');
const fs = require('fs');

let WebSocket;
try {
  WebSocket = require('ws').WebSocket;
} catch (e) {
  console.error('Error: "ws" package required. Run: npm install ws');
  process.exit(1);
}

const DEFAULT_PORT = 8315;
const DEFAULT_OUTPUT = 'screenshot.png';
const DEFAULT_FORMAT = 'png';
const DEFAULT_QUALITY = 90;

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    port: DEFAULT_PORT,
    output: DEFAULT_OUTPUT,
    format: DEFAULT_FORMAT,
    quality: DEFAULT_QUALITY,
    target: 0,
    eval: null,
    wait: 300,
  };

  for (const arg of args) {
    if (arg.startsWith('--port=')) opts.port = parseInt(arg.slice(7), 10);
    else if (arg.startsWith('--output=')) opts.output = arg.slice(9);
    else if (arg.startsWith('--format=')) opts.format = arg.slice(9);
    else if (arg.startsWith('--quality=')) opts.quality = parseInt(arg.slice(10), 10);
    else if (arg.startsWith('--target=')) opts.target = parseInt(arg.slice(9), 10);
    else if (arg.startsWith('--eval=')) opts.eval = arg.slice(7);
    else if (arg.startsWith('--wait=')) opts.wait = parseInt(arg.slice(7), 10);
  }

  return opts;
}

function fetchJson(port) {
  return new Promise((resolve, reject) => {
    const req = http.get(`http://127.0.0.1:${port}/json`, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error(`Invalid JSON from CDP: ${e.message}`));
        }
      });
    });
    req.on('error', (err) => {
      if (err.code === 'ECONNREFUSED') {
        reject(new Error(`Cannot connect to CDP on port ${port}. Is Electron running with --remote-debugging-port=${port}?`));
      } else {
        reject(err);
      }
    });
    req.setTimeout(5000, () => {
      req.destroy();
      reject(new Error('Timeout connecting to CDP'));
    });
  });
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0;
    const pending = new Map();

    ws.on('open', () => {
      const send = (method, params = {}) => {
        return new Promise((res, rej) => {
          const msgId = ++id;
          pending.set(msgId, { resolve: res, reject: rej });
          ws.send(JSON.stringify({ id: msgId, method, params }));
        });
      };

      resolve({
        send,
        close: () => ws.close(),
      });
    });

    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      const handler = pending.get(msg.id);
      if (handler) {
        pending.delete(msg.id);
        if (msg.error) {
          handler.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        } else {
          handler.resolve(msg.result);
        }
      }
    });

    ws.on('error', reject);
    ws.on('close', () => {
      for (const [, h] of pending) {
        h.reject(new Error('WebSocket closed'));
      }
    });
  });
}

async function captureScreenshot(client, opts) {
  await client.send('Page.enable', {});

  const params = { format: opts.format };
  if (opts.format === 'jpeg') {
    params.quality = Math.min(100, Math.max(0, opts.quality));
  }

  const result = await client.send('Page.captureScreenshot', params);
  return Buffer.from(result.data, 'base64');
}

async function evaluateJs(client, expression) {
  await client.send('Runtime.enable', {});
  const result = await client.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });

  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || 'Runtime.evaluate failed');
  }
  return result.result?.value;
}

async function main() {
  const opts = parseArgs();

  console.error('Connecting to CDP on port', opts.port, '...');

  const targets = await fetchJson(opts.port);
  const pages = targets.filter((t) => t.type === 'page');

  if (pages.length === 0) {
    console.error('No page targets found. Is the Electron app running with --remote-debugging-port?');
    process.exit(1);
  }

  const target = pages[opts.target];
  if (!target) {
    console.error('Target index', opts.target, 'not found. Available:', pages.length);
    process.exit(1);
  }

  const wsUrl = target.webSocketDebuggerUrl;
  console.error('Target:', target.title || target.url);
  console.error('Connecting to', wsUrl, '...');

  const client = await createCdpClient(wsUrl);

  try {
    if (opts.eval) {
      console.error('Executing JS:', opts.eval);
      const result = await evaluateJs(client, opts.eval);
      console.error('Result:', result);
      if (opts.wait > 0) {
        console.error('Waiting', opts.wait, 'ms...');
        await new Promise((r) => setTimeout(r, opts.wait));
      }
    }

    const buffer = await captureScreenshot(client, opts);
    fs.writeFileSync(opts.output, buffer);
    console.error('Screenshot saved to', opts.output);
  } finally {
    client.close();
  }
}

// Export for programmatic use
module.exports = {
  fetchJson,
  createCdpClient,
  captureScreenshot,
  evaluateJs,
  parseArgs,
};

// Run if executed directly
if (require.main === module) {
  main().catch((err) => {
    console.error('Error:', err.message);
    process.exit(1);
  });
}
