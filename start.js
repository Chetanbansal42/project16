'use strict';
const { spawn } = require('child_process');
const path = require('path');

const ROOT = __dirname;
const backendDir = path.join(ROOT, 'backend');
const frontendDir = path.join(ROOT, 'frontend');
const viteBin = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js');

function start(name, cmd, args, cwd) {
  const proc = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  proc.stdout.on('data', (d) => process.stdout.write(`[${name}] ${d}`));
  proc.stderr.on('data', (d) => process.stderr.write(`[${name} ERR] ${d}`));
  proc.on('exit', (code) => console.log(`[${name}] exited with code ${code}`));
  return proc;
}

start('INTERVIEWIQ BE', process.execPath, [path.join(backendDir, 'server.js')], backendDir);
start('INTERVIEWIQ FE', process.execPath, [viteBin, '--port', '5601', '--host', '0.0.0.0'], frontendDir);
