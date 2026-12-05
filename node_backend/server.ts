/**
 * Farmer Decision Dashboard - TypeScript Entrypoint
 * Delegates cleanly to the unified zero-dependency Node server (`server.js`)
 * with FastAPI reverse proxy + standalone agronomic API parity.
 */
import { createAppServer } from './server.js';

const PORT = Number(process.env.PORT || 5000);

if (require.main === module) {
  const server = createAppServer();
  (server as any)._pyBridge?.start();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🌾 Farmer Decision Dashboard (TS) listening at http://localhost:${PORT}`);
  });
}

export { createAppServer };
