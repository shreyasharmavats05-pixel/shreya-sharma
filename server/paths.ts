import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * Resolves the application root directory reliably whether running unbundled
 * via `tsx server.ts` or bundled into `server.js` behind Hostinger Passenger/PM2
 * where process.cwd() may differ from the deployment directory.
 */
export function getProjectRoot(): string {
  const startDir = path.dirname(fileURLToPath(import.meta.url));
  let current = startDir;
  for (let i = 0; i < 4; i++) {
    if (fs.existsSync(path.join(current, 'package.json'))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.resolve(process.cwd());
}
