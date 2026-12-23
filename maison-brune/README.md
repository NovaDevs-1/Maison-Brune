# Maison Brune — Coffee house & salon

Static multi-page website built strictly to the **Maison Brune Brand Guidelines (v1.0)**:

- **Pages:** `index.html`, `about.html`, `menu.html`, `gallery.html`, `journal.html`, `journal-post.html`, `contact.html`
- **Palette:** Espresso `#22140E`, Night Roast `#1D110B`, Brune `#4B2A1A`, Brune Dark `#36190E`, Ink `#2A1912`, Brass `#B48A5A`, Cream `#F1E7DA`, Linen `#E6D6C2`, Linen White `#F6ECE0`, Parchment `#EFE2D2`, Sand `#C9B29C`, Dust `#A8927F`, Toffee `#6B3E26`, Field Cream `#F8F1E8`, Ember `#8A2F1C`
- **Typography:** `League Script` (at most once per page, in the hero), `Marcellus` (sentence-case headings and ALL-CAPS wordmark), `Mulish` (body, buttons, descriptors, tabular-numeral prices without currency symbols)
- **Motion:** GSAP + ScrollTrigger + CustomEase (`cubic-bezier(.7, 0, .2, 1)`) + Lenis smooth scroll, with full `prefers-reduced-motion` support

---

## Previewing locally

Serve the folder with any static server, for example:

```bash
cd /Users/storm/Downloads/Websites/maison-brune
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

---

## Adding Spline 3D models

Every page has ready-to-use Spline 3D slots that gracefully fall back to editorial photography (and download **zero** 3D runtime code) until you paste a scene URL.

### 1. Paste a scene URL into `assets/js/spline.config.js`

Open `assets/js/spline.config.js` and paste your `.splinecode` URL into any built-in slot:

- `"home-hero"` — floats behind the centered headline on `index.html` (export from Spline with a transparent background)
- `"about-process"` — replaces the 4:5 stage beside *From the farm to your cup* on `about.html`
- `"menu-signature"` — replaces the middle signature dish card on `menu.html`
- `"gallery-room"` — replaces the 16:10 room showcase on `gallery.html`

```js
"about-process": {
  url: "https://prod.spline.design/YOUR_SCENE_ID/scene.splinecode",
  interactive: true,
  hint: true,
  loadingAnimType: "spinner-small-light"
}
```

### 2. Preview where slots sit on any page

Append `?slots=1` to any URL (for example `http://localhost:8080/about.html?slots=1`) to outline and label every `[data-spline-slot]` container on the page.

### 3. Add a brand-new 3D slot anywhere in HTML

Drop this markup anywhere you want a new 3D stage:

```html
<div class="spline-stage"
     data-spline-slot="custom-cup"
     data-spline-url="https://prod.spline.design/YOUR_SCENE_ID/scene.splinecode">
  <img class="spline-fallback" src="assets/img/latte.jpg" alt="Fallback photo">
</div>
```

---

## Replacing stand-in details before launch

Search across the `.html` files for the placeholder details noted in the brand guidelines and replace them with your final details:

- Name (`Maison Brune`)
- Street address (`12 Rue des Lanternes`, `75003 Paris`) and map embed query in `contact.html`
- Phone (`+33 1 42 00 18 18`) and email (`bonsoir@maisonbrune.com`)
- Menu prices and seasonal origins in `index.html` and `menu.html`
