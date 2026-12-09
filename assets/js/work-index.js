/*
  Work section: filters, two featured cards and a numbered project index with a hover preview,
  plus the project modal. Inspired by numbered index layouts (01/ 02/ 03/) with mono labels and frame corners.
  Custom code because Webflow Interactions can't filter, re-order or clone CMS items into a modal (guide 3.1).
  In Webflow: the .work_list Collection List stays the source; this script reads its cards.

  - Reads every .work_card in .work_list (the no-JS fallback) and hides that list.
  - Filters use each card's data-group ("corporate", "tech", "local"); "all" shows every card.
  - The first two cards of the current filter are featured; the rest go in the index.
  - On a mouse, hovering an index row shows a preview image that follows the pointer.
  - Clicking a featured card or a row opens that project's full card in #project-modal
    (main.js fills each card's action buttons first, which the clone keeps).
*/
(function () {
  "use strict";

  var list = document.querySelector(".work_list");
  var modal = document.getElementById("project-modal");
  if (!list || !modal) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll(".work_card"));
  if (cards.length < 3) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var GROUPS = [["all", "All work"], ["corporate", "Corporate & services"], ["tech", "Tech & B2B"], ["local", "Local business"]];

  function text(el, sel) { var n = el.querySelector(sel); return n ? n.textContent.trim() : ""; }

  var data = cards.map(function (card, i) {
    var img = card.querySelector(".work_image");
    var meta = text(card, ".work_meta .text-color-muted");
    var parts = meta.split("·").map(function (s) { return s.trim(); });
    var pages = parts.length > 1 && /page/.test(parts[parts.length - 1]) ? parts.pop() : "";
    return {
      card: card,
      id: card.id,
      group: card.getAttribute("data-group") || "all",
      number: ("0" + (i + 1)).slice(-2),
      title: text(card, "h3"),
      sector: parts.join(" · "),
      pages: pages,
      desc: text(card, ".work_content > p"),
      img: img ? img.getAttribute("src") : "",
      alt: img ? img.getAttribute("alt") : ""
    };
  });

  /* ---------- Build the UI ---------- */
  var ui = document.createElement("div");
  ui.className = "work_ui";
  var counts = {};
  data.forEach(function (d) { counts[d.group] = (counts[d.group] || 0) + 1; });
  counts.all = data.length;

  var toolbar = document.createElement("div");
  toolbar.className = "work_toolbar";
  var filters = document.createElement("div");
  filters.className = "work_filters";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Filter projects");
  GROUPS.forEach(function (g) {
    if (!counts[g[0]]) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "work_filter";
    b.setAttribute("data-filter", g[0]);
    b.setAttribute("aria-pressed", g[0] === "all" ? "true" : "false");
    b.innerHTML = g[1] + ' <span class="work_filter-count">' + counts[g[0]] + "</span>";
    filters.appendChild(b);
  });
  var status = document.createElement("p");
  status.className = "work_status";
  status.setAttribute("aria-live", "polite");
  toolbar.appendChild(filters);
  toolbar.appendChild(status);

  var featured = document.createElement("div");
  featured.className = "work_featured";
  var index = document.createElement("div");
  index.className = "work_index";
  index.innerHTML = '<div class="work_index-head" aria-hidden="true"><span>No.</span><span>Project</span><span>Sector</span><span>Size</span><span></span></div><div class="work_rows" role="list"></div>';
  var rows = index.querySelector(".work_rows");

  var preview = document.createElement("div");
  preview.className = "work_preview";
  preview.setAttribute("aria-hidden", "true");
  preview.innerHTML = '<img alt="" src="">';
  var previewImg = preview.querySelector("img");

  ui.appendChild(toolbar);
  ui.appendChild(featured);
  ui.appendChild(index);
  list.parentNode.insertBefore(ui, list);
  document.body.appendChild(preview);
  list.classList.add("is-enhanced");

  function featureCard(d, k) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "feature_card work_enter";
    b.style.setProperty("--i", k);
    b.setAttribute("data-open", d.id);
    b.setAttribute("aria-label", "Open project details: " + d.title);
    b.innerHTML =
      '<span class="feature_card-media"><img src="' + d.img + '" alt="" loading="lazy" width="1200" height="750">' +
        '<span class="feature_card-tag">[ ' + d.number + " / Featured ]</span><span class=\"frame_corners\"></span></span>" +
      '<span class="feature_card-body">' +
        '<span class="feature_card-meta"><span>' + d.sector + '</span><span class="feature_card-number">' + d.number + "/</span></span>" +
        '<span class="feature_card-title">' + d.title + "</span>" +
        '<span class="feature_card-desc">' + d.desc + "</span>" +
        '<span class="feature_card-foot"><span class="text-size-small text-style-mono text-color-muted">' + (d.pages || "") + " · Webflow</span>" +
        '<span class="work_go">' + arrow + "</span></span>" +
      "</span>";
    return b;
  }

  function row(d, k) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "work_row work_enter";
    b.style.setProperty("--i", k);
    b.setAttribute("role", "listitem");
    b.setAttribute("data-open", d.id);
    b.setAttribute("data-img", d.img);
    b.setAttribute("aria-label", "Open project details: " + d.title + ", " + d.sector + (d.pages ? ", " + d.pages : ""));
    b.innerHTML =
      '<span class="work_row-thumb"><img src="' + d.img + '" alt="" loading="lazy"></span>' +
      '<span class="work_row-number">' + d.number + "/</span>" +
      '<span class="work_row-title">' + d.title + "</span>" +
      '<span class="work_row-sector">' + d.sector + "</span>" +
      '<span class="work_row-pages">' + d.pages + "</span>" +
      '<span class="work_go">' + arrow + "</span>";
    return b;
  }

  function render(group) {
    var shown = data.filter(function (d) { return group === "all" || d.group === group; });
    featured.innerHTML = "";
    rows.innerHTML = "";
    shown.slice(0, 2).forEach(function (d, k) { featured.appendChild(featureCard(d, k)); });
    shown.slice(2).forEach(function (d, k) { rows.appendChild(row(d, k + 2)); });
    index.hidden = shown.length <= 2;
    status.textContent = shown.length + (shown.length === 1 ? " project" : " projects");
    if (reduced) ui.querySelectorAll(".work_enter").forEach(function (el) { el.classList.remove("work_enter"); });
  }

  filters.addEventListener("click", function (e) {
    var b = e.target.closest(".work_filter");
    if (!b || b.getAttribute("aria-pressed") === "true") return;
    filters.querySelectorAll(".work_filter").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    hidePreview();
    render(b.getAttribute("data-filter"));
  });

  /* ---------- Hover preview that follows the pointer (mouse only) ---------- */
  var px = 0, py = 0, cx = 0, cy = 0, raf = 0, visible = false;
  function loop() {
    cx += (px - cx) * (reduced ? 1 : 0.18);
    cy += (py - cy) * (reduced ? 1 : 0.18);
    var w = preview.offsetWidth, h = preview.offsetHeight;
    var x = Math.min(window.innerWidth - w - 16, cx + 24), y = Math.min(window.innerHeight - h - 16, Math.max(16, cy - h / 2));
    preview.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  function hidePreview() { visible = false; preview.classList.remove("is-visible"); }
  if (finePointer) {
    rows.addEventListener("mousemove", function (e) {
      var r = e.target.closest(".work_row");
      if (!r) return;
      px = e.clientX; py = e.clientY;
      var src = r.getAttribute("data-img");
      if (previewImg.getAttribute("src") !== src) previewImg.setAttribute("src", src);
      if (!visible) {
        visible = true; cx = px; cy = py;
        preview.classList.add("is-visible");
        if (!raf) raf = requestAnimationFrame(loop);
      }
    });
    rows.addEventListener("mouseleave", hidePreview);
    window.addEventListener("scroll", hidePreview, { passive: true });
  }

  /* ---------- Project modal ---------- */
  var modalTitle = modal.querySelector("[data-project-title]");
  var modalBody = modal.querySelector("[data-project-body]");
  function openProject(id) {
    var d = data.filter(function (x) { return x.id === id; })[0];
    if (!d) return false;
    hidePreview();
    var clone = d.card.cloneNode(true);
    clone.removeAttribute("id");
    clone.removeAttribute("data-anim");
    clone.style.opacity = "";
    clone.style.transform = "";
    clone.classList.add("is-modal");
    clone.querySelectorAll("[id]").forEach(function (el) { el.removeAttribute("id"); });
    var h = clone.querySelector("h3");
    if (h) h.remove(); // the title moves to the modal header
    modalTitle.textContent = d.title;
    modalBody.innerHTML = "";
    modalBody.appendChild(clone);
    modalBody.scrollTop = 0;
    if (modal.showModal) modal.showModal(); else modal.setAttribute("open", "");
    return true;
  }
  function closeProject() { if (modal.open) modal.close(); }
  modal.querySelector(".modal_close").addEventListener("click", closeProject);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeProject(); });
  modal.addEventListener("close", function () { modalBody.innerHTML = ""; });

  ui.addEventListener("click", function (e) {
    var b = e.target.closest("[data-open]");
    if (b) openProject(b.getAttribute("data-open"));
  });
  /* Links to a project (#work-…) open its modal instead of jumping to the hidden list */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#work-"]');
    if (a && openProject(a.getAttribute("href").slice(1))) e.preventDefault();
  });

  render("all");
})();
