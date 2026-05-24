(() => {
  const canvas = document.querySelector("#game");
  const context = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const elements = Object.fromEntries(["lang", "music", "voice", "fx", "tag", "title", "lead", "palette-label", "pilot-label", "status", "score", "start", "complete", "award", "again", "tip", "announce"].map(id => [id, document.getElementById(id)]));
  const copy = {
    th: {
      tag: "ภารกิจ 01 / IDENTITY ASSEMBLY", title: "สร้างหุ่นยนต์<br><span>พิชิตจักรวาล</span>",
      lead: "เลือกตัวตน แล้วลากโมดูลพลังงานเข้าสู่ตำแหน่งที่ตรงกัน เพื่อเปิดระบบปล่อยจรวด",
      palette: "สีพลังงาน", pilot: "รหัสนักบิน", status: "ลากโมดูลไปยังส่วนของหุ่นยนต์",
      start: "เริ่มภารกิจ", again: "เล่นอีกครั้ง", tip: "ใช้หูฟังเพื่อประสบการณ์เสียงที่ดีที่สุด · เล่นได้ด้วยนิ้วสัมผัส",
      modules: { crest: "ตราสัญลักษณ์", optic: "ระบบมองเห็น", core: "แกนพลังงาน", thrust: "เครื่องขับดัน" },
      correct: "ติดตั้งสำเร็จ", retry: "ลองตำแหน่งอื่น", complete: "ประกอบสำเร็จ! พร้อมปล่อยจรวด", launch: "พร้อมออกเดินทาง!",
      award: name => `${name} ได้รับตรา<br>ROCKET ENGINEER`
    },
    en: {
      tag: "MISSION 01 / IDENTITY ASSEMBLY", title: "BUILD A ROBOT<br><span>LAUNCH THE FUTURE</span>",
      lead: "Choose an identity, then drag every energy module into its matching socket to unlock launch.",
      palette: "ENERGY COLOR", pilot: "PILOT CALLSIGN", status: "Drag modules into the robot sockets",
      start: "START MISSION", again: "PLAY AGAIN", tip: "Headphones recommended · Touch controls enabled",
      modules: { crest: "CREST", optic: "VISION", core: "POWER CORE", thrust: "THRUSTER" },
      correct: "Module installed", retry: "Try another socket", complete: "Assembly complete! Launch unlocked", launch: "Ready for launch!",
      award: name => `${name} EARNED<br>ROCKET ENGINEER`
    }
  };
  const slots = [
    { id: "crest", icon: "◆", x: 360, y: 177, w: 104, h: 58 },
    { id: "optic", icon: "◉", x: 360, y: 270, w: 172, h: 64 },
    { id: "core", icon: "✦", x: 360, y: 405, w: 130, h: 88 },
    { id: "thrust", icon: "▲", x: 360, y: 549, w: 166, h: 64 }
  ];
  const state = {
    lang: "th", accent: "#24e9ff", pilot: "NOVA", started: false, mode: "idle",
    modules: [], drag: null, particles: [], timers: [], launchAt: 0,
    fx: true, voice: true, music: true, audio: null, musicTimer: null, rendering: false
  };
  const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * width, y: Math.random() * height, r: Math.random() * 2 + .4, v: Math.random() * .3 + .08 }));

  function translate() {
    const text = copy[state.lang];
    document.documentElement.lang = state.lang;
    elements.lang.textContent = state.lang === "th" ? "EN" : "TH";
    elements.tag.textContent = text.tag;
    elements.title.innerHTML = text.title;
    elements.lead.textContent = text.lead;
    elements["palette-label"].textContent = text.palette;
    elements["pilot-label"].textContent = text.pilot;
    elements.start.textContent = text.start;
    elements.again.textContent = text.again;
    elements.tip.textContent = text.tip;
    setStatus({ idle: text.status, build: text.status, ready: text.complete, launch: text.launch, done: text.complete }[state.mode]);
    if (!elements.complete.hidden) elements.award.innerHTML = text.award(state.pilot);
  }

  function setStatus(message) {
    elements.status.textContent = message;
    elements.announce.textContent = message;
  }

  function reset() {
    state.timers.forEach(clearTimeout);
    state.timers = [];
    state.mode = "build";
    state.drag = null;
    state.particles = [];
    state.modules = slots.map((slot, index) => ({ ...slot, homeX: 112 + index * 166, homeY: 728, x: 112 + index * 166, y: 728, placed: false }));
    state.modules.sort(() => Math.random() - .5).forEach((module, index) => {
      module.homeX = module.x = 112 + index * 166;
    });
    elements.complete.hidden = true;
    elements.score.textContent = "0 / 4";
    setStatus(copy[state.lang].status);
    animate();
  }

  function start() {
    state.started = true;
    elements.start.hidden = true;
    initAudio();
    reset();
    sound("start");
    speak(state.lang === "th" ? "เริ่มภารกิจ" : "Start mission");
  }

  function schedule(action, delay) {
    state.timers.push(setTimeout(action, delay));
  }

  function finish() {
    state.mode = "ready";
    setStatus(copy[state.lang].complete);
    sound("complete");
    speak(copy[state.lang].complete);
    schedule(() => {
      state.mode = "launch";
      state.launchAt = performance.now();
      sound("launch");
      speak(copy[state.lang].launch);
      if (navigator.vibrate) navigator.vibrate([40, 30, 80]);
    }, 950);
    schedule(() => {
      state.mode = "done";
      elements.award.innerHTML = copy[state.lang].award(state.pilot);
      elements.complete.hidden = false;
    }, 3400);
  }

  function emit(x, y, color = state.accent, count = 18) {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 5;
      state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 38 + Math.random() * 25, size: 2 + Math.random() * 5, color });
    }
  }

  function initAudio() {
    if (!state.audio) state.audio = new (window.AudioContext || window.webkitAudioContext)();
    state.audio.resume();
    music();
  }

  function note(frequency, duration, type = "sine", volume = .045, delay = 0) {
    if (!state.audio) return;
    const oscillator = state.audio.createOscillator();
    const gain = state.audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, state.audio.currentTime + delay);
    gain.gain.setValueAtTime(.001, state.audio.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(volume, state.audio.currentTime + delay + .02);
    gain.gain.exponentialRampToValueAtTime(.001, state.audio.currentTime + delay + duration);
    oscillator.connect(gain).connect(state.audio.destination);
    oscillator.start(state.audio.currentTime + delay);
    oscillator.stop(state.audio.currentTime + delay + duration + .05);
  }

  function sound(type) {
    if (!state.fx || !state.audio) return;
    const notes = {
      start: [[220, .12, "sawtooth"], [440, .18, "triangle", .08]],
      pickup: [[260, .08, "triangle"]],
      wrong: [[135, .15, "sawtooth"]],
      lock: [[420, .08, "square"], [840, .2, "sine", .08]],
      complete: [[392, .16], [523, .16, "triangle", .09], [784, .42, "sine", .18]],
      launch: [[70, .8, "sawtooth", .14], [120, 1.1, "triangle", .18]]
    }[type] || [];
    notes.forEach(([frequency, duration, wave = "sine", volume = .045], index) => note(frequency, duration, wave, volume, index * .09));
  }

  function music() {
    clearInterval(state.musicTimer);
    if (!state.music || !state.audio) return;
    let beat = 0;
    state.musicTimer = setInterval(() => {
      if (state.music) note([110, 138.6, 164.8, 220][beat++ % 4], .5, "sine", .018);
    }, 560);
  }

  function speak(message) {
    if (!state.voice || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.replace(/<br>/g, " "));
    utterance.lang = state.lang === "th" ? "th-TH" : "en-US";
    utterance.rate = 1.02;
    utterance.pitch = 1.1;
    speechSynthesis.speak(utterance);
  }

  function pointer(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * width / bounds.width, y: (event.clientY - bounds.top) * height / bounds.height };
  }

  function inside(point, item, padding = 0) {
    return Math.abs(point.x - item.x) < item.w / 2 + padding && Math.abs(point.y - item.y) < item.h / 2 + padding;
  }

  canvas.addEventListener("pointerdown", event => {
    if (state.mode !== "build") return;
    const point = pointer(event);
    state.drag = [...state.modules].reverse().find(module => !module.placed && inside(point, { ...module, w: 126, h: 66 }, 8));
    if (state.drag) {
      sound("pickup");
      state.drag.x = point.x;
      state.drag.y = point.y;
    }
  });
  window.addEventListener("pointermove", event => {
    if (state.drag) Object.assign(state.drag, pointer(event));
  });
  window.addEventListener("pointerup", event => {
    if (!state.drag) return;
    const module = state.drag;
    const target = slots.find(slot => inside(pointer(event), slot, 18));
    if (target && target.id === module.id) {
      module.placed = true;
      module.x = target.x;
      module.y = target.y;
      emit(target.x, target.y);
      sound("lock");
      speak(copy[state.lang].modules[module.id]);
      const placed = state.modules.filter(item => item.placed).length;
      elements.score.textContent = `${placed} / 4`;
      setStatus(`${copy[state.lang].correct} · ${copy[state.lang].modules[module.id]}`);
      if (placed === slots.length) finish();
    } else {
      module.x = module.homeX;
      module.y = module.homeY;
      sound("wrong");
      setStatus(copy[state.lang].retry);
    }
    state.drag = null;
  });
  window.addEventListener("pointercancel", () => {
    if (!state.drag) return;
    state.drag.x = state.drag.homeX;
    state.drag.y = state.drag.homeY;
    state.drag = null;
  });

  document.querySelector("#palette").addEventListener("click", event => {
    const button = event.target.closest("[data-color]");
    if (!button) return;
    document.querySelectorAll(".swatch").forEach(item => item.classList.toggle("active", item === button));
    state.accent = button.dataset.color;
    document.documentElement.style.setProperty("--accent", state.accent);
    emit(360, 402, state.accent, 28);
    if (state.started) sound("pickup");
  });
  document.querySelector("#pilot").addEventListener("click", event => {
    const button = event.target.closest("[data-name]");
    if (!button) return;
    document.querySelectorAll(".call").forEach(item => item.classList.toggle("active", item === button));
    state.pilot = button.dataset.name;
    if (state.started) speak(state.pilot);
  });
  elements.lang.addEventListener("click", () => { state.lang = state.lang === "th" ? "en" : "th"; translate(); });
  ["music", "voice", "fx"].forEach(key => elements[key].addEventListener("click", () => {
    state[key] = !state[key];
    elements[key].classList.toggle("active", state[key]);
    elements[key].setAttribute("aria-pressed", state[key]);
    if (key === "music") music();
    if (key === "voice" && !state.voice && "speechSynthesis" in window) speechSynthesis.cancel();
  }));
  elements.start.addEventListener("click", start);
  elements.again.addEventListener("click", () => { reset(); sound("start"); });

  function rounded(x, y, w, h, radius) {
    x -= w / 2;
    y -= h / 2;
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + w - radius, y);
    context.quadraticCurveTo(x + w, y, x + w, y + radius);
    context.lineTo(x + w, y + h - radius);
    context.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    context.lineTo(x + radius, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
  }

  function text(value, x, y, size, color = "#fff", align = "center") {
    context.fillStyle = color;
    context.textAlign = align;
    context.font = `800 ${size}px Inter, system-ui`;
    context.fillText(value, x, y);
  }

  function backdrop(time) {
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#060925");
    gradient.addColorStop(.5, "#101342");
    gradient.addColorStop(1, "#06081c");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    stars.forEach(star => {
      star.y = (star.y + star.v) % height;
      context.globalAlpha = .35 + Math.sin(time / 550 + star.x) * .3;
      context.fillStyle = "#d8eeff";
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
    context.strokeStyle = "#2843773b";
    for (let y = 480; y < height; y += 36) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }
    context.save();
    context.translate(590, 110);
    context.rotate(time / 14000);
    context.strokeStyle = `${state.accent}45`;
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(0, 0, 93, 32, .3, 0, Math.PI * 2);
    context.stroke();
    const planet = context.createRadialGradient(-12, -15, 5, 0, 0, 34);
    planet.addColorStop(0, "#f793ff");
    planet.addColorStop(.5, "#743ee9");
    planet.addColorStop(1, "#12164b");
    context.fillStyle = planet;
    context.beginPath();
    context.arc(0, 0, 35, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function robot(time) {
    context.save();
    context.shadowColor = state.accent;
    context.shadowBlur = 16 + Math.sin(time / 220) * 4;
    context.strokeStyle = `${state.accent}70`;
    context.fillStyle = "#101936";
    context.lineWidth = 3;
    rounded(360, 268, 218, 116, 30); context.fill(); context.stroke();
    rounded(360, 410, 176, 180, 34); context.fill(); context.stroke();
    rounded(286, 410, 22, 114, 12); context.fill(); context.stroke();
    rounded(434, 410, 22, 114, 12); context.fill(); context.stroke();
    rounded(317, 531, 38, 75, 14); context.fill(); context.stroke();
    rounded(403, 531, 38, 75, 14); context.fill(); context.stroke();
    context.shadowBlur = 0;
    slots.forEach(slot => {
      const filled = state.modules.find(module => module.id === slot.id && module.placed);
      rounded(slot.x, slot.y, slot.w, slot.h, 17);
      context.fillStyle = filled ? `${state.accent}38` : "#071126";
      context.strokeStyle = filled ? state.accent : "#42608c";
      context.setLineDash(filled ? [] : [6, 6]);
      context.fill(); context.stroke();
      context.setLineDash([]);
      if (!filled) text(slot.icon, slot.x, slot.y + 8, 21, "#637da6");
    });
    context.restore();
  }

  function modules(time) {
    state.modules.filter(module => !module.placed || module === state.drag).forEach(module => {
      const hover = module === state.drag;
      const bob = hover ? 0 : Math.sin(time / 300 + module.homeX) * 4;
      context.save();
      context.shadowColor = state.accent;
      context.shadowBlur = hover ? 32 : 12;
      rounded(module.x, module.y + bob, 126, 62, 17);
      context.fillStyle = "#13214a";
      context.strokeStyle = state.accent;
      context.lineWidth = hover ? 3 : 2;
      context.fill(); context.stroke();
      text(module.icon, module.x, module.y + bob - 4, 18, state.accent);
      text(copy[state.lang].modules[module.id], module.x, module.y + bob + 19, 9, "#d8e5ff");
      context.restore();
    });
  }

  function rocket(time) {
    const progress = Math.min((time - state.launchAt) / 2100, 1);
    const y = 500 - progress * 650;
    if (state.mode === "launch") emit(360 + (Math.random() - .5) * 25, y + 115, "#ffac3c", 2);
    context.save();
    context.translate(360, y);
    context.shadowColor = state.accent;
    context.shadowBlur = 34;
    context.fillStyle = "#eaf5ff";
    context.beginPath();
    context.moveTo(0, -95); context.quadraticCurveTo(62, -42, 48, 62); context.lineTo(-48, 62); context.quadraticCurveTo(-62, -42, 0, -95); context.fill();
    context.fillStyle = state.accent;
    context.beginPath(); context.arc(0, -20, 18, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#ff4975";
    context.beginPath(); context.moveTo(-48, 30); context.lineTo(-78, 80); context.lineTo(-34, 62); context.fill();
    context.beginPath(); context.moveTo(48, 30); context.lineTo(78, 80); context.lineTo(34, 62); context.fill();
    const fire = context.createLinearGradient(0, 58, 0, 146);
    fire.addColorStop(0, "#fff16c"); fire.addColorStop(.4, "#ff643c"); fire.addColorStop(1, "#9d24ff00");
    context.fillStyle = fire;
    context.beginPath(); context.moveTo(-27, 60); context.lineTo(0, 145 + Math.sin(time / 35) * 16); context.lineTo(27, 60); context.fill();
    context.restore();
    text("LAUNCH // " + state.pilot, 360, 150, 18, state.accent);
  }

  function drawParticles() {
    state.particles = state.particles.filter(particle => particle.life-- > 0);
    state.particles.forEach(particle => {
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.vy += .045;
      context.globalAlpha = Math.min(particle.life / 22, 1);
      context.fillStyle = particle.color;
      context.shadowColor = particle.color;
      context.shadowBlur = 16;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    });
    context.globalAlpha = 1;
    context.shadowBlur = 0;
  }

  function render(time) {
    backdrop(time);
    if (state.mode === "launch" || state.mode === "done") rocket(time);
    else {
      robot(time);
      if (state.started) modules(time);
      else text("ASSEMBLY DECK // STANDBY", 360, 700, 14, state.accent);
    }
    drawParticles();
    if (state.mode === "done") state.rendering = false;
    else requestAnimationFrame(render);
  }

  function animate() {
    if (state.rendering) return;
    state.rendering = true;
    requestAnimationFrame(render);
  }

  translate();
  animate();
  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
})();
