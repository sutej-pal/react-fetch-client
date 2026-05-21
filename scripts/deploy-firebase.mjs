/**
 * Build and deploy to Firebase Hosting using FIREBASE_TOKEN from the environment
 * or from `.env` / `.env.local` in the project root.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const projectId = process.env.FIREBASE_PROJECT ?? 'react-fetch-client';

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const content = readFileSync(filePath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(join(root, '.env'));
loadEnvFile(join(root, '.env.local'));

const token = process.env.FIREBASE_TOKEN?.trim();
if (!token) {
  console.error(
    'Missing FIREBASE_TOKEN.\n' +
      '  1. Copy .env.example to .env\n' +
      '  2. Run: npx firebase-tools login:ci\n' +
      '  3. Paste the token into .env as FIREBASE_TOKEN=...'
  );
  process.exit(1);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env, FIREBASE_TOKEN: token },
    ...options,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log(`Building demo app…`);
run('npm', ['run', 'build:hosting']);

console.log(`Deploying to Firebase project "${projectId}"…`);
run('npx', [
  'firebase-tools',
  'deploy',
  '--only',
  'hosting',
  '--project',
  projectId,
]);
