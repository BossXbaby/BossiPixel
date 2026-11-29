(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Sternenhimmel ---------- */
  const canvas = document.getElementById("stars");
  const ctx = canvas.getContext("2d");
  let stars = [];

  function resizeStars() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round((window.innerWidth * window.innerHeight) / 9000);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight * 0.7,
      r: Math.random() * 1.3 + 0.3,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.02 + 0.005,
    }));
  }

  function drawStars(t) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const s of stars) {
      const fade = 1 - s.y / (window.innerHeight * 0.7);
      const twinkle = reduceMotion ? 0.8 : 0.55 + 0.45 * Math.sin(s.phase + t * s.speed * 0.06);
      ctx.globalAlpha = Math.max(0, twinkle * fade);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    if (!reduceMotion) requestAnimationFrame(drawStars);
  }

  resizeStars();
  requestAnimationFrame(drawStars);
  window.addEventListener("resize", () => {
    resizeStars();
    if (reduceMotion) drawStars(0);
  });

  /* ---------- Mobile Navigation ---------- */
  const toggle = document.querySelector(".nav-toggle");
  const links = document.getElementById("nav-links");

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    toggle.setAttribute("aria-label", open ? "Menü öffnen" : "Menü schließen");
    links.classList.toggle("is-open", !open);
  });

  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Menü öffnen");
      links.classList.remove("is-open");
    }
  });

  /* ---------- Scroll-Reveal ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i % 4, 3) * 70}ms`;
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Uhr im Dock ---------- */
  const clock = document.getElementById("clock");
  function tick() {
    clock.textContent = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  }
  tick();
  setInterval(tick, 15000);

  /* ---------- Player + Island ---------- */
  const island = document.getElementById("island");
  const tracks = [...document.querySelectorAll(".track")];
  const els = {
    title: document.getElementById("island-title"),
    meta: document.getElementById("island-meta"),
    art: document.getElementById("island-art"),
    artSmall: document.getElementById("island-art-small"),
    progress: document.getElementById("progress"),
    toggle: document.getElementById("toggle"),
    prev: document.getElementById("prev"),
    next: document.getElementById("next"),
  };

  tracks.forEach((t) => t.style.setProperty("--hue", t.dataset.hue));

  const state = { index: 0, playing: false, elapsed: 0, last: 0 };

  function loadTrack(i) {
    state.index = (i + tracks.length) % tracks.length;
    state.elapsed = 0;
    const t = tracks[state.index];
    els.title.textContent = t.dataset.title;
    els.meta.textContent = t.dataset.meta;
    els.art.style.setProperty("--hue", t.dataset.hue);
    els.artSmall.style.setProperty("--hue", t.dataset.hue);
    render();
  }

  function render() {
    tracks.forEach((t, i) => {
      const active = i === state.index;
      t.classList.toggle("is-active", active && (state.playing || state.elapsed > 0));
      t.classList.toggle("is-playing", active && state.playing);
      const btn = t.querySelector(".track-play");
      btn.setAttribute("aria-label", `${t.dataset.title} ${active && state.playing ? "pausieren" : "abspielen"}`);
    });
    island.classList.toggle("is-playing", state.playing);
    els.toggle.textContent = state.playing ? "❚❚" : "▶";
    els.toggle.setAttribute("aria-label", state.playing ? "Pausieren" : "Abspielen");
    const dur = Number(tracks[state.index].dataset.duration);
    els.progress.style.width = `${Math.min(100, (state.elapsed / dur) * 100)}%`;
  }

  function play() {
    state.playing = true;
    state.last = performance.now();
    render();
    requestAnimationFrame(step);
  }

  function pause() {
    state.playing = false;
    render();
  }

  function step(now) {
    if (!state.playing) return;
    state.elapsed += (now - state.last) / 1000;
    state.last = now;
    const dur = Number(tracks[state.index].dataset.duration);
    if (state.elapsed >= dur) {
      loadTrack(state.index + 1);
    }
    render();
    requestAnimationFrame(step);
  }

  tracks.forEach((t, i) => {
    t.addEventListener("click", () => {
      if (i === state.index && state.playing) {
        pause();
        return;
      }
      if (i !== state.index) loadTrack(i);
      play();
      openIsland(true);
      clearTimeout(autoClose);
      autoClose = setTimeout(() => openIsland(false), 2600);
    });
  });

  els.toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    state.playing ? pause() : play();
  });
  els.prev.addEventListener("click", (e) => {
    e.stopPropagation();
    loadTrack(state.index - 1);
    if (state.playing) play();
  });
  els.next.addEventListener("click", (e) => {
    e.stopPropagation();
    loadTrack(state.index + 1);
    if (state.playing) play();
  });

  // Island öffnen: Hover am Desktop, Tippen auf Touch, Enter/Leertaste per Tastatur
  let autoClose;
  function openIsland(open) {
    island.classList.toggle("is-open", open);
    island.setAttribute("aria-expanded", String(open));
    island.setAttribute("aria-label", open ? "Player" : "Player öffnen");
  }

  const canHover = window.matchMedia("(hover: hover)").matches;
  const hint = document.querySelector(".hint");
  if (hint && !canHover) hint.textContent = "Tippe auf die Island unten ↓";
  if (canHover) {
    island.addEventListener("mouseenter", () => {
      clearTimeout(autoClose);
      openIsland(true);
    });
    island.addEventListener("mouseleave", () => openIsland(false));
  }

  island.addEventListener("click", () => {
    if (!island.classList.contains("is-open")) openIsland(true);
  });
  island.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target === island) {
      e.preventDefault();
      openIsland(!island.classList.contains("is-open"));
    }
    if (e.key === "Escape") openIsland(false);
  });
  document.addEventListener("click", (e) => {
    if (!island.contains(e.target) && !e.target.closest(".track")) openIsland(false);
  });

  loadTrack(0);

  /* ---------- Jahr im Footer ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
})();
