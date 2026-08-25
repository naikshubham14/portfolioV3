// Browser smoke test: scroll the full journey, jiggle past the terminal
// threshold, and fail if the React tree crashes (white-screen regression).
// Usage: node scripts/smoke-scroll.mjs [url]   (dev server must be running)
import puppeteer from 'puppeteer-core'

const url = process.argv[2] ?? 'http://localhost:5173'
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--window-size=1440,900'],
})
const page = await browser.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.goto(url, { waitUntil: 'networkidle2' })
await new Promise((r) => setTimeout(r, 3000))
const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
for (let i = 1; i <= 20; i++) {
  await page.evaluate((y) => scrollTo(0, y), (max * i) / 20)
  await new Promise((r) => setTimeout(r, 100))
}
for (let i = 0; i < 15; i++) {
  await page.evaluate((y) => scrollTo(0, y), i % 2 ? max : max * 0.85)
  await new Promise((r) => setTimeout(r, 120))
}
await new Promise((r) => setTimeout(r, 1000))
const rootChildren = await page.evaluate(() => document.getElementById('root').childElementCount)
await browser.close()
if (errors.length || rootChildren === 0) {
  console.error('SMOKE FAIL', { errors, rootChildren })
  process.exit(1)
}
console.log('smoke ok — no page errors, root intact')
