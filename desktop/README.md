# 오를란도 PC 설치판

`https://orlando.io.kr` 의 게임을 전용 창에서 여는 윈도우 앱(Electron)입니다. 게임은 서버에서 받으므로 **게임을 고쳐도 다시 설치할 필요가 없습니다.** 인터넷 연결은 필요합니다.

- F11 또는 Alt+Enter: 전체 화면, F5: 새로 고침. 창 크기와 전체 화면 여부는 기억합니다.
- 캐릭터는 이 앱 안에 따로 저장됩니다. 브라우저에서 하던 캐릭터는 게임 계정으로 로그인하면 이어집니다.
- 애드센스는 앱 안 광고를 허용하지 않아서 광고를 막아 둡니다.
- 설치 파일은 `.github/workflows/desktop.yml` 이 만들고, 윈도우에 설치해 켜 본 뒤 Releases 초안에 올립니다. 앱을 고치면 `package.json` 의 `version` 을 올리세요.
- 직접 켜 보기: `npm install && npm start` (다른 서버로 열려면 `ORLANDO_URL=http://localhost:3000/`)
