# VicWrite

A tablet tracing app for learning **Victorian Modern Cursive** with a stylus (Apple Pencil on iPad, or an Android stylus).
It is a static web app: no server, no accounts, no tracking. Everything stays on the device.

## What's in this release

- **Trace**: all 62 characters (a–z, A–Z, 0–9). Green start dots, red finish dots, numbered strokes and direction arrows come from the Department of Education's handwriting models. Children trace two grey letters, then write one on their own. **Check my letters** scores the tracing out of 3 stars.
- **Write**: copy short words or names on writing lines, either unjoined or joined. Children tick a self-check list, then **Save to my book**.
- **My book**: saved pages, which can be downloaded as PNG images.
- **Settings** (press and hold the gear on the home screen):
  - the child's first name
  - handwriting models A–F, including the left-handed models, where crossbars go right to left
  - stylus only (palm rejection)
  - start/finish guides on or off
  - read instructions aloud
  - reset progress
- **Works offline** after the first visit, and can be installed to the Home Screen.

## Where data is kept

| What | Where |
|---|---|
| Settings, stars, last letter, streak | `localStorage` key `vicwrite.v1` |
| Saved pages (My book) | IndexedDB database `vicwrite` |

Nothing is sent to any server. When a child changes tablets, open the letter they were up to; any letter can be chosen at any time.

On iPad, the Home Screen app and Safari keep **separate** storage. Install it to the Home Screen and always open it from there. Installed web apps are also protected from Safari's automatic clean-up of website data. Clearing website data in the browser settings deletes progress.

## Deploy to GitHub Pages

1. Create a repository (for example `vicwrite`) and upload **the contents of this folder** to the root of the `main` branch. Include the hidden `.nojekyll` file.
2. In the repository, go to **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **Branch: main**, folder **/ (root)**, and **Save**.
3. After a minute the app is live at `https://<your-username>.github.io/vicwrite/`.
4. On each tablet, open that address and add it to the Home Screen:
   - iPad: Safari → Share → **Add to Home Screen**
   - Android: Chrome → menu → **Install app**

All paths are relative, so the app works from a project page (`/vicwrite/`), a user page, or a custom domain.

### Releasing an update

Change `VERSION` at the top of `sw.js` (for example `vicwrite-v1.0.1`) whenever you change any file. Otherwise installed tablets keep using the cached copy. If you add or rename files, add them to the `ASSETS` list in `sw.js` too.

## Run it locally

```
python3 -m http.server 8000
```
Then open http://localhost:8000. Offline caching only turns on over HTTPS (GitHub Pages provides this).

## Project layout

```
index.html              App shell
manifest.webmanifest    Install metadata (name, icons, colours)
sw.js                   Offline cache
css/app.css             Styles
js/app.js               Screens and routing
js/pad.js               Pressure-sensitive writing surface
js/store.js             On-device storage
js/data.js              Stroke guides, models, letter groups, practice words
fonts/                  Self-hosted fonts (no outside requests)
img/                    Logo, app icons, model thumbnails
```

## Licence

The VicWrite source code (HTML, CSS, JavaScript and the stroke-guide data in `js/data.js`) is released under the [MIT License](LICENSE).

The MIT License does **not** cover the third-party material below, which keeps its own terms:

| Material | Files | Licence |
|---|---|---|
| Handwriting models A–F and the stroke start/finish guides derived from them | `img/models/`, stroke positions in `js/data.js` | CC BY © State of Victoria (Department of Education). The credit must be kept |
| VIC Modern Cursive font | `fonts/vic-modern-cursive.woff2` | Its own licence. Check that it allows public web hosting |
| VicCursive font by John Greatorex | `fonts/viccursive-joined.woff2` | Its own licence. Not covered by CC BY or MIT |
| Lexend font | `fonts/lexend-*.woff2` | SIL Open Font License 1.1 (`fonts/LEXEND-OFL.txt`) |
| VicWrite name and logo | `img/logo-mark.png`, `img/icons/` | All rights reserved. Not licensed for reuse |

If you reuse this code, keep the Department of Education credit wherever the handwriting models or stroke guides are shown.
