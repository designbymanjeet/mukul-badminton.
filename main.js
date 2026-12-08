(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Loader: counts once per session, then releases the hero
  const done = () => { document.body.classList.add('loaded'); try { sessionStorage.setItem('mba-seen', '1'); } catch (e) {} };
  if (still || root.classList.contains('seen')) requestAnimationFrame(done);
  else {
    const out = $('#count'), t0 = performance.now();
    const step = t => {
      const p = Math.min((t - t0) / 1100, 1);
      out.textContent = Math.round(p * 100) + '%';
      p < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
    setTimeout(done, 2500); // safety if frames are throttled
  }

  // Menu
  const head = $('.head'), menu = $('.menu-btn');
  const setMenu = open => {
    head.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menu.addEventListener('click', () => setMenu(!head.classList.contains('open')));
  $$('nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  // Statement words
  const words = [];
  const split = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(w => {
        if (!w.trim()) return f.append(w);
        const s = document.createElement('span');
        s.className = 'w-w'; s.textContent = w; words.push(s); f.append(s);
      });
      n.replaceWith(f);
    } else split(n);
  });
  const statement = $('[data-words]');
  if (!still) split(statement);

  // Scroll: header state, word fill, parallax
  const par = $$('[data-par]');
  let last = 0, queued = false;
  const frame = () => {
    queued = false;
    const y = scrollY, vh = innerHeight;
    head.classList.toggle('solid', y > 40);
    head.classList.toggle('hide', y > last && y > 300 && !head.contains(document.activeElement));
    last = y;
    if (still) return;
    const r = statement.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (vh * .85 - r.top) / (r.height + vh * .3)));
    words.forEach((w, i) => w.style.opacity = i / words.length < p ? 1 : .16);
    par.forEach(img => {
      const b = img.parentElement.getBoundingClientRect();
      if (b.bottom < 0 || b.top > vh) return;
      const k = (b.top + b.height / 2 - vh / 2) / (vh / 2 + b.height / 2);
      img.style.translate = `0 ${(-k * 8).toFixed(2)}%`;
    });
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(frame); } }, { passive: true });
  frame();

  // Reveals and counters
  const count = el => {
    const end = +el.dataset.num, suf = el.dataset.suf || '', t0 = performance.now();
    const step = t => {
      const p = Math.max(0, Math.min((t - t0) / 900, 1));
      el.textContent = Math.round(end * p) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    if (e.target.dataset.num) { if (!still) count(e.target); }
    else e.target.classList.add('in');
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv, [data-num]').forEach(el => io.observe(el));

  // Gallery: mouse drag (touch swipes natively), spot buttons, round cursor
  const strip = $('.strip'), cursor = $('.cursor');
  let down = false, sx = 0, sl = 0;
  strip.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    down = true; sx = e.clientX; sl = strip.scrollLeft;
    strip.classList.add('drag'); strip.setPointerCapture(e.pointerId);
  });
  strip.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (down) strip.scrollLeft = sl - (e.clientX - sx);
    cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    cursor.classList.add('on');
  });
  const up = () => { down = false; strip.classList.remove('drag'); };
  strip.addEventListener('pointerup', up);
  strip.addEventListener('pointercancel', up);
  strip.addEventListener('pointerleave', () => cursor.classList.remove('on'));
  addEventListener('scroll', () => cursor.classList.remove('on'), { passive: true });
  $$('[data-spot]').forEach(b => b.addEventListener('click', () => {
    const fig = strip.children[+b.dataset.spot];
    const pad = parseFloat(getComputedStyle(strip).paddingLeft);
    strip.scrollTo({ left: strip.scrollLeft + fig.getBoundingClientRect().left - strip.getBoundingClientRect().left - pad, behavior: still ? 'auto' : 'smooth' });
  }));

  // Ticker: duplicate once for a seamless loop
  const track = $('.ticker-track');
  track.innerHTML += track.innerHTML;
})();
