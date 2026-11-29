import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function serviceWorkerPlugin() {
  let root = process.cwd()
  let outDir = 'dist'
  let base = '/'

  return {
    name: 'daily-planner-service-worker',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = resolve(root, config.build.outDir)
      base = config.base.endsWith('/') ? config.base : `${config.base}/`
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
      // redirect index.html to the directory root still precache successfully.
      // Every path carries the deploy base so the worker works from a sub-path.
      const precache = outputFiles.map((file) =>
        file === '/index.html' ? base : `${base}${file.slice(1)}`,
      )

      const template = readFileSync(resolve(root, 'pwa/sw.js'), 'utf8')
      const hash = createHash('sha256')
      hash.update(template)
      for (const file of outputFiles) {
        hash.update(file)
        hash.update(readFileSync(join(outDir, file)))
      }
      const buildVersion = hash.digest('hex').slice(0, 12)

      const worker = template
        .replaceAll('__BASE__', base)
        .replaceAll('__BUILD_VERSION__', buildVersion)
        .replaceAll('__PRECACHE__', JSON.stringify(precache, null, 2))

      writeFileSync(join(outDir, 'sw.js'), worker)
    },
  }
}

export default defineConfig({
  // The app is published as a GitHub Pages project site, so every emitted
  // asset URL, the manifest and the service worker live under /daily-planner/.
  base: '/daily-planner/',
  plugins: [react(), serviceWorkerPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
})
