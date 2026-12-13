import fs from "node:fs";
import path from "node:path";
import { home } from "./runtime.mjs";
const read = (file) =>
  JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
const save = (file, data, flag = "w") =>
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", { flag });
const name = (id) => {
  if (typeof id !== "string" || !/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(id))
    throw Error("Use a short name with letters, numbers or hyphens");
  return id;
};
const library = path.join(home, "templates");
const bundled = { pip: "pip.json", launch: "demo.json", lesson: "lesson.json" };
function template(id) {
  name(id);
  return read(
    Object.hasOwn(bundled, id)
      ? path.join(import.meta.dirname, "../assets", bundled[id])
      : path.join(library, id + ".json"),
  );
}
export async function catalog(cmd, dir, args) {
  const remote = async (url) => {
    const result = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!result.ok)
      throw Error("Template download failed HTTP " + result.status);
    const body = await result.text();
    if (body.length > 500000) throw Error("Template exceeds size limit");
    return JSON.parse(body);
  };
  if (cmd === "market") {
    const slug = dir === "frameflow-video" ? "yogeshsince2023/FrameFlow" : dir;
    if (!/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/.test(slug))
      throw Error("Expected owner/repository");
    const entries = await remote(
      "https://api.github.com/repos/" + slug + "/contents/examples",
    );
    const available = entries.filter(
      (e) => e.type === "file" && /^[a-zA-Z0-9_-]+\.json$/.test(e.name),
    );
    if (!args[0]) {
      for (const item of available)
        console.log(item.name.slice(0, -5), item.html_url);
      return;
    }
    const found = available.find(
      (item) => item.name === name(args[0]) + ".json",
    );
    if (
      !found ||
      new URL(found.download_url).origin !== "https://raw.githubusercontent.com"
    )
      throw Error("Unknown template");
    args = [await remote(found.download_url)];
    dir = found.name.slice(0, -5);
    cmd = "import";
  }
  fs.mkdirSync(library, { recursive: true });
  if (cmd === "templates") {
    const list = [
      ...Object.keys(bundled),
      ...fs
        .readdirSync(library)
        .filter((f) => f.endsWith(".json"))
        .map((f) => f.slice(0, -5)),
    ];
    for (const id of list) {
      const p = template(id);
      console.log(id, p.ratio ?? "16:9", p.scenes.length, p.scenes[0].text);
    }
  } else if (cmd === "import") {
    const spec = typeof args[0] === "object" ? args[0] : read(args[0]);
    if (
      Object.hasOwn(bundled, name(dir)) ||
      !Array.isArray(spec.scenes) ||
      !spec.scenes.length
    )
      throw Error("Choose a new name and a project with scenes");
    const pick = (o, keys) =>
      Object.fromEntries(
        keys.filter((k) => Object.hasOwn(o, k)).map((k) => [k, o[k]]),
      );
    // Community templates contain presentation data only, never paths, commands or remote requests.
    const clean = pick(spec, ["style", "brand", "colors", "ratio", "bpm"]);
    clean.scenes = spec.scenes.map((s) => {
      if (
        typeof s.text !== "string" ||
        !s.text.trim() ||
        !Number.isFinite(s.seconds)
      )
        throw Error("Expected text and duration");
      name(s.id);
      return pick(s, [
        "id",
        "text",
        "seconds",
        "style",
        "colors",
        "pose",
        "shell",
        "visual",
        "values",
        "label",
        "caption",
      ]);
    });
    save(path.join(library, dir + ".json"), clean, "wx");
  } else {
    const p = template(args[0]);
    fs.mkdirSync(dir, { recursive: true });
    save(path.join(dir, "project.json"), p, "wx");
  }
}
export function remember(project, id) {
  const folder = path.join(home, "brands");
  fs.mkdirSync(folder, { recursive: true });
  const { brand, style, colors, bpm, character, language, tone } = project;
  save(path.join(folder, name(id) + ".json"), {
    brand,
    style,
    colors,
    bpm,
    character,
    language,
    tone,
  });
}
export function prepare(input) {
  const project = input.brandId
    ? {
        ...read(path.join(home, "brands", name(input.brandId) + ".json")),
        ...input,
      }
    : structuredClone(input);
  if (!Array.isArray(project.scenes)) throw Error("Expected scenes");
  const used = new Set(),
    choices = [];
  const manifest = "assets/assets-manifest.json";
  const pool =
    project.scenes.some((s) => s.broll) && fs.existsSync(manifest)
      ? read(manifest)
      : [];
  const tokens = (t) =>
    new Set(
      String(t)
        .toLowerCase()
        .match(/[\p{L}\p{N}]{2,}/gu) || [],
    );
  for (const s of project.scenes) {
    if (s.visual === "pip" && project.character)
      s.shell ??= project.character.shell;
    if (!s.broll || s.locked || s.image || s.clip || s.visual || s.values)
      continue;
    const query = tokens(s.broll === true ? s.text : s.broll);
    const ranked = pool
      .flatMap((asset) => {
        const file = asset.file;
        if (
          !asset.license ||
          typeof file !== "string" ||
          used.has(file) ||
          !/\.(png|jpg|jpeg|webp|mp4)$/i.test(file)
        )
          return [];
        const full = path.resolve("assets", file);
        if (
          !full.startsWith(path.resolve("assets") + path.sep) ||
          !fs.existsSync(full) ||
          !fs
            .realpathSync(full)
            .startsWith(fs.realpathSync("assets") + path.sep)
        )
          return [];
        const tags = tokens(
          [asset.tags, asset.query, asset.title, file].join(" "),
        );
        const score = [...query].filter((t) => tags.has(t)).length;
        return score ? [{ asset, score, file }] : [];
      })
      .sort((a, b) => b.score - a.score);
    const hit = ranked[0];
    choices.push({ scene: s.id, selected: hit?.asset ?? null });
    if (hit) {
      used.add(hit.file);
      s[/\.mp4$/i.test(hit.file) ? "clip" : "image"] = path.join(
        "assets",
        hit.file,
      );
    }
  }
  if (choices.length) save("review/broll.json", choices);
  return project;
}
