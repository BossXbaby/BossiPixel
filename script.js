(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover)").matches;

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
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.getElementById("nav-links");

  function setNav(open) {
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
    navLinks.classList.toggle("is-open", open);
  }
  navToggle.addEventListener("click", () => setNav(navToggle.getAttribute("aria-expanded") !== "true"));
  navLinks.addEventListener("click", (e) => {
    if (e.target.closest("a")) setNav(false);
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
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Insel-Demo ---------- */
  const island = document.getElementById("island");
  const hint = document.getElementById("screen-hint");
  const tabs = [...island.querySelectorAll('[role="tab"]')];
  const panels = [...island.querySelectorAll(".panel")];
  let closeTimer;

  if (!canHover) hint.textContent = "Tippe auf die Insel ↑";

  function setOpen(open) {
    island.classList.toggle("is-open", open);
    island.setAttribute("aria-expanded", String(open));
    island.setAttribute("aria-label", open ? "Insel" : "Insel öffnen");
    hint.style.opacity = open ? "0" : "1";
  }

  if (canHover) {
    island.addEventListener("mouseenter", () => {
      clearTimeout(closeTimer);
      setOpen(true);
    });
    // Zuklapp-Verzögerung wie in der App
    island.addEventListener("mouseleave", () => {
      closeTimer = setTimeout(() => setOpen(false), 400);
    });
  }

  island.addEventListener("click", () => {
    if (!island.classList.contains("is-open")) setOpen(true);
  });
  island.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target === island) {
      e.preventDefault();
      setOpen(!island.classList.contains("is-open"));
    }
    if (e.key === "Escape") {
      setOpen(false);
      island.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!island.contains(e.target)) setOpen(false);
  });

  function selectTab(tab) {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
    panels.forEach((p) => p.classList.toggle("is-active", p.dataset.panel === tab.dataset.tab));
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", (e) => {
      e.stopPropagation();
      selectTab(tab);
    });
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        selectTab(next);
        next.focus();
      }
    });
  });

  // Musik: Play/Pause und laufender Fortschritt
  const playBtn = document.getElementById("play");
  const progress = document.getElementById("progress");
  let playing = true;
  let pos = 0.3;
  let last = performance.now();

  playBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    playing = !playing;
    playBtn.textContent = playing ? "❚❚" : "▶";
    playBtn.setAttribute("aria-label", playing ? "Pause" : "Abspielen");
    island.classList.toggle("is-paused", !playing);
    last = performance.now();
  });

  function tickProgress(now) {
    if (playing) {
      pos = (pos + (now - last) / 1000 / 200) % 1; // ~3:20 Songlänge
      progress.style.width = `${pos * 100}%`;
    }
    last = now;
    requestAnimationFrame(tickProgress);
  }
  if (!reduceMotion) requestAnimationFrame(tickProgress);

  // System: Mikro-Mute
  const muteBtn = document.getElementById("mute-btn");
  muteBtn.setAttribute("aria-pressed", "false");
  muteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const muted = muteBtn.getAttribute("aria-pressed") !== "true";
    muteBtn.setAttribute("aria-pressed", String(muted));
    muteBtn.textContent = muted ? "🎙 Mikro ist stumm" : "🎙 Mikro stumm (alle Apps)";
    island.classList.toggle("is-muted", muted);
  });

  // Rec: Aufnahme an/aus
  const recBtn = document.getElementById("rec-btn");
  recBtn.setAttribute("aria-pressed", "false");
  recBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const rec = recBtn.getAttribute("aria-pressed") !== "true";
    recBtn.setAttribute("aria-pressed", String(rec));
    recBtn.innerHTML = `<span class="rec-dot"></span> ${rec ? "Aufnahme stoppen" : "Aufnahme starten"}`;
  });
})();
