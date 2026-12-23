import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const securiqRoot = path.resolve(__dirname, '..');
const aiRoot = process.env.PAPERCLIP_DIR
  ? path.resolve(process.env.PAPERCLIP_DIR)
  : path.resolve(securiqRoot, '..', 'paperclip');

const services = [
  { name: 'marketing', cmd: 'npm', args: ['run', 'dev:marketing'], cwd: securiqRoot, url: 'http://localhost:6001' },
  { name: 'dashboard', cmd: 'npm', args: ['run', 'dev:dashboard'], cwd: securiqRoot, url: 'http://localhost:5173' },
  { name: 'admin', cmd: 'npm', args: ['run', 'dev:admin'], cwd: securiqRoot, url: 'http://localhost:5174' },
  { name: 'backend', cmd: 'npm', args: ['run', 'dev:backend'], cwd: securiqRoot, url: 'http://localhost:6002' },
];

if (existsSync(path.join(aiRoot, 'package.json'))) {
  services.push({
    name: 'securiq-ai',
    cmd: 'pnpm',
    args: ['--filter', '@paperclipai/server', 'dev'],
    cwd: aiRoot,
    url: 'http://localhost:3100',
  });
} else {
  console.warn(`[securiq-ai] Not found at ${aiRoot}. Set PAPERCLIP_DIR to start Securiq AI alongside Securiq.`);
}

console.log('\nStarting Securiq Unified Stack:');
for (const svc of services) {
  console.log(`  - ${svc.name.padEnd(14)} -> ${svc.url}`);
}
console.log('');

const children = [];

for (const svc of services) {
  const child = spawn(svc.cmd, svc.args, {
    cwd: svc.cwd,
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: true,
    env: {
      ...process.env,
      PAPERCLIP_ALLOWED_HOSTNAMES: process.env.PAPERCLIP_ALLOWED_HOSTNAMES || 'localhost,127.0.0.1,securiq-ai.securiq.ai,testing-98349829348.securiq.co',
    },
  });

  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.log(`[${svc.name}] ${line}`);
    }
  });

  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.error(`[${svc.name}] ${line}`);
    }
  });

  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${svc.name}] exited with code ${code}`);
    }
  });

  children.push(child);
}

function shutdown() {
  for (const child of children) {
    child.kill('SIGINT');
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
