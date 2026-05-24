(() => {
  const canvas = document.getElementById("game");
  const context = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const ids = ["lang", "music", "voice", "fx", "tag", "title", "lead", "palette-label", "pilot-label", "resource-title", "log-title", "log", "status", "phase", "start", "deploy", "setup-actions", "decision", "chapter", "event-title", "event-text", "options", "complete", "result-kicker", "award", "summary", "again", "tip", "announce", "stats"];
  const ui = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  const statKeys = ["fuel", "hull", "crew", "energy", "intel", "trust"];
  const baseStats = { fuel: 6, hull: 6, crew: 6, energy: 6, intel: 0, trust: 0 };
  const statNames = {
    th: { fuel: "เชื้อเพลิง", hull: "โครงยาน", crew: "ลูกเรือ", energy: "พลังงาน", intel: "ข้อมูล", trust: "ความเชื่อใจ" },
    en: { fuel: "FUEL", hull: "HULL", crew: "CREW", energy: "ENERGY", intel: "INTEL", trust: "TRUST" }
  };
  const words = {
    th: {
      tag: "ภารกิจเชิงกลยุทธ์ / ระดับผู้บัญชาการ", title: "ทุกการเลือก<br><span>ทิ้งร่องรอย</span>",
      lead: "กำหนดตัวตน เลือกสัมภาระจำกัด และนำลูกเรือผ่านเหตุการณ์ที่การตัดสินใจเก่าจะย้อนกลับมามีผล",
      palette: "สีสัญญาณยาน", pilot: "รหัสผู้บัญชาการ", resource: "ทรัพยากรภารกิจ", log: "บันทึกผลกระทบ",
      empty: "เลือก Loadout แล้วผลลัพธ์ของคำสั่งทุกครั้งจะถูกบันทึกที่นี่", idle: "เตรียมจำลองภารกิจ",
      build: "ลากโมดูล 3 จาก 6 ชิ้นลงช่องบรรทุก", start: "เริ่มวางแผน", deploy: "ยืนยันและปล่อยยาน",
      chapter: turn => `ช่วงที่ ${turn} / 5`, ended: "สิ้นสุดภารกิจ", replay: "เริ่มภารกิจใหม่",
      selected: "ติดตั้งสัมภาระ", slot: "ช่องบรรทุก", locked: "ล็อก: ", consequence: "ผลสืบเนื่อง",
      tip: "ลากอุปกรณ์ลงช่องบรรทุก 3 ช่อง · ทางเลือกถูกปลดล็อกหรือปิดกั้นจากคำสั่งก่อนหน้า",
      ending: "บทสรุปภารกิจ", lost: "MISSION COLLAPSED"
    },
    en: {
      tag: "STRATEGIC EXPEDITION / COMMAND LEVEL", title: "EVERY CHOICE<br><span>LEAVES A TRACE</span>",
      lead: "Define your identity, commit a limited loadout, and lead a crew through events where earlier decisions return with consequences.",
      palette: "SHIP SIGNAL", pilot: "COMMANDER CALLSIGN", resource: "MISSION RESOURCES", log: "CONSEQUENCE LOG",
      empty: "Commit a loadout. Every command and consequence will be recorded here.", idle: "Prepare mission simulation",
      build: "Drag 3 of 6 modules into payload bays", start: "BEGIN PLANNING", deploy: "COMMIT & LAUNCH",
      chapter: turn => `PHASE ${turn} / 5`, ended: "Mission concluded", replay: "NEW MISSION",
      selected: "Loadout committed", slot: "PAYLOAD BAY", locked: "LOCKED: ", consequence: "CONSEQUENCE",
      tip: "Drag modules into 3 payload bays · Earlier decisions unlock and block later options",
      ending: "MISSION OUTCOME", lost: "MISSION COLLAPSED"
    }
  };
  const modules = [
    { id: "shield", icon: "◈", th: "เกราะไอออน", en: "ION SHIELD", delta: { hull: 3, energy: -1 }, hint: { th: "+โครงยาน · -พลังงาน", en: "+HULL · -ENERGY" } },
    { id: "reactor", icon: "⚡", th: "แกนควอนตัม", en: "QUANTUM CORE", delta: { energy: 3, hull: -1 }, hint: { th: "+พลังงาน · เสี่ยงไม่เสถียร", en: "+ENERGY · VOLATILE" } },
    { id: "drone", icon: "◎", th: "โดรนข่าวกรอง", en: "RECON DRONE", delta: { intel: 2, energy: -1 }, hint: { th: "+ข้อมูล · -พลังงาน", en: "+INTEL · -ENERGY" } },
    { id: "archive", icon: "◇", th: "คลังการทูต", en: "DIPLOMATIC ARCHIVE", delta: { trust: 2, fuel: -1 }, hint: { th: "+ความเชื่อใจ · -เชื้อเพลิง", en: "+TRUST · -FUEL" } },
    { id: "medbay", icon: "✚", th: "เมดเบย์ชีวภาพ", en: "BIO MEDBAY", delta: { crew: 2, energy: -1 }, hint: { th: "+ลูกเรือ · -พลังงาน", en: "+CREW · -ENERGY" } },
    { id: "reserve", icon: "▲", th: "ถังสำรอง", en: "FUEL RESERVE", delta: { fuel: 3, trust: -1 }, hint: { th: "+เชื้อเพลิง · -ภาพลักษณ์", en: "+FUEL · -TRUST" } }
  ];
  const events = [
    {
      title: { th: "พายุสุริยะฉีกเส้นทาง", en: "A SOLAR STORM SHREDS THE ROUTE" },
      text: { th: "คลื่นรังสีจะกระแทกยานในไม่กี่นาที การตัดสินใจแรกจะกำหนดเวลาที่เหลือทั้งหมด", en: "Radiation will strike within minutes. Your first command sets the cost of the voyage." },
      options: [
        { label: { th: "เปิดเกราะรับคลื่นตรง ๆ", en: "Hold course behind the shield" }, need: { module: "shield" }, lock: { th: "ต้องมีเกราะไอออน", en: "Ion Shield required" }, effect: { fuel: -1, hull: 1 }, flag: "protected" },
        { label: { th: "อัดพลังแกนควอนตัมฝ่าพายุ", en: "Overcharge through the storm" }, need: { module: "reactor" }, lock: { th: "ต้องมีแกนควอนตัม", en: "Quantum Core required" }, effect: { energy: 2, hull: -1 }, flag: "volatile" },
        { label: { th: "อ้อมเส้นทางเพื่อเลี่ยงความเสี่ยง", en: "Burn fuel for a safe detour" }, effect: { fuel: -2, crew: -1 }, flag: "late" }
      ]
    },
    {
      title: { th: "สถานีร้างส่งสัญญาณขอชีวิต", en: "A DERELICT STATION TRANSMITS SOS" },
      text: { th: "มีผู้รอดชีวิต แต่วงโคจรกำลังพัง คุณช่วยคน เก็บข้อมูล หรือฉวยโอกาสได้เพียงอย่างเดียว", en: "Survivors remain aboard, but orbit is collapsing. You can save people, retrieve evidence, or exploit the wreck." },
      options: [
        { label: { th: "รับผู้รอดชีวิตขึ้นยาน", en: "Evacuate the survivors" }, need: { stat: "energy", min: 4 }, lock: { th: "ต้องมีพลังงานอย่างน้อย 4", en: "Requires ENERGY 4" }, effect: { fuel: -1, crew: 2, trust: 2 }, flag: "rescued" },
        { label: { th: "ส่งโดรนชิงกล่องข้อมูล", en: "Send a drone for the black box" }, need: { module: "drone" }, lock: { th: "ต้องมีโดรนข่าวกรอง", en: "Recon Drone required" }, effect: { energy: -1, intel: 3, trust: -1 }, flag: "blackbox" },
        { label: { th: "รื้อเชื้อเพลิงแล้วจากไป", en: "Strip its fuel and leave" }, effect: { fuel: 3, trust: -2 }, flag: "exploited" }
      ]
    },
    {
      title: { th: "ดวงจันทร์น้ำแข็งปนเปื้อน", en: "THE ICE MOON IS CONTAMINATED" },
      text: { th: "แหล่งพลังงานใต้ผิวดาวติดเชื้อจุลชีพใหม่ ความรู้ ทรัพยากร และความปลอดภัยชนกัน", en: "An energy source is infected by unknown life. Knowledge, resources, and crew safety conflict." },
      options: [
        { label: { th: "วิเคราะห์เชื้อและสร้างวิธีรักษา", en: "Study the organism and develop care" }, need: { module: "medbay" }, lock: { th: "ต้องมีเมดเบย์ชีวภาพ", en: "Bio Medbay required" }, effect: { energy: -1, intel: 2, trust: 1 }, flag: "cure" },
        { label: { th: "ขุดคริสตัลป้อนระบบขับเคลื่อน", en: "Extract crystals for propulsion" }, need: { stat: "energy", min: 4 }, lock: { th: "ต้องมีพลังงานอย่างน้อย 4", en: "Requires ENERGY 4" }, effect: { fuel: 2, hull: -1, trust: -1 }, flag: "extracted" },
        { label: { th: "ปันส่วนและผ่านไปโดยไม่แตะต้อง", en: "Ration supplies and move on" }, effect: { fuel: 1, crew: -2 }, flag: "rationed" }
      ]
    },
    {
      title: { th: "อารยธรรมแรกขวางประตูดาว", en: "FIRST CONTACT GUARDS THE GATE" },
      text: { th: "ผู้พิทักษ์ถามว่ามนุษย์นำสิ่งใดมาสู่ระบบดาวนี้ คำตอบต้องมีหลักฐานหรือความน่าเชื่อถือ", en: "The guardians ask what humanity brings to their system. Your answer needs evidence or credibility." },
      options: [
        { label: { th: "เปิดคลังวัฒนธรรมเจรจาพันธมิตร", en: "Open the archive and negotiate" }, need: { module: "archive", stat: "trust", min: 3 }, lock: { th: "ต้องมีคลังการทูตและความเชื่อใจ 3", en: "Requires Archive and TRUST 3" }, effect: { energy: -1, trust: 3, intel: 1 }, flag: "accord" },
        { label: { th: "เปิดเผยหลักฐานจากสถานีร้าง", en: "Disclose the station evidence" }, need: { flag: "blackbox" }, lock: { th: "ต้องมีกล่องข้อมูลจากสถานีร้าง", en: "Requires the black box" }, effect: { fuel: -1, trust: 2, intel: 2 }, flag: "truth" },
        { label: { th: "บีบบังคับให้ส่งพิกัดทางลัด", en: "Coerce coordinates by force" }, effect: { fuel: 2, trust: -3, crew: -1 }, flag: "hostile" }
      ]
    },
    {
      title: { th: "เอกฐานเปิดช่องทางสุดท้าย", en: "THE SINGULARITY OPENS ONCE" },
      text: { th: "คุณต้องตัดสินว่าภารกิจนี้มีไว้ร่วมอนาคต ส่งความจริงกลับบ้าน หรือเพียงเอาตัวรอด", en: "Choose whether this mission shares a future, returns the truth, or merely survives." },
      options: [
        { label: { th: "เปิดประตูร่วมกับพันธมิตร", en: "Open a shared gateway" }, need: { flag: "accord", stat: "energy", min: 5 }, lock: { th: "ต้องมีข้อตกลงและพลังงาน 5", en: "Requires Accord and ENERGY 5" }, effect: { energy: -3, trust: 2, intel: 2 }, flag: "shared" },
        { label: { th: "ส่งข้อมูลกลับโลกก่อนถอนตัว", en: "Transmit evidence and withdraw" }, need: { stat: "intel", min: 5 }, lock: { th: "ต้องมีข้อมูลอย่างน้อย 5", en: "Requires INTEL 5" }, effect: { fuel: -2, trust: 1 }, flag: "returned" },
        { label: { th: "เผาทรัพยากรทั้งหมดเพื่อกลับบ้าน", en: "Burn everything for home" }, effect: { fuel: -3, hull: -2 }, flag: "escaped" }
      ]
    }
  ];
  const consequences = [
    { at: 2, test: state => state.flags.has("volatile") && !hasModule("shield"), effect: { hull: -2 }, th: "แกนควอนตัมไม่เสถียรทำให้โครงยานแตกร้าว", en: "Unshielded quantum instability fractures the hull." },
    { at: 2, test: state => state.flags.has("late"), effect: { trust: -1 }, th: "การมาถึงล่าช้าทำให้ผู้ส่ง SOS หมดศรัทธา", en: "Your delayed arrival erodes trust among the stranded." },
    { at: 3, test: state => state.flags.has("rescued") && hasModule("medbay"), effect: { crew: 1, trust: 1 }, th: "เมดเบย์รักษาผู้รอดชีวิต พวกเขากลายเป็นพันธมิตร", en: "The medbay saves survivors who become allies." },
    { at: 4, test: state => state.flags.has("exploited"), effect: { trust: -2 }, th: "บันทึกการรื้อสถานีแพร่กระจายก่อนการพบอารยธรรม", en: "Records of stripping the station reach first contact." },
    { at: 4, test: state => state.flags.has("cure"), effect: { trust: 2 }, th: "ความเมตตาต่อสิ่งมีชีวิตบนดาวน้ำแข็งถูกสังเกตเห็น", en: "Your care for alien life is observed and respected." },
    { at: 5, test: state => state.flags.has("rationed"), effect: { crew: -1 }, th: "การปันส่วนยืดเยื้อทำให้ลูกเรืออ่อนล้าในช่วงวิกฤต", en: "Long rationing exhausts the crew at the final threshold." }
  ];
  const state = {
    lang: "th", accent: "#24e9ff", pilot: "NOVA", mode: "idle", slots: [null, null, null], stats: { ...baseStats },
    flags: new Set(), history: [], turn: 0, drag: null, particles: [], timers: [], audio: null, musicTimer: null,
    music: true, voice: true, fx: true, rendering: false
  };
  const stars = Array.from({ length: 64 }, () => ({ x: Math.random() * width, y: Math.random() * height, r: .5 + Math.random() * 2, v: .05 + Math.random() * .23 }));
  const bayPoints = [180, 360, 540].map(x => ({ x, y: 340 }));
  const rackPoints = modules.map((module, index) => ({ x: 130 + (index % 3) * 230, y: 445 + Math.floor(index / 3) * 96 }));

  function language(value) { return typeof value === "object" ? value[state.lang] : value; }
  function moduleById(id) { return modules.find(module => module.id === id); }
  function hasModule(id) { return state.slots.includes(id); }
  function formatDelta(delta, lang = state.lang) {
    return Object.entries(delta).map(([key, value]) => `${statNames[lang][key]} ${value > 0 ? "+" : ""}${value}`).join(" · ");
  }
  function setStatus(message) {
    ui.status.textContent = message;
    ui.announce.textContent = message;
  }
  function translate() {
    const text = words[state.lang];
    document.documentElement.lang = state.lang;
    ui.lang.textContent = state.lang === "th" ? "EN" : "TH";
    ui.tag.textContent = text.tag;
    ui.title.innerHTML = text.title;
    ui.lead.textContent = text.lead;
    ui["palette-label"].textContent = text.palette;
    ui["pilot-label"].textContent = text.pilot;
    ui["resource-title"].textContent = text.resource;
    ui["log-title"].textContent = text.log;
    ui.start.textContent = text.start;
    ui.deploy.textContent = text.deploy;
    ui.again.textContent = text.replay;
    ui.tip.textContent = text.tip;
    if (state.mode === "idle") setStatus(text.idle);
    if (state.mode === "loadout") setStatus(text.build);
    renderStats();
    renderLog();
    if (state.mode === "event") renderEvent();
    if (state.mode === "ended") renderEnding();
    animate();
  }
  function renderStats(changed = []) {
    ui.stats.replaceChildren(...statKeys.map(key => {
      const card = document.createElement("div");
      card.className = `stat ${state.stats[key] <= 2 ? "low" : ""} ${changed.includes(key) ? "changed" : ""}`;
      card.innerHTML = `<header><span>${statNames[state.lang][key]}</span><strong>${state.stats[key]}</strong></header><div class="meter"><i style="width:${Math.min(state.stats[key], 12) / 12 * 100}%"></i></div>`;
      return card;
    }));
  }
  function renderLog() {
    if (!state.history.length) {
      ui.log.innerHTML = `<p class="empty">${words[state.lang].empty}</p>`;
      return;
    }
    ui.log.replaceChildren(...state.history.slice().reverse().map(item => {
      const entry = document.createElement("div");
      entry.className = `entry ${item.type || ""}`;
      entry.innerHTML = `<b>${language(item.title)}</b>${language(item.detail)}`;
      return entry;
    }));
  }
  function applyDelta(delta) {
    Object.entries(delta).forEach(([key, value]) => {
      state.stats[key] = Math.max(0, Math.min(12, state.stats[key] + value));
    });
    renderStats(Object.keys(delta));
  }
  function initializeLoadout() {
    state.mode = "loadout";
    state.slots = [null, null, null];
    state.stats = { ...baseStats };
    state.flags = new Set();
    state.history = [];
    state.turn = 0;
    state.drag = null;
    state.particles = [];
    ui.start.hidden = true;
    ui.deploy.hidden = false;
    ui.deploy.disabled = true;
    ui["setup-actions"].classList.add("planning");
    ui.decision.hidden = true;
    ui.complete.hidden = true;
    ui.phase.textContent = "LOADOUT";
    setStatus(words[state.lang].build);
    renderStats();
    renderLog();
    animate();
  }
  function recalculateLoadout() {
    state.stats = { ...baseStats };
    state.slots.filter(Boolean).forEach(id => Object.entries(moduleById(id).delta).forEach(([key, value]) => state.stats[key] += value));
    statKeys.forEach(key => { state.stats[key] = Math.max(0, Math.min(12, state.stats[key])); });
    ui.deploy.disabled = state.slots.filter(Boolean).length !== 3;
    renderStats();
  }
  function commitLoadout() {
    if (ui.deploy.disabled) return;
    state.mode = "event";
    state.slots.filter(Boolean).forEach(id => state.flags.add(id));
    const equipment = {
      th: state.slots.map(id => moduleById(id).th).join(" / "),
      en: state.slots.map(id => moduleById(id).en).join(" / ")
    };
    const totals = state.slots.reduce((all, id) => {
      Object.entries(moduleById(id).delta).forEach(([key, value]) => { all[key] = (all[key] || 0) + value; });
      return all;
    }, {});
    state.history.push({ title: { th: "ยืนยัน Loadout", en: "LOADOUT COMMITTED" }, detail: { th: `${equipment.th} · ${formatDelta(totals, "th")}`, en: `${equipment.en} · ${formatDelta(totals, "en")}` } });
    ui["setup-actions"].hidden = true;
    sound("launch");
    speak(state.lang === "th" ? "เริ่มภารกิจ" : "Mission launched");
    renderLog();
    renderEvent();
  }
  function permitted(choice) {
    const need = choice.need;
    if (!need) return true;
    return (!need.module || hasModule(need.module)) && (!need.flag || state.flags.has(need.flag)) && (!need.stat || state.stats[need.stat] >= need.min);
  }
  function renderEvent() {
    const text = words[state.lang];
    const event = events[state.turn];
    if (!event) return renderEnding();
    ui.decision.hidden = false;
    ui.complete.hidden = true;
    ui.phase.textContent = `PHASE ${state.turn + 1}/5`;
    setStatus(language(event.title));
    ui.chapter.textContent = text.chapter(state.turn + 1);
    ui["event-title"].textContent = language(event.title);
    ui["event-text"].textContent = language(event.text);
    ui.options.replaceChildren(...event.options.map(choice => {
      const enabled = permitted(choice);
      const button = document.createElement("button");
      button.className = "option";
      button.disabled = !enabled;
      const result = enabled ? formatDelta(choice.effect) : `${text.locked}${language(choice.lock)}`;
      button.innerHTML = `<strong>${language(choice.label)}</strong><small>${result}</small>`;
      button.addEventListener("click", () => decide(choice));
      return button;
    }));
  }
  function resolveConsequences() {
    consequences.filter(rule => rule.at === state.turn && rule.test(state)).forEach(rule => {
      applyDelta(rule.effect);
      state.history.push({ type: "consequence", title: { th: words.th.consequence, en: words.en.consequence }, detail: { th: `${rule.th} · ${formatDelta(rule.effect, "th")}`, en: `${rule.en} · ${formatDelta(rule.effect, "en")}` } });
      sound("warning");
    });
  }
  function collapsed() {
    return statKeys.slice(0, 4).find(key => state.stats[key] <= 0);
  }
  function decide(choice) {
    applyDelta(choice.effect);
    state.flags.add(choice.flag);
    state.history.push({ title: choice.label, detail: { th: formatDelta(choice.effect, "th"), en: formatDelta(choice.effect, "en") } });
    emit(width / 2, 245, state.accent, 22);
    sound("decision");
    state.turn += 1;
    resolveConsequences();
    renderLog();
    const failure = collapsed();
    if (failure || state.turn === events.length) {
      finish(failure);
    } else {
      renderEvent();
    }
  }
  function outcome(failure) {
    if (failure) return {
      title: { th: words.th.lost, en: words.en.lost },
      detail: { th: `${statNames.th[failure]}ลดลงถึงศูนย์ ภารกิจของ ${state.pilot} ต้องยุติก่อนถึงจุดหมาย`, en: `${statNames.en[failure]} reached zero. ${state.pilot}'s mission cannot proceed.` }
    };
    if (state.flags.has("shared") && state.stats.trust >= 7 && state.stats.crew >= 5) return {
      title: { th: "ข้อตกลงข้ามดวงดาว", en: "INTERSTELLAR ACCORD" },
      detail: { th: `${state.pilot} สร้างประตูร่วมกับอารยธรรมใหม่โดยมีลูกเรือและความเชื่อใจค้ำประกัน`, en: `${state.pilot} opens a shared future, backed by crew survival and earned trust.` }
    };
    if (state.flags.has("returned") && state.stats.intel >= 6) return {
      title: { th: "ผู้ถือความจริงกลับโลก", en: "WITNESS OF THE VOID" },
      detail: { th: "หลักฐานที่คุณเลือกเก็บเปลี่ยนความเข้าใจของมนุษยชาติ แม้พันธมิตรจะยังไม่ถือกำเนิด", en: "The evidence you preserved changes humanity, though no alliance was secured." }
    };
    if (state.flags.has("hostile")) return {
      title: { th: "ชัยชนะอย่างโดดเดี่ยว", en: "SOVEREIGN EXILE" },
      detail: { th: "ยานกลับรอดมาได้ แต่การบีบบังคับทำให้ระบบดาวปิดประตูต่อมนุษย์", en: "The ship survives, but coercion closes this system to humanity." }
    };
    return {
      title: { th: "การกลับบ้านที่มีราคา", en: "PYRRHIC RETURN" },
      detail: { th: "คุณรอดกลับมา แต่ทางเลือกที่สะสมไว้ไม่พอจะเปิดอนาคตใหม่", en: "You return alive, but accumulated choices cannot open a new future." }
    };
  }
  function finish(failure) {
    state.mode = "ended";
    state.failure = failure;
    state.result = outcome(failure);
    ui.decision.hidden = true;
    ui.complete.hidden = false;
    ui.phase.textContent = "OUTCOME";
    setStatus(words[state.lang].ended);
    sound(failure ? "warning" : "complete");
    speak(language(state.result.title));
    renderEnding();
  }
  function renderEnding() {
    ui["result-kicker"].textContent = words[state.lang].ending;
    ui.award.textContent = language(state.result.title);
    ui.summary.textContent = language(state.result.detail);
  }
  function initAudio() {
    if (!state.audio) state.audio = new (window.AudioContext || window.webkitAudioContext)();
    state.audio.resume();
    music();
  }
  function note(frequency, duration, wave = "sine", volume = .04, delay = 0) {
    if (!state.audio) return;
    const oscillator = state.audio.createOscillator();
    const gain = state.audio.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, state.audio.currentTime + delay);
    gain.gain.setValueAtTime(.001, state.audio.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(volume, state.audio.currentTime + delay + .015);
    gain.gain.exponentialRampToValueAtTime(.001, state.audio.currentTime + delay + duration);
    oscillator.connect(gain).connect(state.audio.destination);
    oscillator.start(state.audio.currentTime + delay);
    oscillator.stop(state.audio.currentTime + delay + duration + .04);
  }
  function sound(type) {
    if (!state.fx || !state.audio) return;
    const score = {
      pickup: [[245, .07, "triangle", .035]], drop: [[430, .08, "square", .038], [700, .12, "sine", .03]],
      launch: [[82, .6, "sawtooth", .11], [164, .6, "triangle", .08]], decision: [[310, .1, "triangle", .045], [470, .12, "sine", .04]],
      warning: [[128, .16, "sawtooth", .045], [104, .2, "triangle", .035]], complete: [[392, .15, "sine", .06], [523, .2, "triangle", .06], [784, .4, "sine", .07]]
    }[type] || [];
    score.forEach(([frequency, duration, wave, volume], index) => note(frequency, duration, wave, volume, index * .09));
  }
  function music() {
    clearInterval(state.musicTimer);
    if (!state.music || !state.audio) return;
    let beat = 0;
    state.musicTimer = setInterval(() => note([98, 123.5, 146.8, 196][beat++ % 4], .48, "sine", .014), 600);
  }
  function speak(message) {
    if (!state.voice || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = state.lang === "th" ? "th-TH" : "en-US";
    utterance.rate = 1.04;
    speechSynthesis.speak(utterance);
  }
  function emit(x, y, color, amount) {
    for (let index = 0; index < amount; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 4;
      state.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 30 + Math.random() * 26, size: 2 + Math.random() * 4, color });
    }
    animate();
  }
  function pointer(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * width / bounds.width, y: (event.clientY - bounds.top) * height / bounds.height };
  }
  function itemPosition(id) {
    const bay = state.slots.indexOf(id);
    return bay >= 0 ? bayPoints[bay] : rackPoints[modules.findIndex(module => module.id === id)];
  }
  function inside(point, position, w = 205, h = 88) {
    return Math.abs(point.x - position.x) < w / 2 && Math.abs(point.y - position.y) < h / 2;
  }
  canvas.addEventListener("pointerdown", event => {
    if (state.mode !== "loadout") return;
    const point = pointer(event);
    const chosen = [...modules].reverse().find(module => inside(point, itemPosition(module.id)));
    if (chosen) {
      state.drag = { id: chosen.id, ...point };
      sound("pickup");
    }
  });
  window.addEventListener("pointermove", event => {
    if (state.drag) Object.assign(state.drag, pointer(event));
  });
  window.addEventListener("pointerup", event => {
    if (!state.drag) return;
    const point = pointer(event);
    const oldSlot = state.slots.indexOf(state.drag.id);
    const newSlot = bayPoints.findIndex(bay => inside(point, bay, 215, 96));
    if (oldSlot >= 0) state.slots[oldSlot] = null;
    if (newSlot >= 0) {
      const replaced = state.slots[newSlot];
      state.slots[newSlot] = state.drag.id;
      if (replaced && oldSlot >= 0) state.slots[oldSlot] = replaced;
      sound("drop");
      emit(bayPoints[newSlot].x, bayPoints[newSlot].y, state.accent, 13);
    }
    state.drag = null;
    recalculateLoadout();
  });
  window.addEventListener("pointercancel", () => { state.drag = null; });
  document.getElementById("palette").addEventListener("click", event => {
    const button = event.target.closest("[data-color]");
    if (!button) return;
    document.querySelectorAll(".swatch").forEach(item => item.classList.toggle("active", item === button));
    state.accent = button.dataset.color;
    document.documentElement.style.setProperty("--accent", state.accent);
    emit(width / 2, 225, state.accent, 20);
  });
  document.getElementById("pilot").addEventListener("click", event => {
    const button = event.target.closest("[data-name]");
    if (!button) return;
    document.querySelectorAll(".call").forEach(item => item.classList.toggle("active", item === button));
    state.pilot = button.dataset.name;
    if (state.mode !== "idle") speak(state.pilot);
  });
  ui.lang.addEventListener("click", () => { state.lang = state.lang === "th" ? "en" : "th"; translate(); });
  ["music", "voice", "fx"].forEach(key => ui[key].addEventListener("click", () => {
    state[key] = !state[key];
    ui[key].classList.toggle("active", state[key]);
    ui[key].setAttribute("aria-pressed", state[key]);
    if (key === "music") music();
    if (key === "voice" && !state.voice && "speechSynthesis" in window) speechSynthesis.cancel();
  }));
  ui.start.addEventListener("click", () => { initAudio(); initializeLoadout(); sound("decision"); });
  ui.deploy.addEventListener("click", commitLoadout);
  ui.again.addEventListener("click", () => {
    ui["setup-actions"].hidden = false;
    initializeLoadout();
    sound("decision");
  });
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
  function label(value, x, y, size, color = "#fff") {
    context.font = `800 ${size}px Inter, system-ui`;
    context.textAlign = "center";
    context.fillStyle = color;
    context.fillText(value, x, y);
  }
  function backdrop(time) {
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#070925");
    gradient.addColorStop(.65, "#10143c");
    gradient.addColorStop(1, "#060719");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    stars.forEach(star => {
      star.y = (star.y + star.v) % height;
      context.globalAlpha = .35 + Math.sin(time / 560 + star.x) * .28;
      context.fillStyle = "#ddf2ff";
      context.beginPath(); context.arc(star.x, star.y, star.r, 0, Math.PI * 2); context.fill();
    });
    context.globalAlpha = 1;
    const planet = context.createRadialGradient(584, 100, 5, 584, 100, 52);
    planet.addColorStop(0, "#f596ff"); planet.addColorStop(.48, "#733be7"); planet.addColorStop(1, "#121747");
    context.fillStyle = planet;
    context.beginPath(); context.arc(584, 100, 35, 0, Math.PI * 2); context.fill();
    context.strokeStyle = `${state.accent}50`;
    context.beginPath(); context.ellipse(584, 100, 76, 25, time / 14000, 0, Math.PI * 2); context.stroke();
  }
  function ship(time) {
    context.save();
    context.translate(360, 190 + Math.sin(time / 700) * 3);
    context.shadowColor = state.accent;
    context.shadowBlur = 22;
    context.fillStyle = "#122148";
    context.strokeStyle = state.accent;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -72); context.lineTo(68, 48); context.lineTo(28, 38); context.lineTo(0, 67); context.lineTo(-28, 38); context.lineTo(-68, 48); context.closePath();
    context.fill(); context.stroke();
    context.fillStyle = state.accent;
    context.beginPath(); context.arc(0, -9, 15, 0, Math.PI * 2); context.fill();
    context.restore();
  }
  function loadoutScreen(time) {
    ship(time);
    label(state.lang === "th" ? "ช่องบรรทุกจำกัด: เลือกเพียง 3 โมดูล" : "LIMITED PAYLOAD: SELECT ONLY 3 MODULES", 360, 282, 12, state.accent);
    bayPoints.forEach((bay, index) => {
      rounded(bay.x, bay.y, 210, 90, 14);
      context.fillStyle = "#091127";
      context.strokeStyle = state.slots[index] ? state.accent : "#435c84";
      context.setLineDash(state.slots[index] ? [] : [6, 5]);
      context.fill(); context.stroke(); context.setLineDash([]);
      if (!state.slots[index]) label(`${words[state.lang].slot} ${index + 1}`, bay.x, bay.y + 4, 10, "#62749b");
    });
    modules.forEach(module => {
      const point = state.drag?.id === module.id ? state.drag : itemPosition(module.id);
      const loaded = state.slots.includes(module.id);
      rounded(point.x, point.y, 210, 84, 14);
      context.shadowColor = state.accent;
      context.shadowBlur = state.drag?.id === module.id ? 26 : loaded ? 15 : 4;
      context.fillStyle = loaded ? "#132749" : "#111936";
      context.strokeStyle = loaded ? state.accent : "#2c4266";
      context.fill(); context.stroke();
      label(module.icon, point.x - 76, point.y + 5, 19, loaded ? state.accent : "#8293bb");
      context.textAlign = "left";
      context.font = "800 10px Inter, system-ui";
      context.fillStyle = "#eff5ff";
      context.fillText(language(module), point.x - 51, point.y - 7);
      context.font = "700 9px Inter, system-ui";
      context.fillStyle = loaded ? state.accent : "#93a3c6";
      context.fillText(language(module.hint), point.x - 51, point.y + 15);
      context.shadowBlur = 0;
    });
  }
  function missionScreen(time) {
    ship(time);
    context.strokeStyle = `${state.accent}50`;
    context.lineWidth = 2;
    context.setLineDash([4, 9]);
    context.beginPath(); context.moveTo(92, 302); context.bezierCurveTo(240, 200, 450, 420, 630, 265); context.stroke();
    context.setLineDash([]);
    for (let index = 0; index < 5; index += 1) {
      const x = 114 + index * 122;
      const y = 305 + Math.sin(index * 1.7) * 53;
      const reached = index < state.turn;
      context.fillStyle = reached ? state.accent : "#263452";
      context.shadowColor = state.accent;
      context.shadowBlur = reached ? 17 : 0;
      context.beginPath(); context.arc(x, y, reached ? 10 : 7, 0, Math.PI * 2); context.fill();
      label(String(index + 1), x, y + 29, 10, reached ? "#fff" : "#64759c");
    }
    context.shadowBlur = 0;
    if (state.mode === "ended") label(language(state.result.title), 360, 497, 22, state.accent);
  }
  function particles() {
    state.particles = state.particles.filter(particle => particle.life-- > 0);
    state.particles.forEach(particle => {
      particle.x += particle.vx; particle.y += particle.vy; particle.vy += .04;
      context.globalAlpha = Math.min(particle.life / 18, 1);
      context.fillStyle = particle.color; context.shadowColor = particle.color; context.shadowBlur = 13;
      context.beginPath(); context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2); context.fill();
    });
    context.globalAlpha = 1; context.shadowBlur = 0;
  }
  function render(time) {
    backdrop(time);
    if (state.mode === "idle" || state.mode === "loadout") loadoutScreen(time);
    else missionScreen(time);
    particles();
    if (state.mode === "ended" && state.particles.length === 0) state.rendering = false;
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
