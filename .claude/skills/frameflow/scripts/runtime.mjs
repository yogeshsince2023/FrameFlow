import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

export const home = path.resolve(
  process.env.FRAMEFLOW_HOME || path.join(os.homedir(), ".frameflow"),
);
const lock = fs.readFileSync(
  new URL("./runtime/package-lock.json", import.meta.url),
);
const version = createHash("sha256").update(lock).digest("hex").slice(0, 12);
const dir = path.join(
  home,
  [process.platform, process.arch, version].join("-"),
);
const req = createRequire(path.join(dir, "package.json"));
export function runtime(install = true) {
  if (!fs.existsSync(path.join(dir, ".ready"))) {
    if (!install) throw Error("Run setup or create to prepare the renderer");
    if (fs.existsSync(dir)) throw Error("Incomplete runtime at " + dir);
    fs.mkdirSync(home, { recursive: true });
    const tmp = fs.mkdtempSync(path.join(home, "install-"));
    try {
      for (const file of ["package.json", "package-lock.json"])
        fs.copyFileSync(
          new URL("./runtime/" + file, import.meta.url),
          path.join(tmp, file),
        );
      const npm = process.platform === "win32" ? "cmd.exe" : "npm";
      const prefix =
        process.platform === "win32" ? ["/d", "/c", "npm.cmd"] : [];
      const r = spawnSync(
        npm,
        [
          ...prefix,
          "ci",
          "--ignore-scripts",
          "--no-audit",
          "--no-fund",
          "--include=optional",
        ],
        {
          cwd: tmp,
          stdio: "inherit",
          timeout: 300000,
        },
      );
      if (r.status !== 0)
        throw Error("Could not download renderer. Check npm access and retry.");
      fs.writeFileSync(path.join(tmp, ".ready"), "");
      if (!fs.existsSync(dir)) fs.renameSync(tmp, dir);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  const canvas = req("@napi-rs/canvas");
  const ffmpeg = req("@ffmpeg-installer/ffmpeg").path;
  const ffprobe = req("@ffprobe-installer/ffprobe").path;
  for (const exe of [ffmpeg, ffprobe]) {
    if (process.platform !== "win32") fs.chmodSync(exe, 0o755);
    if (spawnSync(exe, ["-version"]).status !== 0)
      throw Error("Cannot execute " + exe);
  }
  return { canvas, ffmpeg, ffprobe };
}
