import fs from 'fs';
import path from 'path';
import { getProjectRoot } from './paths.ts';

const PROJECT_ROOT = getProjectRoot();

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.aistudio',
]);

const RUNTIME_EMPTY_TEMPLATES = new Set([
  'data/users.json',
  'data/sessions.json',
  'data/cart.json',
  'data/wishlist.json',
  'data/orders.json',
  'data/newsletter.json',
  'data/inquiries.json',
]);

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.json',
  '.css',
  '.html',
  '.md',
  '.example',
  '.gitignore',
]);

export interface ProjectBundle {
  projectName: string;
  exportedAt: string;
  fileCount: number;
  files: Record<string, string>;
  binaryAssets: Array<{ path: string; sizeBytes: number }>;
}

function isSafeTextFile(relPath: string): boolean {
  if (
    relPath === 'shre-candle-studio-project.json' ||
    relPath === 'server.js' ||
    relPath === 'data/admin-2fa.json' ||
    relPath.startsWith('data/uploads/')
  ) {
    return false;
  }
  if (relPath === '.env' || (relPath.startsWith('.env.') && relPath !== '.env.example')) {
    return false;
  }
  const base = path.basename(relPath);
  if (base === '.gitignore' || base === '.env.example') return true;
  const ext = path.extname(relPath).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

export function buildProjectBundle(): ProjectBundle {
  const files: Record<string, string> = {};
  const binaryAssets: Array<{ path: string; sizeBytes: number }> = [];

  function walk(dir: string): void {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      const fullPath = path.resolve(dir, entry.name);
      if (!fullPath.startsWith(PROJECT_ROOT + path.sep)) continue;

      const relPath = path.relative(PROJECT_ROOT, fullPath).replace(/\\/g, '/');

      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) {
          walk(fullPath);
        }
        continue;
      }

      if (!entry.isFile()) continue;

      if (RUNTIME_EMPTY_TEMPLATES.has(relPath)) {
        files[relPath] = '[]\n';
        continue;
      }

      if (isSafeTextFile(relPath)) {
        files[relPath] = fs.readFileSync(fullPath, 'utf-8');
      } else if (relPath.startsWith('src/assets/')) {
        const stat = fs.statSync(fullPath);
        binaryAssets.push({ path: `/${relPath}`, sizeBytes: stat.size });
      }
    }
  }

  walk(PROJECT_ROOT);

  return {
    projectName: "SHRE' Scented Candles",
    exportedAt: new Date().toISOString(),
    fileCount: Object.keys(files).length,
    files,
    binaryAssets,
  };
}

export function writeProjectBundleFile(): string {
  const bundle = buildProjectBundle();
  const outputPath = path.resolve(PROJECT_ROOT, 'shre-candle-studio-project.json');
  const tmpPath = `${outputPath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(bundle, null, 2) + '\n', 'utf-8');
  fs.renameSync(tmpPath, outputPath);
  return outputPath;
}
