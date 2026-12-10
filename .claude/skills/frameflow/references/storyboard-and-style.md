# Storyboard and style

The storyboard is the contract. Nothing is built until the user approves it.

## The table

| # | Time | Viewer sees | Moves | On-screen text | Voice | Sound | Becomes next shot by |
|---|---|---|---|---|---|---|---|

One row per shot. Times add up to the length. Every row names a real asset (screenshot file, logo, captured section) or a rebuilt component. Under the table: style line (preset or reference), palette (hex), fonts, music mood, end-card plan, and a list of anything still **needs user**.

If cheap, render one still per shot and tile them into `review/storyboard-sheet.jpg` so the user sees the look, not just words.

## Eye-catching rules

These are the difference between a slideshow and something people stop for.

| Rule | In practice |
|---|---|
| **Hook in 1.5 s** | Motion plus a bold word or number in the first frames. Nothing static, nothing branded and slow. |
| **Pattern change every 1 to 3 s** | A new element, a zoom, a cut on the beat, a new screen. Never hold the same picture over 3 s without motion inside it. |
| **One idea per shot** | One headline, one picture, one thing to read. |
| **Zoom to the proof** | Push into the exact part of the real UI that proves the line (the reply, the number, the button). Text that must be read stays at least 26 px at 1080p after the push, bigger on 9:16. |
| **Shots transform, they do not fade** | A card becomes the next screen, a number grows into the chart, a button press opens the next scene. Use 3 to 5 transition kinds in one video, each with a reason. |
| **Fast, then settle** | Quick entrance (0.25 to 0.5 s), then a clear hold for reading (about 0.3 s per word). |
| **Something is always moving** | A slow push, a drifting background, a cursor, a counter. A frozen frame feels cheap. |
| **Words arrive with the voice** | Key words land on the spoken word, within about 6 frames. Highlight only the one word that carries the meaning. |
| **Big, simple type** | Short lines, sentence case, maximum two lines. Strong contrast. Never text over a busy area without a plate. |
| **Count and fill** | Numbers count up, bars fill, ticks appear one by one. Viewers watch things that change. |
| **Cursor and clicks** | A large cursor (4 to 7% of frame), entering from off screen. The click causes the next change on the same frame. |
| **Sound on every action** | A soft tick, pop or chime on each visible action (`assets/sfx/`). No whoosh on every cut. |
| **Loopable end** | End with the brand mark and one action, held 1.5 to 2.5 s. Where it fits, the last frame matches the first so the video loops. |
| **Every frame postable** | Pause anywhere. If the frame looks broken or empty, fix it. |

For 9:16, keep text and the product inside the band all three apps leave clear (see `/hyperframes` `references/types/vertical.md`; `hyperframes check` warns `outside_safe_zone`). Burned-in captions go at the bottom of that band.

## Style presets

Pick one that fits the brand and audience, or build from a reference video (`reference-video.md`). Default for a product promo: **Product Promo**. Brand Native suits quieter company videos, built from the colours, fonts and tone captured from the site.

| Preset | Look | Motion | Good for |
|---|---|---|---|
| **Product Promo** (default for promos) | Deep green-navy gradient with slow emerald/gold glow orbs, light real-UI windows with glass frames floating 3D-tilted, big bold type (max 6 words), brand colour accents | Spring pops, kinetic word reveals, cursor clicks with ripples, counters, self-drawing connector lines with travelling pulses, zoom-through and masked wipes, camera push-ins; something always moving | Product and company promos, launches, social + YouTube |
| **Brand Native** | Brand colours and fonts, clean cards over the brand background, real UI | Smooth, confident, medium pace | Any company or product |
| **Kinetic Type** | Black background, huge heavy caps, one accent colour on the key word of each screen | Words slam in on the beat, 0.25 to 0.4 s, fast exits | Hooks, shorts, bold claims |
| **Liquid Glass** | Frosted white cards (about 80% opacity, background blur), soft drifting colour blobs, thin white borders, rounded corners | Calm, cards rise 30 px and fade in, nothing bounces | SaaS, fintech, trust |
| **Editorial Grain** | Warm paper tone, serif headlines mixing upright and italic, film grain, thin rules, slightly rotated paper cut-outs | Unhurried, slightly imperfect timing | Premium, brand story |
| **Pop Bold** | Flat bright blocks, thick outlines, hard shadows, stickers | Bouncy with overshoot, stickers spin | Consumer, youth, social-first |

Fonts for Latin text come from `assets/fonts/` or HyperFrames' bundled list. Hindi and Hinglish-in-Devanagari use Noto Sans Devanagari. Always check the Devanagari glyphs in a still.

## Video types

| Type | Length | Shape |
|---|---|---|
| **Product launch / promo** | 30 to 60 s | Hook, problem, reveal, 3 proof moments, CTA. Follow `/hyperframes` `references/types/launch.md`. |
| **Feature explainer** | 20 to 45 s | Hook with the pain, the feature working on a real screen in 3 steps, result, CTA. |
| **Company intro** | 45 to 90 s | Who we are, what we build, products in one line each with a screen, proof (numbers, customers only if allowed), contact. |
| **Walkthrough / demo** | 1 to 3 min | Chapters, real screen recording or rebuilt UI, cursor, voice. Follow `/hyperframes` `references/types/explainer.md`. |
| **One-feature short** | 10 to 20 s | One pain, one screen, one result, one action. Make a series, one per feature, same style spec. |
| **Industry pitch** | 30 to 45 s | Open on the industry's own problem (bookings, admissions, orders), show the product solving it, CTA. |

## Approval message

Show the storyboard table, the style summary, the assets list and the render profile ("1080p, 30 fps, about N minutes to render"). End with one line: **Approve, or give notes by shot number.**

## Product Promo recipe (learned from the Zyra 60 s build)

Scene list that works for a 60 s SaaS promo (times scale to the voice): 1 hook with the customer's pain (bubbles and a counter) → 2 bubbles collapse into the logo with a flash ("Meet X.") → 3 main workflow (inbox / core screen with a cursor click) → 4 the hero feature built as a node flow or step diagram with pulses and a phone preview → 5 scale feature (campaign, counters) → 6 three-shot montage joined by masked wipes → 7 analytics and control (KPI counters, chart draws, roles, audit) → 8 company and trust (industries, "built by <company>", feature count, official-platform badge) → 9 CTA over a tilted grid of real screenshots, shimmer button, URL, trust line.

- Match cuts: a UI chip leaves one scene and lands as a node in the next.
- Never a plain crossfade: zoom-through (out 0.3 s, in 0.5 s) or a clip-path wipe.
- Text: one big headline per scene (max 6 words), the voice carries the rest; burned-in captions at the bottom.
- Real product only: real PDF/site screenshots where resolution allows, otherwise a faithful rebuild of the real UI (copy real labels and stage names). Label invented numbers "Sample data" or "Illustrative".
- Logo: replicate the site header lockup exactly (icon, wordmark, dot, small caps line). The first version of a build got this wrong; compare against the site screenshot.
- Reference reels give the look to chase: 3D device mockups, huge bold type, glow orbs, cinematic easing. Say honestly that CSS 3D tilt is not photoreal mockups.
