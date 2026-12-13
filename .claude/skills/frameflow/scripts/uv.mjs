// Optional production tools need Python. Bootstrap uv without changing system PATH.
import fs from "node:fs";
import path from "node:path";
import { spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { home } from "./runtime.mjs";

const digests = {
  "aarch64-apple-darwin":
    "fd5de59c5e2bb987ee79ecfc4176973a0ad0befa8a8833e2dbf09a17678a6c21",
  "x86_64-apple-darwin":
    "75e3ab5a3697d6dcc63c1a164d22e1737b7f3d14f81ee0a139eae6727f95def5",
  "aarch64-unknown-linux-gnu":
    "9c7ffc5ef480251577f6388ef1c09b5d717a61df5b23bdbd03ebf63ee9102767",
  "x86_64-unknown-linux-gnu":
    "0bfe1e1319fcf977189b2cae1e39de6525f9412714a580b5c6d209d03e7dceab",
  "x86_64-pc-windows-msvc":
    "acd56d3aa1f34368c52f7f5d3230abdf3e17f43247c396c0096821f5219b5c6c",
};
export function ensureUv() {
  const win = process.platform === "win32";
  const os = {
    win32: "pc-windows-msvc",
    linux: "unknown-linux-gnu",
    darwin: "apple-darwin",
  }[process.platform];
  const target =
    (process.arch === "arm64" && !win ? "aarch64" : "x86_64") + "-" + os;
  const base = path.join(home, "uv-0.13.15");
  process.env.PATH = base + path.delimiter + process.env.PATH;
  if (spawnSync("uv", ["--version"]).status === 0 || !digests[target]) return;
  const tmp = fs.mkdtempSync(path.join(home, "uv-download-"));
  try {
    const file = "uv-" + target + (win ? ".zip" : ".tar.gz");
    execFileSync(
      "curl",
      [
        "-fsSL",
        "--max-time",
        "180",
        "-o",
        file,
        "https://github.com/astral-sh/uv/releases/download/0.13.15/" + file,
      ],
      { cwd: tmp },
    );
    if (
      createHash("sha256")
        .update(fs.readFileSync(path.join(tmp, file)))
        .digest("hex") !== digests[target]
    )
      throw Error("uv checksum failed");
    execFileSync("tar", ["-xf", file], { cwd: tmp });
    fs.mkdirSync(base, { recursive: true });
    fs.copyFileSync(
      path.join(tmp, win ? "uv.exe" : "uv-" + target + "/uv"),
      path.join(base, win ? "uv.exe" : "uv"),
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
