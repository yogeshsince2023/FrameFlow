import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { styles } from "./scene.mjs";
const json = (name, data) =>
  fs.writeFileSync(name, JSON.stringify(data, null, 2) + "\n");
function luminance(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw Error("Use six-digit hex colors");
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(a, b) {
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}
function words(text) {
  return [
    ...new Intl.Segmenter(undefined, { granularity: "word" }).segment(text),
  ].filter((x) => x.isWordLike).length;
}
export function scriptScore(text, seconds, opening = false) {
  const issues = [];
  const n = words(text);
  if (
    opening &&
    /^(welcome (back |to )?|hello (everyone|friends)|in (this|today's) video|today we('ll| will| are going to))\b/i.test(
      text,
    )
  )
    issues.push("generic opening");
  if (n > seconds * 3.3 + 1) issues.push("rushed copy");
  if (n > 18) issues.push("long headline");
  if (/\b(very|really|basically|actually|literally)\b/i.test(text))
    issues.push("possible filler");
  return { score: 100 - 20 * issues.length, issues };
}
function sample(ffmpeg, canvas, project, pass) {
  const dir = "review/pass-" + pass;
  fs.mkdirSync(dir, { recursive: true });
  const pixels = 96 * 54;
  const raw = execFileSync(
    ffmpeg,
    [
      "-v",
      "error",
      "-i",
      "preview/final.mp4",
      "-vf",
      "fps=5,scale=96:54,format=gray",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { maxBuffer: 20 * 1024 * 1024 },
  );
  if (raw.length < pixels) throw Error("Preview has no frames");
  const take = (t) => {
    const i = Math.max(0, Math.min(raw.length / pixels - 1, Math.floor(t * 5)));
    return raw.subarray(i * pixels, (i + 1) * pixels);
  };
  let elapsed = 0;
  const rows = project.scenes.map((s, i) => {
    const start = elapsed;
    elapsed += s.seconds;
    const a = take(start + s.seconds * 0.33),
      b = take(start + s.seconds * 0.8);
    let delta = 0,
      lo = 255,
      hi = 0;
    for (let j = 0; j < pixels; j++) {
      delta += Math.abs(a[j] - b[j]);
      lo = Math.min(lo, b[j]);
      hi = Math.max(hi, b[j]);
    }
    const writing = scriptScore(s.text, s.seconds, i === 0);
    const issues = [...writing.issues];
    if (s.caption && words(s.caption) > s.seconds * 3.3 + 1)
      issues.push("rushed subtitles");
    if (i && project.scenes[i - 1].text === s.text)
      issues.push("repeated line");
    if (hi - lo < 15) issues.push("flat frame");
    if (delta / pixels < 0.25 && s.seconds >= 2) issues.push("little motion");
    if (!s.clip) {
      const [bg, ink, accent] =
        s.colors ??
        project.colors ??
        styles[s.style ?? project.style ?? "tech"];
      if (contrast(bg, ink) < 4.5 || contrast(bg, accent) < 3)
        issues.push("low contrast");
      if (
        i >= 2 &&
        project.scenes
          .slice(i - 2, i + 1)
          .every((x) => !x.image && !x.clip && !x.values && !x.visual)
      )
        issues.push("repeated default visual");
    }
    return {
      id: s.id,
      start,
      scriptScore: writing.score,
      motion: +(delta / pixels).toFixed(2),
      range: hi - lo,
      issues,
    };
  });
  // One decode for the entire contact sheet, in pages of twelve shots.
  const tall = ["9:16", "4:5"].includes(project.ratio);
  const w = tall ? 144 : 256,
    h = tall ? 256 : 144;
  const times = rows.map((r, i) =>
    Math.round((r.start + project.scenes[i].seconds * 0.6) * 15),
  );
  const shots = execFileSync(
    ffmpeg,
    [
      "-v",
      "error",
      "-i",
      "preview/final.mp4",
      "-vf",
      "select=" +
        times.map((n) => "eq(n\\," + n + ")").join("+") +
        ",scale=" +
        w +
        ":" +
        h,
      "-vsync",
      "0",
      "-pix_fmt",
      "rgba",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { maxBuffer: times.length * w * h * 4 + 65536 },
  );
  if (shots.length !== times.length * w * h * 4)
    throw Error("Incomplete review sheet");
  for (let page = 0; page < rows.length; page += 12) {
    const sheet = canvas.createCanvas(
        3 * w,
        Math.ceil(Math.min(12, rows.length - page) / 3) * (h + 24),
      ),
      g = sheet.getContext("2d");
    g.fillStyle = "#101522";
    g.fillRect(0, 0, sheet.width, sheet.height);
    for (let i = page; i < Math.min(page + 12, rows.length); i++) {
      const x = (i % 3) * w,
        y = Math.floor((i - page) / 3) * (h + 24);
      const data = g.createImageData(w, h);
      data.data.set(shots.subarray(i * w * h * 4, (i + 1) * w * h * 4));
      g.putImageData(data, x, y);
      g.fillStyle = "#ffffff";
      g.font = "14px sans-serif";
      g.fillText(rows[i].id, x + 5, y + h + 17, w - 10);
    }
    fs.writeFileSync(
      dir + "/sheet-" + (page / 12 + 1) + ".jpg",
      sheet.toBuffer("image/jpeg"),
    );
  }
  json(dir + "/project.json", project);
  return { pass, rows, penalty: rows.reduce((n, r) => n + r.issues.length, 0) };
}
function improve(project, rows) {
  const next = structuredClone(project);
  for (const [i, s] of next.scenes.entries()) {
    const { issues, scriptScore: score } = rows[i];
    if (s.locked) continue;
    if (!next.voice && !s.caption && !s.clip && score < 100) {
      const choices = (s.alternatives ?? [])
        .filter((t) => typeof t === "string" && t.trim())
        .map((text) => ({ text, ...scriptScore(text, s.seconds, i === 0) }))
        .sort((a, b) => b.score - a.score);
      if (choices[0]?.score > score) s.text = choices[0].text;
    }
    if (issues.includes("low contrast") && !next.lockColors) {
      const [bg, ink, accent] =
        s.colors ?? next.colors ?? styles[s.style ?? next.style ?? "tech"];
      const safe =
        contrast(bg, "#ffffff") > contrast(bg, "#000000")
          ? "#ffffff"
          : "#000000";
      s.colors = [
        bg,
        contrast(bg, ink) < 4.5 ? safe : ink,
        contrast(bg, accent) < 3 ? safe : accent,
      ];
    }
    if (issues.includes("repeated default visual"))
      s.visual = i % 2 ? "wave" : "stack";
  }
  return next;
}
export function review(project, tools, preview) {
  const passes = [];
  let best = project,
    bestResult;
  for (let i = 1; i <= 3; i++) {
    preview(best);
    const result = sample(tools.ffmpeg, tools.canvas, best, i);
    passes.push(result);
    if (
      bestResult &&
      (result.penalty >= bestResult.penalty ||
        result.rows.some(
          (r, j) => r.issues.length > bestResult.rows[j].issues.length,
        ))
    ) {
      best = JSON.parse(
        fs.readFileSync("review/pass-" + bestResult.pass + "/project.json"),
      );
      preview(best);
      break;
    }
    bestResult = result;
    const next = improve(best, result.rows);
    if (i === 3 || JSON.stringify(next) === JSON.stringify(best)) break;
    best = next;
  }
  const report = {
    selectedPass: bestResult.pass,
    passes,
    unresolved: bestResult.rows.filter((r) => r.issues.length),
  };
  json("review/report.json", report);
  console.log(
    "Review:",
    passes.length,
    "pass(es),",
    report.unresolved.length,
    "scenes need attention",
  );
  return best;
}
