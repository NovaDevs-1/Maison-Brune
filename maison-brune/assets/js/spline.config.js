/* ==========================================================================
   Maison Brune — Spline 3D Scene Configuration
   --------------------------------------------------------------------------
   Drop any Spline scene URL ("https://prod.spline.design/.../scene.splinecode")
   into a slot below. Leave `url: ""` to keep the editorial photo fallback
   (zero 3D runtime bytes are downloaded until at least one URL is set).

   Tip: add `?slots=1` to any page URL in your browser to highlight every
   available 3D slot on the page.

   You can also attach a scene directly in HTML on any element:
     <div class="spline-stage"
          data-spline-slot="custom-cup"
          data-spline-url="https://prod.spline.design/YOUR_ID/scene.splinecode">
       <img class="spline-fallback" src="assets/img/latte.jpg" alt="...">
     </div>
   ========================================================================== */

window.MAISON_BRUNE_SPLINE = {
  // Optional: pin a specific viewer script URL if needed
  viewerScript: "https://unpkg.com/@splinetool/viewer/build/spline-viewer.js",

  slots: {
    // Home hero — floats behind the centered headline (transparent background recommended in Spline)
    "home-hero": {
      url: "",
      interactive: false,
      hint: false,
      loadingAnimType: "none"
    },

    // About page — "From the farm to your cup" 4:5 stage
    "about-process": {
      url: "https://my.spline.design/maisonbrunebrassscoopbeans-ZxKpgEzBUdHb1twup11jNwvo/",
      interactive: true,
      hint: true,
      loadingAnimType: "spinner-small-light"
    },

    // Menu page — middle signature dish card ("Almond croissant")
    "menu-signature": {
      url: "",
      interactive: true,
      hint: false,
      loadingAnimType: "spinner-small-light"
    },

    // Gallery page — "Find your favourite table" 16:10 room showcase
    "gallery-room": {
      url: "",
      interactive: true,
      hint: true,
      loadingAnimType: "spinner-small-light"
    }
  }
};
