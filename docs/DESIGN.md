# VM Forge design system

VM Forge uses a black + violet visual system. The interface is intentionally
"instrument grade": dense diagnostics, calm surfaces, one active accent, and
motion that communicates state rather than decoration for its own sake.

## Sources used

- `nextlevelbuilder/ui-ux-pro-max-skill` — design-system skill (primitive →
  semantic → component token architecture, component states) and brand skill
  (visual identity / consistency checks).
- `Liu-Zhangzhu/opencode-vision-skill` — OCR/image reader used to inspect real
  application screenshots during UI verification.

## Tokens

| Purpose | Token | Value |
| --- | --- | --- |
| Background | `--bg` / `--bg-deep` | near-black `#030305` / `#020203` |
| Surface | `--panel` | translucent violet-black |
| Accent | `--accent` | violet `#a855f7` |
| Accent light | `--accent-2` | `#d8b4fe` |
| Success | `--success` | green `#4ade80` |
| Warning | `--warn` | amber `#fbbf24` |
| Error | `--danger` | rose `#fb7185` |
| Font | `--font` | Space Grotesk |
| Mono | `--mono` | IBM Plex Mono |

Tokens are defined once in `src/styles/main.css`. Components consume semantic
tokens only; raw violet values are not repeated in component rules.

## Logo

The logo is a violet forge-hex containing a stylised `V` (for VM) and a glowing
core. It exists as:

- `public/favicon.svg` — web/browser icon, single source of truth for shape.
- `src/main.js::logoSvg()` — animated in-app variant (orbit dashes, pulsing
  core and nodes).
- `scripts/generate-icons.py` — regenerates Tauri PNG/ICO/ICNS assets.

## Motion

Animations are layered and purposeful:

- aurora/grid drift in the app background;
- logo orbit, node pulse and core pulse;
- page/card entrance transitions;
- staggered VM rows and log lines;
- shimmer sweeps on primary buttons, panels and wizard steps;
- animated progress stripes;
- pulsing live-state dots.

All motion is disabled automatically under `prefers-reduced-motion: reduce`.

## Accessibility

- Accent colour is never the only status signal; labels and icons are used too.
- Focus rings use a high-contrast violet glow.
- Text contrast follows the dark-surface palette; muted text is reserved for
  secondary hints, not primary actions.
