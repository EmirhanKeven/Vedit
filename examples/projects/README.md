# Input Projects

`ordered-script-foundation.json` is the baseline ordered-script example. Its
five sections use explicit durations and a repository-local asset, so it is
portable across Windows workspaces. Authoring details are documented in
`docs/ordered-script-foundation-v1.md`.

`ordered-script-explained.json` demonstrates an explained sequence between a
chapter card and a quote card. It uses section-scoped IDs, explicit macro
durations, ordered focus references, and repository-local nested image assets.
See `docs/ordered-script-explained-v1.md`.

Input files are validated with `InputProjectV1Schema`. Ordered `script`
sections are the preferred authoring path, while low-level `layers`, explicit
`scenes`, templates, and `explainedVideo` remain compatible. Relative local
asset paths are resolved by the compiler and staged by the render workflow.

Projects containing audio may invoke the Python analyzer when their beat map is
missing or generic. Ordered-script `voiceover` text alone does not create an
audio layer or synchronized word timing.
