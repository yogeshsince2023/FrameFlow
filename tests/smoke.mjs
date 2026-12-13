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
  ff("template", "test-pip", "pip");
  const pip = path.join(tmp, "test-pip");
  const pp = JSON.parse(fs.readFileSync(path.join(pip, "project.json")));
  pp.scenes = pp.scenes.slice(0, 2);
  pp.scenes[0].colors = ["#111111", "#151515", "#181818"];
  pp.scenes[1].locked = true;
  pp.scenes[1].text = "</script><script>fail()";
  const put = (file, data) => fs.writeFileSync(file, JSON.stringify(data));
  put(path.join(pip, "project.json"), pp);
  ff("edit", pip);
  const review = JSON.parse(
    fs.readFileSync(path.join(pip, "review/report.json")),
  );
  assert.equal(review.selectedPass, 2);
  assert.ok(review.passes[1].penalty < review.passes[0].penalty);
  assert.ok(
    !fs
      .readFileSync(path.join(pip, "editor.html"), "utf8")
      .includes("</script><script>fail()"),
  );
  const fixed = JSON.parse(fs.readFileSync(path.join(pip, "project.json")));
  assert.equal(fixed.scenes[0].text, pp.scenes[0].alternatives[0]);
  assert.deepEqual(fixed.scenes[1], pp.scenes[1]);
  ff("brand", pip, "studio");
  const assets = path.join(pip, "assets");
  fs.mkdirSync(assets);
  fs.copyFileSync(
    path.join(out, "thumbnail.jpg"),
    path.join(assets, "sky.jpg"),
  );
  put(path.join(assets, "assets-manifest.json"), [
    { file: "sky.jpg", tags: ["stars"], license: "owned" },
  ]);
  put(path.join(pip, "project.json"), {
    brandId: "studio",
    scenes: [{ id: "shot", broll: "stars", seconds: 1, text: "Stars" }],
  });
  ff("review", pip);
  const result = JSON.parse(fs.readFileSync(path.join(pip, "project.json")));
  assert.equal(result.brand, pp.brand);
  assert.equal(path.basename(result.scenes[0].image), "sky.jpg");
  ff("import", "shared", path.join(pip, "project.json"));
  ff("template", "copied", "shared");
  assert.ok(
    !JSON.parse(fs.readFileSync(path.join(tmp, "copied/project.json")))
      .scenes[0].image,
  );
  put(path.join(tmp, "words.json"), {
    segments: [
      { start: 0, end: 1, text: "First" },
      { start: 1, end: 2, text: "Second" },
    ],
  });
  ff("transcript", "excerpt", path.join(out, "final.mp4"), "words.json");
  ff("shorts", "excerpt", "2", "1");
  const cuts = path.join(tmp, "excerpt/shorts");
  const cut = path.join(cuts, fs.readdirSync(cuts)[0], "cut-1");
  assert.match(ff("check", cut), /1080 1920/);
  console.log("Smoke tests passed");
} finally {
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
}
