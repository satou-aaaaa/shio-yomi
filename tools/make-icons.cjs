// アプリのアイコン（icon-192.png・icon-512.png）を作る。紺の地に、海の波と、上に月。
// 使い方: node tools/make-icons.cjs（qa/ の playwright を使う）
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "qa", "node_modules", "playwright"));
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const s of [192, 512]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#123554"/>
      <g stroke-linecap="round"><circle cx="66" cy="30" r="14" fill="#f6d77a"/><circle cx="72" cy="25" r="12" fill="#123554"/><path d="M8 58 q8 -8 16 0 t16 0 t16 0 t16 0 t16 0 V92 H8 Z" fill="#7fc4ef" stroke="none"/><path d="M8 58 q8 -8 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#fffdf7" stroke-width="5"/><path d="M8 74 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#2f6fae" stroke-width="4"/></g></svg></body>`);
    await p.screenshot({ path: path.join(__dirname, "..", `icon-${s}.png`), clip: { x: 0, y: 0, width: s, height: s } });
  }
  await b.close();
})();
