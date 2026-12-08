# Ordered Script Foundation V1

Vedit's primary authoring path is an ordered `script` of meaningful scene
presets. The compiler expands sections into validated, absolute-timed render
layers before Remotion receives the project.

```json
{
  "id": "minimal-ordered-script",
  "resolution": { "width": 1920, "height": 1080 },
  "fps": 30,
  "selectedTargetId": "youtube_horizontal_16_9",
  "scriptDefaults": {
    "style": "naval_archive",
    "pacing": "normal",
    "revealMode": "grouped",
    "durationFit": "compress"
  },
  "assets": {
    "hero": {
      "type": "image",
      "source": {
        "kind": "local",
        "path": "examples/projects/assets/placeholder.svg"
      }
    }
  },
  "script": [
    {
      "id": "intro",
      "type": "chapter_card",
      "voiceover": "Narration text is metadata in this milestone.",
      "duration": 4,
      "chapter": "CHAPTER 01",
      "title": "A Visible Title"
    },
    {
      "id": "hero-image",
      "type": "cinematic_image_pan",
      "duration": 7,
      "assetId": "hero",
      "title": "A Local Asset"
    }
  ]
}
```

Sections run in array order. Every section needs a stable, project-unique `id`
and a numeric `duration` in seconds. Explicit section values override
`scriptDefaults`; project defaults override the preset's built-in fallback.
Local media is declared in `assets` and referenced by logical asset ID.

The verified Foundation V1 presets are `chapter_card`,
`cinematic_image_pan`, `bullet_stack`, `stat_bomb`, and `quote_card`. Existing
low-level `layers`, explicit `scenes`, templates, and `explainedVideo` inputs
remain supported.

`voiceover` does not generate audio and does not provide synchronized timing.
`duration: "voiceover"` is intentionally rejected until narration analysis is
implemented. Phrase emphasis, word timestamps, visual-event sound effects,
TTS, and external media providers are outside Foundation V1.

The complete deterministic example is
`examples/projects/ordered-script-foundation.json`.

Explained sequences can also be embedded as ordered sections. Their authoring
shape and exact macro-duration policy are documented in
`docs/ordered-script-explained-v1.md`.

```powershell
npm run build
npm run check
npm test
npm run visual -- ordered-script-foundation.json
```
