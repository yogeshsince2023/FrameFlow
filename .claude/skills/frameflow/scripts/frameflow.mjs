import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { runtime, home } from "./runtime.mjs";
import { catalog, remember, prepare } from "./library.mjs";
import { shorts, fromTranscript } from "./shorts.mjs";
import { generate } from "./generate.mjs";
import { review } from "./review.mjs";
import { painter, styles } from "./scene.mjs";

const [cmd, dir = "frameflow-video", ...args] = process.argv.slice(2);
const run = (bin, argv, options = {}) => {
  const result = spawnSync(bin, argv, { encoding: "utf8", ...options });
  if (result.status !== 0)
    throw Error(
      result.error?.message || result.stderr?.toString() || bin + " failed",
    );
  return result.stdout;
};
const hash = (data) => createHash("sha256").update(data).digest("hex");
const write = (name, data) =>
  fs.writeFileSync(
    name,
    typeof data === "string" ? data : JSON.stringify(data, null, 2) + "\n",
  );
const read = (name) =>
  JSON.parse(fs.readFileSync(name, "utf8").replace(/^\uFEFF/, ""));
const clock = (t) =>
  new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ",");
async function main() {
  if (
    ![
      "create",
      "preview",
      "review",
      "edit",
      "brand",
      "market",
      "templates",
      "template",
      "import",
      "shorts",
      "transcript",
      "generate",
      "render",
      "check",
      "setup",
      "doctor",
      "pro",
    ].includes(cmd)
  ) {
    console.log(
      "frameflow market [owner/repo] [name] | templates | template DIR NAME | import NAME JSON | review DIR | edit DIR | brand DIR NAME | shorts DIR [seconds] [count] | transcript DIR VIDEO JSON | generate DIR ID --approve-cost | setup | doctor | create DIR [brief.json] | preview DIR | render DIR | check DIR | pro [script.mjs ...]",
    );
    return;
  }
  if (["market", "templates", "template", "import"].includes(cmd))
    return catalog(cmd, dir, args);
  const { ffmpeg, ffprobe, canvas } = runtime(cmd !== "doctor");
  const ff = (...a) => run(ffmpeg, ["-v", "error", "-y", ...a]);
  if (cmd === "setup" || cmd === "doctor")
    return console.log("Ready:", home, process.version, ffmpeg);
  if (cmd === "pro") {
    const win = process.platform === "win32";
    process.env.PV_ROOT = home;
    process.env.PATH = [
      path.dirname(ffmpeg),
      path.dirname(ffprobe),
      path.join(home, "tools", "venv", win ? "Scripts" : "bin"),
      path.join(home, "tools/hyperframes/node_modules/.bin"),
      process.env.PATH,
    ].join(path.delimiter);
    process.env.XDG_CACHE_HOME = path.join(home, "tools/cache");
    const tool = process.argv[3] || "preflight.mjs";
    if (
      tool === "preflight.mjs" &&
      (!process.argv[3] || args.includes("--fix"))
    ) {
      try {
        (await import("./uv.mjs")).ensureUv();
      } catch (e) {
        console.warn("uv unavailable, trying system Python:", e.message);
      }
    }
    if (tool !== "extract_pdf_images.py" && !/^[a-z_]+\.mjs$/.test(tool))
      throw Error("Expected a bundled script name");
    return run(
      tool.endsWith(".py") ? "python" : process.execPath,
      [
        path.join(import.meta.dirname, tool),
        ...(process.argv[3] ? args : ["--fix"]),
      ],
      { stdio: "inherit" },
    );
  }
  if (cmd === "create") {
    const spec = args[0]
      ? read(args[0])
      : read(path.join(import.meta.dirname, "../assets/demo.json"));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "project.json"),
      JSON.stringify(spec, null, 2) + "\n",
      { flag: "wx" },
    );
  }
  if (cmd === "transcript") {
    if (!args[0]) throw Error("Supply a video file");
    if (!args[1]) {
      fs.mkdirSync(dir, { recursive: true });
      const temp = fs.mkdtempSync(path.join(dir, "transcription-"));
      run(
        process.execPath,
        [process.argv[1], "pro", "preflight.mjs", "--fix", "--with-whisper"],
        { stdio: "inherit" },
      );
      const bin = path.join(
        home,
        "tools",
        "venv",
        process.platform === "win32" ? "Scripts" : "bin",
      );
      process.env.PATH = [bin, path.dirname(ffmpeg), process.env.PATH].join(
        path.delimiter,
      );
      run(
        "whisper",
        [
          path.resolve(args[0]),
          "--model",
          "base",
          "--output_format",
          "json",
          "--output_dir",
          temp,
          "--word_timestamps",
          "True",
        ],
        { stdio: "inherit" },
      );
      args.push(path.join(temp, path.parse(args[0]).name + ".json"));
    }
    return fromTranscript(dir, args, ff);
  }
  process.chdir(dir);
  let project = read(
    cmd === "preview" && args.includes("--candidate")
      ? "review/candidate.json"
      : "project.json",
  );
  if (cmd === "brand") return remember(project, args[0]);
  if (cmd === "generate") {
    const result = await generate(project, args[0], args[1]);
    write("project.json", result);
    return;
  }
  if (cmd === "shorts")
    return shorts(project, args, ff, (folder) =>
      run(process.execPath, [process.argv[1], "render", folder], {
        stdio: "inherit",
      }),
    );
  if (["create", "render", "review", "edit"].includes(cmd)) {
    fs.mkdirSync("review", { recursive: true });
    fs.mkdirSync("history", { recursive: true });
    write("history/" + hash(JSON.stringify(project)) + ".json", project);
    const selected = review(
      prepare(project),
      { canvas, ffmpeg },
      (candidate) => {
        write("review/candidate.json", candidate);
        run(
          process.execPath,
          [process.argv[1], "preview", ".", "--candidate"],
          { stdio: "inherit" },
        );
      },
    );
    if (JSON.stringify(selected) !== JSON.stringify(project)) {
      write("review/accepted.json", selected);
      fs.renameSync("review/accepted.json", "project.json");
    }
    project = selected;
    const report = read("review/report.json");
    const rows = report.passes[report.selectedPass - 1].rows;
    const data = JSON.stringify({
      project,
      notes: report.unresolved,
      styles: Object.keys(styles),
      starts: Object.fromEntries(rows.map((r) => [r.id, r.start])),
    }).replaceAll("<", "\\u003c");
    write(
      "editor.html",
      fs
        .readFileSync(
          path.join(import.meta.dirname, "../assets/editor.html"),
          "utf8",
        )
        .replace("__FRAMEFLOW_DATA__", () => data),
    );
    if (cmd === "review" || cmd === "edit")
      return console.log(path.resolve("editor.html"));
  }
  const {
    scenes,
    brand = "",
    style = "tech",
    ratio = "16:9",
    bpm = 120,
  } = project;
  const preview = cmd === "preview",
    fps = preview ? 15 : 30;
  const dims = {
    "16:9": [1920, 1080],
    "9:16": [1080, 1920],
    "1:1": [1080, 1080],
    "4:5": [1080, 1350],
  }[ratio];
  if (
    !Array.isArray(dims) ||
    !Array.isArray(scenes) ||
    !scenes.length ||
    !Number.isFinite(bpm) ||
    bpm < 40 ||
    bpm > 220
  )
    throw Error("Check ratio, scenes and bpm");
  const [w, h] = dims.map((v) => (preview ? Math.round(v / 6) * 2 : v));
  const ids = new Set();
  let count = 0,
    elapsed = 0;
  const plan = scenes.map((s) => {
    if (
      !/^[\w-]+$/.test(s.id) ||
      typeof s.id !== "string" ||
      ids.has(s.id) ||
      !s.text?.trim() ||
      !Number.isFinite(s.seconds) ||
      s.seconds < 0.5 ||
      s.seconds > 120 ||
      !Object.hasOwn(styles, s.style ?? style)
    )
      throw Error("Invalid scene " + s.id);
    if ([s.image, s.clip, s.values].filter(Boolean).length > 1)
      throw Error("Choose one visual for " + s.id);
    if (
      s.values &&
      (!Array.isArray(s.values) ||
        !s.values.length ||
        !s.values.every((v) => Number.isFinite(v) && v >= 0))
    )
      throw Error("Invalid series in " + s.id);
    if (
      s.focus != null &&
      (!Array.isArray(s.focus) ||
        s.focus.length !== 2 ||
        s.focus.some((n) => !Number.isFinite(n) || n < 0 || n > 1))
    )
      throw Error("Focus needs two fractions between 0 and 1");
    if (s.offset != null && (!Number.isFinite(s.offset) || s.offset < 0))
      throw Error("Invalid clip offset");
    ids.add(s.id);
    const frames = Math.round((elapsed += s.seconds) * fps) - count,
      start = count / fps;
    count += frames;
    return { ...s, style: s.style ?? style, frames, start, end: count / fps };
  });
  const seconds = count / fps;
  if (seconds > 600)
    throw Error("Use the professional pipeline for films over ten minutes");
  const out = preview ? "preview" : "exports/" + ratio.replace(":", "x");
  const file = out + "/final.mp4";
  function check() {
    const info = JSON.parse(
      run(ffprobe, [
        "-v",
        "error",
        "-show_streams",
        "-show_format",
        "-of",
        "json",
        file,
      ]),
    );
    const v = info.streams.find((s) => s.codec_type === "video");
    if (
      v?.width !== w ||
      v.height !== h ||
      v.codec_name !== "h264" ||
      !info.streams.some((s) => s.codec_name === "aac") ||
      Math.abs(Number(info.format.duration) - seconds) > 0.15
    )
      throw Error("Invalid export " + file);
    console.log("Checked", file, w, h, seconds + "s");
  }
  if (cmd === "check") {
    if (
      hash(JSON.stringify(read(out + "/project.json"))) !==
      hash(JSON.stringify(project))
    )
      throw Error("Project changed since export");
    return check();
  }
  for (const d of [".cache", "history", out])
    fs.mkdirSync(d, { recursive: true });
  const revision = hash(JSON.stringify(project));
  write("history/" + revision + ".json", project);
  // Use the actual soundtrack envelope when supplied. Default music follows the beat grid.
  const soundtrack = project.voice || project.music;
  const pcm =
    soundtrack &&
    run(
      ffmpeg,
      [
        "-v",
        "error",
        "-stream_loop",
        "-1",
        "-i",
        path.resolve(soundtrack),
        "-t",
        String(seconds),
        "-ac",
        "1",
        "-ar",
        "3000",
        "-f",
        "s16le",
        "pipe:1",
      ],
      { encoding: null, maxBuffer: 5000000 },
    );
  const parts = [];
  for (const s of plan) {
    const { start, end, ...local } = s;
    const levels =
      pcm &&
      Array.from({ length: s.frames }, (_, i) => {
        const offset = Math.round((start + i / fps) * 3000);
        let energy = 0;
        for (
          let j = offset;
          j < offset + 3000 / fps && j * 2 + 1 < pcm.length;
          j++
        )
          energy += (pcm.readInt16LE(j * 2) / 32768) ** 2;
        return Math.min(1, Math.sqrt((energy * fps) / 3000) * 5);
      });
    const key = hash(
      JSON.stringify([
        local,
        levels,
        w,
        h,
        fps,
        brand,
        bpm,
        project.colors,
        hash(fs.readFileSync(new URL("./scene.mjs", import.meta.url))),
        s.visual === "pip" && [
          start,
          !!project.voice,
          hash(fs.readFileSync(new URL("./character.mjs", import.meta.url))),
        ],
        s.image && hash(fs.readFileSync(s.image)),
        s.clip && hash(fs.readFileSync(s.clip)),
      ]),
    );
    const part = ".cache/" + key + ".mp4";
    parts.push("file '" + key + ".mp4'");
    if (fs.existsSync(part)) {
      console.log("Reusing", s.id);
      continue;
    }
    const tmp = part + ".tmp.mp4";
    const encode = [
      "-frames:v",
      String(s.frames),
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      tmp,
    ];
    if (s.clip) {
      if (!fs.statSync(s.clip).isFile()) throw Error("Expected local clip");
      ff(
        "-stream_loop",
        "-1",
        "-i",
        path.resolve(s.clip),
        "-ss",
        String(s.offset ?? 0),
        "-vf",
        "fps=" +
          fps +
          ",scale=" +
          w +
          ":" +
          h +
          ":force_original_aspect_ratio=increase,crop=" +
          w +
          ":" +
          h +
          ":(iw-ow)*" +
          (s.focus?.[0] ?? 0.5) +
          ":(ih-oh)*" +
          (s.focus?.[1] ?? 0.5) +
          ",setsar=1",
        ...encode,
      );
    } else {
      const draw = await painter(
        canvas,
        w,
        h,
        { ...s, speaking: !!project.voice, colors: s.colors ?? project.colors },
        s.label ?? brand,
        s.image && fs.readFileSync(s.image),
      );
      const child = spawn(
        ffmpeg,
        [
          "-v",
          "error",
          "-y",
          "-f",
          "rawvideo",
          "-pix_fmt",
          "rgba",
          "-s",
          w + "x" + h,
          "-r",
          String(fps),
          "-i",
          "pipe:0",
          ...encode,
        ],
        { stdio: ["pipe", "ignore", "inherit"] },
      );
      const done = once(child, "close");
      child.stdin.on("error", () => {});
      try {
        for (let i = 0; i < s.frames; i++) {
          const data = Buffer.from(
            draw(
              i / s.frames,
              levels?.[i] ?? Math.exp(-6 * (((i * bpm) / (fps * 60)) % 1)),
            ),
          );
          if (!child.stdin.write(data)) await once(child.stdin, "drain");
        }
      } finally {
        child.stdin.end();
      }
      if ((await done)[0] !== 0) throw Error("Encoder failed");
    }
    fs.renameSync(tmp, part);
  }
  write(".cache/list.txt", parts.join("\n") + "\n");
  const inputs = ["-f", "concat", "-i", ".cache/list.txt"];
  if (project.music === false)
    inputs.push("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo");
  else if (project.music)
    inputs.push("-stream_loop", "-1", "-i", path.resolve(project.music));
  else {
    run(process.execPath, [
      path.join(import.meta.dirname, "music.mjs"),
      "track",
      "--out",
      ".cache/music.wav",
      "--dur",
      String(seconds),
      "--bpm",
      String(bpm),
    ]);
    inputs.push("-i", ".cache/music.wav");
  }
  let mix = "[1:a]volume=0.55[a]";
  if (project.voice) {
    const voice = path.resolve(project.voice);
    const duration = Number(
      run(ffprobe, [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "csv=p=0",
        voice,
      ]),
    );
    if (duration > seconds + 0.1)
      throw Error("Extend scenes to fit voice track (" + duration + "s)");
    inputs.push("-i", voice);
    mix =
      "[1:a]volume=0.2[bed];[bed][2:a]amix=inputs=2:duration=first:dropout_transition=0,volume=1.6[a]";
  }
  if (project.music !== false || project.voice)
    mix = mix.replace(
      /\[a\]$/,
      ",atrim=duration=" +
        seconds +
        ",aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-2.6:LRA=11,aformat=sample_rates=48000:channel_layouts=stereo[a]",
    );
  ff(
    ...inputs,
    "-filter_complex",
    mix,
    "-map",
    "0:v",
    "-map",
    "[a]",
    "-t",
    String(seconds),
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-movflags",
    "+faststart",
    file,
  );
  check();
  ff(
    "-ss",
    String(plan[0].end * 0.55),
    "-i",
    file,
    "-frames:v",
    "1",
    out + "/thumbnail.jpg",
  );
  write(
    out + "/captions.srt",
    plan
      .map((s, i) =>
        [
          i + 1,
          clock(s.start) + " --> " + clock(s.end),
          s.caption ?? s.text,
          "",
        ].join("\n"),
      )
      .join("\n"),
  );
  write(
    out + "/share-copy.txt",
    project.share ?? scenes.map((s) => s.text).join(" "),
  );
  write(
    out + "/script.md",
    scenes.map((s) => s.caption ?? s.text).join("\n\n"),
  );
  write(out + "/project.json", project);
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
