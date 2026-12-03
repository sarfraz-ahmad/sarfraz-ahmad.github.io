# sarfraz-ahmad.github.io

Personal portfolio and academic dossier of Sarfraz Ahmad, published with GitHub Pages.

- `/` — homepage: introduction with photo and links, at-a-glance strip, news, research interests, projects, experience, contact
- `/dossier/` — academic dossier: documents, education, English proficiency, research interests, experience, mentoring, publications
- `404.html` — custom not-found page

## Stack

Plain HTML, CSS and a few lines of JavaScript. No build step and no runtime dependencies.
Fonts (Inter and Source Serif 4) load from Google Fonts.

```
index.html
dossier/index.html
404.html
assets/css/site.css     styles, light/dark themes, responsive rules
assets/js/site.js       theme toggle, mobile menu, footer year (progressive enhancement)
assets/favicon.svg
assets/img/              profile photo (JPEG, 400 px)
documents/              public PDFs (CV)
preview-server.cjs      local preview server (not needed on GitHub Pages)
tools/check-site.cjs    automated checks (not needed on GitHub Pages)
```

## Edit content

Content lives directly in `index.html` and `dossier/index.html`.

- **News:** add a `<li>` with a `<time>` at the top of the `.news` list.
- **Projects:** each `<article class="project">` has a summary, tags and an expandable Problem / My contribution / Key decision / Outcome block. Publish only facts you can verify; leave out metrics you cannot support.
- **Screenshots (optional):** add a compressed image (WebP/JPEG, ≤ 150 KB, about 1200 px wide) to `assets/img/work/` and place `<img src="assets/img/work/name.webp" alt="…" width="1200" height="750" loading="lazy">` above the project's `.summary`.
- **Documents:** the CV is `documents/Sarfraz-Ahmad-CV.pdf`; replace that file to update it. Export it from Word with File → Save As → PDF so its links stay clickable. Do not publish files that show ID numbers (CNIC, registration numbers, IELTS candidate details).

## Preview locally

```bash
node preview-server.cjs        # http://127.0.0.1:4173
```

## Checks

```bash
npm i --no-save playwright axe-core && npx playwright install chromium
node tools/check-site.cjs --shots=.preview/shots
```

The script serves the site locally and, at 375, 768 and 1440 px in light and dark mode, checks HTTP status, missing assets,
JavaScript errors, horizontal overflow and font loading. At 1440 px it also checks heading order, image alt text,
internal links and anchors, the skip link and axe-core WCAG 2.1 AA rules; at 375 px it tests the mobile menu.
`/dossier` (no trailing slash) and the 404 page are also tested.

## Deploy

GitHub Pages → Settings → Pages → Deploy from a branch → `main` / `(root)`. `.nojekyll` keeps files served as-is.
