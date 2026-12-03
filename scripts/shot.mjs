#!/usr/bin/env node
/**
 * Screenshot a page of the running dev server with its own headless Chromium.
 *
 *   npm run shot -- <path-or-url> [--out shots/name.png] [--w 1440] [--h 900]
 *                  [--theme light|dark] [--as reader1@example.com] [--full]
 *                  [--wait 800] [--click "<selector>"]… [--hover "<selector>"]
 *                  [--scroll <px>] [--eval "<js>"] [--press "<key>"]
 *                  [--fill "<selector>=<text>"] [--reduced-motion]
 *                  [--cookie-notice] [--dpr 1] [--base http://localhost:3000]
 *   npm run shot:matrix -- <path> [--as …]   (390/820/1440 × light/dark)
 *
 * Actions (--click, --hover, --scroll, --eval, --press, --fill) run in the order
 * given, each followed by a short settle. Prints the PNG path, then any console
 * errors, page errors and failed requests.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontEnd = path.resolve(here, "..");
const projectRoot = path.resolve(frontEnd, "..");
const shotsDir = path.join(projectRoot, ".local", "shots");

const TOKEN_COOKIE = "teacat-books-user-token";
const CONSENT_COOKIE = "teacat-cookie-consent";
const ACTIONS = new Set(["click", "hover", "scroll", "eval", "press", "fill"]);

function parse(argv) {
  const opts = { w: 1440, h: 900, theme: "light", wait: 800, actions: [], base: "http://localhost:3000", dpr: 1 };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) {
      positional.push(a);
      continue;
    }
    const key = a.slice(2);
    const flag = ["full", "reduced-motion", "matrix", "cookie-notice", "help"].includes(key);
    const value = flag ? true : argv[++i];
    if (ACTIONS.has(key)) opts.actions.push({ type: key, value });
    else opts[key] = value;
  }
  opts.target = positional[0];
  opts.w = Number(opts.w);
  opts.h = Number(opts.h);
  opts.wait = Number(opts.wait);
  opts.dpr = Number(opts.dpr);
  return opts;
}

function slugify(target) {
  const u = new URL(target, "http://x");
  let s = (u.pathname + (u.search ? `_${u.search.slice(1)}` : "")).replace(/^\/+|\/+$/g, "");
  s = s.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
  return (s || "home").slice(0, 80);
}

/** Mint a session token for a seeded account (see docs/upgrade/seed-data.md). */
function mintToken(email) {
  const script = path.join(projectRoot, "back-end", "scripts", "seed", "token.mjs");
  if (!existsSync(script)) {
    throw new Error(`--as needs ${script} (see docs/upgrade/seed-data.md).`);
  }
  const out = execFileSync("node", [script, email], {
    cwd: path.join(projectRoot, "back-end"),
    // token.mjs only ever talks to the local database (its own guard).
    env: { ...process.env, SEED_MONGODB_URL: "mongodb://127.0.0.1:27018/teacat-books" },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const token = out
    .trim()
    .split(/\s+/)
    .reverse()
    .find((t) => /^[A-Za-z0-9._-]{20,}$/.test(t));
  if (!token) throw new Error(`Could not read a token from the minting script output for ${email}.`);
  return token;
}

async function shoot(browser, opts, { w, h, theme, out }) {
  const url = /^https?:\/\//.test(opts.target) ? opts.target : new URL(opts.target, opts.base).toString();
  const mobile = w < 768;
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: opts.dpr,
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: theme === "dark" ? "dark" : "light",
    reducedMotion: opts["reduced-motion"] ? "reduce" : "no-preference",
  });
  const host = new URL(url).hostname;
  const cookies = [];
  if (!opts["cookie-notice"]) cookies.push({ name: CONSENT_COOKIE, value: "accepted", domain: host, path: "/" });
  if (opts.token) cookies.push({ name: TOKEN_COOKIE, value: opts.token, domain: host, path: "/" });
  if (cookies.length) await context.addCookies(cookies);
  await context.addInitScript((t) => {
    try {
      localStorage.setItem("teacat-theme", t);
    } catch {}
  }, theme);

  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console.error: ${m.text()}`);
    else if (m.type() === "warning" && /hydrat|key prop|Warning:/i.test(m.text())) problems.push(`console.warn: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => {
    const f = r.failure()?.errorText || "";
    if (/ERR_ABORTED/.test(f) && /_rsc=|\/_next\//.test(r.url())) return;
    problems.push(`requestfailed: ${r.method()} ${r.url()} ${f}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && !/favicon/.test(r.url())) problems.push(`http ${r.status()}: ${r.request().method()} ${r.url()}`);
  });

  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 90_000 });
  } catch (e) {
    problems.push(`goto: ${e.message.split("\n")[0]}`);
  }
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  // The Next dev badge sits over the tab bar; it is not part of the app.
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => {});
  if (opts.full) {
    // Walk the page so lazy images and in-view effects load, then return to the top.
    await page
      .evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight * 0.8) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
      })
      .catch(() => {});
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  }
  await page.waitForTimeout(opts.wait);

  for (const act of opts.actions) {
    try {
      if (act.type === "click") await page.click(act.value, { timeout: 10_000 });
      else if (act.type === "hover") await page.hover(act.value, { timeout: 10_000 });
      else if (act.type === "scroll") await page.evaluate((y) => window.scrollTo(0, Number(y)), act.value);
      else if (act.type === "eval") await page.evaluate(act.value);
      else if (act.type === "press") await page.keyboard.press(act.value);
      else if (act.type === "fill") {
        const idx = act.value.lastIndexOf("="); // selectors may contain "=" too
        await page.fill(act.value.slice(0, idx), act.value.slice(idx + 1), { timeout: 10_000 });
      }
    } catch (e) {
      problems.push(`${act.type} ${act.value}: ${e.message.split("\n")[0]}`);
    }
    await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(Math.max(450, Math.min(opts.wait, 1200)));
  }

  mkdirSync(path.dirname(out), { recursive: true });
  await page.screenshot({ path: out, fullPage: !!opts.full });
  await context.close();
  return problems;
}

async function main() {
  const opts = parse(process.argv.slice(2));
  if (!opts.target || opts.help) {
    console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("*/")[0]);
    process.exit(opts.target ? 0 : 1);
  }
  if (opts.as) opts.token = mintToken(opts.as);

  const browser = await chromium.launch();
  const slug = slugify(opts.target) + (opts.as ? `-as-${String(opts.as).split("@")[0]}` : "");
  const runs = opts.matrix
    ? [390, 820, 1440].flatMap((w) => ["light", "dark"].map((theme) => ({ w, theme, h: w < 768 ? 844 : w < 1024 ? 1180 : 900 })))
    : [{ w: opts.w, h: opts.h, theme: opts.theme }];

  let failed = false;
  for (const r of runs) {
    const out =
      opts.out && !opts.matrix
        ? path.resolve(projectRoot, ".local", opts.out.replace(/^\.local\//, ""))
        : path.join(shotsDir, `${slug}-${r.w}-${r.theme}.png`);
    const problems = await shoot(browser, opts, { ...r, out });
    console.log(out);
    for (const p of problems) {
      failed = true;
      console.log(`  ! ${p}`);
    }
  }
  await browser.close();
  process.exitCode = failed ? 0 : 0;
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
