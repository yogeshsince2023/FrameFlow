import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "frameflow test "));
const skill = path.join(tmp, "read only skill");
fs.cpSync(path.resolve(".claude/skills/frameflow"), skill, { recursive: true });
const win = process.platform === "win32";
const launcher = path.join(skill, "scripts", win ? "run.ps1" : "run.sh");
const ff = (...args) =>
  execFileSync(
    win ? "powershell.exe" : "sh",
    [
      ...(win ? ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"] : []),
      launcher,
      ...args,
    ],
    {
      cwd: tmp,
      env: {
        ...process.env,
        FRAMEFLOW_HOME: path.join(tmp, "private runtime"),
      },
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
try {
  console.log(ff("create", "first cut"));
  assert.match(ff("doctor"), /Ready/);
  assert.match(ff("pro", "build_video.mjs", "--list"), /youtube/);
  assert.throws(() => ff("create", "first cut"), /EEXIST/);
  const dir = path.join(tmp, "first cut");
  const source = path.join(dir, "project.json");
  const spec = JSON.parse(fs.readFileSync(source));
  const save = () => fs.writeFileSync(source, JSON.stringify(spec));
  assert.match(ff("preview", "first cut"), /7.5/);
  spec.scenes[1].text = "One revision.";
  save();
  const log = ff("render", "first cut");
  assert.match(log, /Reusing opening/);
  assert.doesNotMatch(log, /Reusing edit/);
  assert.match(log, /Reusing finish/);
  assert.equal(fs.readdirSync(path.join(dir, "history")).length, 2);
  const out = path.join(dir, "exports/16x9");
  assert.match(
    fs.readFileSync(path.join(out, "captions.srt"), "utf8"),
    /One revision/,
  );
  assert.match(ff("check", "first cut"), /1920 1080/);
  console.log(ff("pro", "qc_video.mjs", path.join(out, "final.mp4")));
  spec.ratio = "9:16";
  spec.scenes[0].image = "exports/16x9/thumbnail.jpg";
  spec.scenes[1].values = [2, 3, 7];
  spec.scenes[2].clip = "exports/16x9/final.mp4";
  spec.music = "exports/16x9/final.mp4";
  save();
  assert.match(ff("preview", "first cut"), /360 640/);
  spec.scenes[1].id = "opening";
  save();
  assert.throws(() => ff("render", "first cut"), /Invalid scene/);
  console.log("Smoke tests passed");
} finally {
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
}
