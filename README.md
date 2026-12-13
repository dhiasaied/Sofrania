# Sofrania

> A Tunisian table in three dimensions. Fifteen traditional dishes and desserts, slow-cooked in clay, fried in olive oil and served on an interactive 3D table you can turn by hand.

![Symfony](https://img.shields.io/badge/Symfony-7.4-000000?logo=symfony)
![PHP](https://img.shields.io/badge/PHP-%E2%89%A5%208.2-777BB4?logo=php&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?logo=threedotjs)
![GSAP](https://img.shields.io/badge/GSAP-3.15-88CE02?logo=greensock&logoColor=black)
![Tests](https://img.shields.io/badge/PHPUnit-11.5-3C9CD7)

---

## Table of Contents

1. [Overview](#overview)
2. [Project Objectives](#project-objectives)
3. [Features](#features)
4. [Technologies Used](#technologies-used)
5. [UI/UX Design](#uiux-design)
6. [Project Architecture](#project-architecture)
7. [Installation](#installation)
8. [Getting Started](#getting-started)
9. [Project Structure](#project-structure)
10. [Configuration](#configuration)
11. [Screenshots & Preview](#screenshots--preview)
12. [Video Presentation](#video-presentation)
13. [Performance & Optimization](#performance--optimization)
14. [Responsive Design](#responsive-design)
15. [Security](#security)
16. [Future Improvements](#future-improvements)
17. [Author](#author)
18. [License](#license)

---

## Overview

**Sofrania** is a scroll-driven, fully interactive 3D web experience dedicated to Tunisian cuisine. The name comes from the *sofra*, the low shared table around which Tunisian families eat together.

Visitors move through the menu one dish at a time. As they scroll, each plate drops onto a woven halfa mat on a dark walnut table, steam rises from hot dishes and the camera glides to a new angle. Every dish can be turned with the hand, opened for its full photograph and notes, added to a personal pre-order, and finally booked through a reservation form handled by Symfony.

The whole 3D scene (tableware, food, pastries, table props and textures) is generated in the browser. The only images loaded from disk are the fifteen dish photographs, which are also used to sculpt each savoury dish into real 3D relief.

### The menu

| # | Dish | Arabic | Course | Region |
|---|------|--------|--------|--------|
| 01 | Couscous tunisien | كسكسي | Main | Across Tunisia |
| 02 | Lablabi | لبلابي | Street food | Tunis |
| 03 | Ojja | عجة | Main | Across Tunisia |
| 04 | Kafteji | كفتاجي | Street food | Tunis |
| 05 | Brik à l'œuf | بريك | Starter | Across Tunisia |
| 06 | Mloukhia | ملوخية | Main | Across Tunisia |
| 07 | Makrouna | مقرونة | Main | Across Tunisia |
| 08 | Marqa Jelbana | مرقة جلبانة | Main | Across Tunisia |
| 09 | Mosli | مصلي | Main | Across Tunisia |
| 10 | Tajine tunisien | طاجين | Main | Across Tunisia |
| 11 | Rouz Jerbi | رز جربي | Main | Djerba |
| 12 | Makroudh | مقروض | Dessert | Kairouan |
| 13 | Bambalouni | بمبالوني | Dessert | Sidi Bou Said |
| 14 | Kaak Warka | كعك ورقة | Dessert | Zaghouan |
| 15 | Assida Zgougou | عصيدة الزقوقو | Dessert | Tunis |

---

## Project Objectives

- **Celebrate Tunisian food culture** through an immersive, premium digital experience instead of a conventional menu page.
- **Make every dish tangible**: present each plate as a real 3D object that can be turned, inspected and compared, not as a flat picture.
- **Tell a story with scrolling**: guide visitors from the welcome screen through fifteen chapters to the full shared table and the booking form.
- **Keep content in one place**: a single JSON catalogue drives the page, the JSON API and the 3D scene.
- **Stay fast on every device**: adapt rendering cost to the hardware so the experience remains smooth on desktops, tablets and phones.
- **Remain simple to run**: no database and no Node.js build step are required.

---

## Features

### Immersive 3D experience
- **Animated welcome**: a loading screen with progress, then a camera sweep onto the table while the title letters rise and ingredients (chickpeas, olives, chilies, leaves) float around the dish.
- **Fifteen dish chapters**: scrolling swaps the featured dish with a lift, spin and bounce animation, a burst of spice particles and a light tint matched to the dish.
- **Photo-sculpted dishes**: savoury dishes are built from their own photograph, whose brightness raises a domed mesh into real relief (grains, eggs, meat and vegetables stand off the plate).
- **Modelled pastries**: brik, makroudh with sesame seeds, sugared bambalouni, kaak warka with a broken ring showing its almond paste, and assida zgougou in a footed glass bowl with almonds and custard.
- **Tableware for each dish**: clay *gsaa*, glazed clay bowl, Nabeul-style blue-and-white plate, cast-iron skillet, oval clay roasting dish, gold-rimmed dessert plate, glass bowl and kraft paper on slate.
- **A dressed table**: walnut wood, coiled halfa mats with mergoum-red bands, harissa, tabouna bread, cumin and paprika cups, garlic, mint tea with pine nuts, dried chilies and star anise.
- **Living details**: shader-driven steam above hot dishes, a slow turntable rotation and pointer parallax.

### Interaction
- **Drag to turn** the featured dish, with inertia.
- **Click or tap a dish** in 3D to open its detail window.
- **"La sofra" gallery**: all fifteen dishes laid out around a central couscous on a large round mat. Drag to turn the table, hover to lift a dish and see its name in English and Arabic, tap to open it.
- **Photo cards** with a 3D tilt effect that open the detail window.

### Content and booking
- **Dish detail window**: full photograph, course and region, Arabic name, tagline, description, ingredients, heat level, cooking time and serving size, with previous / next navigation (also with the arrow keys).
- **Menu grid** of all photographs, filterable by course (All, Main, Street food, Starter, Dessert).
- **"My sofra" pre-order list**, saved in the browser's local storage and shown in the header, a side panel and the booking form.
- **Reservation form** (name, guests, date, seating) validated by the Symfony API, with a confirmation ticket and booking reference.
- **Deep links**: `/dish/{slug}` opens the page directly on a dish.
- **JSON API** for the menu and reservations.

---

## Technologies Used

| Layer | Technology | Version | Role |
|-------|------------|---------|------|
| Backend | [PHP](https://www.php.net/) | ≥ 8.2 | Runtime |
| Backend | [Symfony](https://symfony.com/) Framework Bundle | 7.4 | Routing, controllers, dependency injection |
| Templating | [Twig](https://twig.symfony.com/) | 3.x | Server-rendered HTML |
| Assets | [Symfony AssetMapper](https://symfony.com/doc/current/frontend/asset_mapper.html) | 7.4 | Native ES modules and import maps, no bundler |
| 3D | [Three.js](https://threejs.org/) | 0.187.0 | WebGL rendering, geometry, materials, lights, shadows |
| Animation | [GSAP](https://gsap.com/) + ScrollTrigger | 3.15.1 | Timelines, camera moves, scroll-driven story |
| Scrolling | [Lenis](https://github.com/darkroomengineering/lenis) | 1.3.29 | Smooth scrolling synchronised with ScrollTrigger |
| Styling | Vanilla CSS | – | Custom properties, `color-mix()`, `backdrop-filter`, media queries |
| Fonts | Google Fonts | – | Fraunces, Inter and Amiri (Arabic) |
| Testing | [PHPUnit](https://phpunit.de/) | 11.5 | Functional tests of pages and API |

---

## UI/UX Design

### Visual direction
A warm, dark and premium atmosphere inspired by an evening Tunisian table: deep brown backgrounds, cream typography, terracotta and saffron accents, a fixed film-grain overlay and a soft vignette.

| Token | Value | Usage |
|-------|-------|-------|
| `--bg` | `#0e0907` | Page background and scene fog |
| `--cream` | `#f3e6d0` | Main text and primary buttons |
| `--muted` | `#b8a487` | Secondary text |
| `--terra` | `#c8572d` | Terracotta accent |
| `--saffron` | `#e0a33a` | Highlights, italics, focus outlines |

Each dish also carries its own `accent` colour, used to tint its card, chips, Arabic name and the scene's rim light.

### Typography
- **Fraunces**: large editorial serif for titles and dish names, with italic accents.
- **Inter**: clean sans-serif for body text and interface labels.
- **Amiri**: Arabic serif for every Arabic dish name.

### Experience flow
1. **Hero**: title, introduction and calls to action, with the first dish offset beside the text.
2. **Intro**: a sentence about the *sofra* that lights up word by word as you scroll.
3. **Dish chapters**: glassmorphism cards alternating left and right, the dish shown on the opposite side, with a progress rail of fifteen dots.
4. **La sofra**: the whole table seen from above.
5. **Menu**: a photographic grid with course filters.
6. **Reserve**: the booking form with the pre-ordered dishes.

### Accessibility
- Semantic landmarks, `aria-label`, `aria-live` status messages and dialog roles for the detail window.
- Keyboard support: <kbd>Esc</kbd> closes dialogs, <kbd>←</kbd> / <kbd>→</kbd> browse dishes, visible `:focus-visible` outlines.
- `prefers-reduced-motion` is respected by both the CSS and the 3D swap animation.

---

## Project Architecture

Sofrania is a server-rendered Symfony application that hands a JSON snapshot of the menu to a client-side Three.js scene.

```
┌──────────────────────────── Browser ─────────────────────────────┐
│  assets/app.js  ── scroll story (GSAP + ScrollTrigger + Lenis)    │
│       │               camera poses, UI wiring                     │
│       ├── World.js ── renderer, lights, camera rig, dish swap,    │
│       │      │        sofra gallery, picking, render loop         │
│       │      ├── DishFactory ── vessels.js + foods.js             │
│       │      ├── props.js / effects.js                            │
│       │      └── core/textures.js, core/quality.js                │
│       └── ui/ ── DishModal · Tray (localStorage) · Reservation    │
└───────────────────────────────┬──────────────────────────────────┘
                                │ HTML + JSON snapshot / fetch
┌───────────────────────────────┴──────────────── Symfony 7.4 ─────┐
│  PageController        GET /, GET /dish/{slug}  → Twig            │
│  MenuApiController     GET /api/dishes, GET /api/dishes/{slug},   │
│                        POST /api/reservations                     │
│  DishCatalog   ← data/dishes.json   (single source of truth)      │
│  ReservationBook → var/reservations.json                          │
└──────────────────────────────────────────────────────────────────┘
```

### Backend
| Component | Responsibility |
|-----------|----------------|
| `DishCatalog` | Loads `data/dishes.json` once and exposes `all()`, `find($slug)` and `byCourse($course)`. |
| `ReservationBook` | Validates booking requests and appends them, with a generated `SOF-XXXXXX` reference, to `var/reservations.json`. |
| `PageController` | Renders the single experience page, optionally opened on a dish. |
| `MenuApiController` | JSON endpoints for the menu and reservations. |

### API

| Method | Endpoint | Description | Responses |
|--------|----------|-------------|-----------|
| `GET` | `/api/dishes` | All dishes. Optional `?course=` filter (e.g. `dessert`). | `200` |
| `GET` | `/api/dishes/{slug}` | One dish. | `200`, `404` |
| `POST` | `/api/reservations` | Books a table from a JSON body. | `201`, `400`, `422` |

Example reservation request:

```bash
curl -X POST http://127.0.0.1:5196/api/reservations \
  -H "Content-Type: application/json" \
  -d '{"name":"Guest","guests":2,"date":"2026-12-20","time":"20:30","dishes":["couscous","makroudh"]}'
```

### Frontend
- **One renderer, one scene**: the fixed full-screen canvas sits behind the page. A spherical camera rig (angle, elevation, distance, target) is tweened per section, and a screen-space view offset places the dish beside the text without distorting perspective.
- **Data-driven models**: each dish entry declares a `vessel`, a `food` type, optional `garnish` and a photo `crop` (`x`, `y`, `r`, optional `ry` for photos taken at an angle). `DishFactory` assembles the matching models.
- **Procedural textures**: wood grain, halfa mats, ceramic bands, pastry, crumb and noise maps are painted on `<canvas>` at runtime and cached.

---

## Installation

### Prerequisites

| Requirement | Notes |
|-------------|-------|
| PHP 8.2 or newer | With the `ctype` and `iconv` extensions |
| [Composer](https://getcomposer.org/) | To install the PHP dependencies |
| A modern browser with WebGL | Chrome, Edge, Firefox or Safari |

No database and no Node.js are required.

### Steps

```bash
# 1. Enter the project folder
cd sofrania

# 2. Install PHP dependencies
#    (Composer's post-install scripts also clear the cache and download
#     the JavaScript packages listed in importmap.php into assets/vendor/)
composer install

# 3. If assets/vendor/ is still empty, download the JavaScript packages manually
php bin/console importmap:install
```

---

## Getting Started

### Run the development server

```bash
php -S 127.0.0.1:5196 -t public config/dev-router.php
```

Then open **http://127.0.0.1:5196**.

> `config/dev-router.php` is required with PHP's built-in server: it serves real files from `public/` and forwards everything else, including AssetMapper's `/assets/*` URLs, to Symfony.

If you use the [Symfony CLI](https://symfony.com/download), `symfony serve` works as well.

### Useful URLs

| URL | Opens |
|-----|-------|
| `/` | The full experience |
| `/dish/ojja` | The experience opened on a dish (any slug from the menu) |
| `/?quality=low` | Forces a rendering tier: `low`, `medium` or `high` |
| `/api/dishes?course=dessert` | The desserts as JSON |

### Run the tests

```bash
php bin/phpunit
```

The suite checks that all fifteen dishes and their photographs are rendered, that the API lists, filters and finds dishes (and returns `404` for unknown ones), and that reservations are validated and accepted.

> The reservation test writes a booking to `var/reservations.json`. Delete that file afterwards if you do not want to keep test data.

### Useful commands

```bash
php bin/console debug:router          # list routes
php bin/console cache:clear           # clear the Symfony cache
php bin/console debug:asset-map       # list the mapped front-end assets
```

---

## Project Structure

```
sofrania/
├── assets/
│   ├── app.js                  # Entry point: loader, Lenis, scroll story, camera poses, UI wiring
│   ├── styles/app.css          # Complete design system and responsive layout
│   ├── vendor/                 # Three.js, GSAP and Lenis (installed by importmap, git-ignored)
│   └── js/
│       ├── core/
│       │   ├── quality.js      # Device-based rendering tier
│       │   └── textures.js     # Canvas-painted textures and photo cropping
│       ├── scene/
│       │   ├── World.js        # Renderer, lights, camera rig, dish swap, sofra gallery, picking
│       │   ├── DishFactory.js  # Assembles a dish from its catalogue entry
│       │   ├── vessels.js      # Tableware models
│       │   ├── foods.js        # Photo-relief surfaces, pastries and garnishes
│       │   ├── props.js        # Table, mats, side props, floating ingredients
│       │   └── effects.js      # Steam and spice-burst particle shaders
│       └── ui/
│           ├── DishModal.js    # Dish detail dialog
│           ├── Tray.js         # "My sofra" pre-order list
│           └── Reservation.js  # Booking form
├── bin/                        # Symfony console and PHPUnit launchers
├── config/
│   ├── dev-router.php          # Router for PHP's built-in web server
│   ├── packages/               # Framework, AssetMapper, Twig, cache, routing
│   └── services.yaml
├── data/
│   └── dishes.json             # The menu: single source of truth
├── public/
│   ├── index.php               # Front controller
│   └── images/dishes/          # The fifteen dish photographs
├── src/
│   ├── Controller/
│   │   ├── PageController.php
│   │   └── Api/MenuApiController.php
│   ├── Menu/
│   │   ├── DishCatalog.php
│   │   └── ReservationBook.php
│   └── Kernel.php
├── templates/
│   ├── base.html.twig
│   └── sofrania/
│       ├── index.html.twig     # The whole page
│       └── _macros.html.twig   # Heat-level chilies
├── tests/
│   └── Controller/SofraniaTest.php
├── composer.json
├── importmap.php               # Front-end dependencies
└── phpunit.dist.xml
```

---

## Configuration

### Environment

| File | Purpose |
|------|---------|
| `.env` | Default values: `APP_ENV=dev`, `APP_SECRET`, `DEFAULT_URI` |
| `.env.dev` / `.env.test` | Environment-specific defaults |
| `.env.local` | Local overrides (git-ignored) |

### Adding or editing a dish

Every dish lives in `data/dishes.json`. A complete entry looks like this:

```json
{
    "slug": "ojja",
    "name": "Ojja",
    "arabic": "عجة",
    "course": "Main",
    "region": "Across Tunisia",
    "tagline": "Eggs poached in pepper fire.",
    "description": "…",
    "ingredients": ["Eggs", "Merguez", "Tomatoes", "Peppers", "Garlic", "Caraway"],
    "heat": 3,
    "time": "30 min",
    "image": "images/dishes/ojja.webp",
    "crop": { "x": 0.525, "y": 0.53, "r": 0.33, "ry": 0.165 },
    "vessel": "skillet",
    "food": "soup",
    "garnish": [],
    "accent": "#d8452b"
}
```

| Field | Meaning |
|-------|---------|
| `image` | Path under `public/` |
| `crop` | Food area in the photo: centre `x`, `y` (0 to 1), radius `r` and optional vertical radius `ry` (as fractions of the shorter side) |
| `vessel` | `gsaa`, `bowl`, `plate`, `dessert`, `skillet`, `pan`, `oval`, `glass` or `paper` |
| `food` | `mound`, `soup`, `tray`, `slice`, `brik`, `makroudh`, `bambalouni`, `kaak` or `cream` |
| `garnish` | Any of `chickpeas`, `peas`, `pepper`, `chili` |
| `heat` | 0 to 3 chilies |
| `accent` | Colour used for the card and the scene's lighting |

### Rendering quality

`assets/js/core/quality.js` picks a tier from the pointer type, screen size, CPU cores and device memory. The `?quality=` URL parameter overrides it.

| Setting | Low | Medium | High |
|---------|-----|--------|------|
| Max pixel ratio | 1.25 | 1.6 | 2 |
| Antialiasing | Off | On | On |
| Shadows | Off | 1024 px | 2048 px |
| Glass transmission | Off | Off | On |
| Mesh segments | 40 | 64 | 96 |
| Particle density | 40 % | 70 % | 100 % |

### Production

```bash
# Set APP_ENV=prod and a real APP_SECRET in .env.local, then:
composer install --no-dev --optimize-autoloader
php bin/console asset-map:compile
php bin/console cache:clear
```

Point your web server's document root to `public/`. Make sure `var/` is writable, since reservations are stored in `var/reservations.json`.

> After running `asset-map:compile`, delete `public/assets/` before going back to development, otherwise the compiled files are served instead of your edits.

---

## Screenshots & Preview

No screenshots are included in the repository yet. To add some, place them in a `docs/screenshots/` folder and reference them here:

```markdown
![Hero](docs/screenshots/hero.png)
![Dish chapter](docs/screenshots/chapter.png)
![La sofra](docs/screenshots/sofra.png)
![Menu](docs/screenshots/menu.png)
```

The most representative views are the hero, a dish chapter, the *La sofra* gallery, the menu grid, the detail window and the reservation form, on desktop and on mobile.

---

## Video Presentation

No video presentation is available yet. A short screen recording of the scroll story, the dish interactions and the *La sofra* gallery would be the best way to present the project.

---

## Performance & Optimization

- **Single WebGL context**: one renderer and one scene for the whole page, with the render loop driven by GSAP's ticker together with Lenis.
- **Adaptive quality**: pixel ratio, antialiasing, shadow map size, glass transmission, mesh density and particle counts scale with the device tier.
- **No model downloads**: all geometry is procedural, and every texture except the photographs is painted on a canvas at runtime.
- **Caching**: canvas textures and photo crops are cached and shared, so the featured dish and its twin in the gallery reuse the same textures.
- **Memory hygiene**: geometries of dishes that leave the table are disposed after their exit animation.
- **Deferred work**: the fifteen-dish gallery is built during browser idle time (`requestIdleCallback`), so it opens instantly.
- **GPU-side effects**: steam and spice bursts are computed entirely in vertex shaders from a single time uniform.
- **Instancing**: chickpeas, peas, sesame seeds, sugar crystals, almonds and crumbs use `InstancedMesh`.
- **Efficient loading**: photographs are preloaded with a progress indicator, fonts are awaited with a timeout, and grid and card images use `loading="lazy"` and `decoding="async"`.
- **No build step**: native ES modules through import maps.

---

## Responsive Design

| Breakpoint | Behaviour |
|------------|-----------|
| > 1024 px | Cards and dish side by side, camera offset to the free side, chapter rail visible |
| ≤ 1024 px | Narrower cards and photo column |
| ≤ 760 px | Navigation links and chapter rail hidden, the dish sits above a full-width card, two-column menu grid, single-column booking form, detail window as a bottom sheet |

- Camera poses are recomputed for small screens: wider framing, the dish moved to the upper part of the screen in chapters, and a farther, more top-down view of the full table.
- Touch input: the canvas uses `touch-action: pan-y`, so vertical swipes scroll the page while horizontal drags turn the dish or the table.
- Fluid typography and spacing with `clamp()`, plus `svh` units and `viewport-fit=cover` for mobile browser bars and notches.

---

## Security

- **Server-side validation**: reservations are checked by `ReservationBook` (name length, 1 to 12 guests, date not in the past, one of the five seatings, only known dish slugs). Invalid requests return `422` with field messages, and malformed JSON returns `400`.
- **Constrained routes**: slugs are restricted to `[a-z0-9-]+` and every route declares its allowed HTTP methods.
- **Output escaping**: Twig auto-escaping for HTML, and `json_encode` for the data embedded in the page.
- **Safe DOM updates**: user and catalogue text is inserted with `textContent`.
- **Safe storage**: reservations are written with an exclusive file lock, and the pre-order list only keeps slugs that exist in the catalogue.
- **Secrets**: `.env.local` and production secrets are git-ignored. Always set your own `APP_SECRET` for production.

> The reservation endpoint has no rate limiting, CSRF token or authentication, and bookings are stored in a plain JSON file. Add these protections before using it for real bookings.

---

## Future Improvements

- Store reservations in a database (for example with Doctrine) and add an administration view.
- Add rate limiting and spam protection to the booking endpoint.
- Offer French and Arabic versions of the interface.
- Add screenshots and a video presentation to this README.
- Add front-end tests (for example with Playwright) for the 3D interactions.
- Add a `LICENSE` file.

---

## Author

**Dhia Saied**

---

## License

No license has been specified for this project yet. Until a license file is added, all rights are reserved by the author.
