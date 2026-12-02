// Captures the install UI (banner, header button, homepage badges, installed state) for PR previews.
// Usage: npm run dev, then node scripts/landing-screenshots/install.cjs <outDir>
// Headless Chrome never offers installing, so a stand-in `beforeinstallprompt` event is fired.
const path = require('path');
const fs = require('fs');
const { setup, BASE, chromium } = require('./lib.cjs');
const OUT = process.argv[2] || path.join(__dirname, 'raw-install');
fs.mkdirSync(OUT, { recursive: true });

const fakePrompt = () => {
  window.addEventListener('load', () => setTimeout(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = async () => {};
    e.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' });
    window.dispatchEvent(e);
  }, 50));
};
const fakeStandalone = () => { Object.defineProperty(navigator, 'standalone', { get: () => true }); };

(async () => {
  const b = await chromium.launch();
  for (const theme of ['light', 'dark']) {
    for (const mobile of [false, true]) {
      const tag = `${theme}-${mobile ? 'phone' : 'desktop'}`;
      const { page, ctx } = await setup(b, { theme, mobile, scale: mobile ? 2 : 1 });
      if (!mobile) await page.setViewportSize({ width: 1280, height: 800 });
      await ctx.addInitScript(fakePrompt);
      // Second visit: the banner shows
      await page.evaluate(() => { sessionStorage.clear(); localStorage.setItem('ngu:visits', '1'); localStorage.removeItem('ngu:install-banner-dismissed-at'); localStorage.removeItem('ngu:pwa-installed'); });
      await page.goto(BASE + '/app/dataset/pnl?year=2026&month=10');
      await page.waitForTimeout(5500);
      await page.screenshot({ path: `${OUT}/banner-${tag}.png` });
      // Homepage hero and install section
      await page.goto(BASE + '/');
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${OUT}/home-hero-${tag}.png` });
      await page.evaluate(() => document.getElementById('app').scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${OUT}/home-section-${tag}.png` });
      // Installed on this device, viewed in the browser
      await page.evaluate(() => localStorage.setItem('ngu:pwa-installed', '1'));
      await ctx.close();
      const ctx2 = await b.newContext(mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: theme } : { viewport: { width: 1280, height: 800 }, colorScheme: theme });
      await ctx2.close();
    }
  }
  // Installed state: running as the app, user menu open
  for (const theme of ['light', 'dark']) {
    const { page, ctx } = await setup(b, { theme });
    await page.setViewportSize({ width: 1280, height: 800 });
    await ctx.addInitScript(fakeStandalone);
    await page.goto(BASE + '/app/dataset/pnl?year=2026&month=10');
    await page.waitForTimeout(2500);
    await page.getByRole('button', { name: 'User menu' }).click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/installed-menu-${theme}-desktop.png` });
    // Homepage once installed
    await page.goto(BASE + '/');
    await page.waitForTimeout(2000);
    await page.evaluate(() => document.getElementById('app').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/installed-home-${theme}-desktop.png` });
    await ctx.close();
  }
  // iPhone: banner and steps
  for (const theme of ['light', 'dark']) {
    const { page, ctx } = await setup(b, { theme, mobile: true, scale: 2 });
    await ctx.close();
    const ictx = await b.newContext({ ...require('playwright').devices['iPhone 14'], colorScheme: theme });
    const ip = await ictx.newPage();
    await ip.goto(BASE + '/app/?install');
    await ip.waitForTimeout(2500);
    await ip.screenshot({ path: `${OUT}/ios-banner-${theme}-phone.png` });
    await ip.getByRole('button', { name: 'Show me how' }).click();
    await ip.waitForTimeout(700);
    await ip.screenshot({ path: `${OUT}/ios-steps-${theme}-phone.png` });
    await ictx.close();
  }
  await b.close();
})();
