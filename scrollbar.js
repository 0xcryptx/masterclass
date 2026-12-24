/* Gold scroll-progress bar attached to the bottom of the navbar
   (same approach as the Rejuvenate site) */
(function () {
  "use strict";
  var header = document.querySelector(".nav");
  if (!header) return;

  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  var fill = document.createElement("i");
  bar.appendChild(fill);
  header.appendChild(bar);

  /* Glides the scroll line to its target on its own frames, so fast flicks on phones don't make it jump */
  function glider(paint) {
    var goal = 0, shown = -1, frame = 0, last = 0;
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    function step(time) {
      var dt = Math.min(50, last ? time - last : 16);
      last = time;
      shown += (goal - shown) * (1 - Math.exp(-dt / 110));
      if (Math.abs(goal - shown) < 0.0004) shown = goal;
      paint(shown);
      if (shown === goal) { frame = 0; last = 0; } else frame = requestAnimationFrame(step);
    }
    return function (p) {
      goal = p;
      if (shown < 0 || calm.matches) { shown = p; paint(p); }
      else if (!frame && shown !== goal) frame = requestAnimationFrame(step);
    };
  }
  var moveLine = glider(function (p) { fill.style.transform = "scaleX(" + p.toFixed(5) + ")"; });

  function onScroll() {
    var st = window.scrollY || document.documentElement.scrollTop;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var p = docH > 0 ? Math.min(1, Math.max(0, st / docH)) : 0;
    moveLine(p);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();
})();

/* Touch devices ignore scrollbar styling (iOS hides it entirely), so on pages with
   html.show-sb we draw our own slim champagne thumb on the right edge. Draggable. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (!root.classList.contains("show-sb")) return;
  if (!window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;

  var rail = document.createElement("div");
  rail.className = "touch-sb";
  rail.setAttribute("aria-hidden", "true");
  var thumb = document.createElement("i");
  rail.appendChild(thumb);
  document.body.appendChild(rail);

  var thumbH = 0, maxTop = 0, maxScroll = 0, ticking = false, drag = null;

  function measure() {
    var vh = window.innerHeight;
    var docH = root.scrollHeight;
    maxScroll = Math.max(0, docH - vh);
    rail.style.display = maxScroll > 4 ? "" : "none";
    thumbH = Math.max(44, vh * vh / docH);
    maxTop = vh - thumbH - 8;
    thumb.style.height = thumbH + "px";
    place();
  }
  function place() {
    ticking = false;
    var st = window.scrollY || root.scrollTop;
    var p = maxScroll ? Math.min(1, Math.max(0, st / maxScroll)) : 0;
    thumb.style.transform = "translate3d(0," + (4 + p * maxTop).toFixed(1) + "px,0)";
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(place); }
  }, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  measure();
  setTimeout(measure, 800);   // images that load late change the page height

  thumb.addEventListener("pointerdown", function (e) {
    drag = { y: e.clientY, st: window.scrollY };
    rail.classList.add("is-dragging");
    try { thumb.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  });
  thumb.addEventListener("pointermove", function (e) {
    if (!drag || !maxTop) return;
    var dy = e.clientY - drag.y;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, drag.st + dy * (maxScroll / maxTop));
  });
  function end() { drag = null; rail.classList.remove("is-dragging"); root.style.scrollBehavior = ""; }
  thumb.addEventListener("pointerup", end);
  thumb.addEventListener("pointercancel", end);
})();

/* Scroll-spy: highlight the nav link for the section currently in view */
(function () {
  "use strict";
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
  var pairs = links.map(function (a) {
    return { link: a, sec: document.getElementById(a.getAttribute("href").slice(1)) };
  }).filter(function (p) { return p.sec; });
  if (!pairs.length) return;

  var ticking = false;
  function update() {
    ticking = false;
    var header = document.querySelector(".nav");
    // A section counts as current once its top passes ~40% down the viewport
    var line = (header ? header.offsetHeight : 0) + window.innerHeight * 0.35;
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    var current = null;
    pairs.forEach(function (p) {
      var r = p.sec.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) current = p;
    });
    if (atBottom) current = pairs[pairs.length - 1];
    pairs.forEach(function (p) {
      var on = p === current;
      p.link.classList.toggle("is-active", on);
      if (on) p.link.setAttribute("aria-current", "location");
      else p.link.removeAttribute("aria-current");
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  window.addEventListener("load", update);
  update();
})();
