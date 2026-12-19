(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // =========================================
  // 0. Kinetic Split-Text Builder (Accessible: aria-label + aria-hidden spans)
  // =========================================
  function splitIntoKineticWords(el, baseDelay = 0, step = 65) {
    if (!el || el.dataset.splitDone) return;
    const fullText = el.textContent.replace(/\s+/g, " ").trim();
    el.setAttribute("aria-label", fullText);

    const frag = document.createDocumentFragment();
    let wordIdx = 0;

    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parts = node.textContent.split(/(\s+)/);
        parts.forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) return;
          const wrap = document.createElement("span");
          wrap.className = "kt-word-mask";
          wrap.setAttribute("aria-hidden", "true");
          const inner = document.createElement("span");
          inner.className = "kt-word";
          inner.textContent = p;
          inner.style.transitionDelay = `${baseDelay + wordIdx * step}ms`;
          wrap.appendChild(inner);
          frag.appendChild(wrap);
          wordIdx++;
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = node.tagName.toLowerCase();
        const words = node.textContent.trim().split(/\s+/);
        words.forEach((w) => {
          if (!w) return;
          const wrap = document.createElement("span");
          wrap.className = "kt-word-mask";
          wrap.setAttribute("aria-hidden", "true");
          const styled = document.createElement(tag);
          styled.className = `kt-word ${node.className || ""}`.trim();
          styled.textContent = w;
          styled.style.transitionDelay = `${baseDelay + wordIdx * step}ms`;
          wrap.appendChild(styled);
          frag.appendChild(wrap);
          wordIdx++;
        });
      }
    });

    el.innerHTML = "";
    el.appendChild(frag);
    el.dataset.splitDone = "true";
  }

  // Split every section title tagged with [data-kinetic]
  document.querySelectorAll("[data-kinetic]").forEach((el) => splitIntoKineticWords(el, 60, 75));

  // Tag hero elements for staggered kinetic arrival
  const heroSection = document.querySelector(".hero");
  const heroFadeEls = heroSection.querySelectorAll(".eyebrow, .hero-bio, .hero-actions, .hero-status, .portrait-card, .location-caption, .focus-band");
  heroFadeEls.forEach((el, i) => {
    el.classList.add("hero-fade");
    el.style.transitionDelay = `${180 + i * 65}ms`;
  });

  // =========================================
  // 0b. Cinematic Pac-Man Intro Preloader
  // =========================================
  const introOverlay = document.getElementById("introOverlay");
  const introWordmark = document.getElementById("introWordmark");
  const introBarFill = document.getElementById("introBarFill");
  const introPacman = document.getElementById("introPacman");
  const introPct = document.getElementById("introPct");
  const introStatus = document.getElementById("introStatus");
  const introPellets = Array.from(document.querySelectorAll(".intro-pellets span"));

  let introTimer = null;

  function triggerHeroEntrance() {
    heroSection.classList.remove("is-entered");
    // Re-split bottom headline words for snappy kinetic word hit
    const heroBottomEl = document.getElementById("heroBottom");
    delete heroBottomEl.dataset.splitDone;
    splitIntoKineticWords(heroBottomEl, 180, 75);
    void heroSection.offsetWidth;
    heroSection.classList.add("is-entered");
    heroBottomEl.querySelectorAll(".kt-word").forEach((w) => w.classList.add("is-in"));
  }

  function runIntro() {
    if (prefersReduced) {
      introOverlay.classList.add("is-hidden");
      triggerHeroEntrance();
      return;
    }

    if (introTimer) cancelAnimationFrame(introTimer);
    document.body.style.overflow = "hidden";
    introOverlay.classList.remove("is-hidden", "is-done");
    introWordmark.classList.remove("is-in");
    heroSection.classList.remove("is-entered");
    introPellets.forEach((p) => p.classList.remove("is-eaten"));
    introBarFill.style.width = "0%";
    introPacman.style.left = "0%";
    introPct.textContent = "00%";
    introStatus.textContent = "INITIALIZING PORTFOLIO";

    // Stagger wordmark characters
    Array.from(introWordmark.children).forEach((ch, i) => {
      ch.style.transitionDelay = `${80 + i * 42}ms`;
    });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => introWordmark.classList.add("is-in"));
    });

    const duration = 1750;
    const start = performance.now();

    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      // Smooth easeOutCubic
      const eased = 1 - Math.pow(1 - p, 3);
      const pct = Math.round(eased * 100);
      introBarFill.style.width = `${pct}%`;
      introPacman.style.left = `${Math.min(86, eased * 86)}%`;
      introPct.textContent = `${String(pct).padStart(2, "0")}%`;

      const eatenCount = Math.floor(eased * (introPellets.length + 0.5));
      introPellets.forEach((dot, i) => dot.classList.toggle("is-eaten", i < eatenCount));

      if (pct >= 42 && pct < 88) introStatus.textContent = "LOADING REAL-TIME WORLDS";
      else if (pct >= 88) introStatus.textContent = "READY";

      if (p < 1) {
        introTimer = requestAnimationFrame(step);
      } else {
        setTimeout(() => {
          introOverlay.classList.add("is-done");
          document.body.style.overflow = "";
          triggerHeroEntrance();
          setTimeout(() => introOverlay.classList.add("is-hidden"), 880);
        }, 200);
      }
    }

    introTimer = requestAnimationFrame(step);
  }

  document.fonts.ready.then(runIntro);
  document.getElementById("replayIntroBtn").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(runIntro, 180);
  });

  // =========================================
  // 1. Custom Red & Black Pac-Man Cursor + Pellet Trail
  // =========================================
  if (isFinePointer && !prefersReduced) {
    document.documentElement.classList.add("has-pacman");
    const pac = document.getElementById("pacmanCursor");
    const pacInner = document.getElementById("pacmanInner");

    let targetX = -100, targetY = -100;
    let curX = -100, curY = -100;
    let lastX = 0, lastY = 0;
    let rot = 0, flipY = 1;
    let pelletDist = 0;
    let visible = false;

    function spawnPellet(x, y) {
      const el = document.createElement("div");
      el.className = "pac-pellet";
      el.style.transform = `translate(${x}px, ${y}px) scale(1)`;
      el.style.opacity = "0.9";
      document.body.appendChild(el);
      requestAnimationFrame(() => {
        el.style.transition = "transform 0.6s ease-in, opacity 0.6s ease-in";
        el.style.transform = `translate(${x}px, ${y}px) scale(0)`;
        el.style.opacity = "0";
      });
      setTimeout(() => el.remove(), 650);
    }

    function tick() {
      curX += (targetX - curX) * 0.24;
      curY += (targetY - curY) * 0.24;
      pac.style.transform = `translate(${curX.toFixed(1)}px, ${curY.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scaleY(${flipY})`;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    window.addEventListener("pointermove", (e) => {
      document.body.style.setProperty("--mx", `${((e.clientX / window.innerWidth) * 100).toFixed(1)}%`);
      document.body.style.setProperty("--my", `${((e.clientY / window.innerHeight) * 100).toFixed(1)}%`);

      if (!visible) {
        curX = lastX = e.clientX;
        curY = lastY = e.clientY;
        pac.style.opacity = "1";
        visible = true;
      }

      targetX = e.clientX;
      targetY = e.clientY;

      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.hypot(dx, dy);

      if (dist > 3) {
        rot = Math.atan2(dy, dx) * (180 / Math.PI);
        flipY = Math.abs(rot) > 90 ? -1 : 1;
        pelletDist += dist;
        if (pelletDist > 38) {
          spawnPellet(lastX, lastY);
          pelletDist = 0;
        }
        lastX = e.clientX;
        lastY = e.clientY;
      }
    });

    document.addEventListener("pointerleave", () => {
      visible = false;
      pac.style.opacity = "0";
    });

    window.addEventListener("pointerdown", () => {
      pacInner.style.transform = "scale(0.76)";
    });
    window.addEventListener("pointerup", () => {
      pacInner.style.transform = "";
    });

    document.querySelectorAll("a, button").forEach((el) => {
      const isRed = el.classList.contains("btn-cta");
      const cls = isRed ? "is-hover-cta" : "is-hover";
      el.addEventListener("pointerenter", () => pac.classList.add(cls));
      el.addEventListener("pointerleave", () => pac.classList.remove(cls));
    });

    const portrait = document.getElementById("portraitCard");
    if (portrait) {
      portrait.addEventListener("pointerenter", () => pac.classList.add("is-media"));
      portrait.addEventListener("pointerleave", () => pac.classList.remove("is-media"));
    }
  }

  // =========================================
  // 2. Hero Profile Card 3D Tilt
  // =========================================
  const card = document.getElementById("portraitCard");
  if (card && !prefersReduced && isFinePointer) {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const rx = (0.5 - (e.clientY - r.top) / r.height) * 8;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 10;
      card.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  }

  // =========================================
  // 3. Web Audio Ambient Sound Toggle
  // =========================================
  let audioCtx = null;
  let masterGain = null;
  let soundOn = false;
  const soundBtn = document.getElementById("soundToggle");
  const soundIcon = document.getElementById("soundIcon");
  const soundLabel = document.getElementById("soundLabel");

  soundBtn.addEventListener("click", () => {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0;
      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 250;
      [55, 82.41, 110].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        osc.type = i === 1 ? "triangle" : "sine";
        osc.frequency.value = freq;
        osc.connect(filter);
        osc.start();
      });
      filter.connect(masterGain);
      masterGain.connect(audioCtx.destination);
    }
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundIcon.textContent = soundOn ? "🔊" : "🔇";
    soundLabel.textContent = soundOn ? "Sound on" : "Sound off";
    if (audioCtx.state === "suspended") audioCtx.resume();
    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
    masterGain.gain.linearRampToValueAtTime(soundOn ? 0.07 : 0, audioCtx.currentTime + 0.35);
  });

  // =========================================
  // 4. Every-Scroll Text Animations (Re-triggerable Up & Down!) + Progress & Parallax
  // =========================================
  // Tag every meaningful text block across all sections below the hero for staggered scroll animation
  const scrollTextSelectors = [
    ".section .chapter-chip",
    ".section .eyebrow",
    ".section .section-sub",
    ".profile-copy > p",
    ".quote-card p",
    ".quote-author",
    ".craft-card .card-index",
    ".craft-card h3",
    ".craft-card p",
    ".tool-ribbon",
    ".work-meta-row",
    ".work-body h3",
    ".work-body p",
    ".work-foot .arrow-link",
    ".subsection-head h3",
    ".art-caption .idx",
    ".art-caption .name",
    ".credit-card .card-index",
    ".credit-card h4",
    ".credit-card p",
    ".timeline-item .card-index",
    ".timeline-item h3",
    ".timeline-item .org",
    ".timeline-date",
    ".edu-date",
    ".edu-card h3",
    ".edu-card p",
    ".edu-badge",
    ".service-num",
    ".service-name",
    ".contact-item",
    ".social-row",
    ".site-footer span"
  ];

  // Apply staggered delay per parent container so siblings cascade smoothly
  document.querySelectorAll("main .section").forEach((sec) => {
    const items = sec.querySelectorAll(scrollTextSelectors.join(","));
    items.forEach((el, i) => {
      if (el.closest(".hero")) return;
      el.classList.add("scroll-text");
      if (el.matches(".service-name, .timeline-item h3, .timeline-item .org")) {
        el.classList.add("is-slide-x");
      }
      // Cap per-element delay cleanly so nothing feels sluggish
      el.style.setProperty("--sd", `${(i % 6) * 55}ms`);
    });
  });

  // Also stagger skill/tag pills inside each card subtly
  document.querySelectorAll(".pill-list .tag-pill").forEach((pill, i) => {
    if (pill.closest(".hero")) return;
    pill.classList.add("scroll-text");
    pill.style.setProperty("--sd", `${(i % 5) * 45}ms`);
  });

  const allAnimated = document.querySelectorAll(".reveal, [data-kinetic], .scroll-text");
  if ("IntersectionObserver" in window && !prefersReduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Re-trigger every single time you scroll into OR out of view!
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        } else {
          // Only reset if fully outside viewport to avoid edge flicker
          const r = entry.boundingClientRect;
          if (r.top > window.innerHeight * 0.96 || r.bottom < 0) {
            entry.target.classList.remove("is-visible");
          }
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
    allAnimated.forEach((el) => io.observe(el));
  } else {
    allAnimated.forEach((el) => el.classList.add("is-visible"));
  }

  // Continuous 60fps scroll progress bar + subtle scroll-linked headline drift
  const scrollProgress = document.getElementById("scrollProgress");
  const parallaxTitles = Array.from(document.querySelectorAll(".section .section-title"));
  const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);

  let scrollTicking = false;
  function onScrollFrame() {
    scrollTicking = false;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    if (scrollProgress) scrollProgress.style.transform = `scaleX(${pct.toFixed(4)})`;

    // Active nav section highlight
    const y = window.scrollY + 180;
    let active = "";
    sections.forEach((sec) => {
      if (sec.offsetTop <= y) active = `#${sec.id}`;
    });
    navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === active));

    // Gentle scroll-linked vertical shift on section titles
    if (!prefersReduced) {
      const vh = window.innerHeight;
      parallaxTitles.forEach((title) => {
        const rect = title.getBoundingClientRect();
        if (rect.bottom > -60 && rect.top < vh + 60) {
          const norm = ((rect.top + rect.height / 2) / vh) - 0.5;
          title.style.transform = `translate3d(0, ${(norm * -18).toFixed(1)}px, 0)`;
        }
      });
    }
  }

  window.addEventListener("scroll", () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }, { passive: true });
  onScrollFrame();

  // =========================================
  // 5. Artwork Gallery Lightbox Modal
  // =========================================
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxClose = document.getElementById("lightboxClose");

  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightboxImg.src = "";
  }

  document.querySelectorAll(".art-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      lightboxImg.src = btn.dataset.img;
      lightboxImg.alt = btn.dataset.title;
      lightboxTitle.textContent = btn.dataset.title;
      lightbox.classList.add("is-open");
    });
  });

  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });
})();
