# GODOT_CORE — offline film renderer

The same 60-second film, **THE LITTLE STAR**, rebuilt in Godot 4.8 so it can be
rendered offline, frame-exact, directly to disk (no browser download cap).

## Why

- Movie Maker renders every frame at a fixed FPS: exactly 1800 frames = 60.000 s.
- Real 3D lighting, shadows, fog and glow on the target Intel UHD 730.
- No 5 MiB download limit: the render is written as one AVI on disk.

## Structure

```
project.godot
scenes/film.tscn          entry scene
scripts/
  film.gd                 director: world, timeline, scenes, subtitles
  fox.gd                  fox character rig + procedural animation
  forest.gd               moonlit forest environment
  book.gd                 magic pop-up book
  star.gd                 golden star prop
  subtitles.gd            timed titles / captions / fade
  camera_director.js ...  camera_director.gd
  gfx.gd                  procedural textures, star mesh, ribbon mesh
shaders/
  night_sky.gdshader      gradient sky, twinkling stars, moon
  grass_wind.gdshader     instanced grass sway
```

## Render the film

Run from a local working directory (the `godot.cmd` launcher does not support a
UNC working directory; `--path` may point to the share):

```powershell
godot --path "\\HOST\...\GODOT_CORE" --write-movie THE-LITTLE-STAR-godot.avi --fixed-fps 30 --quit-after 1800
```

`--quit-after 1800` = 1800 frames at 30 FPS = exactly 60 seconds.

## Encode to MP4

```powershell
ffmpeg -y -i THE-LITTLE-STAR-godot.avi -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -movflags +faststart THE-LITTLE-STAR.mp4
```

## Editing the story

- Scenes, camera shots and cues are all keyed by time in `scripts/film.gd`.
- The fox's performance is driven by `fox.state` values
  (`walk`, `sit`, `look_pitch`, `happy`, `surprised`, `travel`), set with the
  `_kf()` keyframe helper.
- The book's `glow`, `open` and `magic` states, and the forest's `gather` and
  `magic` states, are choreographed the same way.
