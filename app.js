(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const pad = n => String(n).padStart(2, "0");
  const hm = m => `${Math.floor(m / 60)}:${pad(m % 60)}`;
  const hhmm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

  /* ---------- exact anchor offset = sticky header height ---------- */
  const setHH = () => { const t = $(".top"); if (t) document.documentElement.style.setProperty("--hh", t.offsetHeight + "px"); };
  setHH(); addEventListener("resize", setHH);
  if (document.fonts) document.fonts.ready.then(setHH);

  /* in-page links: scroll so the section starts exactly under the header,
     then re-check once scrolling stops (late images can shift the layout) */
  const goTo = (el, smooth) => {
    const y = () => Math.max(0, el.getBoundingClientRect().top + scrollY - $(".top").offsetHeight);
    scrollTo({ top: y(), behavior: smooth && !reduced ? "smooth" : "auto" });
    let last = -1, still = 0;
    const check = () => {
      if (Math.abs(scrollY - last) < 1) still++; else still = 0;
      last = scrollY;
      if (still < 4) return requestAnimationFrame(check);
      const d = el.getBoundingClientRect().top - $(".top").offsetHeight;
      if (Math.abs(d) > 1) scrollTo({ top: y(), behavior: "auto" });
    };
    requestAnimationFrame(check);
  };
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute("data-totop")) return;
    const id = a.getAttribute("href").slice(1);
    const el = id && document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    history.replaceState(null, "", "#" + id);
    goTo(el, true);
  });
  if (location.hash.length > 1) {
    const el = document.getElementById(location.hash.slice(1));
    if (el) addEventListener("load", () => goTo(el, false));
  }

  /* ---------- back to top from the logo ---------- */
  $$("[data-totop]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    history.replaceState(null, "", location.pathname + location.search);
  }));

  /* ---------- bento: entrance + cursor spotlight ---------- */
  $$("[data-tile]").forEach((t, i) => {
    t.style.setProperty("--d", (i * 0.07).toFixed(2) + "s");
    t.addEventListener("pointermove", e => {
      const r = t.getBoundingClientRect();
      t.style.setProperty("--mx", (e.clientX - r.left) + "px");
      t.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
  requestAnimationFrame(() => requestAnimationFrame(() => $$("[data-tile]").forEach(t => t.classList.add("is-in"))));
  $$(".faces img").forEach((im, i) => im.style.setProperty("--i", i));

  /* ---------- schedule (Europe/Budapest) ---------- */
  const PHONE = { clinic: "+3626350698", clinicTxt: "+36 26 350-698", oncall: "+36309241520", oncallTxt: "+36 30 924-1520" };
  const BOOK = "https://uromiallatorvosirendelo.booked4.us/public/";
  const DAYS = {
    weekday: [["night", 0, 420], ["oncall", 420, 540], ["open", 540, 720], ["closed", 720, 960], ["open", 960, 1080], ["oncall", 1080, 1200], ["night", 1200, 1440]],
    saturday: [["night", 0, 420], ["oncall", 420, 540], ["partner", 540, 720], ["oncall", 720, 1200], ["night", 1200, 1440]],
    sunday: [["night", 0, 420], ["oncall", 420, 1200], ["night", 1200, 1440]]
  };
  const KIND = {
    open:    { color: "#1F5FD1", name: "Rendelés Ürömön", how: `Jöjjön be, vagy hívja a <a href="tel:${PHONE.clinic}">${PHONE.clinicTxt}</a> számot.` },
    closed:  { color: "#C3D0E0", name: "Déli szünet", how: `Online időpontot ilyenkor is foglalhat.` },
    partner: { color: "#FFC547", name: "Pilisvörösvár, felár nélkül", how: `Ligeti Állatorvosi Rendelő. <a href="https://vorosvariallatorvos.hu/" target="_blank" rel="noopener">A rendelő oldala</a>` },
    oncall:  { color: "#FF5A45", name: "Körzeti ügyelet", how: `Behívós, sürgős esetekre: <a href="tel:${PHONE.oncall}">${PHONE.oncallTxt}</a>` },
    night:   { color: "#0B1D3A", name: "Budapesti non-stop klinikák", how: `Budapesti Állatkórház (Lehel út 43.) vagy Supervet (Nyáry Pál u. 72.).` }
  };
  const dayType = d => d === 0 ? "sunday" : d === 6 ? "saturday" : "weekday";
  const DOW_ON = ["vasárnap", "hétfőn", "kedden", "szerdán", "csütörtökön", "pénteken", "szombaton"];

  function now() {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Budapest", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const g = t => p.find(x => x.type === t).value;
    return { dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")), mins: +g("hour") * 60 + +g("minute") };
  }
  const segAt = (dow, mins) => DAYS[dayType(dow)].find(([, a, b]) => mins >= a && mins < b);
  function nextOpen(dow, mins) {
    for (let d = 0; d < 8; d++) {
      const day = (dow + d) % 7;
      for (const [k, a] of DAYS[dayType(day)]) {
        if (k !== "open" || (d === 0 && a <= mins)) continue;
        return `${d === 0 ? "ma" : d === 1 ? "holnap" : DOW_ON[day]} ${hm(a)}-kor`;
      }
    }
    return "";
  }

  /* ---------- status tile + ECG ---------- */
  const tile = $(".t-status"), pill = $("[data-pill]");
  const BPM = { open: 96, partner: 90, oncall: 128, closed: 70, night: 58 };
  let state = null;

  function renderStatus() {
    const { dow, mins } = now();
    const [kind, , end] = segAt(dow, mins);
    $("[data-clock]").textContent = hhmm(mins);
    if (!$(".dial.has-hi")) renderDial();
    renderToday();
    if (kind === state) return;
    state = kind; tile.dataset.state = kind; pill.dataset.state = kind;
    const dc = $("[data-dock-call]"), dt = $("[data-dock-call-txt]");
    if (dc) {
      const urgent = kind === "oncall" || kind === "partner";
      dc.href = "tel:" + (urgent ? PHONE.oncall : PHONE.clinic);
      dc.classList.toggle("is-urgent", kind === "oncall");
      dt.textContent = kind === "oncall" ? "Ügyelet" : "Hívás";
    }
    const next = nextOpen(dow, mins), endT = hm(end % 1440);
    const T = $("[data-status-title]"), D = $("[data-status-detail]"), A = $("[data-status-actions]"), S = $("[data-status-short]");
    const book = `<a class="btn btn--ghost btn--sm" href="${BOOK}" target="_blank" rel="noopener">Foglalás</a>`;
    if (kind === "open") {
      T.textContent = "Nyitva vagyunk"; D.textContent = `A rendelés ${endT}-ig tart.`;
      A.innerHTML = `<a class="btn btn--white btn--sm" href="tel:${PHONE.clinic}">Hívom a rendelőt</a>${book}`;
      S.textContent = `Nyitva ${endT}-ig`;
    } else if (kind === "closed") {
      T.textContent = "Déli szünet"; D.textContent = "Délután 16:00-kor nyitunk újra. Addig online foglalhat.";
      A.innerHTML = `<a class="btn btn--white btn--sm" href="${BOOK}" target="_blank" rel="noopener">Időpontot foglalok</a>`;
      S.textContent = "Nyitás 16:00-kor";
    } else if (kind === "partner") {
      T.textContent = "Szombat: Pilisvörösváron"; D.textContent = `12:00-ig felár nélkül fogadnak a Ligeti rendelőben. Üröm ${next} nyit.`;
      A.innerHTML = `<a class="btn btn--white btn--sm" href="https://vorosvariallatorvos.hu/" target="_blank" rel="noopener">Ligeti rendelő</a><a class="btn btn--ghost btn--sm" href="tel:${PHONE.oncall}">Ügyelet</a>`;
      S.textContent = "Szombat: Pilisvörösvár";
    } else if (kind === "oncall") {
      const fee = (dow === 0 || dow === 6) ? " Hétvégi felár: 25 000 Ft." : "";
      T.textContent = "Most ügyelet van"; D.textContent = `${endT}-ig, csak sürgős esetekre.${fee} A rendelő ${next} nyit.`;
      A.innerHTML = `<a class="btn btn--coral btn--sm" href="tel:${PHONE.oncall}">Ügyelet: ${PHONE.oncallTxt}</a>`;
      S.textContent = "Ügyelet: hívjon";
    } else {
      T.textContent = "Éjszaka: Budapest"; D.textContent = `A Budapesti Állatkórház és a Supervet fogad. Mi ${next} nyitunk.`;
      A.innerHTML = `<a class="btn btn--white btn--sm" href="https://www.google.com/maps/search/?api=1&query=Budapesti+%C3%81llatk%C3%B3rh%C3%A1z+Lehel+%C3%BAt+43" target="_blank" rel="noopener">Állatkórház</a><a class="btn btn--ghost btn--sm" href="https://www.google.com/maps/search/?api=1&query=Supervet+Ny%C3%A1ry+P%C3%A1l+utca+72+Budapest" target="_blank" rel="noopener">Supervet</a>`;
      S.textContent = "Éjjel: non-stop BP";
    }
    ecg && ecg.setBpm(BPM[kind]);
  }

  const ecg = (() => {
    const cv = $("[data-ecg]"); if (!cv) return null;
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, x = 0, last = 0, ph = 0, bpm = 80, py = null, run = false, fired = false;
    const speed = 110;
    const g = (p, m, s, a) => a * Math.exp(-((p - m) ** 2) / (2 * s * s));
    const wave = p => g(p, .1, .025, .12) + g(p, .2, .008, -.12) + g(p, .225, .01, 1) + g(p, .25, .01, -.28) + g(p, .45, .045, .3);
    const col = () => getComputedStyle(tile).getPropertyValue("--trace").trim() || "#3CD48F";
    const yOf = v => H * .34 - v * H * .16;
    const bpmEl = $("[data-bpm]");
    function size() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H); x = 0; py = null;
      if (reduced) still();
    }
    function still() {
      ctx.clearRect(0, 0, W, H); ctx.strokeStyle = col(); ctx.globalAlpha = .5; ctx.lineWidth = 2; ctx.beginPath();
      const per = speed * 60 / bpm;
      for (let i = 0; i <= W; i++) { const y = yOf(wave((i % per) / per)); i ? ctx.lineTo(i, y) : ctx.moveTo(i, y); }
      ctx.stroke(); ctx.globalAlpha = 1; bpmEl.textContent = bpm;
    }
    function frame(t) {
      if (!run) return;
      const dt = Math.min((t - (last || t)) / 1000, .05); last = t;
      const dx = speed * dt, steps = Math.max(1, Math.ceil(dx)), c = col();
      ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.strokeStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.globalAlpha = .7;
      for (let i = 0; i < steps; i++) {
        const nx = x + dx / steps;
        ph += (dx / steps) / (speed * 60 / bpm);
        if (ph >= 1) { ph -= 1; fired = false; }
        if (!fired && ph > .225) { fired = true; bpmEl.textContent = bpm + Math.round((Math.random() - .5) * 4); }
        const y = yOf(wave(ph));
        if (py !== null) { ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(nx, y); ctx.stroke(); }
        py = y; x = nx; if (x > W) { x = 0; py = null; }
      }
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      ctx.clearRect(x + 1, 0, 26, H);
      requestAnimationFrame(frame);
    }
    addEventListener("resize", () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });
    size();
    if (!reduced) new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !run) { run = true; last = 0; requestAnimationFrame(frame); }
      else if (!e.isIntersecting) run = false;
    })).observe(tile);
    return { setBpm(b) { bpm = b; bpmEl.textContent = b; if (reduced) still(); } };
  })();

  /* ---------- team ---------- */
  const DOW_SHORT = ["H", "K", "Sze", "Cs", "P"];
  const TEAM = [
    { id: "minya", name: "Dr. Minya László", role: "Állatorvos", img: "img/minya.jpg", tags: ["Ultrahang", "Csontsebészet", "Ügyelet"],
      week: { 1: ["de"], 3: ["du"], 5: ["de", "du"] },
      quote: "Egy gyógyult állat öröme a környezetében lévő embereket is boldoggá teszi." },
    { id: "szeleczky", name: "Dr. Szeleczky Regina", role: "Kisállatgyógyász szakállatorvos, 2005 óta a rendelőben", img: "img/szeleczky.jpg", tags: ["Bőrgyógyászat", "Fogászat"],
      week: { 1: ["du"], 2: ["de", "du"], 3: ["de"], 4: ["de"] },
      quote: "Oldott, szeretetteljes légkörben a diagnózis szempontjából fontos apró részletek is felszínre bukkanhatnak." },
    { id: "bartal", name: "Dr. Bartal Balázs", role: "Állatorvos, Ürömön és Pilisvörösváron", img: "img/bartal.jpg", tags: ["Lágysebészet", "Altatás", "Ultrahang", "Dietetika"],
      note: "Ürömön és a pilisvörösvári Ligeti rendelőben is rendel.",
      quote: "Szívügyem az állatjólét és a kiskedvencek egészsége." },
    { id: "baar", name: "Baár Katalin", role: "Állatorvosi asszisztens, 2018 óta", img: "img/baar.jpg", tags: ["Műtéti asszisztencia", "Ambuláns kezelés"],
      note: "Műtéteknél, ambuláns kezeléseknél és az adminisztrációban segít.",
      quote: "Fontosnak tartom a felelős állattartást és az állatvédelmet." }
  ];
  (() => {
    const grid = $("[data-team]");
    const { dow } = now();
    grid.innerHTML = TEAM.map(p => {
      let sched = "";
      if (p.week) {
        const head = DOW_SHORT.map((d, i) => `<span class="week__h${dow === i + 1 ? " is-today" : ""}">${d}</span>`).join("");
        const row = part => DOW_SHORT.map((_, i) => `<span class="week__c${(p.week[i + 1] || []).includes(part) ? " on" : ""}${dow === i + 1 ? " is-today" : ""}" title="${DOW_SHORT[i]} ${part === "de" ? "délelőtt" : "délután"}"></span>`).join("");
        sched = `<div class="week" aria-label="Heti rendelés"><span></span>${head}<span>de</span>${row("de")}<span>du</span>${row("du")}</div>`;
      } else sched = `<p class="week__note">${p.note}</p>`;
      return `<article class="doc" data-doc="${p.id}">
        <span class="doc__today" data-doc-today hidden></span>
        <div class="doc__top"><img class="doc__face" src="${p.img}" alt="${p.name}" width="200" height="200" loading="lazy">
          <div><h3 class="doc__name">${p.name}</h3><p class="doc__role">${p.role}</p></div></div>
        <div class="doc__tags">${p.tags.map(t => `<span>${t}</span>`).join("")}</div>
        ${sched}
        <p class="doc__quote">„${p.quote}”</p>
      </article>`;
    }).join("");
  })();
  function renderToday() {
    const { dow, mins } = now();
    const part = mins < 720 ? "de" : "du";
    const who = [];
    TEAM.forEach(p => {
      const badge = $(`[data-doc="${p.id}"] [data-doc-today]`);
      const slots = p.week && p.week[dow];
      if (badge) {
        badge.hidden = !slots;
        if (slots) badge.textContent = slots.length === 2 ? "Ma egész nap" : slots[0] === "de" ? "Ma délelőtt" : "Ma délután";
      }
      if (slots && (slots.includes(part) || mins < 720)) who.push(p.name);
    });
    const el = $("[data-today-short]");
    if (!el) return;
    if (dow === 0 || dow === 6) el.innerHTML = "Hétvégén ügyelet és szombat délelőtt Pilisvörösvár.";
    else if (who.length) el.innerHTML = `Ma rendel: <b>${who.join(", ")}</b>`;
    else el.innerHTML = "Ma rendel: <b>a rendelő orvosai</b>";
  }

  /* ---------- services ---------- */
  const SP = { kutya: "Kutya", macska: "Macska", nyul: "Nyúl", goreny: "Görény", malac: "Tengerimalac", baromfi: "Baromfi" };
  const DOC = { minya: ["img/minya.jpg", "Dr. Minya László"], szeleczky: ["img/szeleczky.jpg", "Dr. Szeleczky Regina"], asvanyi: ["img/asvanyi.jpg", "Ásványi Tímea"] };
  const DC = ["kutya", "macska"];
  const SERVICES = [
    { id: "vizsgalat", name: "Vizsgálat és belgyógyászat", sp: DC, img: "img/alap.jpg",
      txt: "Alapos vizsgálat, krónikus betegségek gondozása, szűrővizsgálatok és a parazitás betegségek megelőzése." },
    { id: "oltas", name: "Oltás, chip, útlevél", sp: [...DC, "nyul", "goreny"], img: "img/svc-oltas.jpg",
      txt: "Védőoltások, féreghajtás, mikrochip és EU-s állatútlevél. Online is foglalható, akár hétvégére.", link: [BOOK, "Időpontot foglalok"] },
    { id: "kisallat", name: "Kisállatok alapellátása", sp: ["nyul", "goreny", "malac", "baromfi"], img: "img/svc-kisallat.jpg",
      txt: "Nyulaknak, törpenyulaknak, görényeknek, tengerimalacoknak és házi baromfinak: védőoltás, féreghajtás, egyszerűbb kezelések." },
    { id: "ultrahang", name: "Ultrahang", sp: DC, img: "img/ultrahang.jpg", doc: "minya",
      txt: "Hasi szervek, húgyhólyag, vemhesség vizsgálata a rendelőben.", link: ["https://uromiallatorvos.hu/ultrahangos-vizsgalat/", "Bővebben"] },
    { id: "rontgen", name: "Röntgen", sp: DC, img: "img/rontgen.jpg",
      txt: "Törések, ízületek, mellkasi és hasi folyamatok, lenyelt idegen test. A felvétel helyben készül.", link: ["https://uromiallatorvos.hu/rontgenvizsgalat-urom/", "Bővebben"] },
    { id: "sebeszet", name: "Sebészet, csontsebészet", sp: DC, img: "img/svc-sebeszet.jpg", doc: "minya",
      txt: "Lágyrész- és csontsebészet, sürgős baleseti ellátás. Tervezett műtétre telefonon kérjen időpontot." },
    { id: "szem", name: "Szem- és szemhéjműtétek", sp: DC, img: "img/svc-szem.jpg",
      txt: "Szemhéjrendellenességek műtéti korrekciója, a szem sérüléseinek ellátása." },
    { id: "szaporodas", name: "Ivartalanítás, császármetszés", sp: DC, img: "img/svc-ivartalanitas.jpg",
      txt: "Tervezett ivartalanítás és szülészeti beavatkozások." },
    { id: "bor", name: "Bőrgyógyászat, allergia", sp: DC, img: "img/svc-bor.jpg", doc: "szeleczky",
      txt: "Viszketés, szőrhullás, visszatérő fülgyulladás kivizsgálása és kezelése." },
    { id: "fog", name: "Fogászat", sp: DC, img: "img/fogaszat.jpg", doc: "szeleczky",
      txt: "Fogkő-eltávolítás, foghúzás, a szájüreg rendszeres ellenőrzése, biztonságos altatásban.", link: ["https://uromiallatorvos.hu/fogaszati-ellatas/", "Bővebben"] },
    { id: "ful", name: "Fülkezelés", sp: DC, img: "img/svc-ful.jpg", txt: "Fültisztítás, a fülgyulladás okának felderítése és kezelése." },
    { id: "fizio", name: "Kutya-fizioterápia", sp: ["kutya"], img: "img/fizio.jpg",
      txt: "Műtét utáni rehabilitáció, ízületi panaszok kezelése, idős kutyák mozgásának megőrzése.", link: ["https://uromiallatorvos.hu/kutya-fizioterapia/", "Bővebben"] },
    { id: "kozmetika", name: "Kutyakozmetika", sp: ["kutya"], img: "img/kozmetika.jpg", doc: "asvanyi",
      txt: "Fürdetés, nyírás, trimmelés, karomvágás. Bejelentkezés 8–18 óráig: +36 30 231-8746." },
    { id: "tap", name: "Prémium tápok", sp: DC, img: "img/svc-tap.jpg",
      txt: "A rendelőben megvásárolhatók. Segítünk az állat korához és állapotához illőt választani.", link: ["https://uromiallatorvos.hu/premium-tapok-2/", "Bővebben"] }
  ];
  const list = $("[data-services]"), frame = $("[data-frame]");
  const docChip = id => id ? `<span class="frame__doc"><img src="${DOC[id][0]}" alt="">${DOC[id][1]}</span>` : "";
  list.innerHTML = SERVICES.map(s => `<li class="svc__item" data-id="${s.id}" data-sp="${s.sp.join(" ")}" tabindex="0">
      <h3 class="svc__name">${s.name}</h3>
      <span class="svc__tags">${s.sp.length > 3 ? `<span>${s.sp.length} faj</span>` : s.sp.map(k => `<span>${SP[k]}</span>`).join("")}</span>
      <p class="svc__desc">${s.txt}${s.link ? ` <a href="${s.link[0]}" target="_blank" rel="noopener">${s.link[1]}</a>` : ""}</p>
      ${s.img ? `<img class="svc__thumb" src="${s.img}" alt="" loading="lazy">` : ""}
    </li>`).join("");
  frame.innerHTML = SERVICES.map(s => `<div class="frame__item" data-for="${s.id}">${s.img
      ? `<img src="${s.img}" alt="" loading="lazy">${docChip(s.doc)}`
      : `<div class="frame__plate"><b>${s.name}</b>${docChip(s.doc)}</div>`}</div>`).join("");

  let active = null;
  function activate(id) {
    if (id === active) return;
    const prev = active; active = id;
    list.classList.add("has-active");
    $$(".svc__item", list).forEach(li => li.classList.toggle("is-active", li.dataset.id === id));
    $$(".frame__item", frame).forEach(f => {
      f.classList.toggle("was-on", f.dataset.for === prev);
      f.classList.toggle("is-on", f.dataset.for === id);
    });
  }
  list.addEventListener("pointerover", e => { const li = e.target.closest(".svc__item"); if (li) activate(li.dataset.id); });
  list.addEventListener("focusin", e => { const li = e.target.closest(".svc__item"); if (li) activate(li.dataset.id); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) activate(e.target.dataset.id); }), { rootMargin: "-48% 0px -48% 0px" });
  $$(".svc__item", list).forEach(li => io.observe(li));
  activate(SERVICES[0].id);

  $$("[data-species] button").forEach(b => b.addEventListener("click", () => {
    $$("[data-species] button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    const sp = b.dataset.sp;
    let first = null;
    $$(".svc__item", list).forEach(li => {
      const show = sp === "all" || li.dataset.sp.split(" ").includes(sp);
      li.hidden = !show; if (show && !first) first = li.dataset.id;
    });
    if (first) { active = null; activate(first); }
  }));

  /* ---------- panorama viewer ---------- */
  (() => {
    const view = $("[data-pano-view]"), img = $("[data-pano-img]"), hint = $("[data-pano-hint]");
    if (!view) return;
    let pos = 0, vel = 0, drag = false, lastX = 0, auto = !reduced, raf, imgW = 1400 * (view.clientHeight / 424);
    const set = () => { img.style.backgroundPosition = `${pos}px 0`; };
    const measure = () => { imgW = 1400 * (view.clientHeight / 424); };
    function tick() {
      if (!drag) { if (auto) pos -= .35; pos += vel; vel *= .94; if (Math.abs(vel) < .01) vel = 0; }
      pos = ((pos % imgW) + imgW) % imgW - imgW;
      set(); raf = requestAnimationFrame(tick);
    }
    function load(src) { img.style.opacity = 0; setTimeout(() => { img.style.backgroundImage = `url("${src}")`; img.style.opacity = 1; }, reduced ? 0 : 250); }
    view.addEventListener("pointerdown", e => { drag = true; auto = false; lastX = e.clientX; vel = 0; view.setPointerCapture(e.pointerId); hint.classList.add("is-gone"); });
    view.addEventListener("pointermove", e => { if (!drag) return; const d = e.clientX - lastX; lastX = e.clientX; pos += d; vel = d; });
    const up = () => { drag = false; };
    view.addEventListener("pointerup", up); view.addEventListener("pointercancel", up);
    view.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") { vel = 14; auto = false; hint.classList.add("is-gone"); }
      if (e.key === "ArrowRight") { vel = -14; auto = false; hint.classList.add("is-gone"); }
    });
    addEventListener("resize", measure);
    load(view.dataset.src);
    new IntersectionObserver(es => es.forEach(e => {
      cancelAnimationFrame(raf); if (e.isIntersecting) { measure(); raf = requestAnimationFrame(tick); }
    })).observe(view);
  })();

  /* ---------- 24h dial ---------- */
  let dialType = dayType(now().dow);
  const arc = (r, a0, a1) => {
    const p = a => [r * Math.sin(a), -r * Math.cos(a)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const PRIO = ["open", "partner", "closed", "oncall", "night"];
  const DT_NAME = { weekday: "Hétköznap", saturday: "Szombat", sunday: "Vasárnap, ünnep" };
  let dialSeen = false;
  function dialCenter(kind) {
    const lbl = $("[data-dial-label]"), t = $("[data-dial-now]"); if (!lbl) return;
    const { dow, mins } = now(), today = dayType(dow) === dialType;
    if (kind) {
      const r = DAYS[dialType].filter(s => s[0] === kind).map(([, a, b]) => `${hm(a)}–${hm(b === 1440 ? 0 : b)}`).join(", ");
      t.textContent = r.split(", ")[0]; t.classList.add("is-range");
      lbl.textContent = KIND[kind].name; lbl.style.color = kind === "closed" ? "#4B5B73" : kind === "partner" ? "#A87410" : KIND[kind].color;
    } else if (today) {
      const k = segAt(dow, mins)[0];
      t.textContent = hhmm(mins); t.classList.remove("is-range");
      lbl.textContent = "Most: " + KIND[k].name; lbl.style.color = k === "closed" ? "#4B5B73" : k === "partner" ? "#A87410" : KIND[k].color;
    } else {
      t.textContent = DT_NAME[dialType]; t.classList.add("is-range");
      lbl.textContent = "Mutasson egy színes szakaszra"; lbl.style.color = "";
    }
  }
  function renderDial(animate) {
    const svg = $("[data-dial]"), legend = $("[data-legend]"); if (!svg) return;
    const { dow, mins } = now(), today = dayType(dow) === dialType;
    const nowK = today ? segAt(dow, mins)[0] : null;
    const anim = animate && !reduced;
    svg.innerHTML = "";
    svg.classList.toggle("is-anim", !!anim);
    svg.appendChild(svgEl("circle", { r: 124, fill: "none", stroke: "#EEF3F9", "stroke-width": 28 }));
    const segs = DAYS[dialType];
    // hour ticks
    for (let h = 0; h < 24; h++) {
      const a = h / 24 * Math.PI * 2, r0 = 144, r1 = h % 6 === 0 ? 152 : 148;
      svg.appendChild(svgEl("line", { x1: r0 * Math.sin(a), y1: -r0 * Math.cos(a), x2: r1 * Math.sin(a), y2: -r1 * Math.cos(a), stroke: "rgba(11,29,58,.25)", "stroke-width": h % 6 === 0 ? 1.6 : 1 }));
    }
    // segments + boundary labels
    const bounds = new Set();
    segs.forEach(([k, a, b], i) => {
      const p = svgEl("path", { d: arc(124, a / 1440 * Math.PI * 2 + .014, b / 1440 * Math.PI * 2 - .014), fill: "none", stroke: KIND[k].color, "stroke-width": 28, "stroke-linecap": "butt", class: "dial-seg" + (nowK ? (k === nowK && mins >= a && mins < b ? " is-now" : " is-other") : ""), "data-kind": k, pathLength: 1 });
      if (anim) p.style.animationDelay = (i * 0.12) + "s";
      const t = svgEl("title"); t.textContent = `${KIND[k].name}: ${hm(a)}–${hm(b)}`; p.appendChild(t); svg.appendChild(p);
      if (a > 0) bounds.add(a);
    });
    bounds.add(0);
    bounds.forEach(m => {
      const a = m / 1440 * Math.PI * 2;
      const t = svgEl("text", { x: 164 * Math.sin(a), y: -164 * Math.cos(a) + 4, "text-anchor": "middle", class: "dial-hour" });
      t.textContent = hm(m).replace(":00", ""); svg.appendChild(t);
    });
    // hand
    if (today) {
      const deg = mins / 1440 * 360;
      const g = svgEl("g", { class: "dial-hand-g" }); g.style.setProperty("--deg", deg + "deg");
      if (anim) g.style.animationDelay = (segs.length * 0.12) + "s";
      g.appendChild(svgEl("line", { x1: 0, y1: -100, x2: 0, y2: -150, class: "dial-hand" }));
      g.appendChild(svgEl("circle", { cx: 0, cy: -124, r: 18, class: "dial-pulse", fill: "none", stroke: KIND[nowK].color }));
      g.appendChild(svgEl("circle", { cx: 0, cy: -124, r: 9, fill: "#fff", stroke: "#0B1D3A", "stroke-width": 4 }));
      svg.appendChild(g);
    }
    dialCenter(null);
    const order = PRIO.filter(k => segs.some(s => s[0] === k));
    legend.innerHTML = order.map(k => {
      const r = segs.filter(s => s[0] === k).map(([, a, b]) => `${hm(a)}–${hm(b === 1440 ? 0 : b)}`).join(", ");
      return `<li data-kind="${k}" class="${k === nowK ? "is-now" : ""}"><span class="sw" style="background:${KIND[k].color}"></span><strong>${KIND[k].name}</strong><span class="when">${r}</span><span class="how">${KIND[k].how}</span></li>`;
    }).join("");
  }
  (() => {
    const dial = $(".dial"), svg = $("[data-dial]"), legend = $("[data-legend]");
    const hi = k => {
      dial.classList.toggle("has-hi", !!k);
      dialCenter(k);
      $$(".dial-seg", svg).forEach(p => p.classList.toggle("is-hi", p.dataset.kind === k));
      $$("li", legend).forEach(li => li.classList.toggle("is-hi", li.dataset.kind === k));
    };
    svg.addEventListener("pointerover", e => { const k = e.target.dataset && e.target.dataset.kind; if (k) hi(k); });
    svg.addEventListener("pointerout", () => hi(null));
    legend.addEventListener("pointerover", e => { const li = e.target.closest("li"); if (li) hi(li.dataset.kind); });
    legend.addEventListener("pointerleave", () => hi(null));
    const tabs = $$("[data-daytype]");
    const sel = b => { tabs.forEach(x => { x.setAttribute("aria-selected", x === b ? "true" : "false"); x.tabIndex = x === b ? 0 : -1; }); dialType = b.dataset.daytype; renderDial(dialSeen); };
    tabs.forEach((b, i) => {
      b.addEventListener("click", () => sel(b));
      b.addEventListener("keydown", e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); sel(n);
      });
    });
    sel(tabs.find(b => b.dataset.daytype === dialType));
    new IntersectionObserver((es, o) => es.forEach(e => {
      if (e.isIntersecting) { dialSeen = true; renderDial(true); o.disconnect(); }
    }), { threshold: .4 }).observe(dial);
  })();

  /* ---------- mobile carousels: counter + progress ---------- */
  $$("[data-carousel]").forEach(track => {
    const dots = track.nextElementSibling;
    if (!dots || !dots.classList.contains("dots")) return;
    const count = $("[data-count]", dots), bar = $("[data-bar]", dots);
    const update = () => {
      const items = [...track.children].filter(el => !el.hidden);
      if (!items.length) return;
      const w = items[0].getBoundingClientRect().width + 12;
      const i = Math.min(items.length - 1, Math.round(track.scrollLeft / w));
      count.textContent = `${i + 1} / ${items.length}`;
      const frac = 1 / items.length;
      bar.style.width = (frac * 100) + "%";
      const max = track.scrollWidth - track.clientWidth;
      bar.style.transform = `translateX(${max > 0 ? (track.scrollLeft / max) * (items.length - 1) * 100 : 0}%)`;
    };
    track.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    track._update = () => { track.scrollLeft = 0; update(); };
    update();
  });
  $$("[data-species] button").forEach(b => b.addEventListener("click", () => { const t = $("[data-services]"); t._update && t._update(); }));

  /* ---------- mobile bottom dock ---------- */
  (() => {
    const dock = $("[data-dock]"), hero = $(".t-hero"), cta = $(".bigcta");
    if (!dock || !hero) return;
    dock.classList.add("is-on");
  })();

  renderStatus();
  setInterval(renderStatus, 20000);
})();
