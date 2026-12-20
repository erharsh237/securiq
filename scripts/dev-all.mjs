import { spawn } from 'node:child_process';

const services = [
  { name: 'marketing', args: ['run', 'dev:marketing'] },
  { name: 'dashboard', args: ['run', 'dev:dashboard'] },
  { name: 'backend', args: ['run', 'dev:backend'] },
];

const children = [];

for (const svc of services) {
  const child = spawn('npm', svc.args, {
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: true,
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
