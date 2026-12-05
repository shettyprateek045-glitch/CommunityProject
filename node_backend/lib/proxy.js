/**
 * Internal FastAPI process supervisor & HTTP reverse proxy for Node deployments.
 * Boots `uvicorn app.main:app` on an internal port when Python ML dependencies are available,
 * forwarding all traffic cleanly while letting Node handle requests during warmup or pure-Node deploys.
 */

const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '../..');

function resolvePythonBin() {
  const candidates = process.platform === 'win32'
    ? [
        process.env.PYTHON_PATH,
        path.join(ROOT_DIR, '.venv', 'Scripts', 'python.exe'),
        'python',
        'py',
        'python3'
      ]
    : [
        process.env.PYTHON_PATH,
        path.join(ROOT_DIR, '.venv', 'bin', 'python'),
        'python3',
        'python'
      ];

  for (const bin of candidates.filter(Boolean)) {
    if ((bin.includes(path.sep) || bin.includes('/')) && !fs.existsSync(bin)) continue;
    try {
      const res = spawnSync(bin, ['-c', 'import uvicorn, fastapi'], { stdio: 'ignore', timeout: 5000 });
      if (res.status === 0) return bin;
    } catch {}
  }
  return null;
}

function createPythonBridge(listenPort) {
  const pyPort = Number(process.env.PY_INTERNAL_PORT || (Number(listenPort) + 1001));
  const state = { ready: false, child: null, stopped: false, port: pyPort };

  if (process.env.NODE_SKIP_PYTHON === '1') {
    return {
      isReady: () => false,
      start: () => {},
      stop: () => {},
      proxy: () => false
    };
  }

  function pollHealth(attemptsLeft = 60) {
    if (state.stopped || !state.child || attemptsLeft <= 0) return;
    const req = http.get({ host: '127.0.0.1', port: pyPort, path: '/health', timeout: 800 }, (res) => {
      res.resume();
      if (res.statusCode === 200) {
        state.ready = true;
        console.log(`⚡ FastAPI ML engine warm & ready on internal port ${pyPort}`);
      } else {
        setTimeout(() => pollHealth(attemptsLeft - 1), 400);
      }
    });
    req.on('error', () => {
      if (!state.stopped && state.child) setTimeout(() => pollHealth(attemptsLeft - 1), 400);
    });
    req.on('timeout', () => { req.destroy(); });
  }

  function start() {
    if (state.stopped) return;
    const pyBin = resolvePythonBin();
    if (!pyBin) return;
    try {
      const child = spawn(pyBin, ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(pyPort)], {
        cwd: ROOT_DIR,
        env: { ...process.env, PYTHONUNBUFFERED: '1' },
        stdio: ['ignore', 'pipe', 'pipe']
      });
      state.child = child;
      child.stdout.on('data', (chunk) => {
        if (String(chunk).includes('Application startup complete')) {
          state.ready = true;
        }
      });
      child.stderr.on('data', (chunk) => {
        if (String(chunk).includes('Application startup complete')) {
          state.ready = true;
        }
      });
      child.on('error', () => {
        state.ready = false;
        state.child = null;
      });
      child.on('exit', () => {
        state.ready = false;
        state.child = null;
      });
      setTimeout(() => pollHealth(), 500);
    } catch {
      state.ready = false;
    }
  }

  function stop() {
    state.stopped = true;
    state.ready = false;
    if (state.child) {
      try { state.child.kill(); } catch {}
      state.child = null;
    }
  }

  function proxy(req, res) {
    if (!state.ready) return false;
    const headers = { ...req.headers, host: `127.0.0.1:${pyPort}` };
    const proxyReq = http.request({
      host: '127.0.0.1',
      port: pyPort,
      path: req.url,
      method: req.method,
      headers
    }, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
      proxyRes.pipe(res);
    });
    proxyReq.on('error', () => {
      state.ready = false;
      if (!res.headersSent) {
        res.statusCode = 502;
        res.end('Upstream proxy reconnecting');
      }
    });
    req.pipe(proxyReq);
    return true;
  }

  return { isReady: () => state.ready, start, stop, proxy };
}

module.exports = { createPythonBridge };
