import fs from "node:fs";
import { createHash } from "node:crypto";

export async function generate(project, id, approval, request = fetch) {
  const scene = project.scenes.find((s) => s.id === id);
  const { kind, prompt } = scene?.generate ?? {};
  if (
    !["image", "video"].includes(kind) ||
    !prompt?.trim() ||
    scene.locked ||
    scene.values ||
    scene.image ||
    scene.clip ||
    scene.visual
  )
    throw Error("Use an unlocked empty scene with generate.kind and prompt");
  const model =
    kind === "image"
      ? "fal-ai/flux/schnell"
      : "fal-ai/wan/v2.2-a14b/text-to-video";
  if (approval !== "--approve-cost" || !process.env.FAL_KEY)
    throw Error(
      "Requires explicit cost approval (--approve-cost) and FAL_KEY for " +
        model,
    );
  const key = createHash("sha256")
    .update(JSON.stringify([model, prompt]))
    .digest("hex");
  const file = "assets/" + key + (kind === "image" ? ".jpg" : ".mp4");
  fs.mkdirSync("assets", { recursive: true });
  const ticket = file + ".job.json";
  const api = async (url, body) => {
    if (new URL(url).origin !== "https://queue.fal.run")
      throw Error("Unexpected provider URL");
    const r = await request(url, {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: {
        Authorization: "Key " + process.env.FAL_KEY,
        "Content-Type": "application/json",
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw Error("Generation failed: HTTP " + r.status);
    return r.json();
  };
  if (!fs.existsSync(file)) {
    let job;
    if (fs.existsSync(ticket)) job = JSON.parse(fs.readFileSync(ticket));
    else {
      job = await api(
        "https://queue.fal.run/" + model,
        kind === "image" ? { prompt, output_format: "jpeg" } : { prompt },
      );
      fs.writeFileSync(ticket, JSON.stringify(job), { flag: "wx" });
    }
    for (let i = 0; i < 120; i++) {
      const status = await api(job.status_url);
      if (status.status === "COMPLETED") break;
      if (!["IN_QUEUE", "IN_PROGRESS"].includes(status.status) || i === 119)
        throw Error("Generation unfinished. Job saved for resume.");
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
    const result = await api(job.response_url);
    const url = new URL(
      kind === "image" ? result.images[0].url : result.video.url,
    );
    if (url.protocol !== "https:" || !/(^|\.)fal\.media$/.test(url.hostname))
      throw Error("Unexpected delivery host");
    const response = await request(url, {
      redirect: "error",
      signal: AbortSignal.timeout(120000),
    });
    if (
      !response.ok ||
      !response.headers.get("content-type")?.startsWith(kind + "/")
    )
      throw Error("Invalid generated media");
    fs.writeFileSync(file, new Uint8Array(await response.arrayBuffer()), {
      flag: "wx",
    });
  }
  scene[kind === "image" ? "image" : "clip"] = file;
  return project;
}
