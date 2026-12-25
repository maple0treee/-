// 오를란도 윈도우 설치형: orlando.io.kr 의 게임을 전용 창에서 연다
// 게임 자체는 서버에서 받으므로, 게임을 고쳐도 이 앱을 다시 설치할 필요가 없다
const { app, BrowserWindow, Menu, screen, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const GAME = (!app.isPackaged && process.env.ORLANDO_URL) || 'https://orlando.io.kr/';
const ORIGIN = new URL(GAME).origin;
const OFFLINE = path.join(__dirname, 'offline.html');

app.setPath('userData', path.join(app.getPath('appData'), 'Orlando'));
app.setAppUserModelId('kr.io.orlando.desktop');
app.commandLine.appendSwitch('force_high_performance_gpu');   // 그래픽 카드가 둘인 노트북에서 빠른 쪽을 쓴다

const urlOf = (u) => { try { return new URL(u); } catch (e) { return null; } };
const isGame = (u) => { const x = urlOf(u); return !!x && x.origin === ORIGIN && x.pathname === '/'; };
const openOutside = (u) => { const x = urlOf(u); if (x && /^(https?|mailto):$/.test(x.protocol)) shell.openExternal(x.href); };

// ---------- 창 크기 기억 ----------
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function readState() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8')), b = s.bounds;
    const seen = b && screen.getAllDisplays().some(({ workArea: w }) => b.x < w.x + w.width - 80 && b.x + b.width > w.x + 80 && b.y >= w.y - 20 && b.y < w.y + w.height - 80);
    return { bounds: seen ? b : null, max: s.max !== false, full: !!s.full };
  } catch (e) { return { bounds: null, max: true, full: false }; }
}
function writeState(w) {
  try { fs.writeFileSync(stateFile(), JSON.stringify({ bounds: w.getNormalBounds(), max: w.isMaximized(), full: w.isFullScreen() })); } catch (e) {}
}

let win = null, quitT = 0;
function createWindow() {
  clearTimeout(quitT);
  const st = readState();
  win = new BrowserWindow({
    width: 1280, height: 800, ...(st.bounds || {}), minWidth: 800, minHeight: 500,
    title: '오를란도', icon: path.join(__dirname, 'icon.png'), backgroundColor: '#241e17', show: false, fullscreen: st.full,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  const w = win, wc = w.webContents;
  if (st.max && !st.full) w.maximize();
  w.show();

  w.on('page-title-updated', (e) => e.preventDefault());   // 검색용 긴 제목 대신 '오를란도'
  w.on('close', () => writeState(w));
  w.on('closed', () => { if (win === w) win = null; });

  wc.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown' || k.isAutoRepeat) return;
    if (k.key === 'F11' || (k.alt && k.key === 'Enter')) { e.preventDefault(); w.setFullScreen(!w.isFullScreen()); }
    else if (k.key === 'F5') { e.preventDefault(); wc.loadURL(GAME); }
  });

  // 소개·약관 같은 글 페이지와 바깥 링크는 평소 쓰는 브라우저에서 연다
  wc.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  wc.on('will-navigate', (e) => { if (!isGame(e.url)) { e.preventDefault(); openOutside(e.url); } });

  wc.on('did-fail-load', (e, code, desc, url, main) => {
    if (main && code !== -3) w.loadFile(OFFLINE, { query: { to: GAME } });   // -3: 새로 고침 등으로 스스로 멈춘 것
  });
  wc.on('render-process-gone', (e, d) => { if (d.reason !== 'clean-exit' && !w.isDestroyed()) wc.loadURL(GAME); });

  wc.loadURL(GAME);
}

function setupSession() {
  const s = session.defaultSession;
  // 애드센스는 앱 안에 넣은 웹 화면에 광고를 띄우는 것을 막고 있어서, 설치형에서는 광고를 부르지 않는다
  s.webRequest.onBeforeRequest({ urls: ['*://*.googlesyndication.com/*', '*://*.doubleclick.net/*'] }, (d, cb) => cb({ cancel: true }));
  const OK = new Set(['pointerLock', 'fullscreen', 'media', 'speaker-selection', 'clipboard-sanitized-write', 'keyboardLock']);
  const ours = (u) => { const x = urlOf(u); return !!x && x.origin === ORIGIN; };
  s.setPermissionRequestHandler((wc, perm, cb, d) => cb(OK.has(perm) && ours(d.requestingUrl || wc.getURL()) && !(d.mediaTypes || []).includes('video')));
  s.setPermissionCheckHandler((wc, perm, origin) => OK.has(perm) && ours(origin));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    if (!win) return createWindow();
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(() => { Menu.setApplicationMenu(null); setupSession(); createWindow(); });
  // 창을 닫을 때 게임이 계정에 마지막 저장을 보내므로, 다 보낼 때까지 잠깐 기다렸다가 끝낸다
  app.on('window-all-closed', () => { quitT = setTimeout(() => app.quit(), 3000); });
}
