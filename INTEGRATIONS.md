# FrameFlow Max integration notes

The portable renderer runs locally. The following projects informed the design. FrameFlow does not install a collection of unrelated skills or redistribute their repositories.

## Runtime tools

- [FFmpeg](https://ffmpeg.org/) and ffprobe handle encoding, shot extraction, audio and QC. The renderer downloads platform packages on first use.
- [HyperFrames](https://github.com/heygen-com/hyperframes) provides the optional HTML production path. [yt-dlp](https://github.com/yt-dlp/yt-dlp) supports permitted source retrieval.
- [Whisper](https://github.com/openai/whisper) can run locally on demand. [WhisperX](https://github.com/m-bain/whisperX) JSON is supported through its segments array. FrameFlow does not install WhisperX or perform speaker identification.
- Optional paid generation uses [FLUX Schnell](https://fal.ai/models/fal-ai/flux/schnell/api) and [Wan text-to-video](https://fal.ai/models/fal-ai/wan/v2.2-a14b/text-to-video/api). Only the selected prompt is submitted. Protect job files and generated media like other private assets.

## Design references

| Projects | What FrameFlow applies independently |
|---|---|
| [brag](https://github.com/latent-spaces/brag), [Agent Reach](https://github.com/Panniantong/Agent-Reach) | Derive launch stories from real project evidence and accessible public sources. No additional account connections. |
| [claude-shorts](https://github.com/agricidaniel/claude-shorts), [ghost-editor](https://github.com/kurbaitaev/ghost-editor) | Rank short excerpts, cut on transcript boundaries and preserve original dialogue. |
| [motion-skills](https://github.com/iart-ai/motion-skills), [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft), [anything2explainer](https://github.com/Vincentwei1021/anything2explainer) | Shot-specific motion, reusable data templates and illustrated explanations. |
| [onetake](https://github.com/feitangyuan/onetake), [huashu-motion](https://github.com/alchaincyf/huashu-motion) | Review actual frames, compare iterations and target individual shots for revision. |
| [OpenScreen](https://github.com/getopenscreen/openscreen), [Clipy](https://github.com/clipy-recorder/clipy) | Import recordings and transcripts and adjust framing around the subject. |
| [Concat](https://github.com/jub0t/Concat), [fframes](https://github.com/dmtrKovalenko/fframes), [Remotion](https://github.com/remotion-dev/remotion) | Editable timeline, deterministic time-based drawing and cached scene renders. These engines are not dependencies. |
| [threejs-skills](https://github.com/cloudai-x/threejs-skills), [video toolkit](https://github.com/digitalsamba/claude-code-video-toolkit) | Separate staging, motion, generated assets and compositing decisions. Pip uses original Canvas drawing code. |
| [awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) | Discoverable community examples. The template importer keeps only approved presentation fields. |

The GitHub template browser reads public examples/ JSON files. It provides no commerce, moderation service or hosted storefront. Confirm licenses and verify external content before production.
