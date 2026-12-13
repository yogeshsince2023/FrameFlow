import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { generate } from "../.claude/skills/frameflow/scripts/generate.mjs";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "provider-test-"));
const cwd = process.cwd();
process.chdir(tmp);
try {
  process.env.FAL_KEY = "fixture";
  for (const kind of ["image", "video"]) {
    const fixture = () => ({
      scenes: [{ id: "scene", generate: { kind, prompt: "sky" } }],
    });
    let calls = 0;
    const mock = async (url, options) => {
      calls++;
      if (new URL(url).origin === "https://fal.media") {
        assert.equal(options.headers, undefined);
        return new Response("bytes", {
          headers: { "Content-Type": kind + "/fixture" },
        });
      }
      assert.equal(options.headers.Authorization, "Key fixture");
      if (options.method === "POST")
        return Response.json({
          status_url: "https://queue.fal.run/status",
          response_url: "https://queue.fal.run/result",
        });
      if (url.endsWith("/status"))
        return Response.json({ status: "COMPLETED" });
      const media = { url: "https://fal.media/result" };
      return Response.json({ images: [media], video: media });
    };
    await assert.rejects(
      generate(fixture(), "scene", "", mock),
      /explicit cost/,
    );
    assert.equal(calls, 0);
    const project = await generate(fixture(), "scene", "--approve-cost", mock);
    assert.ok(
      fs.existsSync(project.scenes[0][kind === "image" ? "image" : "clip"]),
    );
    await generate(fixture(), "scene", "--approve-cost", mock);
    assert.equal(calls, 4);
  }
  console.log("Provider fixtures passed");
} finally {
  process.chdir(cwd);
  fs.rmSync(tmp, { recursive: true, force: true });
}
