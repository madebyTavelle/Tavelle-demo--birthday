/* ==========================================================================
   TAVELLE Demo 01 — "A Birthday Story"
   Scene engine, interactions, subtle Web Audio chimes & confetti
   ========================================================================== */

(() => {
  /* ========================================================================
     CUSTOMIZE HERE — Edit these details for each birthday story
     ======================================================================== */
  const STORY_CONFIG = {
    name: "Aanya",
    age: "24",
    ageOrdinal: "24th",
    birthDate: "29 December",
    shortDate: "29.12.2002",
    sender: "With love",
    handle: "@madebytavelle"
  };

  function getOrdinal(val) {
    const n = parseInt(val, 10);
    if (isNaN(n)) return String(val);
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return n + "th";
    const mod10 = n % 10;
    if (mod10 === 1) return n + "st";
    if (mod10 === 2) return n + "nd";
    if (mod10 === 3) return n + "rd";
    return n + "th";
  }

  function decodeStoryParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get("story");
      if (!raw) return null;
      const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const jsonStr = new TextDecoder().decode(bytes);
      return JSON.parse(jsonStr);
    } catch (_) {
      return null;
    }
  }

  function setMemoryPhoto(idx, src) {
    if (!src) return;
    const box = document.querySelector("[data-mem-photo='" + idx + "']");
    if (!box) return;
    box.innerHTML = "";
    const img = document.createElement("img");
    img.className = "memory-img";
    img.src = src;
    img.alt = "Memory " + (idx + 1);
    img.loading = "lazy";
    box.appendChild(img);
  }

  function applyLocalPhotos() {
    try {
      const saved = localStorage.getItem("tavelle_local_photos");
      if (!saved) return;
      const arr = JSON.parse(saved);
      if (Array.isArray(arr)) {
        arr.forEach((dataUrl, idx) => {
          if (dataUrl) setMemoryPhoto(idx, dataUrl);
        });
      }
    } catch (_) {}
  }

  function applyStoryConfig() {
    const custom = decodeStoryParam();
    if (custom && typeof custom === "object") {
      if (custom.name) STORY_CONFIG.name = String(custom.name);
      if (custom.age) {
        STORY_CONFIG.age = String(custom.age);
        STORY_CONFIG.ageOrdinal = custom.ageOrdinal ? String(custom.ageOrdinal) : getOrdinal(custom.age);
      }
      if (custom.birthDate) STORY_CONFIG.birthDate = String(custom.birthDate);
      if (custom.shortDate) STORY_CONFIG.shortDate = String(custom.shortDate);
      if (custom.sender) STORY_CONFIG.sender = String(custom.sender);
      if (custom.handle) STORY_CONFIG.handle = String(custom.handle);
      if (custom.letterP1) STORY_CONFIG.letterP1 = String(custom.letterP1);
      if (custom.letterP2) STORY_CONFIG.letterP2 = String(custom.letterP2);
      if (custom.theme) {
        document.documentElement.setAttribute("data-theme", String(custom.theme));
      }
      if (Array.isArray(custom.memories)) {
        custom.memories.forEach((m, idx) => {
          if (m && m.t) {
            const tEl = document.querySelector("[data-mem-title='" + idx + "']");
            if (tEl) tEl.textContent = String(m.t);
          }
          if (m && m.s) {
            const sEl = document.querySelector("[data-mem-sub='" + idx + "']");
            if (sEl) sEl.textContent = String(m.s);
          }
          if (m && m.img) {
            setMemoryPhoto(idx, String(m.img));
          }
        });
      }
    }

    document.title = "A Birthday Story — For " + STORY_CONFIG.name + " | TAVELLE";
    document.querySelectorAll("[data-story]").forEach((el) => {
      const key = el.getAttribute("data-story");
      if (STORY_CONFIG[key]) {
        el.textContent = STORY_CONFIG[key];
      }
    });
    const cakeAgeMark = document.getElementById("cakeAgeMark");
    if (cakeAgeMark) {
      cakeAgeMark.textContent = STORY_CONFIG.age;
    }
  }
  applyStoryConfig();
  // Only apply local uploaded preview photos when opened directly from customize.html (&local=1)
  if (new URLSearchParams(window.location.search).get("local") === "1") {
    applyLocalPhotos();
  }

  const scenes = Array.from(document.querySelectorAll(".scene"));
  const totalScenes = scenes.length;
  const progressFill = document.getElementById("progressFill");
  const sceneCounter = document.getElementById("sceneCounter");
  const sceneDots = document.getElementById("sceneDots");
  const soundToggle = document.getElementById("soundToggle");
  const toast = document.getElementById("toast");

  let current = 0;
  let audioEnabled = false;
  let audioCtx = null;

  /* ---------------- Subtle Ambient Chime (Web Audio API) ---------------- */
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playChime(freq = 523.25, duration = 0.7, gainPeak = 0.04) {
    if (!audioEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  const bgMusic = document.getElementById("bgMusic");
  if (bgMusic) {
    bgMusic.volume = 0.45;
  }

  function setMusicState(on) {
    audioEnabled = on;
    soundToggle.setAttribute("aria-pressed", String(on));
    if (on) {
      ensureAudio();
      if (bgMusic) {
        bgMusic.play().catch(() => {});
      }
    } else if (bgMusic) {
      bgMusic.pause();
    }
  }

  soundToggle.addEventListener("click", () => {
    setMusicState(!audioEnabled);
    if (audioEnabled) {
      playChime(587.33, 0.6, 0.04);
      showToast("Music on");
    } else {
      showToast("Music muted");
    }
  });

  // Auto-start song.mp3 gently on the first tap ("Begin the Story")
  const beginBtn = document.querySelector(".scene-welcome [data-next]");
  if (beginBtn) {
    beginBtn.addEventListener("click", () => {
      if (!audioEnabled) {
        setMusicState(true);
      }
    }, { once: true });
  }

  /* ---------------- Toast Helper ---------------- */
  let toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  /* ---------------- Navigation Dots ---------------- */
  const dotButtons = scenes.map(() => {
    const dot = document.createElement("span");
    dot.className = "scene-dot";
    sceneDots.appendChild(dot);
    return dot;
  });

  // Gated Next buttons (shown only after each scene's content completes)
  const introNextBtn = document.getElementById("introNextBtn");
  const revealNextBtn = document.getElementById("revealNextBtn");
  const letterNextBtn = document.getElementById("letterNextBtn");
  const memoriesNextBtn = document.getElementById("memoriesNextBtn");
  const memoriesCarousel = document.querySelector(".memories-carousel");
  let sceneGateTimer = null;

  function revealButton(btn) {
    if (btn) btn.classList.add("is-ready");
  }

  function resetGateButtons() {
    clearTimeout(sceneGateTimer);
    [introNextBtn, revealNextBtn, letterNextBtn, memoriesNextBtn].forEach((btn) => {
      if (btn) btn.classList.remove("is-ready");
    });
  }

  /* ---------------- Go To Scene ---------------- */
  let isTransitioning = false;
  function goToScene(index) {
    const target = Math.max(0, Math.min(totalScenes - 1, index));
    if (target === current && scenes[target].classList.contains("is-active")) return;
    if (isTransitioning) return;

    isTransitioning = true;
    const prevScene = scenes[current];
    const goingForward = target > current;
    const exitClass = goingForward ? "is-exiting-next" : "is-exiting-prev";

    // Prepare incoming scene position before animating in
    const nextScene = scenes[target];
    nextScene.classList.remove("is-exiting-next", "is-exiting-prev");
    nextScene.style.transition = "none";
    nextScene.style.transform = goingForward
      ? "translate3d(0, 32px, 0) scale(0.975)"
      : "translate3d(0, -32px, 0) scale(0.975)";
    nextScene.offsetHeight; // force reflow so the slide direction flows smoothly
    nextScene.style.transition = "";
    nextScene.style.transform = "";

    if (current === 3 && target !== 3) { stopCelebration(); }
    prevScene.classList.remove("is-active");
    prevScene.classList.add(exitClass);

    current = target;
    nextScene.classList.add("is-active");
    nextScene.scrollTop = 0;

    setTimeout(() => {
      prevScene.classList.remove("is-exiting-next", "is-exiting-prev");
      isTransitioning = false;
    }, 960);

    // Update top progress & counter
    const pct = ((current + 1) / totalScenes) * 100;
    progressFill.style.width = pct + "%";
    sceneCounter.textContent = String(current + 1).padStart(2, "0") + " / " + String(totalScenes).padStart(2, "0");

    // Update bottom nav
    dotButtons.forEach((d, i) => {
      d.classList.toggle("is-active", i === current);
    });

    // Scene-specific cues & completion gates
    clearTimeout(sceneGateTimer);
    if (current === 1) {
      playChime(440 + current * 24, 0.45, 0.025);
      sceneGateTimer = setTimeout(() => {
        if (current === 1) revealButton(introNextBtn);
      }, 1900);
    } else if (current === 2) {
      startConfetti();
      playChime(523.25, 0.9, 0.045);
      setTimeout(() => playChime(659.25, 1.0, 0.04), 140);
      setTimeout(() => playChime(783.99, 1.2, 0.035), 280);
      sceneGateTimer = setTimeout(() => {
        if (current === 2) revealButton(revealNextBtn);
      }, 2200);
    } else if (current === 6) {
      playChime(440 + current * 24, 0.45, 0.025);
      if (memoriesCarousel && memoriesCarousel.scrollWidth <= memoriesCarousel.clientWidth + 12) {
        sceneGateTimer = setTimeout(() => {
          if (current === 6) revealButton(memoriesNextBtn);
        }, 1800);
      }
    } else {
      playChime(440 + current * 24, 0.45, 0.025);
    }
  }

  // Initialize UI state
  dotButtons[0].classList.add("is-active");

  // Bind buttons with [data-next]
  document.querySelectorAll("[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => goToScene(current + 1));
  });


  // Keyboard skip disabled to preserve story order

  /* ---------------- Scene 3: Subtle Champagne Confetti ---------------- */
  const confettiCanvas = document.getElementById("confettiCanvas");
  const cctx = confettiCanvas ? confettiCanvas.getContext("2d") : null;
  let confettiParticles = [];
  let confettiRaf = null;

  function resizeCanvas() {
    if (!confettiCanvas) return;
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function startConfetti() {
    if (!cctx) return;
    const palette = ["#dfb97a", "#f5e3be", "#e3b2b8", "#c49a58", "#fff6ea"];
    confettiParticles = Array.from({ length: 52 }, () => ({
      x: Math.random() * confettiCanvas.width,
      y: -20 - Math.random() * confettiCanvas.height * 0.6,
      w: 5 + Math.random() * 5,
      h: 2.5 + Math.random() * 3.5,
      vx: -0.6 + Math.random() * 1.2,
      vy: 1.1 + Math.random() * 1.8,
      rot: Math.random() * Math.PI * 2,
      vrot: -0.05 + Math.random() * 0.1,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: 0.75 + Math.random() * 0.25,
    }));

    cancelAnimationFrame(confettiRaf);
    let frames = 0;
    function tick() {
      frames += 1;
      cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      let alive = false;
      for (const p of confettiParticles) {
        p.x += p.vx + Math.sin(frames * 0.03 + p.rot) * 0.35;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y < confettiCanvas.height + 24) alive = true;
        cctx.save();
        cctx.translate(p.x, p.y);
        cctx.rotate(p.rot);
        cctx.globalAlpha = Math.max(0, p.alpha * (1 - frames / 260));
        cctx.fillStyle = p.color;
        cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cctx.restore();
      }
      if (alive && frames < 260 && current === 2) {
        confettiRaf = requestAnimationFrame(tick);
      } else {
        cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      }
    }
    tick();
  }

  /* ---------------- Scene 4: Funny Surprise (Shy Gift Box + Hold-to-Reveal) ---------------- */
  const giftStage = document.getElementById("giftStage");
  const giftBox = document.getElementById("giftBox");
  const giftHint = document.getElementById("giftHint");
  const surpriseStatus = document.getElementById("surpriseStatus");
  const holdRingFill = document.getElementById("holdRingFill");
  const surpriseNextBtn = document.getElementById("surpriseNextBtn");

  const RING_CIRCUMFERENCE = 502.65;
  let giftTaps = 0;
  let holdPhase = false;
  let giftUnlocked = false;
  let holdProgress = 0;
  let holdRaf = null;
  let isHolding = false;

  function setRing(pct) {
    const offset = RING_CIRCUMFERENCE * (1 - pct);
    holdRingFill.style.strokeDashoffset = String(offset);
  }

  /* ---------------- Balloons & Upward Confetti Burst ---------------- */
  const celebrationCanvas = document.getElementById("celebrationCanvas");
  const bctx = celebrationCanvas ? celebrationCanvas.getContext("2d") : null;
  let balloons = [];
  let burstConfetti = [];
  let celebrationRaf = null;

  function resizeCelebrationCanvas() {
    if (!celebrationCanvas) return;
    celebrationCanvas.width = window.innerWidth;
    celebrationCanvas.height = window.innerHeight;
  }
  resizeCelebrationCanvas();
  window.addEventListener("resize", resizeCelebrationCanvas);

  function stopCelebration() {
    cancelAnimationFrame(celebrationRaf);
    if (bctx && celebrationCanvas) {
      bctx.clearRect(0, 0, celebrationCanvas.width, celebrationCanvas.height);
    }
    balloons = [];
    burstConfetti = [];
  }

  function launchBalloonsAndConfetti() {
    if (!bctx || !celebrationCanvas) return;
    resizeCelebrationCanvas();
    const w = celebrationCanvas.width;
    const h = celebrationCanvas.height;
    const rect = giftBox.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    const balloonColors = [
      { body: "#dfb97a", shine: "#fff4d8" },
      { body: "#e3b2b8", shine: "#fff0f2" },
      { body: "#7a1d33", shine: "#c45b72" },
      { body: "#f3e5d4", shine: "#ffffff" },
      { body: "#c49a58", shine: "#fae8c0" }
    ];

    balloons = Array.from({ length: 16 }, (_, i) => {
      const c = balloonColors[i % balloonColors.length];
      return {
        x: originX + (Math.random() - 0.5) * Math.min(w * 0.72, 320),
        y: h + 40 + Math.random() * 180 + i * 18,
        rx: 20 + Math.random() * 13,
        ry: 26 + Math.random() * 16,
        vy: 1.35 + Math.random() * 1.15,
        swayAmp: 12 + Math.random() * 18,
        swaySpeed: 0.015 + Math.random() * 0.018,
        phase: Math.random() * Math.PI * 2,
        stringLen: 52 + Math.random() * 28,
        color: c.body,
        shine: c.shine
      };
    });

    const confettiPalette = ["#dfb97a", "#f5e3be", "#e3b2b8", "#c49a58", "#fff6ea"];
    burstConfetti = Array.from({ length: 85 }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.35;
      const speed = 5.5 + Math.random() * 7.5;
      return {
        x: originX + (Math.random() - 0.5) * 28,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.09 + Math.random() * 0.05,
        drag: 0.985,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.16,
        color: confettiPalette[Math.floor(Math.random() * confettiPalette.length)],
        life: 0,
        maxLife: 220 + Math.random() * 80
      };
    });

    cancelAnimationFrame(celebrationRaf);
    let tickCount = 0;

    function drawBalloon(b) {
      const drawX = b.x + Math.sin(tickCount * b.swaySpeed + b.phase) * b.swayAmp;
      const drawY = b.y;

      // Delicate curling string
      bctx.save();
      bctx.beginPath();
      bctx.moveTo(drawX, drawY + b.ry + 3);
      bctx.quadraticCurveTo(
        drawX + Math.sin(tickCount * 0.04 + b.phase) * 9,
        drawY + b.ry + b.stringLen * 0.5,
        drawX + Math.cos(tickCount * 0.03 + b.phase) * 6,
        drawY + b.ry + b.stringLen
      );
      bctx.strokeStyle = "rgba(243, 223, 182, 0.35)";
      bctx.lineWidth = 1;
      bctx.stroke();

      // Balloon body
      const grad = bctx.createRadialGradient(
        drawX - b.rx * 0.32,
        drawY - b.ry * 0.32,
        b.rx * 0.12,
        drawX,
        drawY,
        b.ry * 1.15
      );
      grad.addColorStop(0, b.shine);
      grad.addColorStop(0.32, b.color);
      grad.addColorStop(1, "rgba(24, 5, 10, 0.55)");

      bctx.beginPath();
      bctx.ellipse(drawX, drawY, b.rx, b.ry, 0, 0, Math.PI * 2);
      bctx.fillStyle = grad;
      bctx.globalAlpha = 0.92;
      bctx.fill();

      // Small knot
      bctx.beginPath();
      bctx.moveTo(drawX - 4, drawY + b.ry);
      bctx.lineTo(drawX + 4, drawY + b.ry);
      bctx.lineTo(drawX, drawY + b.ry + 5);
      bctx.closePath();
      bctx.fillStyle = b.color;
      bctx.fill();
      bctx.restore();
    }

    function animateCelebration() {
      tickCount += 1;
      bctx.clearRect(0, 0, celebrationCanvas.width, celebrationCanvas.height);

      let anyActive = false;

      // Update & draw upward confetti burst
      for (let i = 0; i < burstConfetti.length; i++) {
        const p = burstConfetti[i];
        p.life += 1;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.life < p.maxLife && p.y < celebrationCanvas.height + 30) {
          anyActive = true;
          const fade = Math.max(0, 1 - p.life / p.maxLife);
          bctx.save();
          bctx.translate(p.x, p.y);
          bctx.rotate(p.rot);
          bctx.globalAlpha = fade * 0.92;
          bctx.fillStyle = p.color;
          bctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          bctx.restore();
        }
      }

      // Update & draw rising balloons
      for (let j = 0; j < balloons.length; j++) {
        const b = balloons[j];
        b.y -= b.vy;
        if (b.y + b.ry + b.stringLen > -40) {
          anyActive = true;
          drawBalloon(b);
        }
      }

      if (anyActive && current === 3) {
        celebrationRaf = requestAnimationFrame(animateCelebration);
      } else {
        bctx.clearRect(0, 0, celebrationCanvas.width, celebrationCanvas.height);
      }
    }

    celebrationRaf = requestAnimationFrame(animateCelebration);
  }

  function unlockGift() {
    giftUnlocked = true;
    isHolding = false;
    cancelAnimationFrame(holdRaf);
    giftBox.classList.remove("is-pressing");
    giftStage.classList.add("is-unlocked");
    surpriseStatus.textContent = "";
    surpriseNextBtn.classList.remove("is-hidden");
    launchBalloonsAndConfetti();
    playChime(523.25, 0.9, 0.04);
    setTimeout(() => playChime(659.25, 0.9, 0.04), 120);
    setTimeout(() => playChime(783.99, 1.1, 0.035), 240);
  }

  function runHoldLoop() {
    if (giftUnlocked) return;
    if (isHolding) {
      holdProgress = Math.min(1, holdProgress + 0.0125);
      setRing(holdProgress);
      if (holdProgress >= 1) {
        unlockGift();
        return;
      }
      holdRaf = requestAnimationFrame(runHoldLoop);
    } else if (holdProgress > 0) {
      holdProgress = Math.max(0, holdProgress - 0.025);
      setRing(holdProgress);
      if (holdProgress > 0) {
        holdRaf = requestAnimationFrame(runHoldLoop);
      }
    }
  }

  giftBox.addEventListener("click", () => {
    if (giftUnlocked || holdPhase) return;
    giftTaps += 1;
    if (giftTaps === 1) {
      giftBox.style.transform = "translate(68px, -18px) rotate(8deg)";
      surpriseStatus.textContent = "Almost. Try again.";
      playChime(520, 0.25, 0.028);
    } else if (giftTaps === 2) {
      giftBox.style.transform = "translate(-68px, 14px) rotate(-8deg)";
      surpriseStatus.textContent = "Too slow. One more tap.";
      playChime(600, 0.25, 0.028);
    } else {
      holdPhase = true;
      giftBox.style.transform = "translate(0, 0) rotate(0deg)";
      giftStage.classList.add("is-holding-phase");
      giftHint.textContent = "HOLD";
      surpriseStatus.textContent = "Caught it. Now press and hold to open.";
      playChime(680, 0.45, 0.032);
    }
  });

  function startHold(e) {
    if (!holdPhase || giftUnlocked) return;
    e.preventDefault();
    isHolding = true;
    giftBox.classList.add("is-pressing");
    surpriseStatus.textContent = "Keep holding...";
    playChime(480, 0.3, 0.02);
    cancelAnimationFrame(holdRaf);
    holdRaf = requestAnimationFrame(runHoldLoop);
  }

  function endHold() {
    if (!holdPhase || giftUnlocked || !isHolding) return;
    isHolding = false;
    giftBox.classList.remove("is-pressing");
    if (holdProgress < 1) {
      surpriseStatus.textContent = "Almost there — hold a little longer.";
      cancelAnimationFrame(holdRaf);
      holdRaf = requestAnimationFrame(runHoldLoop);
    }
  }

  giftBox.addEventListener("pointerdown", startHold);
  window.addEventListener("pointerup", endHold);
  window.addEventListener("pointercancel", endHold);

  /* ---------------- Scene 5: Birthday Cake Candles ---------------- */
  const candles = Array.from(document.querySelectorAll(".candle"));
  const cakeStage = document.querySelector(".cake-stage");
  const cakeHint = document.getElementById("cakeHint");
  const candleProgress = document.getElementById("candleProgress");
  const wishMessage = document.getElementById("wishMessage");
  const cakeNextBtn = document.getElementById("cakeNextBtn");

  function checkAllCandlesOut() {
    const outCount = candles.filter((c) => c.classList.contains("is-out")).length;
    if (candleProgress) {
      candleProgress.textContent = outCount + " / " + candles.length + " candles out";
    }
    if (outCount === candles.length) {
      cakeStage.classList.add("all-out");
      wishMessage.classList.add("is-visible");
      cakeHint.textContent = "All candles out — take that wish with you.";
      cakeNextBtn.classList.remove("is-hidden");
      playChime(523.25, 0.9, 0.035);
      setTimeout(() => playChime(783.99, 1.1, 0.035), 180);
    } else if (outCount > 0) {
      cakeHint.textContent = "Keep going — touch the remaining flames.";
    }
  }

  function extinguish(candle) {
    if (candle.classList.contains("is-out")) return;
    candle.classList.add("is-out");
    playChime(392, 0.35, 0.025);
    checkAllCandlesOut();
  }

  candles.forEach((candle) => {
    candle.addEventListener("click", () => extinguish(candle));
    candle.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        extinguish(candle);
      }
    });
  });

  /* ---------------- Scene 6: Wax-Sealed Letter ---------------- */
  const envelopeWrap = document.getElementById("envelopeWrap");
  const envelopeBtn = document.getElementById("envelopeBtn");
  const letterPaper = document.getElementById("letterPaper");

  envelopeBtn.addEventListener("click", () => {
    const isOpen = envelopeWrap.classList.toggle("is-open");
    envelopeBtn.setAttribute("aria-expanded", String(isOpen));
    letterPaper.setAttribute("aria-hidden", String(!isOpen));
    if (isOpen) {
      playChime(587.33, 0.85, 0.04);
      setTimeout(() => playChime(880, 1.0, 0.03), 180);
      setTimeout(() => revealButton(letterNextBtn), 950);
    }
  });


  /* ---------------- Scene 7: Memories Completion Gate ---------------- */
  if (memoriesCarousel) {
    memoriesCarousel.addEventListener("scroll", () => {
      const maxScroll = memoriesCarousel.scrollWidth - memoriesCarousel.clientWidth;
      if (maxScroll <= 12 || memoriesCarousel.scrollLeft >= maxScroll * 0.55) {
        revealButton(memoriesNextBtn);
      }
    });
    document.querySelectorAll(".memory-card").forEach((card) => {
      card.addEventListener("click", () => revealButton(memoriesNextBtn));
    });
  }

  /* ---------------- Scene 8: Replay & Share ---------------- */
  const replayBtn = document.getElementById("replayBtn");
  const shareBtn = document.getElementById("shareBtn");

  replayBtn.addEventListener("click", () => {
    // Reset interactive states for a fresh replay
    giftTaps = 0;
    holdPhase = false;
    giftUnlocked = false;
    holdProgress = 0;
    isHolding = false;
    cancelAnimationFrame(holdRaf);
    stopCelebration();
    setRing(0);
    giftBox.style.transform = "";
    giftBox.classList.remove("is-pressing");
    giftStage.classList.remove("is-holding-phase", "is-unlocked");
    giftHint.textContent = "TAP";
    surpriseStatus.textContent = "Go on — tap the box to open it.";
    surpriseNextBtn.classList.add("is-hidden");

    candles.forEach((c) => c.classList.remove("is-out"));
    cakeStage.classList.remove("all-out");
    wishMessage.classList.remove("is-visible");
    cakeHint.textContent = "Touch each flame gently to blow out every candle.";
    if (candleProgress) candleProgress.textContent = "0 / " + candles.length + " candles out";
    cakeNextBtn.classList.add("is-hidden");

    envelopeWrap.classList.remove("is-open");
    envelopeBtn.setAttribute("aria-expanded", "false");
    letterPaper.setAttribute("aria-hidden", "true");

    resetGateButtons();
    if (memoriesCarousel) memoriesCarousel.scrollLeft = 0;
    goToScene(0);
  });

  shareBtn.addEventListener("click", async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "A Birthday Story — For " + STORY_CONFIG.name + " | TAVELLE",
          text: "A Birthday Story crafted by TAVELLE.",
          url: shareUrl,
        });
        return;
      } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Link copied to clipboard");
    } catch (_) {
      showToast("Ready to share once hosted");
    }
  });
})();
