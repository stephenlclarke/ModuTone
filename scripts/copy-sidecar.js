// Stage the worker beside the local app and in the Tauri bundle inputs.
//
// Usage:
//   node scripts/copy-sidecar.js            (release profile)
//   node scripts/copy-sidecar.js --debug     (debug profile)

import { execSync } from "node:child_process";
import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

// Parse --debug flag
const profile = process.argv.includes("--debug") ? "debug" : "release";

// Detect the Rust host triple
const rustcOutput = execSync("rustc -vV", { encoding: "utf-8" });
const hostLine = rustcOutput
  .split("\n")
  .find((line) => line.startsWith("host:"));
if (!hostLine) {
  console.error("ERROR: Could not determine Rust host triple from `rustc -vV`");
  process.exit(1);
}
const triple = hostLine.replace("host:", "").trim();

// Platform-specific extension
const ext = process.platform === "win32" ? ".exe" : "";

const profileDir = join(root, "target", profile);
const src = join(profileDir, `modutone-worker${ext}`);

// Use a distinct name for both copies so Tauri can copy its sidecar without
// replacing the Cargo worker.
const sidecarName = "modutone-inference-worker";
const destDir = join(root, "src-tauri", "binaries");
const dest = join(destDir, `${sidecarName}-${triple}${ext}`);
const localSidecar = join(profileDir, `${sidecarName}${ext}`);

if (!existsSync(src)) {
  console.error(`ERROR: Worker binary not found at ${src}`);
  console.error(
    profile === "release"
      ? "Build the worker first: cargo build --release -p modutone-worker"
      : "Build the worker first: cargo build -p modutone-worker",
  );
  process.exit(1);
}

mkdirSync(destDir, { recursive: true });
for (const destination of [dest, localSidecar]) {
  copyFileSync(src, destination);
  console.log(`Copied sidecar (${profile}): ${src} -> ${destination}`);
}
