# Pixora — Free AI Image Generator

**Turn words into stunning images in seconds.** Pixora is a free, open-source AI image generator with a modern white, blue and orange landing page and a working prompt-to-image studio. No sign-up, no API key, no watermark.

## Features

- ✦ **Prompt to image** — describe anything and get an AI-generated picture in seconds
- 🎨 **8 art styles** — Photo, Digital art, Anime, 3D render, Flat vector, Oil painting, Watercolor, Cyberpunk
- 📐 **5 aspect ratios** — 1:1, 16:9, 9:16, 4:3, 3:4
- 🧩 **Batch generation** — up to 4 variations at once, with optional fixed seed
- ⬇ **Download or copy link** — full resolution, no watermark
- 📱 **Responsive** — looks great on desktop and mobile
- 🔓 **MIT licensed** — fork it, self-host it, swap the model endpoint

## How it works

Pixora is a static site (plain HTML, CSS and JavaScript — no build step, no framework). When you press **Generate**, the browser builds a URL like:

```
https://image.pollinations.ai/prompt/{url-encoded prompt}?width=1024&height=1024&seed=12345&nologo=true
```

and loads it as an `<img>`. The public [Pollinations](https://pollinations.ai) image API generates the picture from the prompt. Nothing is stored, no account is needed, and no key is embedded.

### Files

| File | Purpose |
|------|---------|
| `index.html` | Landing page + studio markup |
| `styles.css` | Design system and responsive layout — white, blue `#2563eb` and orange `#ff8a3d` |
| `app.js` | Prompt builder, style chips, batch generation, download/copy, navbar and scroll reveals |
| `LICENSE` | MIT License |

## Run locally

No install needed. Either open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

The site is static, so any static host works: **GitHub Pages** (Settings → Pages → deploy from `main` branch `/root`), Cloudflare Pages, Netlify, Vercel, or your own server.

Live demo: https://xroga.github.io/pixora/

## Customise

- **Colours** — edit the CSS variables at the top of `styles.css` (`--blue`, `--orange`, `--ink`, …).
- **Styles** — add a button with class `chip` and a `data-style` attribute in `index.html`.
- **Surprise prompts** — edit the `SURPRISES` array in `app.js`.
- **Another model / your own API** — change `API_BASE` and `buildUrl()` in `app.js`.

> The public image endpoint is shared and rate-limited. For heavy use, self-host or use your own key; when the service is busy an error card is shown instead of a broken image.

## License

[MIT](LICENSE) © 2026 Xroga
