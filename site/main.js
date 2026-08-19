/* ===========================================================================
   main.js — rendering, playback governance, filter routing, lightbox.
   No dependencies. Data comes from works.js (CATEGORIES / WORKS globals).
   =========================================================================== */
(function () {
  "use strict";

  var CATS = window.CATEGORIES || [];
  var ITEMS = window.WORKS || [];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RATIOS = { "16:9": "16 / 9", "9:16": "9 / 16", "1:1": "1 / 1", "4:5": "4 / 5" };

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var STATIC_MEDIA = reduceMotion || saveData;
  var MAX_PLAYING = 6;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------------------------------------------------------------- data -- */
  /* Concept pieces live only in the concept category and never rank featured. */
  function itemsFor(catId) {
    return ITEMS.filter(function (w) {
      if (w.category !== catId) return false;
      if (w.concept && catId !== "concept") return false;
      return true;
    }).sort(function (a, b) {
      var af = a.featured && !a.concept ? 1 : 0;
      var bf = b.featured && !b.concept ? 1 : 0;
      return bf - af;                       // stable in modern engines
    });
  }

  var rendered = {};        // catId -> ordered array of items actually on the page
  var tileIndex = [];       // {item, cat, el, video} in document order
  var byEl = new Map();     // tile element -> that record

  /* ------------------------------------------------------------- render -- */
  function tileHTML(w) {
    var badge = w.concept ? '<span class="badge">Concept</span>' : "";
    var sub = [w.concept ? null : w.client, w.year].filter(Boolean).join(" · ");
    var poster = w.poster ? ' poster="' + esc(w.poster) + '"' : "";
    return '<article class="tile' + (STATIC_MEDIA ? " is-static" : "") + '"' +
      ' data-cat="' + esc(w.category) + '" data-id="' + esc(w.id) + '"' +
      ' tabindex="0" role="button" aria-label="' + esc(w.title) + ' — open">' +
      badge +
      '<video muted loop playsinline preload="none"' + poster + '>' +
      '<source src="' + esc(w.src) + '" type="video/mp4" /></video>' +
      '<span class="tile__play" aria-hidden="true">&#9654;</span>' +
      '<div class="tile__meta"><p class="tile__title">' + esc(w.title) + '</p>' +
      (sub ? '<p class="tile__sub">' + esc(sub) + "</p>" : "") +
      "</div></article>";
  }

  function buildSections() {
    var host = $("#work-sections");
    var pill = $(".filterbar__pill");
    if (!host) return;
    var html = "";

    CATS.forEach(function (cat) {
      var list = itemsFor(cat.id);
      if (!list.length) return;                       // empty categories skipped
      rendered[cat.id] = list;

      var note = cat.id === "concept"
        ? '<p class="section__note">Self-initiated concept work. Not commissioned by, ' +
          "affiliated with, or endorsed by any brand shown.</p>"
        : "";

      html += '<section class="section work-section" id="' + esc(cat.id) + '" ' +
        'aria-labelledby="h-' + esc(cat.id) + '">' +
        '<div class="section__head"><div>' +
        '<h2 class="section__title" id="h-' + esc(cat.id) + '">' + esc(cat.label) + "</h2>" +
        (cat.blurb ? '<p class="section__blurb">' + esc(cat.blurb) + "</p>" : "") +
        note +
        '</div><p class="section__count">' + list.length +
        (list.length === 1 ? " piece" : " pieces") + "</p></div>" +
        '<div class="grid">' + list.map(tileHTML).join("") + "</div></section>";

      if (pill) {
        var b = document.createElement("button");
        b.className = "chip";
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", "false");
        b.dataset.filter = cat.id;
        b.textContent = cat.label;
        pill.appendChild(b);
      }
    });

    host.innerHTML = html;

    // aspect ratios + index
    CATS.forEach(function (cat) {
      (rendered[cat.id] || []).forEach(function (w) {
        var el = host.querySelector('.tile[data-id="' + w.id + '"]');
        if (!el) return;
        el.style.setProperty("--ar", RATIOS[w.ratio] || RATIOS["16:9"]);
        var rec = { item: w, cat: cat.id, el: el, video: el.querySelector("video") };
        tileIndex.push(rec); byEl.set(el, rec);
      });
    });
  }

  /* ------------------------------------------------------------- masonry -- */
  /* Tiles keep their true aspect ratio, so rows are ragged. Spanning each tile
     over N 4px rows packs the columns instead of padding out to the tallest
     tile in the row. Without JS the plain grid still renders, just gappier. */
  var ROW = 4;
  function packGrids() {
    $$(".grid").forEach(function (grid) {
      if (grid.offsetParent === null) return;                 // filtered out
      grid.classList.add("is-packed");
      var gap = parseFloat(getComputedStyle(grid).getPropertyValue("--gap")) || 12;
      $$(".tile", grid).forEach(function (t) {
        t.style.gridRowEnd = "auto";
        var h = t.getBoundingClientRect().height;
        if (h) t.style.gridRowEnd = "span " + Math.ceil((h + gap) / ROW);
      });
    });
  }
  var packQueued = false;
  function repack() {
    if (packQueued) return;
    packQueued = true;
    requestAnimationFrame(function () { packQueued = false; packGrids(); });
  }

  /* ------------------------------------------------------- reveal on scroll */
  function initReveal() {
    var els = $$(".anim").filter(function (e) { return !e.closest(".hero"); });
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach(function (e) { e.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ------------------------------------------------------------- counters -- */
  function initStats() {
    var strip = $("#stats");
    if (!strip) return;
    var vals = $$(".stat__value", strip);
    var run = function () {
      vals.forEach(function (el, i) {
        var target = parseFloat(el.dataset.target) || 0;
        var dec = parseInt(el.dataset.decimals, 10) || 0;
        var suffix = el.dataset.suffix || "";
        if (reduceMotion) { el.textContent = target.toFixed(dec) + suffix; return; }
        var dur = 1500 + i * 80;
        setTimeout(function () {
          var t0 = performance.now();
          (function step(now) {
            var p = Math.min((now - t0) / dur, 1);
            var e = 1 - Math.pow(1 - p, 3);            // easeOutCubic
            el.textContent = (target * e).toFixed(dec) + suffix;
            if (p < 1) requestAnimationFrame(step);
          })(t0);
        }, 480 + i * 90);
      });
    };
    if (!("IntersectionObserver" in window)) return run();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { run(); io.disconnect(); } });
    }, { threshold: 0.25 });
    io.observe(strip);
  }

  /* --------------------------------------------------- header + scroll spy -- */
  function initHeader() {
    var header = $("#site-header");
    var onScroll = function () {
      header.classList.toggle("header--stuck", window.scrollY > window.innerHeight * 0.6);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var map = { "work-sections": "work", services: "services", about: "about", contact: "contact" };
    var links = $$("[data-spy]");
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var key = map[e.target.id];
        links.forEach(function (l) { l.classList.toggle("is-active", l.dataset.spy === key); });
        $$(".menu-link").forEach(function (l) {
          l.classList.toggle("is-active", l.getAttribute("href") === "#" + key);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  /* ---------------------------------------------------------- mobile menu -- */
  function initMenu() {
    var burger = $("#burger"), sheet = $("#mobile-menu"), overlay = $("#menu-overlay");
    if (!burger) return;
    var open = function (on) {
      burger.setAttribute("aria-expanded", String(on));
      burger.setAttribute("aria-label", on ? "Close menu" : "Open menu");
      sheet.hidden = !on; overlay.hidden = !on;
      document.body.classList.toggle("menu-open", on);
    };
    burger.addEventListener("click", function () {
      open(burger.getAttribute("aria-expanded") !== "true");
    });
    overlay.addEventListener("click", function () { open(false); });
    $$(".menu-link, .menu-sheet__cta").forEach(function (l) {
      l.addEventListener("click", function () { open(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") { open(false); burger.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 720) open(false); });
  }

  /* ------------------------------------------------- video playback engine -- */
  var visible = new Set(), playing = new Set(), queued = false, paused = false;

  function governPlayback() {
    queued = false;
    if (STATIC_MEDIA || paused) return;
    var mid = window.innerHeight / 2;
    var ranked = Array.from(visible).filter(function (t) {
      return t.el.offsetParent !== null;                       // skip filtered-out
    }).sort(function (a, b) {
      var ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect();
      return Math.abs(ra.top + ra.height / 2 - mid) - Math.abs(rb.top + rb.height / 2 - mid);
    });
    var keep = new Set(ranked.slice(0, MAX_PLAYING));
    playing.forEach(function (t) { if (!keep.has(t)) { t.video.pause(); playing.delete(t); } });
    keep.forEach(function (t) {
      if (playing.has(t)) return;
      if (t.video.preload === "none") t.video.preload = "auto";
      var p = t.video.play();
      if (p && p.catch) p.catch(function () { t.el.classList.add("is-static"); });
      playing.add(t);
    });
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(governPlayback); } }

  function pauseAll(on) {
    paused = on;
    if (on) { playing.forEach(function (t) { t.video.pause(); }); playing.clear(); }
    else schedule();
  }

  function initPlayback() {
    if (STATIC_MEDIA || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var t = byEl.get(e.target);
        if (!t) return;
        if (e.isIntersecting) visible.add(t); else visible.delete(t);
      });
      schedule();
    }, { threshold: 0.4 });
    tileIndex.forEach(function (t) { io.observe(t.el); });
    window.addEventListener("scroll", schedule, { passive: true });
  }

  /* ------------------------------------------------------ filter + routing -- */
  function applyFilter(catId, doScroll) {
    var id = rendered[catId] ? catId : "all";
    $$(".work-section").forEach(function (s) { s.hidden = !(id === "all" || s.id === id); });
    $$(".chip").forEach(function (c) {
      var on = c.dataset.filter === id;
      c.classList.toggle("is-active", on);
      c.setAttribute("aria-selected", String(on));
    });
    visible.clear(); playing.forEach(function (t) { t.video.pause(); }); playing.clear();
    repack();
    schedule();
    if (doScroll && id !== "all") {
      var el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  }

  function fromHash() {
    var h = (location.hash || "").replace("#", "");
    return rendered[h] ? h : "all";
  }

  function initFilter() {
    $$(".chip").forEach(function (c) {
      c.addEventListener("click", function () {
        var id = c.dataset.filter;
        if (history.pushState) history.pushState(null, "", id === "all" ? "#work" : "#" + id);
        else location.hash = id === "all" ? "work" : id;
        applyFilter(id, true);
      });
    });
    window.addEventListener("hashchange", function () { applyFilter(fromHash(), false); });
    applyFilter(fromHash(), false);
  }

  /* ---------------------------------------------------------------- lightbox */
  function initLightbox() {
    var lb = $("#lightbox"), video = $("#lb-video"), lastFocus = null, cur = null;
    var els = {
      title: $("#lb-title"), sub: $("#lb-sub"), role: $("#lb-role"),
      tools: $("#lb-tools"), badge: $("#lb-badge"),
      prev: $("#lb-prev"), next: $("#lb-next")
    };

    function fill(t) {
      cur = t;
      var w = t.item;
      video.src = w.src;
      if (w.poster) video.poster = w.poster;
      video.muted = false;
      els.title.textContent = w.title;
      els.sub.textContent = [w.concept ? null : w.client, w.year].filter(Boolean).join(" · ");
      els.role.textContent = w.role || "";
      els.badge.hidden = !w.concept;
      els.tools.innerHTML = (w.tools || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
      var siblings = rendered[t.cat] || [];
      var many = siblings.length > 1;
      els.prev.hidden = !many; els.next.hidden = !many;
    }

    function step(dir) {
      if (!cur) return;
      var list = tileIndex.filter(function (t) { return t.cat === cur.cat; });
      var i = list.indexOf(cur);
      fill(list[(i + dir + list.length) % list.length]);
      if (!reduceMotion) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    }

    function open(t) {
      lastFocus = t.el;
      pauseAll(true);
      fill(t);
      lb.hidden = false;
      document.body.classList.add("modal-open");
      $("#lb-close").focus();
      if (!reduceMotion) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
    }

    function close() {
      lb.hidden = true;
      video.pause();
      video.removeAttribute("src");
      video.load();
      document.body.classList.remove("modal-open");
      pauseAll(false);
      if (lastFocus) lastFocus.focus();
      cur = null;
    }

    tileIndex.forEach(function (t) {
      t.el.addEventListener("click", function () { open(t); });
      t.el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(t); }
      });
    });

    $("#lb-close").addEventListener("click", close);
    els.prev.addEventListener("click", function () { step(-1); });
    els.next.addEventListener("click", function () { step(1); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb || e.target.classList.contains("lb__stage")) close();
    });

    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") return close();
      if (e.key === "ArrowLeft") return step(-1);
      if (e.key === "ArrowRight") return step(1);
      if (e.key !== "Tab") return;
      var f = $$("button, [href], video[controls]", lb).filter(function (n) { return !n.hidden && n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ------------------------------------------------------------------ boot -- */
  function boot() {
    var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
    buildSections();
    initHeader();
    initMenu();
    initReveal();
    initStats();
    initPlayback();
    initFilter();
    initLightbox();
    repack();
    window.addEventListener("resize", repack);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(repack);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
