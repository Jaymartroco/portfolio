/*
  Site script. In a Webflow build this lives in Project Settings > Footer code (guide 9.4),
  never in an HTML Embed. Each block says why it's custom code (guide 3.1).
*/
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- Work card actions (stands in for CMS fields) ---------- */
  var arrowIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var playIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>';
  var projects = window.PROJECTS || {};

  document.querySelectorAll("[data-project]").forEach(function (card) {
    var p = projects[card.getAttribute("data-project")];
    var slot = card.querySelector("[data-actions]");
    if (!p || !slot) return;
    var hasVideo = !!(p.video && p.video.trim());
    slot.innerHTML =
      '<a class="button" href="' + esc(p.url) + '" target="_blank" rel="noopener">' +
        '<span class="button_text">View live export</span><span class="button_icon is-diagonal" aria-hidden="true">' + arrowIcon + "</span></a>" +
      (hasVideo
        ? '<button class="button is-secondary" type="button" data-video="' + esc(p.video) + '" data-name="' + esc(p.name) + '">' +
            '<span class="button_icon is-play" aria-hidden="true">' + playIcon + '</span><span class="button_text">Designer walkthrough</span></button>'
        : '<span class="work_soon">' + playIcon + " Designer walkthrough coming soon</span>");
  });

  /* ---------- Video modal (native <dialog>) ---------- */
  var modal = document.getElementById("video-modal");
  var modalBody = document.getElementById("modal-body");
  var modalTitle = document.getElementById("modal-title");

  function embedUrl(v) {
    var m;
    if ((m = v.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/))) return "https://www.youtube-nocookie.com/embed/" + m[1] + "?rel=0";
    if ((m = v.match(/loom\.com\/(?:share|embed)\/([\w-]+)/))) return "https://www.loom.com/embed/" + m[1];
    if ((m = v.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return "https://player.vimeo.com/video/" + m[1];
    return null;
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-video]");
    if (!b || !modal) return;
    var v = b.getAttribute("data-video");
    var src = embedUrl(v);
    modalTitle.textContent = b.getAttribute("data-name") + ": Webflow Designer walkthrough";
    modalBody.innerHTML = src
      ? '<iframe src="' + esc(src) + '" title="' + esc(modalTitle.textContent) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>'
      : '<video src="' + esc(v) + '" controls autoplay playsinline></video>';
    if (modal.showModal) modal.showModal(); else modal.setAttribute("open", "");
  });
  if (modal) {
    var closeModal = function () { modalBody.innerHTML = ""; if (modal.open) modal.close(); };
    modal.querySelector(".modal_close").addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    modal.addEventListener("close", function () { modalBody.innerHTML = ""; });
  }

  /* ---------- Nav: mobile menu (ARIA state needs a script) and hide-on-scroll ---------- */
  var nav = document.querySelector("[data-nav]");
  var toggle = document.querySelector("[data-nav-toggle]");
  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (nav && toggle) {
    toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest(".nav_link")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
    });
  }
  /* The nav stays fixed and visible at all times (no hide-on-scroll). */

  /* Current section highlight (Webflow adds w--current for same-page anchors) */
  var links = document.querySelectorAll(".nav_link[href^='#']");
  if ("IntersectionObserver" in window && links.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) { l.classList.toggle("w--current", l.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(function (l) { var t = document.querySelector(l.getAttribute("href")); if (t) spy.observe(t); });
  }

  /* ---------- Site-wide reveals: data-anim (guide 6.5) ----------
     Webflow does this with one site-wide Interaction per data-anim value, so this block
     isn't carried over. Values match the kit: 40px, 1.5s expo.out, start line at 75%.
       hero, hero-side   play on load
       slide-up, card    the tagged element
       children          each direct child, as it enters
       stagger-grid      all children together, 0.1s apart (5 steps at most) */
  var isSpacer = function (el) { return /spacer/.test(el.className); };
  var childrenOf = function (el) { return Array.prototype.filter.call(el.children, function (c) { return !isSpacer(c); }); };
  var heroDelay = { hero: 0, "hero-side": 0.15 };
  var groups = []; // { trigger, items }
  document.querySelectorAll("[data-anim]").forEach(function (el) {
    var type = el.getAttribute("data-anim");
    if (type === "children") childrenOf(el).forEach(function (c) { groups.push({ trigger: c, items: [c] }); });
    else if (type === "stagger-grid") groups.push({ trigger: el, items: childrenOf(el) });
    else groups.push({ trigger: el, items: [el], onLoad: type in heroDelay, delay: heroDelay[type] });
  });
  var reveal = function (g) {
    g.items.forEach(function (el, n) {
      var delay = g.delay || Math.min(n, 5) * 0.1;
      el.style.setProperty("--anim-delay", delay + "s");
      el.classList.add("is-in");
      // Hand the element back to its own hover styles once it has settled
      setTimeout(function () { el.classList.add("is-revealed"); }, reduced ? 0 : 1600 + delay * 1000);
    });
  };
  if (reduced || !("IntersectionObserver" in window)) {
    groups.forEach(reveal);
  } else {
    var waiting = groups.filter(function (g) { return !g.onLoad; });
    var play = function (g) {
      var i = waiting.indexOf(g);
      if (i < 0) return;
      waiting.splice(i, 1);
      io.unobserve(g.trigger);
      reveal(g);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) waiting.filter(function (g) { return g.trigger === en.target; }).forEach(play);
      });
    }, { rootMargin: "0px 0px -25% 0px" });
    waiting.forEach(function (g) { io.observe(g.trigger); });
    // The last items on the page can't reach the 75% line: show them at the very bottom
    window.addEventListener("scroll", function () {
      if (window.innerHeight + window.scrollY >= root.scrollHeight - 4) waiting.slice().forEach(play);
    }, { passive: true });
    // rAF lets the start state paint first; the timer is a backup for tabs that skip that first frame
    groups.filter(function (g) { return g.onLoad; }).forEach(function (g) {
      var done = false, show = function () { if (!done) { done = true; reveal(g); } };
      requestAnimationFrame(show);
      setTimeout(show, 120);
    });
  }
  root.classList.add("anim-ready");

  /* ---------- Footer: year and local time ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  var timeEl = document.querySelector("[data-local-time]");
  function tick() {
    try {
      timeEl.textContent = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" }).format(new Date()) + " PHT";
    } catch (e) { /* keep fallback text */ }
  }
  if (timeEl) { tick(); setInterval(tick, 30000); }

  /* LinkedIn URL from projects.js */
  if (window.SITE && SITE.linkedin) {
    document.querySelectorAll("[data-linkedin], #linkedin-link").forEach(function (a) { a.href = SITE.linkedin; });
  }

  /* ---------- Theme switch: dark by default, choice saved in localStorage ----------
     The <head> script sets data-theme before paint; this keeps the button, label and theme-color in step. */
  var themeBtn = document.querySelector("[data-theme-toggle]");
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    if (themeBtn) themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    if (themeMeta) themeMeta.setAttribute("content", t === "dark" ? "#0b1426" : "#eef2f6");
  }
  applyTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      try { localStorage.setItem("theme", next); } catch (e) { /* private mode: theme still switches */ }
    });
  }

  /* ---------- Hero: rotating projects and morphing background word ----------
     Projects come from the work cards below, so a new card joins the rotation by itself.
     Still when reduced motion is on; paused on hover, off screen and in a hidden tab. */
  var panel = document.querySelector(".hero_panel");
  var media = document.querySelector(".hero_media");
  var mark = document.querySelector("[data-morph]");

  if (mark) {
    var words = mark.getAttribute("data-morph").split(",").map(function (w) {
      var el = document.createElement("span");
      el.className = "hero_watermark-word";
      el.textContent = w.trim();
      return el;
    });
    words[0].classList.add("is-active");
    mark.replaceChildren.apply(mark, words);
    var fitWords = function () {
      words.forEach(function (el) {
        el.style.removeProperty("--fit");
        el.style.setProperty("--fit", Math.min(1, mark.clientWidth / el.offsetWidth).toFixed(3));
      });
    };
    fitWords();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
    window.addEventListener("resize", fitWords);
  }

  if (panel && media && mark && !reduced) {
    var projects = Array.prototype.map.call(document.querySelectorAll(".work_card"), function (card) {
      var img = card.querySelector(".work_image"), title = card.querySelector("h3");
      return img && title ? { src: img.getAttribute("src"), name: title.textContent.trim() } : null;
    }).filter(Boolean);

    var slider = function (frame) {
      var box = frame.querySelector(".hero_slides"), label = frame.querySelector("[data-slide-name]");
      var current = box.querySelector("img"), busy = false;
      var at = Math.max(0, projects.findIndex(function (p) { return p.src === current.getAttribute("src"); }));
      return function () {
        if (busy || projects.length < 2) return;
        busy = true;
        var i = (at + 1) % projects.length, next = new Image();
        next.alt = "";
        next.className = "hero_slide is-next";
        next.src = projects[i].src;
        // Wait for the picture, so a slow connection never slides in an empty frame
        next.decode().then(function () {
          box.appendChild(next);
          next.getBoundingClientRect();
          next.classList.remove("is-next");
          current.classList.add("is-past");
          setTimeout(function () { label.textContent = projects[i].name; }, 450);
          var old = current;
          current = next;
          setTimeout(function () { old.remove(); busy = false; }, 1100);
        }, function () { busy = false; });
        at = i;
      };
    };
    var nextScreen = slider(media.querySelector(".hero_screen"));
    var nextShot = slider(media.querySelector(".hero_shot"));

    var wordAt = 0;
    var nextWord = function () {
      mark.classList.add("is-morphing");
      words[wordAt].classList.remove("is-active");
      wordAt = (wordAt + 1) % words.length;
      words[wordAt].classList.add("is-active");
      setTimeout(function () { mark.classList.remove("is-morphing"); }, 1250);
    };

    var onScreen = true, hovering = false, beat = 0;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { onScreen = e[e.length - 1].isIntersecting; }).observe(panel);
    }
    media.addEventListener("mouseenter", function () { hovering = true; });
    media.addEventListener("mouseleave", function () { hovering = false; });
    // One 2s beat: projects move on even beats, the word on odd ones, so they never compete
    setInterval(function () {
      if (document.hidden || !onScreen) return;
      beat++;
      if (beat % 2) { nextWord(); return; }
      if (hovering) return;
      nextScreen();
      setTimeout(nextShot, 250);
    }, 2000);
  }

  // Shopify teaser: a made-up product with variants, cart count and free-shipping bar
  var shop = document.querySelector("[data-shop]");
  if (shop) {
    var GOAL = 6000, total = 0, count = 0;
    var form = shop.querySelector("[data-shop-form]");
    var shopMedia = shop.querySelector("[data-shop-media]");
    var usd = function (cents) { return "$" + (cents / 100).toFixed(2); };
    var picked = function (name) { return form.querySelector('input[name="' + name + '"]:checked'); };
    var price = function () { return +picked("size").getAttribute("data-price"); };
    var pick = function () {
      shopMedia.setAttribute("data-blend", picked("blend").value);
      shopMedia.setAttribute("data-size", picked("size").value);
      shop.querySelector("[data-shop-price]").textContent = usd(price());
    };
    form.addEventListener("change", pick);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      total += price();
      count++;
      shop.querySelector("[data-shop-count]").textContent = count;
      shop.querySelector("[data-shop-ship]").textContent = total < GOAL ? usd(GOAL - total) + " away from free shipping" : "Free shipping unlocked";
      shop.querySelector("[data-shop-fill]").style.transform = "scaleX(" + Math.min(total / GOAL, 1) + ")";
    });
    pick();

    var tabs = Array.prototype.slice.call(shop.querySelectorAll("[role=tab]"));
    var openTab = function (tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
    };
    tabs.forEach(function (tab, n) {
      tab.addEventListener("click", function () { openTab(tab); });
      tab.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        var other = tabs[(n + 1) % tabs.length];
        openTab(other);
        other.focus();
      });
    });
  }

  // Kit walkthrough. Each step: name, command, what Claude Code does, what I do, stops for approval
  var run = document.querySelector("[data-run]");
  if (run) {
    var FIGMA = "/webflow-to-figma";
    var KITS = [
      { name: "Webflow", steps: [
        ["Start", "/01-webflow-start", "Checks the connections and tools, reads what the site already contains and sets up the project notes.", "Say if it's a new build or an existing site, and share the design."],
        ["Plan", "/02-webflow-plan", "Reads every page of the design once, then lists the repeated sections, sizes, colours, components and CMS.", "Read the plan and change what I'd do differently.", 1],
        ["Build", "/03-webflow-build", "Builds the component library first, then the desktop pages from it, and compares each one with the design.", "Look at every page on staging."],
        ["CMS", "/04-webflow-cms", "Creates the collections, template pages and lists, then tests adding, editing and hiding an item.", "Check it makes sense for the person who'll edit it."],
        ["Responsive", "/05-webflow-responsive", "Fits every page to tablet and mobile with no sideways scroll and working menus.", "Try it on a real phone."],
        ["Motion", "/06-webflow-interactions", "Suggests hovers, scroll reveals, tabs and accordions from the interaction library, with a calm version for people who turn motion off.", "Judge the timing. That part is taste."],
        ["SEO", "/07-webflow-seo", "Drafts titles, descriptions, share images and structured data, and plans redirects from the old site.", "Edit the wording, then let it apply them.", 1],
        ["Audit", "/08-webflow-audit", "Runs the page, contrast and motion checks on staging and writes one report, worst problems first, with the safe fixes marked. It changes nothing.", "Choose what gets fixed.", 1],
        ["Launch", "/09-webflow-launch", "Goes through redirects, sitemap, 404 page, analytics and leftover test data, and lists any untested rule the site used.", "Give the go-ahead. It never publishes to a live domain on its own.", 1]
      ] },
      { name: "Shopify", steps: [
        ["Start", "/01-shopify-start", "Checks the store and the tools, then sets up the project notes and prototype folders.", "Say if it's a new build or an existing store, and sign in myself."],
        ["Plan", "/02-shopify-plan", "Matches each design page to a Shopify template and plans sections, theme settings, products and metafields.", "Read the plan and change what I'd do differently.", 1],
        ["Prototype", "/03-shopify-html", "Builds each page in plain HTML with sample products, real states like sold out, and checks at nine widths.", "Click through it like a shopper would."],
        ["Review", "/04-shopify-review", "Checks each page against the design and reports what's off. No page becomes theme code without approval.", "Approve pages one by one, or send them back.", 1],
        ["Theme", "/05-shopify-theme", "Turns approved pages into Online Store 2.0 sections on a hidden preview theme, naming the store and the files on every push.", "Compare the preview with the prototype."],
        ["Store data", "/06-shopify-store", "Loads products, collections, menus, pages and metafields; on a live store they stay drafts until launch. Orders, customers and payments stay untouched.", "Check the data against the client's files."],
        ["SEO", "/07-shopify-seo", "Drafts titles, descriptions and structured data, and maps the old store's links to the new ones.", "Edit the wording, then let it apply them.", 1],
        ["Audit", "/08-shopify-audit", "Tests the shopping flow up to checkout, the theme editor, speed and accessibility, then writes a report with the safe fixes marked.", "Choose what gets fixed.", 1],
        ["Launch", "/09-shopify-launch", "Goes through the last checks and lists what only the owner can do, like payments and the domain.", "Give the go-ahead. It never publishes a theme on its own.", 1]
      ] },
      { name: "Figma", steps: [
        ["Capture", FIGMA + " <link>", "Opens the published site at desktop and mobile sizes and reads its real text, sizes, colours and images.", "Paste the link."],
        ["Hidden parts", FIGMA, "Finds the sliders, menus, tabs, accordions and popups, so nothing is left out.", "Decide how embeds and missing fonts are handled."],
        ["Build", FIGMA, "Makes a new Figma file with variables, text styles, components and the page frames.", "Open the file and check it's easy to edit."],
        ["Wire up", FIGMA, "Connects menus, dropdowns, carousel slides and links so the prototype clicks like the site.", "Click through it in Present mode."],
        ["Check", FIGMA, "Compares every frame with the live page and lists any difference left.", "Look at the comparisons before I hand it over."]
      ] }
    ];
    var kitAt = 0, stepAt = 0;
    var slot = function (name) { return run.querySelector("[data-run-" + name + "]"); };
    var make = function (cls, text) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = cls;
      if (text) el.textContent = text;
      return el;
    };
    var showStep = function (n) {
      stepAt = n;
      var steps = KITS[kitAt].steps, s = steps[n];
      slot("steps").querySelectorAll("button").forEach(function (b, k) {
        if (k === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      });
      slot("command").textContent = s[1];
      slot("claude").textContent = s[2];
      slot("me").textContent = s[3];
      slot("gate").hidden = !s[4];
      slot("next").textContent = n === steps.length - 1 ? "Start again" : "Next step";
    };
    var showKit = function (n) {
      kitAt = n;
      slot("kits").querySelectorAll("button").forEach(function (b, k) { b.setAttribute("aria-pressed", k === n); });
      var list = slot("steps");
      list.textContent = "";
      KITS[n].steps.forEach(function (s, k) {
        var item = document.createElement("li"), b = make("run_step");
        [["run_step-number", String(k + 1)], ["run_step-name", s[0]]].forEach(function (part) {
          var span = document.createElement("span");
          span.className = part[0];
          span.textContent = part[1];
          b.appendChild(span);
        });
        b.addEventListener("click", function () { showStep(k); });
        item.appendChild(b);
        list.appendChild(item);
      });
      showStep(0);
    };
    KITS.forEach(function (kit, n) {
      var b = make("shop_tab", kit.name);
      b.addEventListener("click", function () { showKit(n); });
      slot("kits").appendChild(b);
    });
    slot("next").addEventListener("click", function () { showStep((stepAt + 1) % KITS[kitAt].steps.length); });
    showKit(0);
    run.hidden = false;
  }
})();
