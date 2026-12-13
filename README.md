# Bolys Sabitbek — academic website

Personal academic portfolio for [Bolys Sabitbek](https://sabitbekbolys.github.io/).
All pages are static HTML with CSS and vanilla JavaScript. No build step is required.

The site uses locally hosted STIX Two Text for headings and Inter for text
and navigation. The sun, monitor and moon icons select Light, System and Dark.
System is the default and follows the device as its appearance changes. A
manual choice is stored in the browser and shared across both languages.
On small screens, open the navigation menu to change the theme.

The canvas draws a wireframe surface in perspective using the two-dimensional
wave equation `u_tt = c² (u_xx + u_yy)`. Raindrops, pointer movement and taps
all disturb the same grid. A tap is mapped to the visible surface, where
the disturbance spreads in all directions. Perspective foreshortens the
wavefronts in the distance. The finite-difference solver uses a fixed
time step, light damping and first-order Mur absorbing edges.

Visitors can pause and resume the animation. It starts still when the device
requests reduced motion and stops rendering offscreen or in hidden tabs.
The site content and navigation also work without JavaScript.

The Contact dialog requires JavaScript. It shows a masked address after a
visitor opens it and assembles the full address only for copying or writing
an email. Keep the address out of HTML and `llms.txt`. This deters basic
scrapers, but anyone with access to the site scripts can recover the address.

## Structure

| File | Purpose |
| --- | --- |
| `index.html` | Home, research interests, news, selected publications |
| `publications.html` | Full list: preprints, journal articles, work in progress |
| `teaching.html` | Courses, curriculum development and teaching assistantships |
| `mentoring.html` | Research mentoring: students supervised and their projects |
| `outreach.html` | Media appearances and interviews (YouTube embeds) |
| `cv.html` | Positions, education, research funding, honours, talks and service |
| `kk/` | Kazakh version of the same six pages (қазақша нұсқасы) — the EN \| ҚАЗ switch in the top bar jumps between the two versions of a page |
| `css/style.css` | Theme colours, layouts, mobile navigation and print styles |
| `css/fonts.css`, `assets/fonts/` | Fontsource variable fonts and their SIL Open Font Licences |
| `js/site.js` | Theme preferences, responsive navigation, contact dialog and section links |
| `js/wave.js` | Wave equation, pointer input and wireframe rendering for the page headers |
| `assets/photo.jpg` | Profile photo |
| `assets/favicon.svg` | Site wordmark symbol and browser-tab icon |
| `robots.txt` | Tells search engines and AI crawlers (ChatGPT, Perplexity, Claude…) they are welcome, and where the sitemap is |
| `sitemap.xml` | List of all twelve pages (English and Kazakh), submitted in Google Search Console and Bing Webmaster Tools — add a line here if you ever add a page |
| `llms.txt` | Plain-text profile with the full publication and media lists, for AI agents |
| `BingSiteAuth.xml` | Proves site ownership to Bing Webmaster Tools — keep it, and don't rename or move it |
| `google11c7081b25a57503.html` | Proves site ownership to Google Search Console — keep it, and don't rename or move it |

## How to edit

Everything is plain HTML — edit directly on GitHub (open a file, click the
pencil icon) or locally.

**The fast way:** open the page you want to change and search (Ctrl+F /
Cmd+F) for `✏️` or the word `ADD`. The comments provide editing guidance for each list.

| You want to… | File | Search for |
| --- | --- | --- |
| Add a paper (into its topic group) | `publications.html` | `ADD NEW PAPER` |
| Preprint got published | `publications.html` | `HOW TO EDIT` (rule 3: change its venue line) |
| Add a news item | `index.html` | `ADD NEWS` |
| Change the featured papers | `index.html` | `UPDATE SELECTED PUBLICATIONS` |
| Add a course | `teaching.html` | `ADD NEW COURSE` |
| Add a mentored student | `mentoring.html` | `ADD NEW STUDENT` |
| Add a video | `outreach.html` | `ADD NEW VIDEO` |
| Add a press article | `outreach.html` | `ADD NEW ARTICLE` |
| Add a position / award | `cv.html` | `ADD NEW POSITION` |

In every list the newest entry goes first, numbering is automatic, and your
name stays inside `<strong>…</strong>`.

- **Change photo:** replace `assets/photo.jpg` (roughly square works best).
- **Update the CV** in `cv.html` and `kk/cv.html`. The homepage links to the
  corresponding HTML page in each language.
- **Update a course** in both versions of `teaching.html`. Student projects
  are in the corresponding `mentoring.html` pages.
- **Themes and typography** are defined in `css/style.css`. The `--wave-*`
  colours are RGB triplets for the near, far and depth lines in each theme.
- **Wave behaviour** is in `js/wave.js`. The `drop` function adds a local
  displacement, `step` advances the simulation, and `project` sets the camera.
  The `surfacePoint` function maps taps and pointer movement to the mesh.
- The top bar and footer are repeated in all twelve pages, including `kk/`.
  Edit both language versions when updating them.
- **Kazakh version (`kk/`):** the paper lists on `kk/publications.html` and
  the "selected" list on `kk/index.html` are copied from the English pages
  (with status words such as "Submitted" translated), so add papers to the
  English pages only. Everything else in Kazakh — news, courses, media, CV —
  is edited directly in the `kk/` files; each list there has a ✏️ comment
  in Kazakh. When you change an English page, the Kazakh page doesn't change
  by itself.
- **Machine-readable copies:** `llms.txt` and the structured-data block at
  the top of each page (`<script type="application/ld+json">`) repeat your
  details and the paper, press and video lists for search engines and AI
  tools. Don't edit them by hand: they are regenerated from the visible
  lists by a script kept outside the published site
  (`.claude/tools/machine_readable.py`). If you add entries yourself, the
  visible lists are what counts; the copies catch up the next time they are
  regenerated.

## Updating the live site (GitHub website)

1. Open <https://github.com/sabitbekbolys/sabitbekbolys.github.io>.
2. Click **Add file → Upload files**.
3. In Finder, select **everything in this folder** — the six English pages,
   `kk/`, `README.md`, `llms.txt`, and the `css`, `js` and `assets` folders — and drag it all
   into the upload box at once. GitHub keeps the folders, so files land in
   the right place and replace the old versions.
4. Click **Commit changes**. The site updates within a few minutes; reload
   with Cmd+Shift+R to bypass the browser cache.

Avoid copy-pasting file contents into GitHub's editor for whole files —
special characters (—, ∂, Kazakh letters) can get garbled. Uploading the file
itself is safer.

## Preview locally

Any static server works, e.g.:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
# then open http://127.0.0.1:4173
```
