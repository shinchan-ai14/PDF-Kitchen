# PDF Kitchen

A two-tool PDF app:

- **Image to PDF** — turn a batch of JPG/PNG photos into one PDF.
- **Edit PDF** — open a PDF, add/edit text, add photos, and remove/cover
  any area, then export the edited file.

Everything runs client-side in the browser (pdf-lib + pdfjs-dist) — there is
no backend and no file ever leaves the browser.

## Run locally

```bash
npm install
npm run dev
```

## Deploy to Vercel

```bash
npm install -g vercel   # if you don't already have it
vercel
```

Or push this folder to a GitHub repo and import it in the Vercel dashboard —
Vercel auto-detects the Vite framework from `vercel.json`.
