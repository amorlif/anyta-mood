import { spawn } from 'node:child_process'

const kids = [
  spawn('node', ['server/index.mjs'], { stdio: 'inherit', env: process.env }),
  spawn('npx', ['vite', '--host'], { stdio: 'inherit', env: process.env }),
]

function shutdown(code = 0) {
  for (const kid of kids) kid.kill('SIGTERM')
  process.exit(code)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
for (const kid of kids) {
  kid.on('exit', (code) => {
    if (code && code !== 0) shutdown(code)
  })
}
