// 설치된 앱을 실제로 켜서 게임 첫 화면과 서버 연결을 확인한다
// 쓰는 법: node test/smoke.js <Orlando.exe 경로> <화면을 저장할 폴더>
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const [exe, out] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const p = spawn(exe, ['--remote-debugging-port=9333', '--enable-unsafe-swiftshader', ...(process.env.SMOKE_ARGS || '').split(' ').filter(Boolean)], { stdio: 'inherit' });
  let b;
  for (let i = 0; !b; i++) { try { b = await chromium.connectOverCDP('http://127.0.0.1:9333'); } catch (e) { if (i > 40) throw e; await sleep(1000); } }
  const page = b.contexts()[0].pages()[0];
  page.on('pageerror', (e) => console.log('페이지 오류:', e.message));
  await page.waitForFunction(() => window.__helloAt > 0, null, { timeout: 240000, polling: 1000 });
  await sleep(5000);
  const r = await page.evaluate(() => ({ url: location.href, three: !!window.THREE, ads: !!(window.adsbygoogle && window.adsbygoogle.loaded), build: window.__build || '', fails: window.__wsFails || 0 }));
  console.log(JSON.stringify(r));
  await page.screenshot({ path: path.join(out, 'game.png'), timeout: 120000 }).catch((e) => console.log('화면 저장 실패:', e.message));
  if (!r.three || r.ads) throw new Error('게임이 제대로 열리지 않음');
  const closed = new Promise((ok) => p.on('exit', ok));
  await page.close().catch(() => {});
  if (await Promise.race([closed.then(() => 0), sleep(30000).then(() => 1)])) throw new Error('창을 닫아도 앱이 끝나지 않음');
  console.log('확인 끝');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
