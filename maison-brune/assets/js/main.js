/* ==========================================================================
   Maison Brune — Motion, UI & Spline 3D Runtime
   Follows Brand Guidelines §8, §9 & §10 — tuned for zero-lag desktop & mobile
   ========================================================================== */
(function () {
  "use strict";

  const docEl = document.documentElement;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobileOrTouch = () =>
    window.matchMedia("(pointer: coarse), (hover: none), (max-width: 900px)").matches;

  /* 0. Debug helper (?slots=1 outlines Spline 3D slots) -------------------- */
  if (new URLSearchParams(window.location.search).get("slots") === "1") {
    docEl.classList.add("slots-debug");
  }

  /* 1. Year stamp ---------------------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  /* 2. Curtain reveal & page transitions (§9) ------------------------------ */
  function openCurtain() {
    requestAnimationFrame(() => {
      docEl.classList.add("page-ready");
      docEl.classList.remove("page-leaving");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", openCurtain, { once: true });
  } else {
    openCurtain();
  }

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      docEl.classList.remove("page-leaving");
      docEl.classList.add("page-ready");
    }
  });

  document.addEventListener("click", (e) => {
    if (prefersReduced || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest("a[href]");
    if (!link) return;
    const raw = link.getAttribute("href");
    if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:") || link.target === "_blank" || link.hasAttribute("download")) return;

    let dest;
    try {
      dest = new URL(link.href, window.location.href);
    } catch (_) {
      return;
    }
    if (dest.origin !== window.location.origin) return;
    if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;

    e.preventDefault();
    closeMobileNav();
    docEl.classList.remove("page-ready");
    docEl.classList.add("page-leaving");
    window.setTimeout(() => {
      window.location.href = dest.href;
    }, 520);
  });

  /* 3. Sticky header & mobile navigation ----------------------------------- */
  const header = document.querySelector("[data-header]");
  const burger = document.querySelector("[data-burger]");
  const mobileNav = document.querySelector("[data-mobile-nav]");

  let headerScrolled = false;
  function syncHeader() {
    if (!header) return;
    const next = window.scrollY > 24;
    if (next !== headerScrolled) {
      headerScrolled = next;
      header.classList.toggle("is-scrolled", next);
    }
  }
  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });

  function closeMobileNav() {
    if (!burger || !mobileNav) return;
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
    mobileNav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
  }

  if (burger && mobileNav) {
    burger.addEventListener("click", () => {
      const open = burger.getAttribute("aria-expanded") === "true";
      if (open) {
        closeMobileNav();
      } else {
        burger.setAttribute("aria-expanded", "true");
        burger.setAttribute("aria-label", "Close menu");
        mobileNav.classList.add("is-open");
        document.body.classList.add("nav-open");
      }
    });
    mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMobileNav));
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileNav.classList.contains("is-open")) {
        closeMobileNav();
        burger.focus();
      }
    });
  }

  /* 4. Smooth scroll (Lenis synced to GSAP ticker — §9) --------------------
     Uses native compositor scrolling for zero trackpad/touch input delay while
     powering eased anchor transitions and keeping GSAP ScrollTrigger in sync. */
  let lenis = null;
  if (!prefersReduced && typeof window.Lenis === "function") {
    lenis = new window.Lenis({
      smoothWheel: Boolean(window.MAISON_SMOOTH_WHEEL),
      syncTouch: false
    });
    if (window.gsap && window.ScrollTrigger) {
      lenis.on("scroll", window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(500, 33);
    } else {
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }

    // Smooth in-page anchor jumps powered by Lenis
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const hash = a.getAttribute("href");
      if (!hash || hash === "#") return;
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      e.preventDefault();
      const scrollMargin = parseFloat(window.getComputedStyle(target).scrollMarginTop) || 104;
      lenis.scrollTo(target, {
        offset: -scrollMargin,
        duration: 0.85,
        easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
      });
      history.replaceState(null, "", hash);
    });
  }

  /* 5. Text splitting helper for section headings -------------------------- */
  function splitHeading(el) {
    if (el.dataset.splitDone) return el.querySelectorAll(".split-char");
    const original = el.textContent;
    el.setAttribute("aria-label", original);
    el.dataset.splitDone = "1";
    const words = original.trim().split(/\s+/);
    el.textContent = "";
    words.forEach((word, wIdx) => {
      const wSpan = document.createElement("span");
      wSpan.className = "split-word";
      wSpan.setAttribute("aria-hidden", "true");
      Array.from(word).forEach((ch) => {
        const cSpan = document.createElement("span");
        cSpan.className = "split-char";
        cSpan.textContent = ch;
        wSpan.appendChild(cSpan);
      });
      el.appendChild(wSpan);
      if (wIdx < words.length - 1) {
        el.appendChild(document.createTextNode(" "));
      }
    });
    return el.querySelectorAll(".split-char");
  }

  /* 6. GSAP signature motion (§9) ------------------------------------------ */
  if (!prefersReduced && window.gsap) {
    const gsap = window.gsap;
    if (window.ScrollTrigger) {
      gsap.registerPlugin(window.ScrollTrigger);
      window.ScrollTrigger.config({ ignoreMobileResize: true });
    }
    if (window.CustomEase) gsap.registerPlugin(window.CustomEase);

    const ease = window.CustomEase
      ? window.CustomEase.create("maison", ".7,0,.2,1")
      : "power3.inOut";
    const mobile = isMobileOrTouch();

    // Hero photo settles from 108% -> 100%
    const heroImg = document.querySelector("[data-hero-media] img");
    if (heroImg) {
      gsap.fromTo(heroImg, { scale: 1.08 }, { scale: 1, duration: 2.1, ease });
    }

    // Hero script writes in from left to right (~2.2s)
    const writeEl = document.querySelector("[data-write]");
    if (writeEl) {
      gsap.fromTo(
        writeEl,
        { clipPath: "inset(0 100% 0 0)", opacity: 0.35 },
        { clipPath: "inset(0 0% 0 0)", opacity: 1, duration: 2.1, delay: 0.15, ease }
      );
    }

    // Hero headline & supporting copy
    const heroTitle = document.querySelector("[data-hero-title]");
    if (heroTitle) {
      gsap.from(heroTitle, { y: 22, opacity: 0, duration: 1.15, delay: 0.25, ease });
    }
    const heroFades = document.querySelectorAll("[data-hero-fade]");
    if (heroFades.length) {
      gsap.from(heroFades, { y: 16, opacity: 0, duration: 1.0, stagger: 0.1, delay: 0.42, ease });
    }

    if (window.ScrollTrigger) {
      // Section headings rise in letter by letter
      document.querySelectorAll("[data-split]").forEach((heading) => {
        if (mobile) {
          gsap.from(heading, {
            y: 18,
            opacity: 0,
            duration: 0.8,
            ease,
            scrollTrigger: { trigger: heading, start: "top 92%", once: true }
          });
          return;
        }
        const chars = splitHeading(heading);
        if (!chars.length) return;
        gsap.from(chars, {
          yPercent: 102,
          opacity: 0,
          duration: 0.85,
          stagger: 0.015,
          ease,
          scrollTrigger: {
            trigger: heading,
            start: "top 90%",
            once: true
          }
        });
      });

      // Single reveal blocks
      document.querySelectorAll("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: 22,
          opacity: 0,
          duration: 0.85,
          ease,
          scrollTrigger: {
            trigger: el,
            start: "top 91%",
            once: true
          }
        });
      });

      // Card groups
      document.querySelectorAll("[data-reveal-group]").forEach((group) => {
        const kids = Array.from(group.children);
        if (!kids.length) return;
        gsap.from(kids, {
          y: 24,
          opacity: 0,
          duration: 0.85,
          stagger: mobile ? 0.08 : 0.12,
          ease,
          scrollTrigger: {
            trigger: group,
            start: "top 90%",
            once: true
          }
        });
      });

      // Menu items & steps slide in one after another
      document.querySelectorAll("[data-stagger]").forEach((list) => {
        const items = Array.from(list.children);
        if (!items.length) return;
        gsap.from(items, {
          y: 16,
          opacity: 0,
          duration: 0.8,
          stagger: 0.055,
          ease,
          scrollTrigger: {
            trigger: list,
            start: "top 92%",
            once: true
          }
        });
      });

      // Scroll scenes: photo opens from a rounded window to full screen on desktop
      document.querySelectorAll("[data-scene]").forEach((scene) => {
        const media = scene.querySelector("[data-scene-media]");
        const img = media ? media.querySelector("img") : null;
        const content = scene.querySelector("[data-scene-content]");
        if (media && !mobile) {
          gsap.fromTo(
            media,
            { clipPath: "inset(7% 6% 7% 6% round 16px)" },
            {
              clipPath: "inset(0% 0% 0% 0% round 0px)",
              ease: "none",
              scrollTrigger: {
                trigger: scene,
                start: "top 85%",
                end: "top 12%",
                scrub: true
              }
            }
          );
        }
        if (img && !mobile) {
          gsap.fromTo(
            img,
            { scale: 1.07 },
            {
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: scene,
                start: "top bottom",
                end: "bottom top",
                scrub: true
              }
            }
          );
        }
        if (content) {
          gsap.from(content, {
            y: 22,
            opacity: 0,
            duration: 0.95,
            ease,
            scrollTrigger: {
              trigger: scene,
              start: "top 72%",
              once: true
            }
          });
        }
      });

      // Photos drift slightly inside their frames (desktop non-sticky frames only)
      if (!mobile) {
        document.querySelectorAll("[data-parallax] img").forEach((img) => {
          const frame = img.parentElement;
          if (!frame || frame.classList.contains("menu-cat__media")) return;
          gsap.fromTo(
            img,
            { scale: 1.07, yPercent: -3 },
            {
              scale: 1.07,
              yPercent: 3,
              ease: "none",
              scrollTrigger: {
                trigger: frame,
                start: "top bottom",
                end: "bottom top",
                scrub: true
              }
            }
          );
        });
      }
    }
  }

  /* 7. Menu section chip tracker (auto-centers active chip on mobile) ------ */
  const menuNav = document.querySelector("[data-menu-nav]");
  if (menuNav && "IntersectionObserver" in window) {
    const links = Array.from(menuNav.querySelectorAll('a[href^="#"]'));
    const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    const setActive = (id) => {
      links.forEach((a) => {
        const match = a.getAttribute("href") === "#" + id;
        a.classList.toggle("is-active", match);
        if (match) {
          a.setAttribute("aria-current", "true");
          if (menuNav.scrollWidth > menuNav.clientWidth) {
            const targetLeft = a.offsetLeft - menuNav.clientWidth / 2 + a.offsetWidth / 2;
            menuNav.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
          }
        } else {
          a.removeAttribute("aria-current");
        }
      });
    };
    if (links[0]) setActive(links[0].getAttribute("href").slice(1));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && byId.has(entry.target.id)) {
            setActive(entry.target.id);
          }
        });
      },
      { rootMargin: "-28% 0px -58% 0px" }
    );
    byId.forEach((_, id) => {
      const sec = document.getElementById(id);
      if (sec) io.observe(sec);
    });
  }

  /* 8. Chip filters (Gallery & Journal) ------------------------------------ */
  document.querySelectorAll("[data-filter]").forEach((bar) => {
    const key = bar.getAttribute("data-filter");
    const target = document.querySelector(`[data-filter-target="${key}"]`);
    if (!target) return;
    const buttons = Array.from(bar.querySelectorAll("[data-filter-value]"));
    const items = Array.from(target.querySelectorAll("[data-cat]"));

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-filter-value");
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        items.forEach((item) => {
          const cats = (item.getAttribute("data-cat") || "").split(/\s+/);
          const show = val === "all" || cats.includes(val);
          item.hidden = !show;
        });
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      });
    });
  });

  /* 9. Gallery lightbox (with mobile touch swipe) -------------------------- */
  const lightbox = document.querySelector("[data-lightbox]");
  const gallery = document.querySelector("[data-gallery]");
  if (lightbox && gallery) {
    const lbImg = lightbox.querySelector("[data-lightbox-img]");
    const lbCap = lightbox.querySelector("[data-lightbox-cap]");
    const lbCount = lightbox.querySelector("[data-lightbox-count]");
    const btnClose = lightbox.querySelector("[data-lightbox-close]");
    const btnPrev = lightbox.querySelector("[data-lightbox-prev]");
    const btnNext = lightbox.querySelector("[data-lightbox-next]");
    let activeList = [];
    let activeIndex = 0;
    let lastTrigger = null;

    const renderSlide = (idx) => {
      if (!activeList.length) return;
      activeIndex = (idx + activeList.length) % activeList.length;
      const item = activeList[activeIndex];
      const img = item.querySelector("img");
      const cap = item.querySelector(".gallery__cap");
      if (img && lbImg) {
        lbImg.src = img.getAttribute("src");
        lbImg.alt = img.getAttribute("alt") || "";
      }
      if (lbCap) lbCap.innerHTML = cap ? cap.innerHTML : "";
      if (lbCount) lbCount.textContent = `${activeIndex + 1} / ${activeList.length}`;
    };

    gallery.addEventListener("click", (e) => {
      const btn = e.target.closest(".gallery__item");
      if (!btn) return;
      activeList = Array.from(gallery.querySelectorAll(".gallery__item")).filter((el) => !el.hidden);
      const idx = activeList.indexOf(btn);
      if (idx === -1) return;
      lastTrigger = btn;
      renderSlide(idx);
      if (typeof lightbox.showModal === "function") lightbox.showModal();
      else lightbox.setAttribute("open", "");
    });

    const closeLb = () => {
      if (typeof lightbox.close === "function") lightbox.close();
      else lightbox.removeAttribute("open");
      if (lastTrigger) lastTrigger.focus();
    };

    if (btnClose) btnClose.addEventListener("click", closeLb);
    if (btnPrev) btnPrev.addEventListener("click", () => renderSlide(activeIndex - 1));
    if (btnNext) btnNext.addEventListener("click", () => renderSlide(activeIndex + 1));
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLb();
    });
    window.addEventListener("keydown", (e) => {
      if (!lightbox.hasAttribute("open")) return;
      if (e.key === "ArrowLeft") renderSlide(activeIndex - 1);
      if (e.key === "ArrowRight") renderSlide(activeIndex + 1);
    });

    // Touch swipe left / right inside lightbox
    let touchStartX = 0;
    let touchStartY = 0;
    lightbox.addEventListener(
      "touchstart",
      (e) => {
        if (!e.touches.length) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    lightbox.addEventListener(
      "touchend",
      (e) => {
        if (!e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
          renderSlide(dx < 0 ? activeIndex + 1 : activeIndex - 1);
        }
      },
      { passive: true }
    );
  }

  /* 10. Newsletter ("Letters from the house" — §10 copy) ------------------- */
  document.querySelectorAll("[data-newsletter]").forEach((form) => {
    const scope = form.parentElement || document;
    const msg = scope.querySelector("[data-newsletter-msg]");
    const input = form.querySelector('input[type="email"]');
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!input) return;
      const val = input.value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
      if (!valid) {
        input.setAttribute("aria-invalid", "true");
        if (msg) {
          msg.style.color = "#EFE2D2";
          msg.textContent = "Please enter an email address so we know where to send the letter.";
        }
        input.focus();
        return;
      }
      input.removeAttribute("aria-invalid");
      form.reset();
      if (msg) {
        msg.style.color = "#EFE2D2";
        msg.textContent = "Subscribed. The next letter will reach you soon.";
      }
    });
  });

  /* 11. Reservation form (Contact page) ------------------------------------ */
  const reserveForm = document.querySelector("[data-reserve]");
  if (reserveForm) {
    const dateInput = reserveForm.querySelector("#r-date");
    const timeSelect = reserveForm.querySelector("[data-time-select]");
    const partyHint = reserveForm.querySelector("[data-party-hint]");
    const confirmBox = document.querySelector("[data-reserve-confirm]");
    const summaryEl = document.querySelector("[data-reserve-summary]");
    const againBtn = document.querySelector("[data-reserve-again]");

    if (dateInput) {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const dd = String(now.getDate()).padStart(2, "0");
      const iso = `${yyyy}-${mm}-${dd}`;
      dateInput.min = iso;
      if (!dateInput.value) dateInput.value = iso;
    }

    if (timeSelect && timeSelect.options.length <= 1) {
      const slots = [
        ["08:00", "8 am"], ["09:00", "9 am"], ["10:30", "10:30 am"],
        ["12:00", "12 pm"], ["13:30", "1:30 pm"], ["15:00", "3 pm"],
        ["16:30", "4:30 pm"], ["18:00", "6 pm · Salon opens"],
        ["19:00", "7 pm"], ["19:30", "7:30 pm"], ["20:00", "8 pm"],
        ["20:30", "8:30 pm"], ["21:00", "9 pm"], ["21:30", "9:30 pm"]
      ];
      slots.forEach(([val, label]) => {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = label;
        if (val === "19:30") opt.selected = true;
        timeSelect.appendChild(opt);
      });
    }

    // Pre-select seating or time from query params (e.g. ?seat=Bar&time=19:30)
    const params = new URLSearchParams(window.location.search);
    const wantedSeat = params.get("seat");
    if (wantedSeat) {
      const seatRadio = reserveForm.querySelector(`input[name="seat"][value="${CSS.escape(wantedSeat)}"]`);
      if (seatRadio) seatRadio.checked = true;
    }
    const wantedTime = params.get("time");
    if (wantedTime && timeSelect) {
      const matchOpt = Array.from(timeSelect.options).find((o) => o.value === wantedTime);
      if (matchOpt) timeSelect.value = wantedTime;
    }

    reserveForm.querySelectorAll('input[name="party"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        if (partyHint) partyHint.hidden = radio.value !== "7+";
      });
    });

    const validateField = (input) => {
      const field = input.closest(".field");
      if (!field) return true;
      let ok = true;
      if (input.hasAttribute("required")) {
        const v = input.value.trim();
        if (!v) ok = false;
        else if (input.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) ok = false;
      }
      field.classList.toggle("has-error", !ok);
      if (!ok) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
      return ok;
    };

    reserveForm.querySelectorAll(".input, .select, .textarea").forEach((el) => {
      el.addEventListener("blur", () => validateField(el));
      el.addEventListener("input", () => {
        if (el.closest(".field")?.classList.contains("has-error")) validateField(el);
      });
    });

    reserveForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const required = Array.from(reserveForm.querySelectorAll("[required]"));
      let firstInvalid = null;
      required.forEach((el) => {
        if (!validateField(el) && !firstInvalid) firstInvalid = el;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const fd = new FormData(reserveForm);
      const name = String(fd.get("name") || "").trim();
      const party = String(fd.get("party") || "2");
      const seat = String(fd.get("seat") || "Any");
      const dateRaw = String(fd.get("date") || "");
      const timeLabel = timeSelect?.selectedOptions[0]?.textContent?.split(" · ")[0] || String(fd.get("time") || "");
      let dateText = dateRaw;
      if (dateRaw) {
        const parsed = new Date(dateRaw + "T12:00:00");
        if (!Number.isNaN(parsed.getTime())) {
          dateText = parsed.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
        }
      }
      const seatNote = seat && seat !== "Any" ? ` (${seat.toLowerCase()})` : "";
      if (summaryEl) {
        summaryEl.textContent = `${name}, table for ${party}${seatNote} on ${dateText} at ${timeLabel}.`;
      }
      reserveForm.hidden = true;
      if (confirmBox) {
        confirmBox.hidden = false;
        confirmBox.focus();
      }
    });

    if (againBtn && confirmBox) {
      againBtn.addEventListener("click", () => {
        confirmBox.hidden = true;
        reserveForm.hidden = false;
        reserveForm.querySelector("#r-name")?.focus();
      });
    }
  }

  /* 12. Interactive Slow Bar Roast & Tasting Finder & Hero Lamplight ----- */
  const statusEl = document.querySelector("[data-house-status]");
  if (statusEl) {
    const hr = new Date().getHours();
    if (hr >= 7 && hr < 18) statusEl.textContent = "Open now · Slow bar pouring";
    else if (hr >= 18 && hr < 23) statusEl.textContent = "Open now · Salon lamps lit";
    else statusEl.textContent = "Opens at 7 am · Daily to 11 pm";
  }

  const homeHero = document.querySelector(".hero");
  if (homeHero && !prefersReduced && !isMobileOrTouch()) {
    let tx = 50, ty = 46, cx = 50, cy = 46, rafId = 0;
    const stepLamp = () => {
      cx += (tx - cx) * 0.1;
      cy += (ty - cy) * 0.1;
      homeHero.style.setProperty("--lamp-x", cx.toFixed(2) + "%");
      homeHero.style.setProperty("--lamp-y", cy.toFixed(2) + "%");
      homeHero.style.setProperty("--drift-x", ((50 - cx) * 0.14).toFixed(2) + "px");
      homeHero.style.setProperty("--drift-y", ((50 - cy) * 0.12).toFixed(2) + "px");
      if (Math.abs(tx - cx) > 0.08 || Math.abs(ty - cy) > 0.08) {
        rafId = requestAnimationFrame(stepLamp);
      } else {
        rafId = 0;
      }
    };
    homeHero.addEventListener("pointermove", (e) => {
      const r = homeHero.getBoundingClientRect();
      if (!r.width || !r.height) return;
      tx = ((e.clientX - r.left) / r.width) * 100;
      ty = ((e.clientY - r.top) / r.height) * 100;
      if (!rafId) rafId = requestAnimationFrame(stepLamp);
    }, { passive: true });
  }

  const finder = document.querySelector("[data-roast-finder]");
  if (finder) {
    const ROASTS = {
      guji: {
        name: "Ethiopia Guji",
        meta: "Lot 04 · Highland washed · 2,100 m",
        roast: "Light-medium roast",
        notes: ["Bergamot", "Apricot", "Black tea"],
        pair: { name: "Lemon tart", price: "6", href: "menu.html#pastry" },
        brews: {
          pourover: {
            price: "6.5",
            story: "In a four-minute pour-over the bergamot opens first, followed by ripe apricot and a clean black-tea finish as the cup cools.",
            scores: [0.92, 0.80, 0.56, 0.84],
            labels: ["Lively", "Stone fruit", "Silky tea", "Long floral"],
            dose: "15 g", liquidLabel: "Water", liquid: "250 g · 94 °C", time: "3 min 45 s"
          },
          espresso: {
            price: "3.5",
            story: "Pulled as a short double, the apricot condenses into warm marmalade with jasmine aromatics and a crisp citrus finish.",
            scores: [0.95, 0.78, 0.70, 0.88],
            labels: ["Vibrant", "Marmalade", "Syrupy", "Crisp tea"],
            dose: "18.5 g", liquidLabel: "Yield", liquid: "38 g · 93 °C", time: "29 s"
          },
          milk: {
            price: "4.8",
            story: "Steamed whole or oat milk softens the citrus into peach-cream sweetness, like Earl Grey steeped with warm milk.",
            scores: [0.68, 0.90, 0.82, 0.78],
            labels: ["Gentle", "Peach cream", "Velvety", "Soft spice"],
            dose: "18.5 g", liquidLabel: "Milk", liquid: "140 ml · 60 °C", time: "35 s"
          }
        }
      },
      huila: {
        name: "Colombia Huila",
        meta: "Lot 02 · Pink Bourbon · 1,850 m",
        roast: "Medium-light roast",
        notes: ["Red apple", "Panela", "Cocoa nib"],
        pair: { name: "Almond croissant", price: "4.5", href: "menu.html#pastry" },
        brews: {
          pourover: {
            price: "6",
            story: "Balanced and round from the first sip: crisp red apple up front, melting into unrefined panela sugar and dry cocoa nib.",
            scores: [0.76, 0.90, 0.72, 0.82],
            labels: ["Crisp malic", "Panela cane", "Round", "Clean cocoa"],
            dose: "15.5 g", liquidLabel: "Water", liquid: "250 g · 93 °C", time: "3 min 35 s"
          },
          espresso: {
            price: "3",
            story: "Our favourite afternoon espresso: sweet brown sugar crema, baked apple acidity and a dark-chocolate aftertaste that lingers.",
            scores: [0.80, 0.88, 0.84, 0.86],
            labels: ["Baked apple", "Caramelized", "Plush", "Dark cocoa"],
            dose: "18.5 g", liquidLabel: "Yield", liquid: "37 g · 93 °C", time: "28 s"
          },
          milk: {
            price: "4.8",
            story: "With silky milk it tastes of caramel custard and toasted cacao—the closest thing on the bar to comfort in a ceramic cup.",
            scores: [0.58, 0.94, 0.88, 0.80],
            labels: ["Mellow", "Caramel", "Creamy", "Toasted"],
            dose: "18.5 g", liquidLabel: "Milk", liquid: "140 ml · 60 °C", time: "34 s"
          }
        }
      },
      nyamasheke: {
        name: "Rwanda Nyamasheke",
        meta: "Lot 03 · Red Bourbon · 1,950 m",
        roast: "Light-medium roast",
        notes: ["Blackcurrant", "Hibiscus", "Wild honey"],
        pair: { name: "Ricotta & honey toast", price: "11", href: "menu.html#kitchen" },
        brews: {
          pourover: {
            price: "6.5",
            story: "Juicy and aromatic, with dark blackcurrant on the nose, ruby hibiscus through the middle and warm wildflower honey underneath.",
            scores: [0.88, 0.86, 0.66, 0.90],
            labels: ["Ruby berry", "Wild honey", "Juicy", "Lingering"],
            dose: "15 g", liquidLabel: "Water", liquid: "245 g · 94 °C", time: "3 min 50 s"
          },
          espresso: {
            price: "3.5",
            story: "Bright berry jam and spiced hibiscus concentrated into a small cup, finishing sweet and wine-like on the palate.",
            scores: [0.92, 0.84, 0.78, 0.92],
            labels: ["Sparkling", "Berry jam", "Dense", "Wine-like"],
            dose: "18 g", liquidLabel: "Yield", liquid: "38 g · 93.5 °C", time: "30 s"
          },
          milk: {
            price: "4.8",
            story: "Milk turns the blackcurrant and honey into summer-berry ganache, gentle and quietly sweet right to the bottom of the cup.",
            scores: [0.64, 0.92, 0.84, 0.84],
            labels: ["Soft berry", "Honeyed", "Silky", "Warm cocoa"],
            dose: "18 g", liquidLabel: "Milk", liquid: "140 ml · 60 °C", time: "35 s"
          }
        }
      },
      huehue: {
        name: "Guatemala Huehuetenango",
        meta: "Lot 01 · Caturra · 1,750 m",
        roast: "Medium roast",
        notes: ["Toffee", "Orange peel", "Roasted almond"],
        pair: { name: "Chocolate layer cake", price: "6.5", href: "menu.html#pastry" },
        brews: {
          pourover: {
            price: "6",
            story: "Comforting and unhurried: butter-toffee sweetness lifted by candied orange peel and a warm roasted-almond finish.",
            scores: [0.62, 0.88, 0.84, 0.86],
            labels: ["Gentle citrus", "Butter toffee", "Full & round", "Toasted nut"],
            dose: "16 g", liquidLabel: "Water", liquid: "250 g · 92 °C", time: "3 min 30 s"
          },
          espresso: {
            price: "3",
            story: "Classic, deep and syrupy: praline, dark toffee and a twist of orange oil under a thick hazelnut-colored crema.",
            scores: [0.65, 0.86, 0.94, 0.90],
            labels: ["Orange oil", "Praline", "Rich crema", "Long cocoa"],
            dose: "19 g", liquidLabel: "Yield", liquid: "36 g · 92.5 °C", time: "27 s"
          },
          milk: {
            price: "4.8",
            story: "Built for evenings: steamed milk folds into the toffee and almond like warm praline, rich without ever feeling heavy.",
            scores: [0.48, 0.95, 0.94, 0.88],
            labels: ["Low acid", "Warm praline", "Plush velvet", "Nougat"],
            dose: "19 g", liquidLabel: "Milk", liquid: "145 ml · 60 °C", time: "34 s"
          }
        }
      }
    };

    let currentOrigin = "guji";
    let currentBrew = "pourover";

    const moodBar = document.querySelector("[data-roast-moods]");
    const moodBtns = moodBar ? Array.from(moodBar.querySelectorAll("[data-mood]")) : [];
    const lotBtns = Array.from(finder.querySelectorAll("[data-origin]"));
    const brewBtns = Array.from(finder.querySelectorAll("[data-brew]"));
    const panel = finder.querySelector("#roast-panel");

    const elMeta = finder.querySelector("[data-roast-meta]");
    const elPrice = finder.querySelector("[data-roast-price]");
    const elName = finder.querySelector("[data-roast-name]");
    const elLevel = finder.querySelector("[data-roast-level]");
    const elNotes = finder.querySelector("[data-roast-notes]");
    const elStory = finder.querySelector("[data-roast-story]");
    const elDose = finder.querySelector("[data-recipe-dose]");
    const elLiqLabel = finder.querySelector("[data-recipe-liquid-label]");
    const elLiq = finder.querySelector("[data-recipe-liquid]");
    const elTime = finder.querySelector("[data-recipe-time]");
    const elPair = finder.querySelector("[data-roast-pair]");
    const elPairPrice = finder.querySelector("[data-roast-pair-price]");
    const elPoly = finder.querySelector("[data-roast-poly]");
    const ptEls = [0, 1, 2, 3].map((i) => finder.querySelector(`[data-roast-pt="${i}"]`));
    const barKeys = ["brightness", "sweetness", "body", "finish"];

    function renderRoast() {
      const lot = ROASTS[currentOrigin];
      if (!lot) return;
      const brew = lot.brews[currentBrew] || lot.brews.pourover;

      moodBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-mood") === currentOrigin)));
      lotBtns.forEach((b) => {
        const active = b.getAttribute("data-origin") === currentOrigin;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
        b.setAttribute("tabindex", active ? "0" : "-1");
        if (active && panel) panel.setAttribute("aria-labelledby", b.id);
      });
      brewBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-brew") === currentBrew)));

      if (elMeta) elMeta.textContent = lot.meta;
      if (elPrice) elPrice.textContent = brew.price;
      if (elName) elName.textContent = lot.name;
      if (elLevel) elLevel.textContent = lot.roast;
      if (elNotes) {
        elNotes.innerHTML = lot.notes.map((n) => `<li>${n}</li>`).join("");
      }
      if (elStory) elStory.textContent = brew.story;
      if (elDose) elDose.textContent = brew.dose;
      if (elLiqLabel) elLiqLabel.textContent = brew.liquidLabel;
      if (elLiq) elLiq.textContent = brew.liquid;
      if (elTime) elTime.textContent = brew.time;
      if (elPair) {
        elPair.textContent = lot.pair.name;
        elPair.setAttribute("href", lot.pair.href);
      }
      if (elPairPrice) elPairPrice.textContent = lot.pair.price;

      // Update 4 GPU-composited tasting bars + SVG brass compass polygon
      const maxR = 68;
      const dirs = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0]
      ];
      const pts = brew.scores.map((s, idx) => {
        const key = barKeys[idx];
        const barEl = finder.querySelector(`[data-bar="${key}"]`);
        const lblEl = finder.querySelector(`[data-bar-label="${key}"]`);
        if (barEl) barEl.style.setProperty("--meter", String(s));
        if (lblEl) lblEl.textContent = brew.labels[idx];
        const r = 14 + s * (maxR - 14);
        const x = Math.round(100 + dirs[idx][0] * r);
        const y = Math.round(100 + dirs[idx][1] * r);
        if (ptEls[idx]) {
          ptEls[idx].setAttribute("cx", String(x));
          ptEls[idx].setAttribute("cy", String(y));
        }
        return `${x},${y}`;
      });
      if (elPoly) elPoly.setAttribute("points", pts.join(" "));
    }

    moodBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        currentOrigin = btn.getAttribute("data-mood") || "guji";
        renderRoast();
      });
    });

    lotBtns.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        currentOrigin = btn.getAttribute("data-origin") || "guji";
        renderRoast();
      });
      btn.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
        const next = lotBtns[(idx + dir + lotBtns.length) % lotBtns.length];
        if (next) {
          currentOrigin = next.getAttribute("data-origin") || "guji";
          renderRoast();
          next.focus();
        }
      });
    });

    brewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        currentBrew = btn.getAttribute("data-brew") || "pourover";
        renderRoast();
      });
    });

    renderRoast();
  }

  /* 13. Spline 3D slot loader ---------------------------------------------- */
  const splineConfig = window.MAISON_BRUNE_SPLINE || {};
  const slotMap = splineConfig.slots || {};
  const viewerSrc = splineConfig.viewerScript || "https://unpkg.com/@splinetool/viewer/build/spline-viewer.js";
  let viewerPromise = null;

  function ensureSplineViewer() {
    if (window.customElements && window.customElements.get("spline-viewer")) {
      return Promise.resolve();
    }
    if (viewerPromise) return viewerPromise;
    viewerPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.type = "module";
      s.src = viewerSrc;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("Could not load @splinetool/viewer"));
      document.head.appendChild(s);
    });
    return viewerPromise;
  }

  function mountSplineSlot(host, opts) {
    if (host.dataset.splineMounted) return;
    host.dataset.splineMounted = "1";
    if (opts.interactive) host.classList.add("is-interactive");

    const isIframeUrl = /^https?:\/\/my\.spline\.design\//i.test(opts.url) || (!/\.splinecode(\?|$)/i.test(opts.url) && /^https?:\/\//i.test(opts.url));

    if (isIframeUrl) {
      const layer = document.createElement("div");
      layer.className = "spline-layer";
      const frame = document.createElement("iframe");
      frame.src = opts.url;
      frame.title = opts.title || "Maison Brune interactive 3D scene";
      frame.loading = "lazy";
      frame.allow = "autoplay; fullscreen; xr-spatial-tracking";
      if (!opts.interactive) {
        frame.style.pointerEvents = "none";
        frame.tabIndex = -1;
        layer.style.pointerEvents = "none";
      }
      const markLoaded = () => host.classList.add("is-spline-loaded");
      frame.addEventListener("load", () => window.setTimeout(markLoaded, 450), { once: true });
      window.setTimeout(markLoaded, 2800);
      layer.appendChild(frame);
      host.appendChild(layer);
      return;
    }

    ensureSplineViewer()
      .then(() => {
        const layer = document.createElement("div");
        layer.className = "spline-layer";
        const viewer = document.createElement("spline-viewer");
        viewer.setAttribute("url", opts.url);
        if (opts.hint) viewer.setAttribute("hint", "");
        if (opts.loadingAnimType && opts.loadingAnimType !== "none") {
          viewer.setAttribute("loading-anim-type", opts.loadingAnimType);
        }
        if (!opts.interactive) {
          viewer.setAttribute("events-target", "local");
          layer.style.pointerEvents = "none";
        }
        const markLoaded = () => host.classList.add("is-spline-loaded");
        viewer.addEventListener("load-complete", markLoaded, { once: true });
        window.setTimeout(markLoaded, 2600);
        layer.appendChild(viewer);
        host.appendChild(layer);
      })
      .catch(() => {});
  }

  document.querySelectorAll("[data-spline-slot]").forEach((host) => {
    const id = host.getAttribute("data-spline-slot");
    const cfg = Object.assign({}, slotMap[id] || {});
    const inlineUrl = host.getAttribute("data-spline-url");
    if (inlineUrl) cfg.url = inlineUrl;
    if (host.hasAttribute("data-spline-interactive")) {
      cfg.interactive = host.getAttribute("data-spline-interactive") !== "false";
    }
    if (!cfg.url) return;

    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              obs.disconnect();
              mountSplineSlot(host, cfg);
            }
          });
        },
        { rootMargin: "320px 0px" }
      );
      obs.observe(host);
    } else {
      mountSplineSlot(host, cfg);
    }
  });
})();
