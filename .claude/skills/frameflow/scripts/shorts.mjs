import fs from "node:fs";
import path from "node:path";
import { scriptScore } from "./review.mjs";
const write = (p, v) =>
  fs.writeFileSync(p, JSON.stringify(v, null, 2) + "\n", { flag: "wx" });

// Whisper and WhisperX JSON both expose timestamped segments.
export function fromTranscript(dir, [media, json], ff) {
  const input = path.resolve(media);
  if (!fs.statSync(input).isFile()) throw Error("Missing source video");
  const { segments } = JSON.parse(fs.readFileSync(json, "utf8"));
  if (!Array.isArray(segments) || !segments.length)
    throw Error("Expected transcript segments");
  const scenes = [];
  for (const [i, seg] of segments.entries()) {
    const start = i ? seg.start : 0,
      end = segments[i + 1]?.start ?? seg.end;
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end <= start ||
      !seg.text?.trim()
    )
      throw Error("Invalid segment " + i);
    if (scenes.length && end - start < 0.5) {
      const last = scenes.at(-1);
      last.seconds = end - last.offset;
      last.text += " " + seg.text.trim();
    } else
      scenes.push({
        id: "take-" + (i + 1),
        offset: start,
        seconds: end - start,
        text: seg.text.trim(),
        clip: input,
        locked: true,
      });
  }
  if (scenes[0].seconds < 0.5 && scenes.length > 1) {
    const first = scenes.shift();
    scenes[0].offset = 0;
    scenes[0].seconds += first.seconds;
    scenes[0].text = first.text + " " + scenes[0].text;
  }
  fs.mkdirSync(dir, { recursive: true });
  const voice = path.join(dir, "dialogue.wav");
  if (fs.existsSync(voice) || fs.existsSync(path.join(dir, "project.json")))
    throw Error("Use a fresh folder");
  ff(
    "-i",
    input,
    "-t",
    String(segments.at(-1).end),
    "-vn",
    "-ar",
    "48000",
    voice,
  );
  write(path.join(dir, "project.json"), {
    ratio: "16:9",
    voice: "dialogue.wav",
    music: false,
    scenes,
  });
}
export function shorts(project, [limit = "30", count = "3"], ff, render) {
  limit = Number(limit);
  count = Number(count);
  if (
    !(
      limit >= 1 &&
      limit <= 90 &&
      Number.isInteger(count) &&
      count >= 1 &&
      count <= 20
    )
  )
    throw Error("Use 1–90 seconds and 1–20 cuts");
  const options = [];
  let offset = 0;
  const all = project.scenes;
  for (let i = 0; i < all.length; i++) {
    let length = 0,
      score = 0;
    for (let j = i; j < all.length; j++) {
      const s = all[j];
      length += s.seconds;
      if (length > limit + 0.001) break;
      score += scriptScore(s.text, s.seconds, i === j).score;
      const rank =
        score / (j - i + 1) +
        (30 * length) / limit +
        (/\?|\d/.test(all[i].text) ? 10 : 0) +
        (/[.!?।]$/.test(s.text) ? 5 : 0);
      options.push({ i, j, rank, offset, length });
    }
    offset += all[i].seconds;
  }
  const picks = [];
  for (const cut of options.sort((a, b) => b.rank - a.rank)) {
    if (picks.length >= count) break;
    if (picks.some((p) => p.j >= cut.i && cut.j >= p.i)) continue;
    picks.push(cut);
  }
  if (!picks.length) throw Error("No complete scene fits that duration");
  fs.mkdirSync("shorts", { recursive: true });
  const root = fs.mkdtempSync("shorts/batch-");
  write(root + "/cuts.json", picks);
  for (const [index, { i, j, offset, length }] of picks.entries()) {
    const folder = path.join(root, "cut-" + (index + 1));
    fs.mkdirSync(folder);
    const spec = {
      ...project,
      ratio: "9:16",
      scenes: structuredClone(all.slice(i, j + 1)),
    };
    delete spec.share;
    for (const s of spec.scenes)
      for (const key of ["clip", "image"])
        if (s[key]) s[key] = path.resolve(s[key]);
    for (const key of ["music", "voice"])
      if (project[key]) {
        spec[key] = key + ".wav";
        ff(
          ...(key === "music" ? ["-stream_loop", "-1"] : []),
          "-i",
          path.resolve(project[key]),
          "-ss",
          String(offset),
          "-t",
          String(length),
          "-vn",
          "-ar",
          "48000",
          path.join(folder, spec[key]),
        );
      }
    write(path.join(folder, "project.json"), spec);
    render(folder);
  }
  console.log("Shorts:", root);
}
