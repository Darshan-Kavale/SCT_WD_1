/* =========================================================
   Nebula Studio – interactions (vanilla JS, no libraries)
   ========================================================= */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const navbar = $("#navbar"), burger = $("#burger"), menu = $("#menu");
  const progress = $("#progress"), toTop = $("#toTop");

  /* ---------- 1. Scroll effects: navbar, progress bar, back-to-top ---------- */
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    navbar.classList.toggle("scrolled", y > 50);
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    toTop.classList.toggle("show", y > 600);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  /* ---------- 2. Mobile menu ---------- */
  function setMenu(open) {
    menu.classList.toggle("open", open);
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  burger.addEventListener("click", (e) => { e.stopPropagation(); setMenu(!menu.classList.contains("open")); });
  // Close on link click
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  // Close when clicking outside
  document.addEventListener("click", (e) => {
    if (menu.classList.contains("open") && !menu.contains(e.target)) setMenu(false);
  });
  // Close with Escape (keyboard accessibility) and return focus to the button
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) { setMenu(false); burger.focus(); }
  });

  /* ---------- 3. Smooth scroll with navbar offset (all #links) ---------- */
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = $(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      const offset = target.id === "home" ? 0 : 64; // scrolled navbar height
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
      history.replaceState(null, "", link.getAttribute("href"));
    });
  });

  /* ---------- 4. Active nav link based on visible section ---------- */
  const navLinks = $$(".nav-link");
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((l) => {
        const active = l.getAttribute("href") === `#${entry.target.id}`;
        l.classList.toggle("active", active);
        active ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => sectionObserver.observe(s));

  /* ---------- 5. Scroll reveal (staggered inside grids) ---------- */
  $$(".grid-3, .grid-4, .stats").forEach((grid) =>
    $$(".reveal", grid).forEach((el, i) => el.style.setProperty("--d", `${i * 0.12}s`)));
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visible"); obs.unobserve(e.target); } });
  }, { threshold: 0.15 });
  $$(".reveal").forEach((el) => revealObserver.observe(el));

  /* ---------- 6. Animated counters ---------- */
  function animateCounter(el) {
    const end = +el.dataset.count, suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const duration = 1800, start = performance.now();
    (function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix; // ease-out
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }
  const counterObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { animateCounter(e.target); obs.unobserve(e.target); } });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach((el) => counterObserver.observe(el));

  /* ---------- 7. Hero typing effect ---------- */
  const typed = $("#typed");
  const words = ["websites", "brands", "products", "experiences"];
  if (!reduceMotion) {
    let w = 0, c = 0, deleting = false;
    (function type() {
      const word = words[w];
      c += deleting ? -1 : 1;
      typed.textContent = word.slice(0, c);
      let delay = deleting ? 50 : 100;
      if (!deleting && c === word.length) { deleting = true; delay = 1600; }
      else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 400; }
      setTimeout(type, delay);
    })();
  }

  /* ---------- 8. Testimonial carousel ---------- */
  const track = $("#track"), slides = $$(".slide", track), dotsBox = $("#dots");
  let index = 0, timer = null;
  const dots = slides.map((_, i) => {
    const d = document.createElement("button");
    d.className = "dot"; d.setAttribute("aria-label", `Go to testimonial ${i + 1}`);
    d.addEventListener("click", () => { goTo(i); restart(); });
    dotsBox.appendChild(d);
    return d;
  });
  function goTo(i) {
    index = (i + slides.length) % slides.length; // wraps around both ways
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, n) => d.classList.toggle("active", n === index));
    slides.forEach((s, n) => s.setAttribute("aria-hidden", String(n !== index)));
  }
  const start = () => { if (!reduceMotion) timer = setInterval(() => goTo(index + 1), 6000); };
  const stop = () => clearInterval(timer);
  const restart = () => { stop(); start(); };
  $("#prev").addEventListener("click", () => { goTo(index - 1); restart(); });
  $("#next").addEventListener("click", () => { goTo(index + 1); restart(); });
  const carousel = $("#carousel");
  carousel.addEventListener("mouseenter", stop);
  carousel.addEventListener("mouseleave", start);
  carousel.addEventListener("focusin", stop);
  carousel.addEventListener("focusout", start);
  carousel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { goTo(index - 1); restart(); }
    if (e.key === "ArrowRight") { goTo(index + 1); restart(); }
  });
  // Touch swipe
  let touchX = 0;
  carousel.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  carousel.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) { goTo(index + (dx < 0 ? 1 : -1)); restart(); }
  });
  goTo(0); start();

  /* ---------- 9. Project buttons: prefill the contact message ---------- */
  $$("[data-project]").forEach((btn) => btn.addEventListener("click", () => {
    $("#message").value = `Hi! I loved your ${btn.dataset.project} project and want something similar.`;
    $("#contact").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    setTimeout(() => $("#name").focus({ preventScroll: true }), 600);
  }));

  /* ---------- 10. Contact form validation ---------- */
  const form = $("#form"), success = $("#success");
  const rules = {
    name: (v) => (v.trim().length >= 2 ? "" : "Enter your name (at least 2 characters)."),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Enter a valid email, like name@example.com."),
    message: (v) => (v.trim().length >= 10 ? "" : "Write at least 10 characters so we can help."),
  };
  function validateField(name) {
    const input = form.elements[name], msg = rules[name](input.value);
    $(`#${name}-err`).textContent = msg;
    input.setAttribute("aria-invalid", String(!!msg));
    input.setAttribute("aria-describedby", `${name}-err`);
    return !msg;
  }
  Object.keys(rules).forEach((n) => form.elements[n].addEventListener("input", () => {
    if (form.elements[n].getAttribute("aria-invalid") === "true") validateField(n);
    success.hidden = true;
  }));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const results = Object.keys(rules).map(validateField);
    if (results.includes(false)) { form.querySelector('[aria-invalid="true"]').focus(); success.hidden = true; return; }
    // No backend: we only confirm the input is valid. Nothing is sent.
    success.textContent = `Thanks, ${form.elements.name.value.trim()}! Your message looks good. This demo has no backend, so nothing was sent. Connect a service like Formspree to go live.`;
    success.hidden = false;
    form.reset();
    Object.keys(rules).forEach((n) => form.elements[n].removeAttribute("aria-invalid"));
  });

  /* ---------- 11. Button ripple feedback ---------- */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn || reduceMotion) return;
    const r = btn.getBoundingClientRect(), size = Math.max(r.width, r.height);
    const span = document.createElement("span");
    span.className = "ripple";
    span.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    btn.appendChild(span);
    span.addEventListener("animationend", () => span.remove());
  });

  /* ---------- 12. Custom cursor (desktop / mouse only) ---------- */
  const cursor = $("#cursor");
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduceMotion) {
    cursor.classList.add("show");
    window.addEventListener("mousemove", (e) => { cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; });
    document.addEventListener("mouseover", (e) => cursor.classList.toggle("big", !!e.target.closest("a, button, .card, .project")));
  }

  /* ---------- 13. Footer year ---------- */
  $("#year").textContent = new Date().getFullYear();
})();
