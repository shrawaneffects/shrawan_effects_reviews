import { spawn } from 'node:child_process';
import { loadEnvFiles } from './env.mjs';

loadEnvFiles();

const isWindows = process.platform === 'win32';
const nextBin = isWindows ? 'npx.cmd' : 'npx';

const apiChild = spawn(process.execPath, ['server/local-api.mjs'], {
  stdio: 'inherit',
  env: process.env,
});

const nextChild = spawn(nextBin, ['next', 'dev'], {
  stdio: 'inherit',
  env: process.env,
});

function shutdown(code = 0) {
  apiChild.kill();
  nextChild.kill();
  process.exit(code);
}

apiChild.on('exit', (code) => {
  if (code && code !== 0) shutdown(code);
});

nextChild.on('exit', (code) => {
  shutdown(code ?? 0);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
