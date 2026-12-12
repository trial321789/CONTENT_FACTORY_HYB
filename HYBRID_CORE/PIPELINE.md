# HYBRID FACTORY — PRODUCTION PIPELINE

A config-driven pipeline for vertical (9:16) animated story videos built with
Three.js + PixiJS + GSAP, running locally in the browser.

## The current film

**THE LITTLE STAR — A Magical Night-time Adventure**
60 seconds · 720 × 1280 · 30 FPS · 1800 frames · silent film with captions.

Six scenes, authored in `src/stories/theLittleStar.js`:

| Time | Scene |
|---|---|
| 0–7 s | Night sky, moon, twinkling star, title |
| 7–17 s | The fox walks the moonlit forest path |
| 17–27 s | Discovery: the golden pop-up book |
| 27–38 s | Transformation: pages open, golden light, glowing flowers |
| 38–50 s | The little star descends |
| 50–60 s | Happy ending, pull-back, closing quote, fade out |

## Architecture

```
src/
  main.js                     engine, UI, compositor, export
  stories/
    theLittleStar.js          scene composition + timeline + subtitles
  systems/
    foxRig.js                 reusable fox character + procedural animation
    forest.js                 layered moonlit forest environment
    bookProp.js               magic pop-up book + star prop
    cameraDirector.js         cinematic shot list
    subtitleSystem.js         timed titles/captions + colour grade
```

### Hybrid layering

1. **2D** — PixiJS particles, canvas-drawn textures, typography and grading.
2. **2.5D** — background silhouette planes, pop-up paper layers, parallax depth.
3. **3D** — Three.js characters, props and environment with real lighting.

### Determinism

All animation is driven by the master timeline time, never by wall-clock
randomness:

- Character poses are computed from `state` + time (`fox.update(time)`).
- Per-frame hooks (`FACTORY.frameHooks`) run before every render, so playback,
  scrubbing and export always show the same frame.

## Export

1. Click **Export Video**. Frames are rendered offline one by one and encoded
   with WebCodecs (VP9/VP8) into WebM with exact frame timestamps.
2. The film is written as independently playable parts (default 12 s each),
   named with their time range and serial number, e.g.
   `hybrid-factory-720x1280-12s-24s-part02.webm`. Every part starts at 0:00
   and can be dropped straight into a video editor in order. The hosting
   environment caps single downloads at ~5 MiB; a blob that is still too
   large is further split into byte parts.
3. Optional helpers:

```bash
npm run mp4 -- part01.webm part01.mp4      # WebM -> H.264 MP4
npm run join -- film.webm part01 part02    # recombine byte parts
```

The full film is H.264, 720 × 1280, 30 FPS, exactly 60.000 s (1800 frames)
= 5 parts × 360 frames.

Rendered files are saved under `renders/outputs/` (git-ignored).

> A MediaRecorder capture path remains as a fallback for browsers without
> WebCodecs.

## Performance notes

- 720p fixed output, pixel ratio 1, low-poly procedural geometry.
- Instanced grass (single draw call), shared materials, no shadow maps
  (soft blob shadows instead), additive sprites instead of a bloom pass.
- Colour grading is a 2D canvas overlay, not a shader.
- Designed to stay smooth on integrated GPUs (tested target: Intel UHD 730).

## Adding a new story

1. Create `src/stories/myStory.js` exporting a builder that receives
   `{ scene, camera, timeline, register, onFrame }` and returns
   `{ root, hud, title, subtitle }`.
2. Reuse the systems (`createFox`, `createForest`, `createMagicBook`,
   `createCameraDirector`, `createSubtitleRenderer`).
3. Point `initializeFactory()` in `src/main.js` at the new builder.
4. Lay out scenes on the timeline, mirror the timings in the subtitle cues,
   and export.

No engine changes are required to produce a new film.
