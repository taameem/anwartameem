# Mymensingh vs Dhaka: 60 s viral Reel (Remotion + three.js)

A vertical 1080×1920, 30 fps, 60 s (1800 frames) H.264 Reel with burned-in Bangla captions, 3D motion graphics and synthesized SFX.

```bash
cd reel
npm install
npm run build        # -> out/mymensingh_viral_reel.mp4 (+ out/subtitles.srt, out/voiceover_script.txt)
npm run preview      # Remotion Studio (live preview / scrubbing)
npm run stills       # QA PNGs at key frames -> out/stills/
node scripts/render.mjs --frames=0-299   # quick partial render -> out/preview.mp4
```

`npm run build` runs the following in order:
0. `scripts/build-voiceover.mjs` builds the 60 s Bangla voice track from the per-scene clips in `assets/vo/` and **retimes the Reel to it** (details below).
1. `scripts/scan-assets.mjs` picks up your clips and audio from `./assets/` (see `assets/README.md`).
2. `scripts/gen-sfx.mjs` synthesizes the whoosh, pop, impact, ding and riser sounds (royalty-free, made in code).
3. `scripts/gen-subs.mjs` writes the timed `out/subtitles.srt` and `out/voiceover_script.txt`.
4. `scripts/render.mjs` bundles the project and renders the MP4 (CRF 18, yuv420p, AAC 192k).

## Timeline (retimed to the voiceover)
| Time | Frames | Scene | Visual |
|---|---|---|---|
| 0:00–0:08 | 0–249 | Hook | Dhaka 77,276 ❌ vs Mymensingh 17,303 ✅ counter cards plus an "আর্থিক ফাঁদ?" stamp |
| 0:08–0:24 | 249–730 | Data | Study-document cutaway, then a **three.js 3D bar chart** of all 8 divisional cities with a camera move: Dhaka close-up, the 80k "dignified life" plane, a falling-3D-coins cutaway, a dolly to Mymensingh, a wide shot and the "প্রায় ৪.৫ গুণ কম!" badge |
| 0:24–0:40 | 730–1191 | Twist | "Rent trap" card (rent takes 50–65% of income, 61.6% of families rent), struck through. Then a **3D runway with a rocket lift-off** and a runway-months comparison (the same 77,276 lasts 1 month in Dhaka vs about 4.5 months in Mymensingh) |
| 0:40–0:49 | 1191–1484 | Mindset | Kinetic type, then a **3D globe** with arcs from Mymensingh to 8 world cities, then the 3-step chips |
| 0:49–1:00 | 1484–1800 | CTA | Slow push-in, a Dhaka vs your-own-town poll, a share card, "কমেন্টে জানান 👇" and bouncing chevrons |

## Bangla voiceover
The voice is ElevenLabs `eleven_v4`, voice "Asif Rau – Natural & Expressive". There is one clip per scene in `assets/vo/<scene>.mp3`, each with word timestamps in `<scene>.words.json`. Numbers are spelled out in words so they're pronounced correctly.

The natural read is about 76 s, so `build-voiceover.mjs` does three things:
- It speeds every clip up by **one common factor** (currently 1.30×, pitch preserved) so the whole read fits 60 s, and loudness-normalises to -14 LUFS.
- It **resizes each scene to its own narration** (hook 8.3 s, data 16.0 s, twist 15.4 s, mindset 9.8 s, CTA 10.5 s). Scenes are animated in "design" frames (`src/data/script.js`) and stretched to their real length by `src/lib/timeline.ts` (`useT`, `sf`, `toReal`). SFX cues and talking-head ranges follow automatically.
- It aligns the caption words to the spoken words. Captions therefore keep the digits and colours from the script, but each word lights up exactly when it's spoken.

To swap the voice, replace the five clips; the `.words.json` files are optional. To use your own single 60 s recording instead, delete `assets/vo/` and drop in `assets/voiceover.mp3`.

## Bangla typography
Hind Siliguri 600/700 is the primary font and Noto Sans Bengali (variable) is the fallback. Both are bundled in `public/fonts/` under the OFL. They are loaded with the FontFace API and rendering is blocked until they're ready, so every frame shapes conjuncts correctly. Captions use a 9 px black outline (`paint-order: stroke fill`) on a dark pill. Highlight colours are `#FACC15`, `#22C55E` and `#EF4444`. Captions sit 320 px above the bottom edge, clear of the 250 px Reels UI zone.

## Rendering notes
- three.js needs WebGL. The renderer uses `--gl=angle` by default; set `REMOTION_GL=swangle` if your machine has no GPU.
- Set `REMOTION_BROWSER=/path/to/chrome-headless-shell` to use a local browser. Otherwise Remotion downloads one itself.
- `CONCURRENCY=8 npm run build` speeds things up on bigger machines.

Data source: Dainik Amar Desh (Multimedia Desk) on the NAPD-commissioned SUST study *Adapting the Minimum Survival Expenditure Index for Bangladesh* (lead researcher Prof. Dr. Munshi Naser Ibne Afzal; 419 families in 8 divisional cities; Sep 2025 – Jun 2026). The figures are in `src/data/study.ts`.
