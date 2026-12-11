# Drop-in assets

Put your media here, then run `npm run build`. Anything that's missing is replaced by an animated motion-graphic placeholder.

| File name | Used for |
|---|---|
| `talking_head.mp4` (or `.mov`/`.webm`) | One continuous **60 s** take synced to the timeline. Shown in Scene 1 (with a 1.0→1.12 punch-in), Scene 3, the last 3 s of Scene 4 and Scene 5. Overlays shrink into the top zone automatically. Its audio becomes the voice track if there's no `voiceover.*`. |
| `vo/<scene>.mp3` (+ `vo/<scene>.words.json`) | Per-scene voice clips (`hook`, `data`, `twist`, `mindset`, `cta`). They are fitted to 60 s and the scenes are retimed to them. The Bangla ElevenLabs takes live here now. |
| `voiceover.mp3` / `.wav` / `.m4a` | A single ready-made 60 s voice track, used only when `vo/` is empty (it is generated from `vo/` otherwise). |
| `bgm.mp3` / `.wav` | Background music: looped, faded, and ducked to 8% under the voice (22% without one). |
| `broll1.mp4`, `broll2.mp4` | The two 2-second cutaways in Scene 2 (0:05–0:07 and 0:13–0:15). |
| `amar_desh.mp4` | The source news video. Used for both cutaways when no `broll*` files exist. Set the read-in points in `BROLL_CUTS[].startSec` in `src/config.ts`. |
| `subtitles.srt` | Optional. Overrides the auto-timed captions. Start from `out/subtitles.srt`, retime it to your take, and save it here. `{y|word}` / `{g|word}` / `{r|word}` highlight markup works inside cues. |

Timing knobs (`TALKING_HEAD.ranges`, `trimStartSec`, zooms, SFX cues and mix levels) are all in `src/config.ts`. Scene boundaries and voiceover text are in `src/data/script.js`.
