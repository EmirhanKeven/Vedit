# Ordered Script Explained Integration V1

An explained sequence can be placed directly in the ordered `script` between
ordinary scene presets. The compiler delegates its visual choreography to the
same explained-video expansion used by legacy `explainedVideo` projects.

```json
{
  "id": "systems",
  "type": "explained_sequence",
  "duration": 28,
  "style": "naval_archive",
  "voiceover": "Narration remains text metadata.",
  "focusOrder": ["hull", "armor", "guns"],
  "sequence": {
    "title": "Three Systems, One Design",
    "overviewLayout": "horizontal_strip",
    "focusDisplayMode": "badge_top_left",
    "returnToOverviewBetweenItems": true,
    "cameraArrivalHoldSec": 0.34,
    "durations": {
      "introSec": 2,
      "overviewSec": 3,
      "focusTransitionSec": 1,
      "itemFocusSec": 4,
      "returnSec": 0.5,
      "slideSec": 1.25,
      "finalOverviewSec": 2.5
    },
    "items": [
      {
        "id": "hull",
        "title": "Hull",
        "summary": "The platform determines what the ship can sustain.",
        "overviewAssetId": "hull"
      },
      {
        "id": "armor",
        "title": "Armor",
        "summary": "Protection follows operational priorities.",
        "overviewAssetId": "armor"
      },
      {
        "id": "guns",
        "title": "Main Guns",
        "summary": "Firepower converts the design into influence.",
        "overviewAssetId": "guns"
      }
    ]
  }
}
```

The numeric section `duration` must exactly equal the complete explained macro
plan. That plan includes intro, overview, every camera transition and arrival
hold, every focus scene, returns, moves between items, and the final overview.
The compiler rejects mismatches instead of stretching or truncating content.

`focusOrder` is optional and otherwise follows `sequence.items`. When present,
it must reference every item exactly once. Section IDs are project-unique and
are used as internal namespaces, so multiple explained sequences cannot
collide. Only the compatible project `scriptDefaults.style` applies to an
explained sequence; preset pacing, reveal, choreography, mixins, and transition
fields are rejected by its strict schema.

The complete fixture is `examples/projects/ordered-script-explained.json`.
Legacy top-level `explainedVideo` authoring remains supported.

```powershell
npm run visual -- ordered-script-explained.json
```
