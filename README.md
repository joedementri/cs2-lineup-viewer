# CS2 Lineups

A lightweight, local-only web app for quickly referencing your Counter-Strike 2 utility lineups between rounds. No server, no build step, no dependencies — just open the HTML file in your browser, point it at your screenshots folder, and go.

Pick a map, browse the lineups, and click one to expand its screenshot. Built for keeping on a second monitor while you play.

## https://joedementri.github.io/cs2-lineup-viewer/

## Features

- **Auto-discovery** — reads your screenshot folder and builds the list automatically. Add new lineups and they show up next time you open the folder; no editing required.
- **Smart filename parsing** — understands the `SIDE_UTIL_SITE_NAME.png` convention and turns it into searchable, color-coded entries.
- **Filters & search** — narrow by side (T/CT), utility type, or site, plus a free-text search box.
- **Color-coded tags** — sides and utility types (smoke / flash / molotov / HE) each get their own color.
- **Fullscreen lightbox** — click any screenshot for a fullscreen view; press `Esc` to close.
- **Fast & lightweight** — plain HTML/CSS/JS, images load lazily, CS2-inspired dark theme.

## Folder structure

Point the app at a top-level folder (e.g. `cs2_lineups`) that contains one sub-folder per map. Each map folder holds your `.png` screenshots:

```
cs2_lineups/
├── de_inferno/
│   ├── T_SMOKE_A_LONG.png
│   ├── T_MOLLY_A_PIT.png
│   └── CT_FLASH_B_BANANA.png
├── de_mirage/
│   ├── T_SMOKE_A_JUNGLE.png
│   └── T_FLASH_B_MARKET.png
└── de_nuke/
    └── ...
```

### Filename format

Each screenshot should be named:

```
SIDE_UTIL_SITE_NAMEOFLINEUP.png
```

| Part | Meaning | Examples |
| --- | --- | --- |
| `SIDE` | Which side throws it | `T`, `CT` |
| `UTIL` | Utility type | `SMOKE`, `FLASH`, `MOLLY` (or `INC`/`FIRE`), `HE` (or `NADE`) |
| `SITE` | Bombsite / area | `A`, `B`, `MID` |
| `NAMEOFLINEUP` | A descriptive name (may contain extra underscores) | `LONG`, `CT_SPAWN`, `JUNGLE` |

Example: `T_SMOKE_A_LONG.png` → **T** side, **Smoke**, **A** site, named **Long**.

> Recognized utility keywords get distinct colors. For molotovs use `MOLLY`, `MOLOTOV`, `INC`, or `FIRE`; for frags use `HE`, `NADE`, or `GRENADE`. Any other value still works — it just shows in a neutral color.

Supported image types: `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.bmp`.

## Usage

1. Clone or download this repo.
2. Open `index.html` in your browser (double-click it, or drag it into a browser window). **Firefox is recommended.**
3. Click **Choose lineups folder** and select your top-level folder (e.g. `D:\Photos and Videos\cs2_lineups`).
   - Your browser may show a warning about "uploading" the folder. Nothing is uploaded — the app runs entirely on your machine and only reads the files to display them locally.
4. Pick a map from the sidebar, then click any lineup to expand its screenshot. Click the image for a fullscreen view; press `Esc` to close it.

Because the app runs directly from a file (`file://`), browsers don't allow it to read a folder silently — so you select the folder once each time you open the app. That's the only manual step, and it keeps the list perfectly in sync with whatever screenshots you currently have.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | CS2-inspired dark theme |
| `app.js` | Folder parsing and UI logic |

## Notes

- 100% client-side. No data leaves your computer; there is no analytics, network request, or external dependency.
- Your screenshots are **not** part of this repo — keep them wherever you like and point the app at them.

## License

MIT
