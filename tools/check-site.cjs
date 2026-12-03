// Site checks: rendering at 375/768/1440 px, horizontal overflow, missing assets,
// internal links and anchors, basic accessibility rules, and screenshots.
// Requires Node 18+ and Playwright (npm i -D playwright). Optional: axe-core.
// Usage: node tools/check-site.cjs [--shots=dir]
const path = require("node:path");
const fs = require("node:fs");
const { chromium } = require("playwright");
const { serve } = require("../preview-server.cjs");
let axeSource = null;
try { axeSource = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); } catch {}
const shotDir = (process.argv.find(a => a.startsWith("--shots=")) || "").split("=")[1];
const PORT = 4199, BASE = `http://127.0.0.1:${PORT}`;
const pages = ["/", "/dossier/", "/dossier"]; // last one tests direct load without trailing slash
const widths = [375, 768, 1440];
const problems = [];
(async () => {
  const server = serve(PORT);
  const browser = await chromium.launch();
  for (const scheme of ["light", "dark"]) for (const w of widths) for (const p of pages) {
    if (scheme === "dark" && p === "/dossier") continue;
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, colorScheme: scheme });
    const failed = [];
    page.on("response", r => { if (r.url().startsWith(BASE) && r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    page.on("requestfailed", r => { if (r.url().startsWith(BASE)) failed.push(`failed ${r.url()}`); });
    page.on("pageerror", e => failed.push(`js error ${e.message}`));
    const res = await page.goto(BASE + p, { waitUntil: "networkidle" });
    const tag = `${p} @${w}px ${scheme}`;
    if (!res || res.status() !== 200) problems.push(`${tag}: HTTP ${res && res.status()}`);
    failed.forEach(f => problems.push(`${tag}: ${f}`));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) problems.push(`${tag}: horizontal overflow ${overflow}px`);
    const fontsOk = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === "loaded").map(f => f.family); });
    if (process.env.CHECK_FONTS && (!fontsOk.some(f => /Inter/.test(f)) || !fontsOk.some(f => /Source Serif/.test(f)))) problems.push(`${tag}: web fonts not loaded (${fontsOk})`);
    if (scheme === "light" && w === 1440) {
      // headings in order, one h1, images have alt, internal anchors resolve
      const a11y = await page.evaluate(() => {
        const out = []; const hs = [...document.querySelectorAll("h1,h2,h3,h4")].map(h => +h.tagName[1]);
        if (hs.filter(l => l === 1).length !== 1) out.push("expected exactly one h1");
        hs.forEach((l, i) => { if (i && l - hs[i - 1] > 1) out.push(`heading level jump h${hs[i - 1]}→h${l}`); });
        document.querySelectorAll("img:not([alt])").forEach(i => out.push(`img without alt ${i.src}`));
        document.querySelectorAll('a[href^="#"]').forEach(a => { const id = a.getAttribute("href").slice(1); if (id && !document.getElementById(id)) out.push(`broken anchor ${a.getAttribute("href")}`); });
        return out;
      });
      a11y.forEach(x => problems.push(`${tag}: ${x}`));
      const links = await page.$$eval("a[href]", as => as.map(a => a.href).filter(h => h.startsWith(location.origin)));
      for (const l of [...new Set(links)]) {
        const [u, hash] = l.split("#");
        const r = await page.request.get(u);
        if (r.status() !== 200) { problems.push(`${tag}: link ${l} → ${r.status()}`); continue; }
        if (hash) { const html = await r.text(); if (!html.includes(`id="${hash}"`)) problems.push(`${tag}: link ${l} → missing #${hash}`); }
      }
      if (axeSource) {
        await page.addScriptTag({ content: axeSource });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] })).violations.map(v => `${v.id} (${v.nodes.length})`));
        v.forEach(x => problems.push(`${tag}: axe ${x}`));
      }
      // keyboard: first Tab focuses the skip link and it is visible
      await page.keyboard.press("Tab");
      const skip = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return a.classList.contains("skip-link") && r.top >= 0; });
      if (!skip) problems.push(`${tag}: skip link not first/visible on focus`);
      await page.evaluate(() => document.activeElement.blur());
    }
    if (w === 375 && scheme === "light" && p === "/") {
      const ok = await page.evaluate(() => { const b = document.getElementById("nav-toggle"); b.click(); const open = document.getElementById("site-nav").classList.contains("open") && b.getAttribute("aria-expanded") === "true"; b.click(); return open; });
      if (!ok) problems.push(`${tag}: mobile menu toggle failed`);
    }
    if (shotDir && p !== "/dossier") {
      fs.mkdirSync(shotDir, { recursive: true });
      await page.screenshot({ path: path.join(shotDir, `${p === "/" ? "home" : "dossier"}-${w}-${scheme}.png`), fullPage: true });
    }
    await page.close();
  }
  // 404 page
  const p4 = await browser.newPage(); const r4 = await p4.goto(BASE + "/no-such-page");
  if (r4.status() !== 404 || !(await p4.textContent("h1")).includes("not found")) problems.push("404 page not served");
  await browser.close(); server.close();
  if (problems.length) { console.error("FAILED\n- " + problems.join("\n- ")); process.exit(1); }
  console.log(`OK: ${pages.length} pages × ${widths.length} widths × light/dark checked${axeSource ? " (with axe-core)" : ""}.`);
})().catch(e => { console.error(e); process.exit(1); });
