/* NeoBee — ochi vii + balon „Cu ce te pot ajuta?”. Fara cookie-uri.
   Pe o pagina:  <script src="neobee/neobee-ochi.js" defer></script>
   Nu schimba nimic din NeoBee existent: cauta imaginile lui cu fata
   (neobee_front.png, neobee_fata.png), le pune varianta fara ochi (_ochi.png)
   si deseneaza deasupra doi ochi care se uita dupa cursor si clipesc.
   Clicul pe NeoBee isi pastreaza rolul; chatul se deschide din butonul 💬 de langa el. */
(function () {
  'use strict';
  const script = document.currentScript;
  const baza = script && script.src ? script.src.replace(/[^/]*$/, '') + '../' : '';
  // Pozitia ochilor in fiecare imagine, in procente din imagine.
  const OCHI = {
    neobee_front: [{ cx: 44.37, cy: 36.29, w: 8.44, h: 7.84 }, { cx: 69.57, cy: 36.29, w: 10.23, h: 8.18 }],
    neobee_fata: [{ cx: 29.05, cy: 36.92, w: 8.38, h: 7.83 }, { cx: 55.06, cy: 37.83, w: 11.27, h: 8.0 }],
    neobee_zbor_fata: [{ cx: 62.71, cy: 45.11, w: 7.92, h: 10.22 }, { cx: 78.96, cy: 52.22, w: 6.25, h: 9.33 }]
  };
  const TEXT = {
    fr: { intrebare: 'Comment puis-je vous aider ?', loc: 'Écrivez ici et appuyez sur Entrée', curand: 'Mon cerveau IA arrive bientôt ! En attendant, explorez FABRIKQ avec moi.', buton: 'Parler à NeoBee' },
    en: { intrebare: 'How can I help you?', loc: 'Type here and press Enter', curand: 'My AI brain is coming soon! Meanwhile, explore FABRIKQ with me.', buton: 'Talk to NeoBee' },
    ro: { intrebare: 'Cu ce te pot ajuta?', loc: 'Scrie aici și apasă Enter', curand: 'Creierul meu AI vine în curând! Până atunci, explorează FABRIKQ cu mine.', buton: 'Vorbește cu NeoBee' }
  };
  const limba = () => { const l = (document.documentElement.lang || 'fr').slice(0, 2); return TEXT[l] ? l : 'fr'; };

  const css = `
.nbo-ochi{position:fixed;left:0;top:0;z-index:9001;pointer-events:none;border-radius:50%;
  background:radial-gradient(ellipse,#e8ffff 0,#5ee9ff 38%,#14b8ff 66%,rgba(20,140,255,0) 72%);
  box-shadow:0 0 10px 2px rgba(60,210,255,.55);display:none;will-change:transform}
.nbo-buton{position:fixed;z-index:9002;width:34px;height:34px;border-radius:50%;border:2px solid #f5a623;background:#fff;
  font-size:17px;line-height:1;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45);display:none;padding:0}
.nbo-buton:focus-visible{outline:3px solid #3cf;outline-offset:2px}
.nbo-balon{position:fixed;z-index:9003;width:min(280px,calc(100vw - 32px));background:#fff;color:#123;border-radius:16px;
  padding:12px 14px;box-shadow:0 10px 32px rgba(0,0,0,.5);display:none;font:15px/1.4 system-ui,sans-serif}
.nbo-balon b{color:#d98200}
.nbo-balon input{width:100%;box-sizing:border-box;margin-top:8px;padding:8px 10px;border:2px solid #f5a623;border-radius:10px;font-size:15px}
.nbo-raspuns{margin-top:8px;color:#345}
#nbo-liber{position:fixed;left:0;top:0;z-index:8990;width:clamp(70px,8vw,105px);cursor:pointer;will-change:transform;-webkit-tap-highlight-color:transparent}
#nbo-liber img{display:block;width:100%;filter:drop-shadow(0 8px 12px rgba(0,20,60,.6));pointer-events:none}
#nbo-liber img.nbo-oglinda{position:absolute;left:0;top:0;transform:scaleX(-1);opacity:0}
#nbo-liber:hover img{filter:drop-shadow(0 0 14px #3cf)}
.nbo-spune{position:fixed;z-index:9002;max-width:min(260px,calc(100vw - 32px));background:#031c3dee;color:#e8f6ff;border:1px solid #69eaff;border-radius:14px;padding:9px 12px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 0 22px #25cfff55;pointer-events:none;opacity:0;transition:opacity .3s}
.nbo-spune.vizibil{opacity:1}
.nbo-inchide{position:absolute;right:8px;top:4px;border:0;background:none;font-size:18px;cursor:pointer;color:#678}`;

  let mx = innerWidth / 2, my = innerHeight / 2, clipire = 1;
  const urmarite = new Map(); // img -> [ochi1, ochi2]
  let buton, balon, deschis = false, ancora = null;

  function nume(src) { const m = /(neobee_(?:front|fata|zbor_fata))(_ochi)?\.png/.exec(src || ''); return m ? m[1] : null; }

  function cauta() {
    document.querySelectorAll('img').forEach(img => {
      const n = nume(img.getAttribute('src'));
      if (n && !urmarite.has(img)) {
        const e = [0, 1].map(() => { const d = document.createElement('i'); d.className = 'nbo-ochi'; document.body.appendChild(d); return d; });
        urmarite.set(img, e);
      }
    });
    urmarite.forEach((e, img) => { if (!img.isConnected) { e.forEach(d => d.remove()); urmarite.delete(img); } });
  }

  function vizibil(img, r) {
    if (r.width < 8 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
    if (img.checkVisibility) return img.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    return true;
  }

  // Dreptunghiul in care se vede imaginea (tine cont de object-fit: contain).
  function continut(img, r) {
    const nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh || getComputedStyle(img).objectFit !== 'contain') return r;
    const s = Math.min(r.width / nw, r.height / nh), w = nw * s, h = nh * s;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
  }

  function oglindit(img) {
    for (let el = img; el && el !== document.body; el = el.parentElement) {
      const t = getComputedStyle(el).transform;
      if (t && t.startsWith('matrix(') && parseFloat(t.slice(7)) < 0) return true;
    }
    return false;
  }

  function cadru() {
    let primul = null;
    urmarite.forEach((ochi, img) => {
      const src = img.getAttribute('src') || '', n = nume(src);
      if (n && !src.includes('_ochi')) img.setAttribute('src', src.replace(n + '.png', n + '_ochi.png'));
      const r0 = img.getBoundingClientRect();
      if (!n || !vizibil(img, r0)) { ochi.forEach(d => (d.style.display = 'none')); return; }
      if (!primul || r0.width * r0.height > primul.width * primul.height) primul = r0;
      const r = continut(img, r0), og = oglindit(img), w = r.width;
      OCHI[n].forEach((o, i) => {
        const cx = r.left + (og ? 100 - o.cx : o.cx) / 100 * r.width, cy = r.top + o.cy / 100 * r.height;
        const ow = o.w * 1.2 / 100 * r.width, oh = o.h * 1.2 / 100 * r.height;
        let dx = mx - cx, dy = my - cy; const d = Math.hypot(dx, dy) || 1, k = Math.min(d / 160, 1) * w * .035;
        const s = ochi[i].style;
        s.display = 'block'; s.width = ow + 'px'; s.height = oh + 'px'; s.opacity = img.style.opacity || '';
        s.transform = `translate(${cx - ow / 2 + dx / d * k}px,${cy - oh / 2 + dy / d * k}px) scaleY(${clipire})`;
      });
    });
    ancora = primul;
    if (buton) {
      if (ancora) {
        buton.style.display = deschis ? 'none' : 'block';
        buton.style.left = Math.min(ancora.right - 10, innerWidth - 42) + 'px';
        buton.style.top = Math.max(ancora.top + ancora.height * .08, 6) + 'px';
      } else { buton.style.display = 'none'; if (deschis) inchide(); }
      if (deschis && ancora) {
        const bw = balon.offsetWidth, st = ancora.right + 12 + bw < innerWidth ? ancora.right + 12 : ancora.left - bw - 12;
        balon.style.left = Math.max(16, st) + 'px';
        balon.style.top = Math.min(Math.max(ancora.top, 12), innerHeight - balon.offsetHeight - 12) + 'px';
      }
    }
    requestAnimationFrame(cadru);
  }


  /* NeoBee liber: pentru paginile unde NeoBee nu are alt rol (data-liber pe script).
     data-liber="#interior" = apare doar cand acea scena e pe ecran (ex. holul din index).
     Se plimba singur; cand te opresti vine langa tine; cand tastezi, dai clic
     sau derulezi repede, se retrage in colt ca sa nu te incurce. Clic = chat. */
  function liber() {
    const el = document.createElement('div'); el.id = 'nbo-liber';
    el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', TEXT[limba()].buton);
    const img = document.createElement('img'); img.alt = ''; img.src = baza + 'neobee_front_ochi.png';
    // a doua poza, in oglinda: la schimbarea directiei pozele se estompeaza una in alta (fara rasucire)
    const img2 = document.createElement('img'); img2.alt = ''; img2.className = 'nbo-oglinda'; img2.src = img.src;
    el.append(img, img2); document.body.appendChild(el);
    const IMG = { sta: baza + 'neobee_front_ochi.png', zboara: baza + 'neobee_zbor_fata_ochi.png' };
    const z = new Image(); z.src = IMG.zboara;
    let x = innerWidth - 150, y = innerHeight * .55, tx = x, ty = y, dir = 1, t = 0;
    let vx = 0, vy = 0, intoarcere = 1, zbor = false, ultim = performance.now();   // miscare lina: viteza si intoarcere treptata
    let ultimaMiscare = Date.now(), ocupat = 0, ultimScroll = 0;
    const lat = () => el.offsetWidth || 100, inalt = () => el.offsetHeight || 150;
    const colt = () => { tx = innerWidth - lat() - 24; ty = innerHeight - inalt() - 100; };
    const alege = () => { const m = 60; tx = m + Math.random() * (innerWidth - 2 * m - lat()); ty = 70 + Math.random() * Math.max(10, innerHeight - 220 - inalt()); };
    addEventListener('pointermove', () => (ultimaMiscare = Date.now()), { passive: true });
    addEventListener('keydown', () => { ocupat = Date.now(); colt(); });
    addEventListener('pointerdown', e => { if (!el.contains(e.target) && !balon.contains(e.target) && e.target !== buton) { ocupat = Date.now(); colt(); } });
    addEventListener('scroll', () => { const n = Date.now(); if (n - ultimScroll < 60) { ocupat = n; colt(); } ultimScroll = n; }, { passive: true });
    setInterval(() => {
      if (deschis || Date.now() - ocupat < 6000) return;
      if (Date.now() - ultimaMiscare > 6000) { tx = Math.min(Math.max(mx + 50, 20), innerWidth - lat() - 20); ty = Math.min(Math.max(my - 130, 60), innerHeight - inalt() - 100); }
      else { const r = Math.random();
        if (r < .4) alege();                                                                  // pleaca agale altundeva
        else if (r < .7) { tx = Math.min(Math.max(40, x + (Math.random() - .5) * 220), innerWidth - lat() - 40); ty = Math.min(Math.max(70, y + (Math.random() - .5) * 140), innerHeight - inalt() - 100); }   // se joaca prin apropiere
      }                                                                                       // altfel: sta si pluteste
    }, 4200);
    const deschide = () => { deschis = !deschis; balon.style.display = deschis ? 'block' : 'none'; if (deschis) { tx = x; ty = y; balon.querySelector('input').focus(); } };
    el.onclick = deschide; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); deschide(); } };
    const sel = script.getAttribute('data-liber'), scena = sel ? document.querySelector(sel) : null;
    const peEcran = () => !scena || (scena.getBoundingClientRect().width > 0 && (!scena.checkVisibility || scena.checkVisibility({ opacityProperty: true, visibilityProperty: true })));
    let era = true;
    // Mesajele scenei (ex. #message din hol) le spune NeoBee intr-o bula mica langa el, apoi dispare.
    const sursa = scena && scena.querySelector('#message'), spune = document.createElement('div');
    spune.className = 'nbo-spune'; spune.setAttribute('aria-live', 'polite'); document.body.appendChild(spune);
    let tSpune = 0;
    const arata = () => { if (!sursa || !sursa.textContent.trim()) return; spune.innerHTML = sursa.innerHTML; spune.classList.add('vizibil'); clearTimeout(tSpune); tSpune = setTimeout(() => spune.classList.remove('vizibil'), 6000); };
    if (sursa) { new MutationObserver(arata).observe(sursa, { childList: true, characterData: true, subtree: true }); }
    let aratatPrima = false;
    (function pas() {
      const e = peEcran(); if (e !== era) { era = e; el.style.display = e ? '' : 'none'; if (!e && deschis) inchide(); }
      t += .05; const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy);
      const acum = performance.now(), dt = Math.min((acum - ultim) / 1000, .05); ultim = acum;
      // spre tinta cu viteza limitata si accelerare blanda; incetineste frumos cand ajunge
      const vmax = Math.min(140, 40 + d * .9), ax = d > 1 ? dx / d * vmax - vx : -vx, ay = d > 1 ? dy / d * vmax - vy : -vy;
      vx += ax * Math.min(1, dt * 1.6); vy += ay * Math.min(1, dt * 1.6);
      x += vx * dt; y += vy * dt;
      const v = Math.hypot(vx, vy);
      if (!zbor && v > 45) zbor = true; else if (zbor && v < 18) zbor = false;          // fara palpaire intre poze
      const zboara = zbor; if (Math.abs(vx) > 25) dir = vx > 0 ? 1 : -1;
      intoarcere += ((zboara ? dir : 1) - intoarcere) * Math.min(1, dt * 6);              // se intoarce treptat, nu brusc
      const s = zboara ? IMG.zboara : IMG.sta; if (img.getAttribute('src') !== s) { img.setAttribute('src', s); img2.setAttribute('src', s); }
      const inclin = Math.max(-8, Math.min(8, vx / 14));
      const o = Math.min(1, Math.max(0, (1 - intoarcere) / 2)); img.style.opacity = 1 - o; img2.style.opacity = o;
      el.style.transform = `translate(${x}px,${y + Math.sin(t * .8) * 5}px) rotate(${inclin}deg)`;
      if (sursa) {
        if (era && !aratatPrima) { aratatPrima = true; arata(); }
        if (!era) { aratatPrima = false; spune.classList.remove('vizibil'); }
        const sw = spune.offsetWidth, bw = lat();
        spune.style.left = Math.min(Math.max(16, x + bw / 2 - sw / 2), innerWidth - sw - 16) + 'px';
        spune.style.top = Math.max(8, y - spune.offsetHeight - 6) + 'px';
        if (deschis) spune.classList.remove('vizibil');
      }
      requestAnimationFrame(pas);
    })();
  }

  function inchide() { deschis = false; balon.style.display = 'none'; }

  function porneste() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    // Imaginile fara ochi se incarca dinainte, ca sa nu clipeasca la schimbare.
    Object.keys(OCHI).forEach(n => { const i = new Image(); i.src = baza + n + '_ochi.png'; });
    const T = TEXT[limba()];
    buton = document.createElement('button');
    buton.className = 'nbo-buton'; buton.type = 'button'; buton.textContent = '💬';
    buton.title = T.buton; buton.setAttribute('aria-label', T.buton);
    balon = document.createElement('div'); balon.className = 'nbo-balon'; balon.setAttribute('role', 'dialog');
    balon.innerHTML = `<button class="nbo-inchide" type="button" aria-label="×">×</button><b>NeoBee :</b> ${T.intrebare} 🐝
      <input type="text" placeholder="${T.loc}" aria-label="${T.intrebare}"><div class="nbo-raspuns" aria-live="polite"></div>`;
    document.body.append(buton, balon);
    const intrare = balon.querySelector('input'), raspuns = balon.querySelector('.nbo-raspuns');
    buton.onclick = e => { e.stopPropagation(); deschis = !deschis; balon.style.display = deschis ? 'block' : 'none'; if (deschis) intrare.focus(); };
    balon.querySelector('.nbo-inchide').onclick = inchide;
    // Aici se va lega AI-ul de pe stup (releul mv.neobyte.fr). Pana atunci, raspuns scris dinainte.
    intrare.onkeydown = e => { if (e.key === 'Enter' && intrare.value.trim()) { raspuns.textContent = TEXT[limba()].curand; intrare.value = ''; } if (e.key === 'Escape') inchide(); };
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    addEventListener('touchstart', e => { const t = e.touches[0]; if (t) { mx = t.clientX; my = t.clientY; } }, { passive: true });
    setInterval(() => { clipire = .12; setTimeout(() => (clipire = 1), 140); }, 4200 + Math.random() * 1500);
    if (script && script.hasAttribute('data-liber')) liber();
    cauta(); setInterval(cauta, 500);
    requestAnimationFrame(cadru);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', porneste); else porneste();
})();
