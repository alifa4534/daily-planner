import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function serviceWorkerPlugin() {
  let root = process.cwd()
  let outDir = 'dist'

  return {
    name: 'daily-planner-service-worker',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = resolve(root, config.build.outDir)
    },
    closeBundle() {
      const files = []
      const walk = (directory) => {
        for (const entry of readdirSync(directory, { withFileTypes: true })) {
          const fullPath = join(directory, entry.name)
          if (entry.isDirectory()) walk(fullPath)
          else files.push(fullPath)
        }
      }
      walk(outDir)

      const outputFiles = files
        .map((file) => `/${relative(outDir, file).split(sep).join('/')}`)
        .filter((file) => file !== '/sw.js' && !file.endsWith('.map'))
        .sort()
      // Fetch the app shell from the start URL so hosts that rewrite or
      // redirect /index.html to / still precache successfully.
      const precache = outputFiles.map((file) => (file === '/index.html' ? '/' : file))

      const template = readFileSync(resolve(root, 'pwa/sw.js'), 'utf8')
      const hash = createHash('sha256')
      hash.update(template)
      for (const file of outputFiles) {
        hash.update(file)
        hash.update(readFileSync(join(outDir, file)))
      }
      const buildVersion = hash.digest('hex').slice(0, 12)

      const worker = template
        .replaceAll('__BUILD_VERSION__', buildVersion)
        .replaceAll('__PRECACHE__', JSON.stringify(precache, null, 2))

      writeFileSync(join(outDir, 'sw.js'), worker)
    },
  }
}

export default defineConfig({
  plugins: [react(), serviceWorkerPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
})
