/* Site motion and small behaviours. No library. ?static or reduced motion → everything shown in its final state. */
(() => {
  const root = document.documentElement;
  const q = (s, c = document) => c.querySelector(s);
  const qa = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STATIC = /[?&]static\b/.test(location.search);
  const calm = reduce || STATIC;
  root.classList.add('js');
  if (STATIC) root.classList.add('calm');
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();

  /* entrance once fonts are in (fallback after 1.2 s) */
  let readyDone = false;
  const ready = () => { if (!readyDone) { readyDone = true; root.classList.add('ready'); } };
  if (calm) ready(); else { fontsReady.then(() => requestAnimationFrame(ready)); setTimeout(ready, 1200); }

  /* rotating words in the hero: slide (default) or typewriter (?type) */
  const rot = q('.rot');
  if (rot && !calm) {
    const words = JSON.parse(rot.dataset.words);
    if (/[?&]type\b/.test(location.search)) {
      rot.classList.add('typing'); rot.textContent = '';
      let wi = 0, ci = 0, del = false;
      const tick = () => {
        const w = words[wi];
        if (!del) { rot.textContent = w.slice(0, ++ci); if (ci === w.length) { del = true; return setTimeout(tick, 1700); } return setTimeout(tick, 55 + Math.random() * 45); }
        rot.textContent = w.slice(0, --ci);
        if (ci === 0) { del = false; wi = (wi + 1) % words.length; return setTimeout(tick, 380); }
        setTimeout(tick, 26);
      };
      setTimeout(tick, 900);
    } else {
      rot.innerHTML = words.map(w => `<b>${w}</b>`).join('');
      const bs = [...rot.children]; let i = 0;
      const fit = () => { rot.style.width = bs[i].offsetWidth + 'px'; };
      bs[0].classList.add('cur'); fit(); fontsReady.then(fit); addEventListener('resize', fit);
      setInterval(() => {
        const prev = bs[i]; i = (i + 1) % bs.length; const cur = bs[i];
        cur.style.transition = 'none'; cur.classList.remove('cur', 'out'); void cur.offsetWidth; cur.style.transition = '';
        prev.classList.remove('cur'); prev.classList.add('out'); cur.classList.add('cur'); fit();
      }, 2800);
    }
  }

  /* reveal on scroll, staggered 80 ms */
  if (calm || !('IntersectionObserver' in window)) qa('.reveal').forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(ents => {
      let k = 0;
      ents.filter(e => e.isIntersecting)
        .sort((a, b) => (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left))
        .forEach(e => { e.target.style.setProperty('--d', (k++ * 80) + 'ms'); e.target.classList.add('in'); io.unobserve(e.target); });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
    qa('.reveal').forEach(el => io.observe(el));
  }

  /* one scroll loop: progress bar, nav state, back-to-top, hero and band parallax */
  const nav = q('#nav'), bar = q('.progress span'), topBtn = q('.top');
  const ink = q('.links .ink');
  const htext = q('.htext'), hmedia = q('.hmedia'), band = q('.band'), bandImg = q('.bandbg img');
  const moveInk = () => { const a = q('.links a.on'); if (a && ink) { ink.style.left = a.offsetLeft + 'px'; ink.style.width = a.offsetWidth + 'px'; } };
  let ticking = false;
  function frame() {
    ticking = false;
    const y = scrollY, vh = innerHeight, H = root.scrollHeight - vh;
    bar.style.transform = `scaleX(${H > 0 ? y / H : 0})`;
    nav.classList.toggle('scrolled', y > 150);
    nav.classList.toggle('hide', y > 150 && y < 350 && !root.classList.contains('menu-open'));
    topBtn.classList.toggle('show', y > 800);
    if (calm) return;
    if (htext && hmedia && y < vh * 1.3) {
      htext.style.transform = `translate3d(0,${(y * 0.22).toFixed(1)}px,0)`;
      htext.style.opacity = String(Math.max(0, 1 - y / (vh * 0.8)).toFixed(3));
      hmedia.style.transform = `translate3d(0,${(y * -0.1).toFixed(1)}px,0)`;
    }
    if (band && bandImg) {
      const b = band.getBoundingClientRect();
      if (b.bottom > 0 && b.top < vh) {
        const t = (b.top + b.height / 2 - vh / 2) / (vh / 2 + b.height / 2);
        bandImg.style.transform = `translate3d(0,${(t * -70).toFixed(1)}px,0) scale(1.08)`;
      }
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  addEventListener('resize', () => { frame(); moveInk(); });
  frame(); moveInk(); fontsReady.then(moveInk);

  /* mobile menu */
  const burger = q('.burger'), sheet = q('#sheet');
  const setMenu = open => { burger.setAttribute('aria-expanded', String(open)); sheet.classList.toggle('open', open); root.classList.toggle('menu-open', open); root.classList.toggle('locked', open); };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  qa('#sheet a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* hover plays a clip (cards on the first page, tiles on activity pages); the first tile plays by itself */
  qa('.card, .tile').forEach(el => {
    const v = q('video', el);
    if (!v) return;
    if (el.classList.contains('big')) { if (!calm) { v.autoplay = true; v.play().catch(() => {}); } return; }
    const play = () => { if (!calm) v.play().catch(() => {}); };
    const stop = () => v.pause();
    el.addEventListener('mouseenter', play); el.addEventListener('mouseleave', stop);
    el.addEventListener('focus', play); el.addEventListener('blur', stop);
  });

  /* first page: show one type of activity */
  const fbs = qa('.filters button');
  fbs.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f;
    fbs.forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    qa('[data-cat]').forEach(el => { el.hidden = f !== 'all' && el.dataset.cat !== f; el.classList.add('in'); });
    const cards = q('.cards'), also = q('.also');
    if (cards) cards.hidden = !qa('.card', cards).some(c => !c.hidden);
    if (also) also.hidden = !qa('.alist li', also).some(li => !li.hidden);
  }));

  /* activity page: viewer (native <dialog>: Esc closes, arrows move) */
  const lb = q('#lb');
  if (lb) {
    const tiles = qa('.gal .tile');
    const lbm = q('.lbmedia', lb), lbc = q('.lbcap span', lb), lbn = q('.lbcap em', lb);
    let li = 0;
    const show = i => {
      li = (i + tiles.length) % tiles.length;
      const d = tiles[li].dataset;
      lbm.innerHTML = d.type === 'video'
        ? `<video src="${d.src}" ${d.poster ? `poster="${d.poster}"` : ''} autoplay muted loop playsinline controls></video>`
        : `<img src="${d.src}" alt="">`;
      lbc.textContent = d.cap || ''; lbn.textContent = `${li + 1} / ${tiles.length}`;
      lbm.classList.remove('swap'); void lbm.offsetWidth; lbm.classList.add('swap');
    };
    const open = i => { show(i); lb.showModal(); root.classList.add('locked'); };
    tiles.forEach((t, i) => t.addEventListener('click', () => open(i)));
    lb.addEventListener('close', () => { lbm.innerHTML = ''; root.classList.remove('locked'); });
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    q('.lbx', lb).addEventListener('click', () => lb.close());
    q('.lbp', lb).addEventListener('click', () => show(li - 1));
    q('.lbn2', lb).addEventListener('click', () => show(li + 1));
    lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(li - 1); if (e.key === 'ArrowRight') show(li + 1); });
  }
})();
