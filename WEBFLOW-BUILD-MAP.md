# Webflow build map

How this site moves into Webflow with the Webflow kit. Updated 10 December 2026.

The HTML, class names, variables and breakpoints already follow the kit (Client-First, five-layer sections, 991 / 767 / 479). Before starting, run `node tools/webflow-check.mjs`. It should say "no problems found".

Dry run on 10 December 2026 with the kit's own `css-to-webflow.ps1`: 371 rules read, no class skipped. It was a dry run only. Nothing has been built in Webflow yet.

## Order of work

1. Start a project with `/00-webflow-new` and copy in `index.html`, `assets/css/style.css` (as `html/css/styles.css`), `assets/js` and `assets/img`.
2. Create the variables (below), then fill `tools/var-map.json` with their IDs. List the Part 3 utility classes under `utilities`.
3. Run `css-to-webflow.ps1`, then `webflow-batches.ps1`, and create the styles.
4. Build the sections top to bottom, then the CMS, then the custom code and Interactions.
5. Do the Designer-only steps, then run the kit's `responsive-audit.js` on staging.

## What stylesheet part goes where

| Part of style.css | In Webflow |
|---|---|
| 1. Variables | Variables panel, same names and order |
| 2. Base | Tag styles: Body, All Headings, All Links, All Paragraphs, All Lists, All Images |
| 3. Utilities | Style panel, through the converter |
| 4. Classes | Style panel, through the converter |
| 5. Custom CSS | Global Styles embeds, split at each `=== EMBED` line. Characters: `custom-css` (6,462), `custom-css-motion` (1,886), `designer-mode` (450). Limit: 10,000 each |

After the variables exist, replace the names in Part 5 with the ones Webflow generates. A collection can add a prefix, such as `--_size---`.

## Variables

| Collection | Contents |
|---|---|
| Size | Kit list, plus `128-72` and fixed 68, 32, 28, 24, 20, 18, 16, 14, 12, 10, 6, 2 |
| Typography | Archivo (headings, body), IBM Plex Mono (code). Archivo needs its width axis: upload the variable font |
| Spacing & Sizing | Containers 80 / 64 / 48rem; padding aliases to Size |
| UI Styles | Radius Large 20px, Medium 12px, Small 6px, Tiny 4px, Full; divider 1px |
| Primitives | Polar Night, Frost White, Aurora Green, tea colours, opacities |
| Color Scheme 1 | Base mode Dark, second mode Light |

Different from the kit defaults, on purpose:

| Kit | Here | Why |
|---|---|---|
| Section large 80-48 | 128-72 | The page is mostly large type and needs the room |
| Type scale | Display 108-44, H1 62-34 | Wide, heavy Archivo headings |
| Three one-off sizes | `Watermark 304-48`, `Hero Name 176-64`, `Wordmark 276-54` | They follow the screen width directly |
| `padding-global` outside everything | The hero panel sits between the section and `padding-global` | It is a full-width panel with its own background |

## Sections, in page order

`section_[name]` > `padding-global` > `container-large` > `padding-section-*` > `[name]_component`

| Section | Notes |
|---|---|
| Nav (`nav_component`) | Component. Use divs and the script, not the Navbar element |
| Hero (`section_hero`) | `hero_panel` holds `hero_component`; intro and `brands_component` sit below it |
| Work (`section_work`) | Collection List of Projects. `work-index.js` builds the filters, featured cards and rows from it |
| Now building (`section_now`) | `shop_component`, then a Collection List of Current work |
| Hire me (`section_hire`) | `stats_list`, then `hire_layout` |
| Freelance (`section_offers`) | Static cards |
| Kits (`section_kits`) | `kits_list`, `craft_component`, `run_component` |
| Process, Experience, Skills | `section_services`, `section_about`, `section_skills` |
| Contact, Footer | `section_cta` with `cta_layout`; `footer_component` is a component |

## CMS

