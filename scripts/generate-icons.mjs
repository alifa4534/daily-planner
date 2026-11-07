// Regenerates the app icons in public/icons from a single SVG design.
// Playwright is a test-only tool here; see README for the install command.
import { chromium } from 'playwright'
import fs from 'node:fs'

const outputDir = 'public/icons'
fs.mkdirSync(outputDir, { recursive: true })

const icon = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1aab7e" />
      <stop offset="1" stop-color="#0b6a4d" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)" />
  <g fill="none" stroke="#ffffff" stroke-width="30" stroke-linecap="round">
    <path d="M256 108v34M256 370v34M108 256h34M370 256h34" />
    <path d="M151 151l24 24M337 337l24 24M151 361l24-24M337 175l24-24" />
  </g>
  <circle cx="256" cy="256" r="80" fill="#ffffff" />
  <path
    d="M220 257l26 26 48-52"
    fill="none"
    stroke="#0b6a4d"
    stroke-width="24"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>
`

const icons = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'icon-maskable-512.png', size: 512 },
  { file: 'apple-touch-icon.png', size: 180 },
]

const browser = await chromium.launch()
for (const { file, size } of icons) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    `<style>html,body{margin:0;width:100%;height:100%;overflow:hidden}svg{display:block;width:100%;height:100%}</style>${icon}`,
  )
  await page.screenshot({ path: `${outputDir}/${file}`, clip: { x: 0, y: 0, width: size, height: size } })
  await page.close()
  console.log(`wrote ${outputDir}/${file} (${size}x${size})`)
}
await browser.close()
