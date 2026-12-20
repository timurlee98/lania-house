/* Дом в Ланье / Lania House — галерея, планы, шапка, появление блоков */
(() => {
  const RU = document.documentElement.lang === 'ru';
  const R = './assets/renders/';
  const LEVELS = RU ? [
    { key: 'garden', name: 'Дом и сад', short: 'Сад', items: [
      ['e4', 'Вид из сада', 'Северный фасад: три уровня, веранды и перголы на север.'],
      ['e1', 'С улицы', 'Южный фасад — сдержанный и закрытый.'],
      ['e3', 'Сад', 'Дорожка, оливы и подсветка у дома.'],
      ['e5', 'Вид сверху', 'Дом и сад; на кровле — солнечные панели и бак горячей воды.']
    ]},
    { key: 'ground', name: 'Первый этаж', short: 'Первый', items: [
      ['g1', 'Гостиная', 'Гостиная с кухней 32,5 м², раздвижной проём 3,00 × 2,40 м на веранду.'],
      ['g2', 'Кухня', 'Остров с ящиками, колонна с духовкой и СВЧ, шкаф-кладовая.'],
      ['g3', 'Спальня', '16,5 м², шкаф-купе и выход на веранду.'],
      ['g5', 'Веранда с перголой', '29,5 м² вдоль всего северного фасада.'],
      ['g4', 'Санузел', '6,3 м², душ с трапом, подвесной унитаз, тёплый пол.']
    ]},
    { key: 'upper', name: 'Верхний этаж', short: 'Верхний', items: [
      ['u1', 'Спальня', '17,4 м², раздвижной проём 4,00 × 2,40 м на веранду.'],
      ['u4', 'Крытая веранда', '12,3 м² под кровлей, уличная тумба.']
    ]},
    { key: 'lower', name: 'Нижний уровень', short: 'Нижний', items: [
      ['b5', 'Терраса', 'Раздвижной проём 4,00 м из кладовой-прачечной на террасу под козырьком.']
    ]}
  ] : [
    { key: 'garden', name: 'House and garden', short: 'Garden', items: [
      ['e4', 'From the garden', 'North facade: three levels, verandas and pergolas facing north.'],
      ['e1', 'From the street', 'The south facade — reserved and closed.'],
      ['e3', 'The garden', 'A path, olive trees and lighting by the house.'],
      ['e5', 'From above', 'House and garden; solar panels and a hot-water tank on the roof.']
    ]},
    { key: 'ground', name: 'Ground floor', short: 'Ground', items: [
      ['g1', 'Living room', 'Living room with kitchen, 32.5 m², a 3.00 × 2.40 m sliding opening to the veranda.'],
      ['g2', 'Kitchen', 'An island with drawers, a tall unit with oven and microwave, a pantry cabinet.'],
      ['g3', 'Bedroom', '16.5 m², a sliding wardrobe and access to the veranda.'],
      ['g5', 'Veranda with pergola', '29.5 m² along the whole north facade.'],
      ['g4', 'Bathroom', '6.3 m², walk-in shower with floor drain, wall-hung WC, underfloor heating.']
    ]},
    { key: 'upper', name: 'Upper floor', short: 'Upper', items: [
      ['u1', 'Bedroom', '17.4 m², a 4.00 × 2.40 m sliding opening to the veranda.'],
      ['u4', 'Covered veranda', '12.3 m² under the roof, an outdoor counter.']
    ]},
    { key: 'lower', name: 'Lower level', short: 'Lower', items: [
      ['b5', 'Terrace', 'A 4.00 m sliding opening from the storage and laundry room onto a terrace under a canopy.']
    ]}
  ];
  const NOTE = RU ? 'Визуализации по модели дома · мебель, декор и окружение условные' : 'Visualisations from the house model · furniture, decor and surroundings are indicative';
  let start = 0;
  LEVELS.forEach(lv => { lv.start = start; start += lv.items.length; });
  const SLIDES = LEVELS.flatMap((lv, li) => lv.items.map(([id, title, text], i) => ({ id, title, text, lv, li, i })));
  const N = SLIDES.length;
  const pad = n => String(n).padStart(2, '0');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const src = (id, w) => `${R}${id}-${w}.webp`;
  const srcset = id => `${src(id, 1000)} 1000w, ${src(id, 1600)} 1600w`;

  /* ---------- gallery (desktop, sticky) ---------- */
  const gallery = document.getElementById('gallery');
  const slidesEl = document.getElementById('slides');
  const idx = document.getElementById('g-index');
  const bars = document.getElementById('g-bars');
  const tabs = document.getElementById('level-tabs');
  const gLevel = document.getElementById('g-level');
  const gCount = document.getElementById('g-count');
  const gTitle = document.getElementById('g-title');
  const gText = document.getElementById('g-text');
  document.getElementById('g-note').textContent = NOTE;
  gallery.style.setProperty('--n', N);
  bars.style.setProperty('--n', N);

  SLIDES.forEach((s, k) => {
    const f = document.createElement('figure');
    f.className = 'slide';
    const img = new Image();
    img.alt = `${s.lv.name}: ${s.title}. ${s.text}`;
    img.decoding = 'async';
    img.sizes = '100vw';
    img.dataset.srcset = srcset(s.id);
    img.dataset.src = src(s.id, 1600);
    if (k < 2) { img.srcset = img.dataset.srcset; img.src = img.dataset.src; }
    f.append(img);
    slidesEl.append(f);
    s.fig = f; s.img = img;
    const bar = document.createElement('span');
    if (s.i === 0 && s.li > 0) bar.className = 'gap';
    bars.append(bar); s.bar = bar;
  });

  LEVELS.forEach((lv, li) => {
    const head = document.createElement('li');
    head.className = 'lvl';
    const hb = document.createElement('button');
    hb.type = 'button'; hb.textContent = lv.name;
    hb.addEventListener('click', () => goTo(lv.start));
    head.append(hb); idx.append(head); lv.head = head;
    lv.items.forEach((it, i) => {
      const k = lv.start + i;
      const li2 = document.createElement('li');
      li2.className = 'room'; li2.dataset.level = lv.key;
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<i>${pad(i + 1)}</i>${it[1]}`;
      b.addEventListener('click', () => goTo(k));
      li2.append(b); idx.append(li2); SLIDES[k].btn = b;
    });
    const t = document.createElement('button');
    t.type = 'button'; t.setAttribute('role', 'tab');
    t.innerHTML = `<span>${pad(li + 1)}</span>${lv.short}`;
    t.addEventListener('click', () => goTo(lv.start));
    tabs.append(t); lv.tab = t;
  });

  function load(k) {
    const s = SLIDES[k];
    if (s && !s.img.src) { s.img.srcset = s.img.dataset.srcset; s.img.src = s.img.dataset.src; }
  }
  function scrollRange() {
    const r = gallery.getBoundingClientRect();
    const total = gallery.offsetHeight - innerHeight;
    return { top: r.top + scrollY, total };
  }
  function goTo(k) {
    if (getComputedStyle(gallery).display === 'none') {
      const el = document.getElementById('m-' + SLIDES[k].id);
      if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    const { top, total } = scrollRange();
    scrollTo({ top: top + total * (k + 0.5) / N, behavior: reduce ? 'auto' : 'smooth' });
  }

  let active = -1;
  function setActive(k, p) {
    SLIDES.forEach((s, j) => s.bar.style.setProperty('--p', j < k ? 1 : j > k ? 0 : p));
    if (k === active) return;
    active = k;
    const s = SLIDES[k];
    load(k); load(k + 1); load(k - 1);
    SLIDES.forEach((o, j) => {
      o.fig.classList.toggle('is-active', j === k);
      o.btn.classList.toggle('is-active', j === k);
      if (j === k) o.btn.setAttribute('aria-current', 'true'); else o.btn.removeAttribute('aria-current');
    });
    LEVELS.forEach((lv, li) => { lv.tab.setAttribute('aria-selected', String(li === s.li)); lv.head.classList.toggle('is-open', li === s.li); });
    idx.dataset.level = s.lv.key;
    gLevel.textContent = s.lv.name;
    gCount.textContent = `${pad(s.i + 1)} / ${pad(s.lv.items.length)} · ${s.lv.short}`;
    gTitle.textContent = s.title;
    gText.textContent = s.text;
  }
  function onScroll() {
    if (getComputedStyle(gallery).display === 'none') return;
    const { top, total } = scrollRange();
    const t = Math.min(Math.max((scrollY - top) / total, 0), 0.99999);
    const f = t * N;
    setActive(Math.floor(f), f - Math.floor(f));
  }
  setActive(0, 0);

  /* ---------- gallery (mobile list) ---------- */
  const list = document.getElementById('gallery-list');
  LEVELS.forEach(lv => {
    const h = document.createElement('h3');
    h.className = 'lvl'; h.textContent = lv.name;
    list.append(h);
    lv.items.forEach(([id, title, text]) => {
      const f = document.createElement('figure');
      f.id = 'm-' + id;
      f.innerHTML = `<img loading="lazy" decoding="async" sizes="100vw" srcset="${srcset(id)}" src="${src(id, 1000)}" alt="${lv.name}: ${title}"><figcaption><b>${title}</b><span>${text}</span></figcaption>`;
      list.append(f);
    });
  });
  const note = document.createElement('p');
  note.className = 'mono gallery-note';
  note.textContent = NOTE;
  list.append(note);

  /* ---------- plans ---------- */
  const L = RU ? 'ru' : 'en';
  const m2 = RU ? ' м²' : ' m²';
  const PLANS = RU ? [
    { key: 'lower', n: '01', name: 'Нижний уровень',
      lead: 'Открытый уровень на колоннах: стоянка, кладовая-прачечная с W.C. и терраса к саду.',
      rooms: [['Открытая часть', '71,6'], ['Кладовая-прачечная', '17,0'], ['Стоянка', '11,5'], ['Терраса', '7,2'], ['W.C.', '3,9']] },
    { key: 'ground', n: '02', name: 'Первый этаж',
      lead: 'Гостиная с кухней и спальня выходят на веранду вдоль всего северного фасада.',
      rooms: [['Гостиная с кухней', '32,5'], ['Веранда с перголой', '29,5'], ['Спальня', '16,5'], ['Входная площадка', '9,8'], ['Прихожая', '6,7'], ['Санузел', '6,3']] },
    { key: 'upper', n: '03', name: 'Верхний этаж',
      lead: 'Спальня, холл с рабочим местом и санузел; крытая веранда и веранда с перголой на север.',
      rooms: [['Спальня', '17,4'], ['Крытая веранда', '12,3'], ['Веранда с перголой', '10,7'], ['Холл, рабочее место', '10,1'], ['Холл', '7,1'], ['Санузел', '5,6']] }
  ] : [
    { key: 'lower', n: '01', name: 'Lower level',
      lead: 'An open level on columns: parking, storage and laundry with a W.C., and a terrace to the garden.',
      rooms: [['Open covered area', '71.6'], ['Storage & laundry', '17.0'], ['Parking', '11.5'], ['Terrace', '7.2'], ['W.C.', '3.9']] },
    { key: 'ground', n: '02', name: 'Ground floor',
      lead: 'The living room with kitchen and the bedroom open onto a veranda along the whole north facade.',
      rooms: [['Living & kitchen', '32.5'], ['Veranda with pergola', '29.5'], ['Bedroom', '16.5'], ['Entrance landing', '9.8'], ['Entrance hall', '6.7'], ['Bathroom', '6.3']] },
    { key: 'upper', n: '03', name: 'Upper floor',
      lead: 'Bedroom, hall with a study and a bathroom; a covered veranda and a pergola veranda to the north.',
      rooms: [['Bedroom', '17.4'], ['Covered veranda', '12.3'], ['Veranda with pergola', '10.7'], ['Hall & study', '10.1'], ['Hall', '7.1'], ['Bathroom', '5.6']] }
  ];
  const sw = document.getElementById('plan-switch');
  const pImg = document.getElementById('plan-img');
  const pLink = document.getElementById('plan-link');
  const pLead = document.getElementById('plan-lead');
  const pRooms = document.getElementById('plan-rooms');
  const pName = document.getElementById('plan-name');
  const pScale = document.getElementById('plan-scale');
  function showPlan(k) {
    const p = PLANS[k];
    const file = `assets/plans/plan-${p.key}-${L}.svg`;
    [...sw.children].forEach((b, j) => b.setAttribute('aria-selected', String(j === k)));
    pImg.classList.add('is-loading');
    pImg.onload = () => pImg.classList.remove('is-loading');
    pImg.src = file; pImg.alt = (RU ? 'План: ' : 'Plan: ') + p.name; pLink.href = file;
    pLead.textContent = p.lead;
    pName.textContent = p.name;
    pScale.textContent = `${p.n} / 03`;
    pRooms.innerHTML = p.rooms.map(([n, a], i) => `<li><i>${i + 1}</i><span>${n}</span><small>${a}${m2}</small></li>`).join('');
  }
  PLANS.forEach((p, k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab');
    b.innerHTML = `<span>${p.n}</span><b>${p.name.replace(' ', '<br>')}</b>`;
    b.addEventListener('click', () => showPlan(k));
    sw.append(b);
  });
  showPlan(0);

  /* ---------- header ---------- */
  const header = document.getElementById('top-bar');
  const darkZones = [...document.querySelectorAll('.comfort, .rooms, .site, .passports, .footer')];
  const navLinks = [...document.querySelectorAll('.nav a')];
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href')));
  function onHeader() {
    const y = 40;
    const pastHero = scrollY > innerHeight * 0.82;
    let dark = false;
    if (pastHero) for (const z of darkZones) { const r = z.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { dark = true; break; } }
    header.classList.toggle('is-solid', pastHero && !dark);
    header.classList.toggle('is-dark', pastHero && dark);
    let cur = -1;
    const line = innerHeight * 0.35;
    sections.forEach((s, i) => { if (!s) return; const r = s.getBoundingClientRect(); if (r.top <= line && r.bottom > line) cur = i; });
    navLinks.forEach((a, i) => a.classList.toggle('is-active', i === cur));
  }

  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; onScroll(); onHeader(); });
  }, { passive: true });
  addEventListener('resize', () => { onScroll(); onHeader(); });
  onScroll(); onHeader();

  /* ---------- reveal ---------- */
  const targets = document.querySelectorAll('.house-grid, .stats > div, .sheets > li, .section-head, .dec-grid > li, .com-list > li, .viewer, .rooms-intro > *, .plans-side, .plan-card, .det-grid, .spec-table, .passports-grid > *, .place-photo');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((t, i) => { t.classList.add('reveal'); t.style.transitionDelay = `${(i % 4) * 70}ms`; io.observe(t); });
  }

  /* ---------- details lightbox ---------- */
  const lbItems = [...document.querySelectorAll('[data-lb]')];
  const dlg = document.getElementById('lb');
  if (dlg && lbItems.length && typeof dlg.showModal === 'function') {
    const lbImg = document.getElementById('lb-img');
    const lbT = document.getElementById('lb-title');
    const lbX = document.getElementById('lb-text');
    const lbC = document.getElementById('lb-count');
    let cur = 0;
    const show = k => {
      cur = (k + lbItems.length) % lbItems.length;
      const a = lbItems[cur];
      lbImg.src = a.getAttribute('href'); lbImg.alt = a.dataset.title + '. ' + a.dataset.text;
      lbT.textContent = a.dataset.title; lbX.textContent = a.dataset.text;
      lbC.textContent = `${pad(cur + 1)} / ${pad(lbItems.length)}`;
    };
    lbItems.forEach((a, k) => a.addEventListener('click', e => { e.preventDefault(); show(k); dlg.showModal(); }));
    document.getElementById('lb-x').addEventListener('click', () => dlg.close());
    document.getElementById('lb-p').addEventListener('click', () => show(cur - 1));
    document.getElementById('lb-n').addEventListener('click', () => show(cur + 1));
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  }
})();
