const { spawn, execSync } = require('child_process');
const path = require('path');
const os = require('os');

const PORT = 5000;

/**
 * Finds PID of process listening on port 5000 and kills it safely.
 */
function killExistingPortProcess(port) {
  const isWin = os.platform() === 'win32';
  try {
    if (isWin) {
      // Windows: use netstat to find PID listening on port
      const output = execSync(`netstat -ano -p tcp`, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });
      const lines = output.split('\n');
      const pidsToKill = new Set();

      for (const line of lines) {
        if (line.includes(`:${port}`) && line.includes('LISTENING')) {
          const parts = line.trim().split(/\s+/);
          const pidStr = parts[parts.length - 1];
          const pid = parseInt(pidStr, 10);
          if (!isNaN(pid) && pid > 0 && pid !== process.pid) {
            pidsToKill.add(pid);
          }
        }
      }

      for (const pid of pidsToKill) {
        try {
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
          console.log(`[dev-starter] Closed existing process (PID ${pid}) on port ${port}`);
        } catch (e) {}
      }
    } else {
      // Linux/macOS: use lsof or fuser
      try {
        const output = execSync(`lsof -i :${port} -t`, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });
        const pids = output.trim().split('\n');
        for (const pStr of pids) {
          const pid = parseInt(pStr, 10);
          if (!isNaN(pid) && pid > 0 && pid !== process.pid) {
            execSync(`kill -9 ${pid}`, { stdio: 'ignore' });
            console.log(`[dev-starter] Closed existing process (PID ${pid}) on port ${port}`);
          }
        }
      } catch (lsofErr) {
        try {
          execSync(`fuser -k ${port}/tcp`, { stdio: 'ignore' });
        } catch (fuserErr) {}
      }
    }
  } catch (err) {
    // Port was likely not occupied, proceed normally
  }
}

// 1. Terminate existing process on port 5000 if running
killExistingPortProcess(PORT);

// 2. Short pause to ensure socket release
setTimeout(() => {
  const serverPath = path.resolve(__dirname, '../src/server.js');

  // Spawn node src/server.js
  const child = spawn(process.execPath, [serverPath], {
    stdio: 'inherit',
    cwd: path.resolve(__dirname, '..')
  });

  // Handle termination signals to cleanly shut down child process
  const cleanup = () => {
    if (child && !child.killed) {
      child.kill('SIGINT');
      child.kill('SIGTERM');
    }
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  process.on('exit', () => {
    if (child && !child.killed) {
      child.kill();
    }
  });

  child.on('exit', (code) => {
    process.exit(code || 0);
  });
}, 300);
