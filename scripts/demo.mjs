// One-command three-actor demo launcher.
//
//   npm run demo
//
// Starts the Next dev server, waits until it responds, then opens three browser
// tabs — one per actor — each on its own host so they keep independent sessions
// and auto-sign-in via /demo/login. No logging in/out or refreshing during the demo.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const PORT = process.env.PORT || "3000";
const ACTORS = [
  ["student", "Student"],
  ["instructor", "Instructor"],
  ["admin", "Admin"],
];

const urlFor = (actor) => `http://${actor}.localhost:${PORT}/demo/login?as=${actor}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function openUrl(url) {
  if (process.platform === "win32") {
    // Spawning npm.cmd / .bat directly throws EINVAL on modern Node for Windows,
    // so go through cmd.exe (ComSpec) to use its `start` builtin.
    const cmd = process.env.ComSpec || "cmd.exe";
    spawn(cmd, ["/c", "start", "", url], { stdio: "ignore", detached: true }).unref();
  } else if (process.platform === "darwin") {
    spawn("open", [url], { stdio: "ignore", detached: true }).unref();
  } else {
    spawn("xdg-open", [url], { stdio: "ignore", detached: true }).unref();
  }
}

async function waitReady(retries = 120) {
  const base = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(base, { redirect: "manual" });
      if (r.status) return true;
    } catch {
      /* not up yet */
    }
    await sleep(1000);
  }
  return false;
}

// 1) Start the Next dev server with the CURRENT node binary (avoids spawning
//    npm.cmd, which fails with EINVAL on Windows + recent Node).
const nextBin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
const dev = spawn(process.execPath, [nextBin, "dev"], {
  cwd: ROOT,
  stdio: "inherit",
  env: process.env,
});
dev.on("exit", (code) => process.exit(code ?? 0));
process.on("SIGINT", () => dev.kill("SIGINT"));

// 2) Once it's ready, open one tab per actor.
const ready = await waitReady();
if (!ready) {
  console.error("\n  Dev server did not become ready in time — open these manually:");
  for (const [actor] of ACTORS) console.error("   " + urlFor(actor));
} else {
  console.log("\n  Lumina — opening the three-actor demo:\n");
  for (const [actor, label] of ACTORS) {
    const u = urlFor(actor);
    console.log(`   - ${label.padEnd(11)} ${u}`);
    openUrl(u);
    await sleep(800); // stagger so they land as tabs in one window
  }
  console.log("\n  Each tab has its own session — no logout / refresh needed.");
  console.log("  Press Ctrl+C here to stop the server.\n");
}
