(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const SVGNS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  };
  const pad = n => String(n).padStart(2, "0");
  const hm = mins => `${Math.floor(mins / 60)}:${pad(mins % 60)}`;

  /* =========================================================
     Clinic schedule (Europe/Budapest)
     ========================================================= */
  const PHONE = { clinic: "+3626350698", clinicTxt: "+36 26 350-698", oncall: "+36309241520", oncallTxt: "+36 30 924-1520" };
  const BOOK = "https://uromiallatorvosirendelo.booked4.us/public/";

  // segments in minutes from midnight
  const DAYS = {
    weekday: [
      ["night", 0, 420], ["oncall", 420, 540], ["open", 540, 720], ["closed", 720, 960],
      ["open", 960, 1080], ["oncall", 1080, 1200], ["night", 1200, 1440]
    ],
    saturday: [["night", 0, 420], ["oncall", 420, 540], ["partner", 540, 720], ["oncall", 720, 1200], ["night", 1200, 1440]],
    sunday: [["night", 0, 420], ["oncall", 420, 1200], ["night", 1200, 1440]]
  };
  const KIND = {
    open:    { color: "#2C6E68", name: "Rendelés Ürömön", how: `Jöjjön be, vagy hívja a <a href="tel:${PHONE.clinic}">${PHONE.clinicTxt}</a> számot.` },
    closed:  { color: "#B9C3BE", name: "Déli szünet", how: `Online időpontot ilyenkor is foglalhat. Sürgős esetben: <a href="tel:${PHONE.oncall}">${PHONE.oncallTxt}</a>.` },
    partner: { color: "#F2B53A", name: "Szombati rendelés Pilisvörösváron", how: `Ligeti Állatorvosi Rendelő, ügyeleti felár nélkül. <a href="https://vorosvariallatorvos.hu/" target="_blank" rel="noopener">A rendelő oldala</a>` },
    oncall:  { color: "#E5533C", name: "Körzeti ügyelet", how: `Behívós rendszer, sürgős esetekre: <a href="tel:${PHONE.oncall}">${PHONE.oncallTxt}</a>.` },
    night:   { color: "#6E7FD6", name: "Éjszakai non-stop Budapesten", how: `Budapesti Állatkórház (Lehel út 43.) vagy Supervet (Nyáry Pál u. 72.).` }
  };
  const dayType = dow => dow === 0 ? "sunday" : dow === 6 ? "saturday" : "weekday";
  const DOW_NAMES = ["vasárnap", "hétfőn", "kedden", "szerdán", "csütörtökön", "pénteken", "szombaton"];

  function budapestNow() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Budapest", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const mins = parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10);
    return { dow, mins };
  }
  function segmentAt(dow, mins) {
    return DAYS[dayType(dow)].find(([, a, b]) => mins >= a && mins < b);
  }
  function nextOpening(dow, mins) {
    for (let d = 0; d < 8; d++) {
      const day = (dow + d) % 7;
      for (const [k, a] of DAYS[dayType(day)]) {
        if (k !== "open") continue;
        if (d === 0 && a <= mins) continue;
        const when = d === 0 ? "ma" : d === 1 ? "holnap" : DOW_NAMES[day];
        return `${when} ${hm(a)}-kor`;
      }
    }
    return "";
  }

  /* =========================================================
     Live status + ECG monitor
     ========================================================= */
  const monitor = $(".monitor");
  const pill = $("[data-status-pill]");
  const BPM = { open: 96, partner: 90, oncall: 128, closed: 68, night: 56 };
  let state = "open";

  function renderStatus() {
    const { dow, mins } = budapestNow();
    const [kind, , end] = segmentAt(dow, mins);
    const next = nextOpening(dow, mins);
    $("[data-clock]").textContent = hm(mins).padStart(5, "0");
    $("[data-dial-now]") && ($("[data-dial-now]").textContent = hm(mins).padStart(5, "0"));
    if (!$(".dial.has-hi")) renderDial();
    if (kind === state && monitor.dataset.state !== "loading") return;
    state = kind;
    monitor.dataset.state = kind;
    pill.dataset.state = kind;

    const T = $("[data-status-title]"), D = $("[data-status-detail]"), A = $("[data-status-actions]"), S = $("[data-status-short]");
    const endTxt = hm(end % 1440);
    const book = `<a class="btn btn--ghost" href="${BOOK}" target="_blank" rel="noopener">Időpontot foglalok</a>`;
    if (kind === "open") {
      T.textContent = "Nyitva vagyunk.";
      D.textContent = `A rendelés ${endTxt}-ig tart. Műtétre telefonon kérjen időpontot, oltásra, chipezésre online is.`;
      A.innerHTML = `<a class="btn btn--solid" href="tel:${PHONE.clinic}">Hívom: ${PHONE.clinicTxt}</a>${book}`;
      S.textContent = `Nyitva ${endTxt}-ig`;
    } else if (kind === "closed") {
      T.textContent = "Déli szünet.";
      D.textContent = `Délután ${hm(960)}-kor nyitunk újra. Addig is foglalhat időpontot online.`;
      A.innerHTML = `${book}<a class="btn btn--ghost" href="tel:${PHONE.oncall}">Sürgős eset: ${PHONE.oncallTxt}</a>`;
      S.textContent = `Nyitás ${hm(960)}-kor`;
    } else if (kind === "partner") {
      T.textContent = "Szombat délelőtt: Pilisvörösváron várjuk.";
      D.textContent = `A Ligeti Állatorvosi Rendelő 12:00-ig ügyeleti felár nélkül fogadja az ürömi pácienseket. Üröm ${next} nyit.`;
      A.innerHTML = `<a class="btn btn--solid" href="https://vorosvariallatorvos.hu/" target="_blank" rel="noopener">Pilisvörösvári rendelő</a><a class="btn btn--ghost" href="tel:${PHONE.oncall}">Ügyelet: ${PHONE.oncallTxt}</a>`;
      S.textContent = "Szombat: Pilisvörösvár";
    } else if (kind === "oncall") {
      T.textContent = "Most ügyelet van.";
      const fee = (dow === 0 || dow === 6) ? " Hétvégén nappal 25 000 Ft, ünnepnapon 35 000 Ft a felár." : "";
      D.textContent = `${endTxt}-ig behívós ügyelet működik, csak sürgős esetekre.${fee} A rendelő ${next} nyit.`;
      A.innerHTML = `<a class="btn btn--signal" href="tel:${PHONE.oncall}">Ügyelet hívása: ${PHONE.oncallTxt}</a>${book}`;
      S.textContent = "Ügyelet: hívjon";
    } else {
      T.textContent = "Éjszaka: budapesti non-stop klinikák.";
      D.textContent = `20 és 7 óra között a Budapesti Állatkórház (Lehel út 43.) és a Supervet (Nyáry Pál u. 72.) fogad. Mi ${next} nyitunk.`;
      A.innerHTML = `<a class="btn btn--solid" href="https://www.google.com/maps/search/?api=1&query=Budapesti+%C3%81llatk%C3%B3rh%C3%A1z+Lehel+%C3%BAt+43" target="_blank" rel="noopener">Budapesti Állatkórház térképen</a><a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&query=Supervet+Ny%C3%A1ry+P%C3%A1l+utca+72+Budapest" target="_blank" rel="noopener">Supervet térképen</a>`;
      S.textContent = "Éjszaka: non-stop BP";
    }
    ecg && ecg.setBpm(BPM[kind]);
  }

  // ECG canvas
  const ecg = (() => {
    const cv = $("[data-ecg]");
    if (!cv) return null;
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, x = 0, lastT = 0, phase = 0, bpm = 80, prevY = null, running = false, beatFired = false;
    const speed = 150; // css px per second
    const g = (p, mu, s, a) => a * Math.exp(-((p - mu) ** 2) / (2 * s * s));
    const wave = p => g(p, .1, .025, .12) + g(p, .2, .008, -.12) + g(p, .225, .01, 1) + g(p, .25, .01, -.28) + g(p, .45, .045, .3);
    const color = () => getComputedStyle(monitor).getPropertyValue("--trace").trim() || "#47D18C";
    const bpmEl = $("[data-bpm]");
    const heart = $("[data-heart]");

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      x = 0; prevY = null;
      if (reduced) drawStatic();
    }
    const yOf = v => H * .66 - v * H * .26;

    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = color(); ctx.lineWidth = 2; ctx.globalAlpha = .8;
      ctx.beginPath();
      const period = speed * 60 / bpm;
      for (let i = 0; i <= W; i += 1) {
        const v = wave((i % period) / period);
        i ? ctx.lineTo(i, yOf(v)) : ctx.moveTo(i, yOf(v));
      }
      ctx.stroke(); ctx.globalAlpha = 1;
      bpmEl.textContent = bpm;
    }

    function frame(t) {
      if (!running) return;
      const dt = Math.min((t - (lastT || t)) / 1000, .05);
      lastT = t;
      const dx = speed * dt;
      const steps = Math.max(1, Math.ceil(dx));
      const col = color();
      ctx.lineWidth = 2.2; ctx.lineJoin = "round"; ctx.strokeStyle = col;
      ctx.shadowColor = col; ctx.shadowBlur = 8;
      for (let i = 0; i < steps; i++) {
        const nx = x + dx / steps;
        phase += (dx / steps) / (speed * 60 / bpm);
        if (phase >= 1) { phase -= 1; beatFired = false; }
        if (!beatFired && phase > .225) {
          beatFired = true;
          bpmEl.textContent = bpm + Math.round((Math.random() - .5) * 4);
          if (heart) { heart.classList.remove("is-beat"); void heart.getBBox(); heart.classList.add("is-beat"); }
        }
        const y = yOf(wave(phase));
        if (prevY !== null && nx > x) { ctx.beginPath(); ctx.moveTo(x, prevY); ctx.lineTo(nx, y); ctx.stroke(); }
        prevY = y; x = nx;
        if (x > W) { x = 0; prevY = null; }
      }
      ctx.shadowBlur = 0;
      // erase gap ahead of the pen
      ctx.clearRect(x + 1, 0, 28, H);
      // fade the old trace a touch
      requestAnimationFrame(frame);
    }
    function start() { if (running || reduced) return; running = true; lastT = 0; requestAnimationFrame(frame); }
    function stop() { running = false; }

    window.addEventListener("resize", () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });
    size();
    if (!reduced) {
      // run while the monitor or the x-ray is on screen (the heart beats with it)
      const vis = new Set();
      const io = new IntersectionObserver(es => {
        es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target));
        vis.size ? start() : stop();
      });
      io.observe(monitor); $("[data-xray]") && io.observe($("[data-xray]"));
    }
    return { setBpm(b) { bpm = b; bpmEl.textContent = b; if (reduced) drawStatic(); } };
  })();

  /* =========================================================
     X-ray hero
     ========================================================= */
  (() => {
    const stage = $(".xray__stage");
    if (!stage) return;
    const spineG = $("[data-spine]"), ribsG = $("[data-ribs]");
    // spine path: skull base -> withers -> back -> tail tip
    const spinePath = svgEl("path", { d: "M462 130 Q432 150 404 156 Q300 146 186 170 Q120 168 90 98" });
    const tmpSvg = $(".xray__film");
    tmpSvg.appendChild(spinePath);
    spinePath.style.visibility = "hidden";
    const L = spinePath.getTotalLength();
    const tailStart = (() => { // find length where tail begins (x<186)
      for (let l = 0; l < L; l += 2) if (spinePath.getPointAtLength(l).x < 186) return l;
      return L * .7;
    })();
    for (let l = 4; l < L - 2; ) {
      const p = spinePath.getPointAtLength(l), q = spinePath.getPointAtLength(Math.min(L, l + 1));
      const ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      const inTail = l > tailStart;
      const k = inTail ? 1 - (l - tailStart) / (L - tailStart) * .6 : 1;
      const w = (inTail ? 9 : 11) * k, h = (inTail ? 8 : 11) * k;
      spineG.appendChild(svgEl("rect", { x: p.x - w / 2, y: p.y - h / 2, width: w, height: h, rx: 2.5, transform: `rotate(${ang.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})` }));
      l += w + 3.2;
    }
    // ribs: hang from the thoracic spine, longest at the chest
    for (let i = 0; i < 11; i++) {
      const sx = 398 - i * 13;
      let p = spinePath.getPointAtLength(0);
      for (let l = 0; l < L; l += 1) { const pp = spinePath.getPointAtLength(l); if (pp.x <= sx) { p = pp; break; } }
      const depth = 92 - i * 4.2;
      const back = 18 + i * 1.5;
      ribsG.appendChild(svgEl("path", { d: `M${p.x} ${p.y + 4} C${p.x + 14} ${p.y + depth * .45} ${p.x + 4} ${p.y + depth * .9} ${p.x - back} ${p.y + depth}` }));
    }
    spinePath.remove();

    const lens = $("[data-lens]"), readout = $("[data-readout]"), chip = $("[data-chip]");
    const SPOTS = [
      { x: 414, y: 149, r: 34, html: "<b>Mikrochip</b> leolvasva. Chipezést és állatútlevelet is intézünk.", chip: true },
      { x: 424, y: 228, r: 34, html: "<b>Mellkas:</b> a szív és a tüdő röntgenen, a hasi szervek ultrahangon látszanak." },
      { x: 540, y: 125, r: 46, html: "<b>Fogak és koponya:</b> fogkő-eltávolítás, fogászati ellátás." },
      { x: 208, y: 200, r: 40, html: "<b>Csípő és combcsont:</b> csontsebészet, ízületi röntgen." },
      { x: 300, y: 160, r: 60, html: "<b>Gerinc:</b> röntgenfelvétel helyben, azonnal kiértékelve." },
      { x: 200, y: 360, r: 34, html: "<b>Mancsok:</b> karomvágás a rendelőben, fürdetés a kozmetikában." },
      { x: 420, y: 360, r: 34, html: "<b>Mancsok:</b> karomvágás a rendelőben, fürdetés a kozmetikában." }
    ];
    let cur = null;
    function place(px, py) { // px,py in 0..1
      const rect = stage.getBoundingClientRect();
      const r = Math.max(56, rect.width * .16);
      stage.style.setProperty("--x", (px * 100).toFixed(2) + "%");
      stage.style.setProperty("--y", (py * 100).toFixed(2) + "%");
      stage.style.setProperty("--r", r.toFixed(0) + "px");
      // hit test in viewBox units
      const vx = px * 640, vy = py * 420, vr = r / rect.width * 640;
      const hit = SPOTS.find(s => Math.hypot(s.x - vx, s.y - vy) < s.r + vr * .35);
      if (hit !== cur) {
        cur = hit;
        if (hit) { readout.innerHTML = hit.html; readout.classList.add("is-on"); } else readout.classList.remove("is-on");
        chip.classList.toggle("is-found", !!(hit && hit.chip));
      }
    }
    let user = false, idleTimer = null, raf = null, t0 = performance.now();
    function idle(t) {
      if (user) return;
      const s = (t - t0) / 1000;
      const px = .52 + Math.sin(s * .45) * .26;
      const py = .5 + Math.sin(s * .9 + 1) * .16;
      place(px, py);
      raf = requestAnimationFrame(idle);
    }
    function fromEvent(e) {
      const r = stage.getBoundingClientRect();
      return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
    }
    stage.addEventListener("pointermove", e => {
      user = true; cancelAnimationFrame(raf); clearTimeout(idleTimer);
      place(...fromEvent(e));
    });
    stage.addEventListener("pointerdown", e => { user = true; cancelAnimationFrame(raf); clearTimeout(idleTimer); place(...fromEvent(e)); });
    stage.addEventListener("pointerleave", () => {
      if (reduced) return;
      idleTimer = setTimeout(() => { user = false; t0 = performance.now() - 2000; raf = requestAnimationFrame(idle); }, 2500);
    });
    if (reduced) place(.645, .355); else raf = requestAnimationFrame(idle);
    window.addEventListener("resize", () => { if (reduced) place(.645, .355); });
  })();

  /* =========================================================
     24h dial
     ========================================================= */
  let dialType = dayType(budapestNow().dow);
  function arcPath(r, a0, a1) {
    const p = a => [r * Math.sin(a), -r * Math.cos(a)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
  function renderDial() {
    const svg = $("[data-dial]"), legend = $("[data-legend]");
    if (!svg) return;
    const { dow, mins } = budapestNow();
    const isToday = dayType(dow) === dialType;
    svg.innerHTML = "";
    svg.appendChild(svgEl("circle", { r: 120, fill: "none", stroke: "rgba(23,38,43,.07)", "stroke-width": 26 }));
    const segs = DAYS[dialType];
    const gap = .012;
    segs.forEach(([k, a, b], i) => {
      const a0 = a / 1440 * Math.PI * 2 + gap, a1 = b / 1440 * Math.PI * 2 - gap;
      const path = svgEl("path", { d: arcPath(120, a0, a1), fill: "none", stroke: KIND[k].color, "stroke-width": 26, class: "dial-seg", "data-kind": k });
      const title = svgEl("title"); title.textContent = `${KIND[k].name}: ${hm(a)}–${hm(b)}`;
      path.appendChild(title);
      svg.appendChild(path);
    });
    for (let h = 0; h < 24; h++) {
      const a = h / 24 * Math.PI * 2;
      const major = h % 3 === 0;
      const r0 = 138, r1 = major ? 146 : 142;
      svg.appendChild(svgEl("line", { x1: r0 * Math.sin(a), y1: -r0 * Math.cos(a), x2: r1 * Math.sin(a), y2: -r1 * Math.cos(a), stroke: "rgba(23,38,43,.35)", "stroke-width": major ? 1.5 : 1 }));
      if (major) {
        const t = svgEl("text", { x: 156 * Math.sin(a), y: -156 * Math.cos(a) + 3.5, "text-anchor": "middle", class: "dial-hour" });
        t.textContent = h; svg.appendChild(t);
      }
    }
    if (isToday) {
      const a = mins / 1440 * Math.PI * 2;
      svg.appendChild(svgEl("line", { x1: 70 * Math.sin(a), y1: -70 * Math.cos(a), x2: 136 * Math.sin(a), y2: -136 * Math.cos(a), class: "dial-hand" }));
      svg.appendChild(svgEl("circle", { cx: 136 * Math.sin(a), cy: -136 * Math.cos(a), r: 5, fill: "#17262B" }));
    }
    $(".dial__center").style.opacity = isToday ? 1 : .25;

    // legend: one row per kind, with all its time ranges
    const order = [];
    segs.forEach(([k]) => { if (!order.includes(k)) order.push(k); });
    const nowKind = isToday ? segmentAt(dow, mins)[0] : null;
    legend.innerHTML = order.map(k => {
      const ranges = segs.filter(s => s[0] === k).map(([, a, b]) => `${hm(a)}–${hm(b === 1440 ? 0 : b)}`).join(", ");
      return `<li data-kind="${k}" class="${k === nowKind ? "is-now" : ""}"><span class="sw" style="background:${KIND[k].color}"></span><strong>${KIND[k].name}</strong><span class="when">${ranges}</span><span class="how">${KIND[k].how}</span></li>`;
    }).join("");
  }
  (() => {
    const dial = $(".dial"), svg = $("[data-dial]"), legend = $("[data-legend]");
    if (!svg) return;
    const hi = k => {
      dial.classList.toggle("has-hi", !!k);
      $$(".dial-seg", svg).forEach(p => p.classList.toggle("is-hi", p.dataset.kind === k));
      $$("li", legend).forEach(li => li.classList.toggle("is-hi", li.dataset.kind === k));
    };
    svg.addEventListener("pointerover", e => { const k = e.target.dataset && e.target.dataset.kind; if (k) hi(k); });
    svg.addEventListener("pointerout", () => hi(null));
    legend.addEventListener("pointerover", e => { const li = e.target.closest("li"); if (li) hi(li.dataset.kind); });
    legend.addEventListener("pointerleave", () => hi(null));
    const tabs = $$("[data-daytype]");
    const select = btn => {
      tabs.forEach(b => b.setAttribute("aria-selected", b === btn ? "true" : "false"));
      tabs.forEach(b => b.tabIndex = b === btn ? 0 : -1);
      dialType = btn.dataset.daytype; renderDial();
    };
    tabs.forEach((b, i) => {
      b.addEventListener("click", () => select(b));
      b.addEventListener("keydown", e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        n.focus(); select(n);
      });
    });
    select(tabs.find(b => b.dataset.daytype === dialType));
  })();

  /* =========================================================
     Services with species filter
     ========================================================= */
  const SP = { kutya: "kutya", macska: "macska", nyul: "nyúl", goreny: "görény", malac: "tengerimalac", baromfi: "baromfi" };
  const MAMMALS = ["kutya", "macska", "nyul", "goreny", "malac"];
  const SERVICES = [
    { id: "ultrahang", name: "Ultrahangos vizsgálat", sp: MAMMALS, scan: true,
      txt: "Hasi szervek, húgyhólyag, vemhesség vizsgálata fájdalommentesen, a rendelőben. A vizsgálatot Dr. Minya László végzi.",
      link: ["https://uromiallatorvos.hu/ultrahangos-vizsgalat/", "Az ultrahangról bővebben"] },
    { id: "rontgen", name: "Röntgen", sp: [...MAMMALS, "baromfi"],
      txt: "Törések, ízületi elváltozások, mellkasi és hasi folyamatok, lenyelt idegen test. A felvétel helyben készül, az eredményt azonnal megbeszéljük.",
      link: ["https://uromiallatorvos.hu/rontgenvizsgalat-urom/", "A röntgenről bővebben"] },
    { id: "sebeszet", name: "Sebészet és sürgős baleseti ellátás", sp: [...MAMMALS, "baromfi"],
      txt: "Lágyrész- és csontsebészet, baleseti sérülések ellátása. Tervezett műtétre telefonon, rendelési időben kérhet időpontot." },
    { id: "szem", name: "Szem- és szemhéjműtétek", sp: ["kutya", "macska", "nyul"],
      txt: "Szemhéjrendellenességek műtéti korrekciója és a szem sérüléseinek ellátása." },
    { id: "szaporodas", name: "Ivartalanítás, császármetszés", sp: MAMMALS,
      txt: "Tervezett ivartalanítás és szülészeti beavatkozások, sürgős esetben császármetszés is." },
    { id: "bor", name: "Bőrgyógyászat, allergiavizsgálat", sp: MAMMALS,
      txt: "Viszketés, szőrhullás, ismétlődő fülgyulladás mögött gyakran allergia áll. A bőrgyógyászat Dr. Szeleczky Regina fő területe." },
    { id: "ful", name: "Fülkezelés", sp: ["kutya", "macska", "nyul"],
      txt: "Fültisztítás, fülgyulladás kivizsgálása és kezelése." },
    { id: "fog", name: "Fogászat", sp: ["kutya", "macska", "nyul", "malac"],
      txt: "Fogkő-eltávolítás, foghúzás és a szájüreg rendszeres ellenőrzése.",
      link: ["https://uromiallatorvos.hu/fogaszati-ellatas/", "A fogászati ellátásról bővebben"] },
    { id: "oltas", name: "Védőoltások", sp: ["kutya", "macska", "nyul", "goreny"],
      txt: "Kutyák, macskák, nyulak és görények oltása. Időpontot online is foglalhat, hétvégére is." },
    { id: "chip", name: "Mikrochip és állatútlevél", sp: ["kutya", "macska", "goreny"],
      txt: "Chip beültetése, leolvasása és EU-s állatútlevél kiállítása. Online is foglalható." },
    { id: "kozm", name: "Karomvágás, végbélmirigy-kiürítés", sp: ["kutya", "macska", "nyul", "goreny", "malac"],
      txt: "Gyors, rutin beavatkozások, előre foglalt időpontban várakozás nélkül." },
    { id: "tap", name: "Prémium tápok", sp: ["kutya", "macska"],
      txt: "A rendelőben vásárolhat, és segítünk kiválasztani az állat korához, egészségi állapotához illőt.",
      link: ["https://uromiallatorvos.hu/premium-tapok-2/", "A tápokról bővebben"] },
    { id: "kozmetika", name: "Kutyakozmetika", sp: ["kutya"],
      txt: "Fürdetés, nyírás, trimmelés Ásványi Tímeánál.", link: ["#tobb", "Bejelentkezés a kozmetikába"] },
    { id: "fizio", name: "Kutya-fizioterápia", sp: ["kutya"],
      txt: "Műtét utáni rehabilitáció és ízületi panaszok kezelése.", link: ["https://uromiallatorvos.hu/kutya-fizioterapia/", "A fizioterápiáról bővebben"] }
  ];
  const list = $("[data-services]");
  list.innerHTML = SERVICES.map(s => {
    const spTxt = s.sp.length === 1 ? `csak ${SP[s.sp[0]]}` : "";
    const ext = s.link && s.link[0].startsWith("http") ? ' target="_blank" rel="noopener"' : "";
    return `<li class="svc__item" data-id="${s.id}" data-sp="${s.sp.join(" ")}">
      <button class="svc__btn" aria-expanded="false" aria-controls="svc-${s.id}" id="svc-b-${s.id}">
        <span class="svc__name">${s.name}</span>${spTxt ? `<span class="svc__sp">${spTxt}</span>` : ""}<span class="svc__plus" aria-hidden="true"></span>
      </button>
      <div class="svc__panel" id="svc-${s.id}" role="region" aria-labelledby="svc-b-${s.id}"><div>
        ${s.scan ? '<canvas class="svc__scan" aria-hidden="true"></canvas>' : ""}
        <p>${s.txt}${s.link ? ` <a href="${s.link[0]}"${ext}>${s.link[1]}</a>` : ""}</p>
      </div></div>
    </li>`;
  }).join("");

  function toggleService(btn, force) {
    const open = force !== undefined ? force : btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", open);
    const cv = btn.parentElement.querySelector(".svc__scan");
    if (cv) open ? scan.start(cv) : scan.stop();
  }
  list.addEventListener("click", e => { const b = e.target.closest(".svc__btn"); if (b) toggleService(b); });

  $$("[data-species] button").forEach(btn => btn.addEventListener("click", () => {
    $$("[data-species] button").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
    const sp = btn.dataset.sp;
    $$(".svc__item", list).forEach(li => { li.hidden = sp !== "all" && !li.dataset.sp.split(" ").includes(sp); });
  }));

  $$("[data-open-service]").forEach(a => a.addEventListener("click", () => {
    const li = $(`.svc__item[data-id="${a.dataset.openService}"]`);
    if (li) { li.hidden = false; toggleService($(".svc__btn", li), true); }
  }));

  // little ultrasound cone, only runs while its panel is open
  const scan = (() => {
    let raf = null, cv = null, ctx = null, t0 = 0;
    function draw(t) {
      const W = cv.width, H = cv.height, s = (t - t0) / 1000;
      const img = ctx.createImageData(W, H), d = img.data;
      const ox = W / 2, oy = -H * .12, rMin = H * .18, rMax = H * 1.02, span = .62;
      const bx = W / 2 + Math.sin(s * .8) * W * .08, by = H * .58 + Math.sin(s * 1.3) * H * .03;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const dx = x - ox, dy = y - oy, r = Math.hypot(dx, dy), a = Math.atan2(dx, dy);
        let v = 0;
        if (r > rMin && r < rMax && Math.abs(a) < span) {
          v = 40 + Math.random() * 120 * (1 - r / rMax * .55);
          const e = ((x - bx) / (W * .17)) ** 2 + ((y - by) / (H * .16)) ** 2; // fluid-filled organ: dark
          if (e < 1) v *= .12; else if (e < 1.25) v = Math.min(255, v * 1.9); // bright wall
          if (Math.abs(a) > span - .03 || r > rMax - 3) v *= .4;
        }
        const i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      if (!reduced) raf = requestAnimationFrame(draw);
    }
    return {
      start(c) { cv = c; cv.width = 192; cv.height = 120; ctx = cv.getContext("2d"); t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); },
      stop() { cancelAnimationFrame(raf); }
    };
  })();

  /* =========================================================
     Team as medical-chart folder tabs
     ========================================================= */
  const TEAM = [
    { mono: "ML", name: "Dr. Minya László", role: "Állatorvos", rows: [["Szakterület", "Ultrahang-diagnosztika, csontsebészet"], ["Ügyelet", "A körzeti ügyeletben is részt vesz"]] },
    { mono: "SzR", name: "Dr. Szeleczky Regina", role: "Kisállat-szakállatorvos", rows: [["Nálunk", "2005 óta"], ["Szakállatorvos", "2018 óta"], ["Fő terület", "Bőrgyógyászat, allergia"]] },
    { mono: "BB", name: "Dr. Bartal Balázs", role: "Állatorvos", rows: [["Rendel", "Ürömön és Pilisvörösváron"]] },
    { mono: "BK", name: "Baár Katalin", role: "Állatorvosi asszisztens", rows: [["Nálunk", "2018 óta"]] },
    { mono: "ÁT", name: "Ásványi Tímea", role: "Kutyakozmetikus", rows: [["Bejelentkezés", `8–18 óra között: <a href="tel:+36302318746">+36 30 231-8746</a>`]] }
  ];
  (() => {
    const tabs = $("[data-team-tabs]"), sheet = $("[data-team-sheet]");
    tabs.innerHTML = TEAM.map((p, i) => `<button class="chart__tab" role="tab" id="tm-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${p.name.replace("Dr. ", "dr. ")}</button>`).join("");
    const btns = $$(".chart__tab", tabs);
    function show(i) {
      const p = TEAM[i];
      btns.forEach((b, j) => { b.setAttribute("aria-selected", i === j); b.tabIndex = i === j ? 0 : -1; });
      sheet.setAttribute("aria-labelledby", `tm-${i}`);
      sheet.innerHTML = `<div class="stamp" aria-hidden="true">${p.mono}</div>
        <div class="record"><h3 class="appear">${p.name}</h3>
        <dl><dt>Beosztás</dt><dd class="appear" style="animation-delay:.1s">${p.role}</dd>
        ${p.rows.map(([k, v], j) => `<dt>${k}</dt><dd class="appear" style="animation-delay:${.2 + j * .1}s">${v}</dd>`).join("")}</dl></div>`;
    }
    btns.forEach((b, i) => {
      b.addEventListener("click", () => show(i));
      b.addEventListener("keydown", e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = (i + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length;
        btns[n].focus(); show(n);
      });
    });
    show(0);
  })();

  renderStatus();
  setInterval(renderStatus, 20000);
})();
