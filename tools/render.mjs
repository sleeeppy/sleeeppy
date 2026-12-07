// Renders the README images from the live portfolio (images + /js/data.js), so the
// profile stays in step with sleeeppy.vercel.app. Output: assets/*.png at 2x.
//   cd tools && npm i playwright && npx playwright install chromium && node render.mjs
// Every image carries 8 px of transparent padding, so images placed side by side
// at 100 / 50 / 33.33 / 25 % widths line up with 16 px gaps.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const SITE = "https://sleeeppy.vercel.app";
const OUT = new URL("../assets/", import.meta.url).pathname;
const PAD = 8;
mkdirSync(OUT, { recursive: true });

const CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: transparent; }
  body { font-family: "Pretendard Variable", Pretendard, sans-serif; -webkit-font-smoothing: antialiased; color: #f0f6fc; }
  .pad { display: inline-block; padding: ${PAD}px; }
  .card { position: relative; overflow: hidden; border-radius: 14px; background: #161b22; border: 1px solid #30363d; }
  .dim { color: #8b949e; }
  .mono { font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, monospace; }
  .arrow { position: absolute; right: 18px; top: 50%; width: 30px; height: 30px; margin-top: -15px; }
  .pill { display: inline-block; padding: 3px 9px 4px; border-radius: 30px; font-size: 12px; font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; }
  .pill.green { background: #21ffc0; color: #0a0a0a; }
  .pill.gray { background: #21262d; color: #c9d1d9; border: 1px solid #30363d; }
`;
const arrow = (c = "#6e7681") => `<svg class="arrow" viewBox="0 0 30 30"><path d="M10 20 L20 10 M12 10 L20 10 L20 18" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const b = await chromium.launch();
const page = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 900 } });
await page.goto(SITE + "/", { waitUntil: "domcontentloaded" });
const { P, GAMES, OTHERS } = await page.evaluate(async () => {
  const m = await import("/js/data.js");
  return { P: m.P, GAMES: m.GAMES, OTHERS: m.OTHERS };
});

const shot = async (name, body) => {
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
    <style>${CSS}</style></head><body><div class="pad" id="r">${body}</div></body></html>`, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  await (await page.$("#r")).screenshot({ path: `${OUT}${name}.png`, omitBackground: true });
  console.log("wrote", name);
};

/* banner: every game, two drifting rows behind the name */
{
  const tiles = (keys) => keys.map((k) => `<img src="${P[k].img}" style="width:196px;height:116px;object-fit:cover;border-radius:10px;flex:none">`).join("");
  // each row shows about five tiles; the first tile of row two sits mostly off the left edge
  const top = [...GAMES.slice(0, 5), GAMES[9]], bottom = [GAMES[4], ...GAMES.slice(5)];
  await shot("banner", `
    <div class="card" style="width:984px;height:280px;background:#0a0a0a;border-color:#262b33">
      <div style="position:absolute;left:-60px;top:16px;display:flex;gap:12px">${tiles(top)}</div>
      <div style="position:absolute;left:-160px;top:148px;display:flex;gap:12px">${tiles(bottom)}</div>
      <div style="position:absolute;inset:0;background:radial-gradient(60% 70% at 50% 50%, rgba(10,10,10,.92) 30%, rgba(10,10,10,.55) 75%, rgba(10,10,10,.35))"></div>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
        <div style="display:flex;align-items:center;gap:14px">
          <span style="font-size:76px;font-weight:600;letter-spacing:-0.055em;line-height:1">Sleeeppy</span>
          <img src="/assets/stickers/1.svg" style="width:64px;transform:rotate(10deg) translateY(-6px);filter:drop-shadow(0 8px 14px rgba(0,0,0,.6))">
        </div>
        <div style="margin-top:16px;font-size:20px;font-weight:500;letter-spacing:-0.02em;color:#c9d1d9">game developer &amp; TA <span class="dim">·</span> based in korea</div>
      </div>
    </div>`);
}

/* one card per game, linked to its project page */
for (const k of GAMES) {
  const p = P[k];
  const award = p.award ? p.award.replace(/\s*\(.*\)$/, "") : "";
  const meta = [p.meta[0], p.meta[1], p.meta[2]].filter(Boolean).join(" · ");
  const sub = p.event?.[0] || p.roles;
  await shot(`game-${k}`, `
    <div class="card" style="width:484px">
      <img src="${p.img}" style="display:block;width:484px;height:250px;object-fit:cover">
      <div style="padding:16px 18px 18px">
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          <span style="font-size:20px;font-weight:700;letter-spacing:-0.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.title)}</span>
          ${award ? `<span class="pill green">${esc(award)}</span>` : ""}
        </div>
        <div class="dim" style="margin-top:7px;font-size:13.5px;letter-spacing:-0.01em">${esc(meta)}</div>
        <div class="dim" style="margin-top:3px;font-size:13.5px;letter-spacing:-0.01em;opacity:.75">${esc(sub)}</div>
      </div>
    </div>`);
}

/* side projects: small cards with a thumb, plus one that opens /others */
const SHORT = {
  screenmate: "바탕화면 MMD 캐릭터 앱",
  mochi: "맥북 노치 다이나믹 아일랜드",
  ocs: "일러스트 → Spine 스켈레톤",
  psd2live: "PSD → Live2D 오픈소스 기여",
  figure: "피규어 시세 분석 앱",
};
const small = (thumb, title, line1, line2) => `
  <div class="card" style="width:317px;height:92px;display:flex;align-items:center;gap:14px;padding:0 48px 0 14px">
    ${thumb}
    <div style="min-width:0">
      <div style="font-size:16px;font-weight:700;letter-spacing:-0.02em">${esc(title)}</div>
      <div class="dim" style="margin-top:5px;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(line1)}</div>
      <div class="dim mono" style="margin-top:3px;font-size:11px;opacity:.8">${esc(line2)}</div>
    </div>
    ${arrow()}
  </div>`;
for (const k of OTHERS) {
  const p = P[k];
  await shot(`other-${k}`, small(`<img src="${p.img}" style="width:64px;height:64px;border-radius:10px;object-fit:cover;flex:none">`, p.title, SHORT[k], p.meta.slice(1).join(" · ")));
}
await shot("other-all", small(`<img src="/assets/img/others.webp" style="width:64px;height:64px;border-radius:10px;object-fit:cover;flex:none">`, "전체 보기", "포트폴리오의 others", "sleeeppy.vercel.app/others"));

/* contact */
await shot("contact-portfolio", `
  <div class="card" style="width:984px;height:96px;background:#161b22 radial-gradient(420px 220px at 900px -10px, rgba(201,209,217,.16), transparent)">
    <div style="position:absolute;left:30px;top:22px;font-size:28px;font-weight:700;letter-spacing:-0.035em">Portfolio</div>
    <div class="dim mono" style="position:absolute;left:31px;top:58px;font-size:14px">sleeeppy.vercel.app</div>
    <svg style="position:absolute;right:26px;top:24px" width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="23.5" fill="#21262d" stroke="#484f58"/><path d="M17 31 L31 17 M19.2 17 L31 17 L31 28.8" fill="none" stroke="#f0f6fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </div>`);
const mail = `<svg viewBox="0 0 24 24" width="17" height="17"><rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="none" stroke="#0a0a0a" stroke-width="2"/><path d="M3.5 6.5 L12 13 L20.5 6.5" fill="none" stroke="#0a0a0a" stroke-width="2" stroke-linejoin="round"/></svg>`;
const icon = (name) => `<span style="display:block;width:17px;height:17px;background:#fff;-webkit-mask:url(/assets/icons/${name}.svg) center/contain no-repeat"></span>`;
const CONTACT = [
  ["email", "Email", "matrix@jqklabs.com", "#21ffc0", mail],
  ["youtube", "YouTube", "@sleeeep_", "#ff0033", icon("youtube")],
  ["instagram", "Instagram", "@gksrxf_", "linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)", icon("instagram")],
  ["discord", "Discord", "@gxsrxf_", "#5865f2", icon("discord")],
];
for (const [k, title, handle, bg, ico] of CONTACT) {
  await shot(`contact-${k}`, `
    <div class="card" style="width:234px;height:64px;display:flex;align-items:center;gap:12px;padding:0 40px 0 14px">
      <span style="display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:${bg};flex:none">${ico}</span>
      <div style="min-width:0">
        <div style="font-size:15px;font-weight:700;letter-spacing:-0.02em">${title}</div>
        <div class="dim" style="margin-top:3px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${handle}</div>
      </div>
      ${arrow()}
    </div>`);
}

await b.close();