| Collection | Fields |
|---|---|
| Projects | Name, Group (Corporate & services / Tech & B2B / Local business), Sector, Pages, Summary, Highlights, Image, Live link, Walkthrough video, Order |
| Current work | Sector label, Platform, What I'm doing, Status (Active / Review / Live), Order |

Current work is under NDA: sectors only, never client names, logos or store addresses.

## Interactions

One site-wide Interaction per `data-anim` value. All use `expo.out`, 1.5s, 40px up, start at `top 75%`, and skip to the end for reduced motion.

| Value | Moves |
|---|---|
| `hero`, `hero-side` | The element, on page load (0.15s later for `hero-side`) |
| `slide-up`, `card` | The element |
| `children` | Each direct child as it arrives |
| `stagger-grid` | All children together, 0.1s apart |

Don't copy the reveal block from `main.js`. It only stands in for these.

## Custom code

| Code | Why it can't be native |
|---|---|
| Theme script in `<head>` and the toggle | Sets the saved theme before the page paints. In Webflow it also has to put the Light mode's class on the page |
| Nav menu and current link | Open state, Escape key, `aria-expanded` |
| Hero slides and word morph | Changes images and an SVG filter over time |
| Demo shop and Kit walkthrough | Small apps with their own state |
| `work-index.js`, modals | Filters, hover preview and `<dialog>`. Swap the `[data-project]` data for CMS fields |

## Designer-only steps

- **Buttons and form fields.** An HTML import turns `<button>` into a link and drops loose inputs. Add the theme toggle, menu button, shop tabs, shop options, filters and walkthrough buttons as DOM elements with the right tag.
- **Images.** They arrive empty. Upload them and set alt text.
- **SVG icons.** Use HTML Embeds.
- **Modes.** Create the Light mode by hand in Color Scheme 1.
- **Favicon.** Site settings > General: `assets/img/favicon-32.png` and `assets/img/webclip-256.png`.
- **Transitions.** The converter leaves these out. Set them in the Style panel (`ease-out-quart` is 0.165, 0.84, 0.44, 1):

| Transition | Classes |
|---|---|
| `text-decoration-color 0.2s ease` | `.text-style-link`, `.footer_link`, `.about_link` |
| `background-color 0.35s ease` | `.section-style-band`, `.nav_component`, `.footer_component` |
| `top 0.2s ease` | `.skip-link` |
| `background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease` | `.button`, `.work_go` |
| `border-color 0.2s ease` | `.theme_toggle-track`, `.modal_close` |
| `transform 0.35s ease-out-quart, background-color 0.35s ease` | `.theme_toggle-thumb` |
| `color 0.2s ease` | `.nav_link`, `.brands_item`, `.work_row-title`, `.cta_email` |
| `transform 0.3s ease, top 0.3s ease` | `.nav_menu-line` |
| `opacity 1.2s ease-in-out, filter 1.2s ease-in-out` | `.hero_watermark-word` |
| `transform 1s cubic-bezier(.76, 0, .24, 1)` | `.hero_slide` |
| `transform 0.3s ease-out-quart` | `.hero_talk` |
| `color 0.2s ease, border-color 0.2s ease` | `.work_filter` |
| `transform 1s ease-out-quart` | `.feature_card-image` |
| `opacity 0.25s ease` | `.work_preview` |
| `background-color 0.4s ease, color 0.4s ease` | `.shop_media` |
| `transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)` | `.shop_tin` |
| `transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)` | `.shop_fill` |
| `transform 0.4s ease-out-quart` | `.offers_card`, `.services_card` |
| `opacity 0.2s ease, transform 0.2s ease, visibility 0s linear 0.2s` | `.nav_menu` |

## Brand files

| File | Use |
|---|---|
| `assets/img/favicon.svg`, `assets/img/brand/logo-mark.svg` | Polar Night tile, Frost White J, Aurora Green dot |
| `brand/logo-mark-dark.svg`, `brand/logo-mark-mono.svg` | Evergreen tile; one colour |
| `brand/logo-lockup-light.svg`, `brand/logo-lockup-dark.svg` | Mark and name, for light and dark backgrounds. Outline the text before print |
