/* NeoBee — componenta comuna, fara AI, fara cookie-uri.
   Pe o pagina:  <script src="neobee/neobee.js" data-auto data-salut="bunVenit" defer></script>
   Sau din cod:  const nb = NeoBee.creeaza({ laClic: nb => nb.intra() });
                 nb.spune('hol');  nb.mergi(.3, .6);  nb.intra();  nb.reia();
   Valorile vin din sinteza NeoBee (holul EXPO si escape game). */
(function (global) {
  'use strict';
  const script = document.currentScript;
  const dir = script && script.src ? script.src.replace(/[^/]*$/, '') : '';

  const IMPLICIT = {
    baza: dir + '../',                 // dosarul cu imaginile
    imagini: {
      front: 'neobee_front.png', fata: 'neobee_fata.png', profil: 'neobee_profil.png',
      back: 'neobee_back.png', zbor_spate: 'neobee_zbor_spate.png'
    },
    repaus: 'front',
    scena: null,                       // elementul in care ramane NeoBee; gol = tot ecranul
    pozitie: { dreapta: 28, jos: 120 }, // pixeli fata de marginile scenei
    pozitieTelefon: { dreapta: 18, jos: 150 },
    plutire: { sus: 7, durata: 2.8 },
    tinta: { x: .55, y: .5 },          // unde zboara la intrare (0–1 din scena)
    tragere: 'toate',                  // 'toate' | 'mouse' | false
    butonSunet: true,
    limba: null,                       // gol = limba paginii
    laClic: null,
    laDa: null,                        // la „Da” dupa un traseu; gol = secventa de intrare
    laNu: null,                        // la „Nu”; gol = se intoarce in coltul ei
    laIntrare: null                    // ruleaza la sfarsitul secventei, la 4000 ms
  };

  /* Secventa de intrare, din tabelul sintezei. */
  const INTRARE = t => [
    { t: 0, imagine: 'fata', stare: 'mers', spune: 'plecare' },
    { t: 320, imagine: 'profil', rotire: 'rotateY(12deg)' },
    { t: 640, imagine: 'back' },
    { t: 1050, imagine: 'zbor_spate', stare: 'zbor',
      muta: { x: t.x, y: t.y, durata: 2700, forma: 'scale(.37) rotate(-10deg)' } },
    { t: 3400, stare: 'disparitie' },
    { t: 4000, sfarsit: true }
  ];

  const css = `
.nb-albina{position:fixed;z-index:9000;width:clamp(86px,12.75vw,173px);height:clamp(120px,21vw,240px);transform-origin:center;perspective:600px;
  transition:left var(--nb-durata,0ms) cubic-bezier(.2,.6,.2,1),top var(--nb-durata,0ms) cubic-bezier(.2,.6,.2,1),transform var(--nb-durata,0ms) ease,opacity .4s}
.nb-corp{position:relative;display:block;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:18px;background:transparent;cursor:pointer;
  filter:drop-shadow(0 12px 18px #001d3d);-webkit-tap-highlight-color:transparent}
.nb-corp:focus-visible,.nb-sunet:focus-visible{outline:3px solid #fff;outline-offset:3px}
.nb-trasabil.nb-tactil .nb-corp{touch-action:none}
.nb-trasabil .nb-corp{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.nb-plutire{display:block;width:100%;height:100%}
.nb-plutire img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
.nb-oglinda .nb-plutire img{transform:scaleX(-1)}
.nb-repaus .nb-plutire{animation:nb-plutire var(--nb-ciclu,2.8s) ease-in-out infinite}
.nb-zbor .nb-plutire{animation:nb-leagan .5s ease-in-out infinite}
.nb-disparitie{opacity:0}
.nb-trag{transition:none;cursor:grabbing}.nb-trag .nb-corp{cursor:grabbing}
.nb-jet{position:absolute;z-index:-1;left:43%;top:68%;width:20%;height:80%;opacity:0;background:linear-gradient(#f8ffff,#2bdfff 17%,#137cff66 65%,transparent);
  filter:drop-shadow(0 0 17px #12d7ff);clip-path:polygon(40% 0,60% 0,100% 100%,0 100%);transform:rotate(18deg);transform-origin:top;pointer-events:none}
.nb-zbor .nb-jet{opacity:1;animation:nb-jet .18s infinite alternate}
.nb-sunet{position:absolute;right:-6px;top:-6px;display:grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid #62e8ff9c;border-radius:50%;
  background:#031e40d9;color:#fff;font-size:15px;line-height:1;cursor:pointer;opacity:.75}
.nb-sunet:hover{opacity:1}
.nb-zbor .nb-sunet,.nb-disparitie .nb-sunet{visibility:hidden}
.nb-bula{position:fixed;z-index:9001;left:0;top:0;box-sizing:border-box;width:min(290px,calc(100vw - 24px));padding:12px 16px;background:#031e40d9;
  border:1px solid #62e8ff9c;border-radius:18px;box-shadow:0 0 30px #00cfff32;color:#fff;font:14px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer;visibility:hidden;opacity:0}
.nb-bula.nb-vizibil{visibility:visible;opacity:1;animation:nb-urca .4s ease-out}
.nb-bula.nb-iese{visibility:visible;opacity:0;transition:opacity .7s;pointer-events:none}
.nb-bula .nb-nume{color:#ffce56}
.nb-alege{display:flex;gap:8px;margin-top:10px}
.nb-alege button{flex:1;min-height:36px;padding:6px 10px;border:1px solid #ffce56;border-radius:999px;background:transparent;color:#ffce56;font:700 13px system-ui,-apple-system,Segoe UI,sans-serif;cursor:pointer}
.nb-alege button:first-child{background:#ffce56;color:#03132a}
.nb-alege button:hover{filter:brightness(1.12)}
.nb-alege button:focus-visible{outline:3px solid #fff;outline-offset:2px}.nb-bula a{color:#58ddff}
@keyframes nb-plutire{0%,100%{transform:translateY(0)}50%{transform:translateY(calc(var(--nb-sus,7px)*-1))}}
@keyframes nb-leagan{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-4px) rotate(-2deg)}}
@keyframes nb-jet{from{opacity:.65}to{opacity:1}}
@keyframes nb-urca{from{opacity:0;translate:0 6px}to{opacity:1;translate:0 0}}
@media(max-width:650px){.nb-bula{width:min(215px,calc(100vw - 20px));padding:9px 12px;font-size:12px}}
@media(max-height:560px){.nb-albina{width:96px;height:150px}}
@media(prefers-reduced-motion:reduce){
  .nb-albina{transition-duration:.01ms}
  .nb-repaus .nb-plutire,.nb-zbor .nb-plutire,.nb-zbor .nb-jet,.nb-bula.nb-vizibil{animation:none}
  .nb-bula.nb-iese{transition:none}
}`;

  function adaugaStil() {
    if (document.getElementById('nb-stil')) return;
    const s = document.createElement('style');
    s.id = 'nb-stil'; s.textContent = css;
    document.head.appendChild(s);
  }

  /* Mesajele se incarca o singura data, din fisierul de langa componenta. */
  let mesajeGata = null;
  function incarcaMesaje() {
    if (mesajeGata) return mesajeGata;
    mesajeGata = new Promise(gata => {
      if (global.NeoBeeMesaje) return gata();
      const s = document.createElement('script');
      s.src = dir + 'neobee-mesaje.js';
      s.onload = s.onerror = () => gata();
      document.head.appendChild(s);
    });
    return mesajeGata;
  }

  const scapa = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* Lasa doar ingrosat, cursiv, rand nou si linkuri sigure. */
  function curata(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const voie = { STRONG: 1, B: 1, EM: 1, I: 1, BR: 1, A: 1 };
    (function treci(nod) {
      for (const el of [...nod.children]) {
        treci(el);
        if (!voie[el.tagName]) { el.replaceWith(...el.childNodes); continue; }
        const href = el.tagName === 'A' ? el.getAttribute('href') || '' : '';
        for (const a of [...el.attributes]) el.removeAttribute(a.name);
        if (el.tagName === 'A' && /^(https?:|mailto:|[./#]|[^:]*$)/i.test(href.trim())) {
          el.setAttribute('href', href.trim());
          if (/^https?:/i.test(href.trim())) { el.target = '_blank'; el.rel = 'noopener'; }
        }
      }
    })(tpl.content);
    return tpl.content;
  }

  /* Regula din escape game: 2,5 s + 55 ms/caracter, intre 4 s si 10 s. */
  const durataBula = n => Math.min(10000, Math.max(4000, 2500 + 55 * n));

  function citeste(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function scrie(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* fara memorie */ } }

  /* Zumzet: 196 si 199,5 Hz, tremur de aripi 34 Hz; ton si volum cresc cu viteza. */
  function faZumzet() {
    let ctx, master, osc = [];
    let viteza = .15;
    const aplica = () => {
      if (!ctx) return;
      const t = ctx.currentTime;
      master.gain.setTargetAtTime(.004 + .02 * viteza, t, .15);
      osc.forEach((o, i) => o.frequency.setTargetAtTime([196, 199.5][i] * (1 + .2 * viteza), t, .15));
    };
    return {
      porneste() {
        if (ctx) { ctx.resume(); return; }
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0;
        const tremur = ctx.createGain(); tremur.gain.value = .6;
        const lfo = ctx.createOscillator(), adancime = ctx.createGain();
        lfo.frequency.value = 34; adancime.gain.value = .4;
        lfo.connect(adancime); adancime.connect(tremur.gain); lfo.start();
        const filtru = ctx.createBiquadFilter(); filtru.type = 'lowpass'; filtru.frequency.value = 900;
        osc = [196, 199.5].map(f => {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
          o.connect(filtru); o.start(); return o;
        });
        filtru.connect(tremur); tremur.connect(master); master.connect(ctx.destination);
        aplica();
      },
      opreste() { if (ctx) ctx.suspend(); },
      viteza(v) { viteza = v; aplica(); },
      inchide() { if (ctx) ctx.close(); ctx = null; }
    };
  }

  function creeaza(setari) {
    adaugaStil();
    incarcaMesaje();
    const S = Object.assign({}, IMPLICIT, setari);
    S.imagini = Object.assign({}, IMPLICIT.imagini, setari && setari.imagini);
    const tel = matchMedia('(max-width:650px)');
    const tactil = S.tragere === 'toate';

    const albina = document.createElement('div');
    albina.className = 'nb-albina nb-repaus' + (S.tragere ? ' nb-trasabil' : '') + (tactil ? ' nb-tactil' : '');
    albina.style.setProperty('--nb-sus', S.plutire.sus + 'px');
    albina.style.setProperty('--nb-ciclu', S.plutire.durata + 's');
    albina.innerHTML = '<button type="button" class="nb-corp"><span class="nb-jet"></span><span class="nb-plutire"><img alt=""></span></button>';
    const corp = albina.querySelector('.nb-corp');
    const img = albina.querySelector('img');
    const bula = document.createElement('div');
    bula.className = 'nb-bula';
    bula.setAttribute('role', 'status');
    bula.setAttribute('aria-live', 'polite');

    Object.values(S.imagini).forEach(f => { new Image().src = S.baza + f; });
    document.body.append(albina, bula);

    const limba = () => {
      const m = global.NeoBeeMesaje || {};
      const l = (S.limba || document.documentElement.lang || 'fr').slice(0, 2).toLowerCase();
      return Object.assign({}, m.fr, m[l]);
    };
    let imagineCurenta = '';
    const faImagine = nume => { imagineCurenta = nume; img.src = S.baza + S.imagini[nume]; };
    faImagine(S.repaus);

    /* ---- pozitie ---- */
    let mutat = false;
    const scena = () => {
      if (S.scena) return S.scena.getBoundingClientRect();
      return { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight };
    };
    function pune(x, y) {
      const r = scena(), l = albina.offsetWidth, h = albina.offsetHeight;
      albina.style.left = Math.max(r.left, Math.min(x, r.right - l)) + 'px';
      albina.style.top = Math.max(r.top, Math.min(y, r.bottom - h)) + 'px';
      aseazaBula();
    }
    function acasa() {
      const r = scena(), p = tel.matches ? S.pozitieTelefon : S.pozitie;
      pune(r.right - p.dreapta - albina.offsetWidth, r.bottom - p.jos - albina.offsetHeight);
    }
    /* Bula sta sub NeoBee; daca nu incape, trece deasupra. */
    function aseazaBula() {
      const r = scena(), a = albina.getBoundingClientRect();
      const l = bula.offsetWidth, h = bula.offsetHeight, m = 10;
      let y = a.bottom + m;
      if (y + h > r.bottom - m) y = a.top - h - m;
      const x = Math.max(r.left + m, Math.min(a.left + a.width / 2 - l / 2, r.right - l - m));
      bula.style.left = x + 'px';
      bula.style.top = Math.max(r.top + m, y) + 'px';
    }

    /* ---- bula ---- */
    let tBula = null, tIese = null;
    function inchide() {
      clearTimeout(tBula);
      if (!bula.classList.contains('nb-vizibil')) return;
      bula.classList.remove('nb-vizibil');
      bula.classList.add('nb-iese');
      clearTimeout(tIese);
      tIese = setTimeout(() => { bula.classList.remove('nb-iese'); bula.textContent = ''; }, 700);
    }
    function spune(mesaj, opt) {
      opt = opt || {};
      return incarcaMesaje().then(() => {
        const L = limba();
        let t = Object.prototype.hasOwnProperty.call(L, mesaj) ? L[mesaj] : String(mesaj);
        for (const [k, v] of Object.entries(opt.date || {})) t = t.split('{' + k + '}').join(scapa(v));
        const nume = document.createElement('strong');
        nume.className = 'nb-nume'; nume.textContent = L.nume || 'NeoBee :';
        clearTimeout(tBula); clearTimeout(tIese);
        bula.classList.remove('nb-vizibil', 'nb-iese');
        bula.replaceChildren(nume, ' ', curata(t));
        /* Butoane de raspuns: bula ramane pana la alegere. */
        if (opt.butoane && opt.butoane.length) {
          opt.ramane = true;
          const rand = document.createElement('div');
          rand.className = 'nb-alege';
          for (const b of opt.butoane) {
            const x = document.createElement('button');
            x.type = 'button';
            x.textContent = L[b.text] || b.text;
            x.addEventListener('click', () => { inchide(); b.la(api); });
            rand.appendChild(x);
          }
          bula.appendChild(rand);
        }
        void bula.offsetWidth;
        bula.classList.add('nb-vizibil');
        aseazaBula();
        if (!opt.ramane) tBula = setTimeout(inchide, durataBula(bula.textContent.length - nume.textContent.length - 1));
      });
    }

    /* ---- stari si secvente ---- */
    const zumzet = faZumzet();
    const VITEZA = { repaus: .15, mers: .5, zbor: 1, disparitie: 0 };
    function stare(nume) {
      albina.classList.remove('nb-repaus', 'nb-mers', 'nb-zbor', 'nb-disparitie');
      albina.classList.add('nb-' + nume);
      zumzet.viteza(VITEZA[nume]);
      if (nume === 'repaus') { albina.style.transform = ''; albina.classList.remove('nb-oglinda'); }
      if (nume === 'disparitie') { albina.style.setProperty('--nb-durata', '550ms'); albina.style.transform = 'scale(.06)'; }
    }
    let ceasuri = [], incheie = null;
    function anuleaza() {
      ceasuri.forEach(clearTimeout); ceasuri = [];
      cancelAnimationFrame(rafId); rafId = 0;
      if (incheie) { const f = incheie; incheie = null; f(false); }
    }
    function aplica(p) {
      if (p.imagine) faImagine(p.imagine);
      if (p.stare) stare(p.stare);
      if (p.oglinda !== undefined) albina.classList.toggle('nb-oglinda', !!p.oglinda);
      if (p.rotire) { albina.style.setProperty('--nb-durata', '2700ms'); albina.style.transform = p.rotire; }
      if (p.spune) spune(p.spune, p.optiuni);
      if (p.muta) {
        const r = scena(), m = p.muta;
        mutat = true;
        albina.style.setProperty('--nb-durata', m.durata + 'ms');
        if (m.forma) albina.style.transform = m.forma;
        const x = r.left + r.width * m.x - albina.offsetWidth / 2;
        const y = r.top + r.height * m.y - albina.offsetHeight / 2;
        const l = albina.offsetWidth, h = albina.offsetHeight;
        albina.style.left = Math.max(r.left, Math.min(x, r.right - l)) + 'px';
        albina.style.top = Math.max(r.top, Math.min(y, r.bottom - h)) + 'px';
      }
    }
    function secventa(pasi) {
      anuleaza();
      return new Promise(gata => {
        incheie = gata;
        const ultim = Math.max(...pasi.map(p => p.t));
        for (const p of pasi) {
          ceasuri.push(setTimeout(() => {
            aplica(p);
            if (p.t === ultim) { incheie = null; ceasuri = []; gata(true); }
          }, p.t));
        }
      });
    }
    function reia() {
      anuleaza();
      albina.style.setProperty('--nb-durata', '0ms');
      mutat = false;
      stare('repaus');
      faImagine(S.repaus);
      acasa();
    }
    function intra() {
      return secventa(INTRARE(S.tinta)).then(ok => {
        if (ok && S.laIntrare) S.laIntrare(api);
        return ok;
      });
    }
    /* Se intoarce cu spatele, merge inapoi in coltul ei si saluta. */
    function intoarce() {
      const r = scena(), p = tel.matches ? S.pozitieTelefon : S.pozitie;
      const l = albina.offsetWidth, h = albina.offsetHeight, a = albina.getBoundingClientRect();
      const x = (r.right - p.dreapta - l / 2 - r.left) / r.width;
      const y = (r.bottom - p.jos - h / 2 - r.top) / r.height;
      const spreDreapta = r.left + r.width * x > a.left + a.width / 2;
      return secventa([
        { t: 0, imagine: 'profil', oglinda: spreDreapta, stare: 'mers' },
        { t: 320, imagine: 'back', oglinda: false },
        { t: 640, imagine: 'profil', oglinda: spreDreapta, muta: { x, y, durata: 1500 } },
        { t: 2140, imagine: S.repaus, stare: 'repaus', oglinda: false, spune: 'altaData' }
      ]).then(ok => { if (ok) mutat = false; return ok; });
    }
    function mergi(x, y) {
      const r = scena(), a = albina.getBoundingClientRect();
      const spreDreapta = r.left + r.width * x > a.left + a.width / 2;
      return secventa([
        { t: 0, imagine: 'profil', oglinda: spreDreapta, stare: 'mers', muta: { x, y, durata: 1200 } },
        { t: 1200, imagine: S.repaus, stare: 'repaus' }
      ]);
    }

    /* ---- inregistrare si redare ----
       Un traseu: { v:1, durata, puncte:[[ms, x, y]], poze:[[ms, imagine, oglinda]] }
       x si y sunt centrul lui NeoBee, ca parte din scena (0–1), deci merge pe orice ecran. */
    let inreg = null, rafId = 0;
    const rot = v => Math.round(v * 1000) / 1000;
    const acum = () => Math.round(performance.now() - inreg.start);
    function centru() {
      const r = scena(), a = albina.getBoundingClientRect();
      return [rot((a.left + a.width / 2 - r.left) / r.width), rot((a.top + a.height / 2 - r.top) / r.height)];
    }
    function puneCentru(x, y) {
      const r = scena();
      pune(r.left + r.width * x - albina.offsetWidth / 2, r.top + r.height * y - albina.offsetHeight / 2);
    }
    function noteaza(fortat) {
      const t = acum(), u = inreg.puncte[inreg.puncte.length - 1];
      if (fortat || t - u[0] >= 40) inreg.puncte.push([t, ...centru()]);
    }
    function poza(nume, oglinda) {
      albina.style.transform = '';
      faImagine(nume);
      stare(nume === 'zbor_spate' ? 'zbor' : 'mers');
      albina.classList.toggle('nb-oglinda', !!oglinda);
      if (inreg) inreg.poze.push([acum(), nume, oglinda ? 1 : 0]);
    }
    function inregistreaza() {
      anuleaza();
      albina.style.setProperty('--nb-durata', '0ms');
      inreg = { start: performance.now(), puncte: [], poze: [] };
      inreg.puncte.push([0, ...centru()]);
      inreg.poze.push([0, imagineCurenta, albina.classList.contains('nb-oglinda') ? 1 : 0]);
    }
    function opresteInregistrarea() {
      if (!inreg) return null;
      noteaza(true);
      const traseu = { v: 1, durata: acum(), puncte: inreg.puncte, poze: inreg.poze };
      inreg = null;
      stare('repaus'); faImagine(S.repaus);
      return traseu;
    }
    /* Fara poze alese, imaginea urmeaza directia: profil in lateral, spate in sus, fata in jos. */
    function pozaDupaDirectie(dir) {
      if (dir === 'stai') { stare('repaus'); faImagine(S.repaus); }
      else if (dir === 'sus') poza('back');
      else if (dir === 'jos') poza('fata');
      else poza('profil', dir === 'dreapta');
    }
    function reda(traseu) {
      anuleaza();
      const P = traseu && traseu.puncte;
      if (!P || !P.length) return Promise.resolve(false);
      const Z = traseu.poze || [], auto = Z.length <= 1;
      albina.style.setProperty('--nb-durata', '0ms');
      albina.style.transform = '';
      mutat = true;
      return new Promise(gata => {
        incheie = gata;
        const t0 = performance.now();
        let i = 0, prev = null, ultima = '';
        const pas = () => {
          const t = performance.now() - t0;
          while (i < P.length - 2 && P[i + 1][0] <= t) i++;
          const a = P[i], b = P[Math.min(i + 1, P.length - 1)];
          const k = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 1;
          const x = a[1] + (b[1] - a[1]) * k, y = a[2] + (b[2] - a[2]) * k;
          puneCentru(x, y);
          if (auto) {
            if (!prev) prev = { x, y, t };
            else if (t - prev.t >= 80) {
              const r = scena(), dx = (x - prev.x) * r.width, dy = (y - prev.y) * r.height;
              const dir = Math.hypot(dx, dy) / (t - prev.t) < .05 ? 'stai'
                : Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'dreapta' : 'stanga') : (dy < 0 ? 'sus' : 'jos');
              if (dir !== ultima) { ultima = dir; pozaDupaDirectie(dir); }
              prev = { x, y, t };
            }
          } else {
            let z = null;
            for (const q of Z) if (q[0] <= t) z = q;
            const cheie = z ? z[1] + z[2] : '';
            if (z && cheie !== ultima) { ultima = cheie; poza(z[1], z[2]); }
          }
          if (t >= (traseu.durata || P[P.length - 1][0])) {
            rafId = 0; incheie = null;
            stare('repaus'); faImagine(S.repaus);
            albina.classList.remove('nb-oglinda');
            /* La oprire sta cu fata si saluta; traseu.spune: false il lasa tacut. */
            if (traseu.spune !== false) {
              if (traseu.spune) spune(traseu.spune);
              else spune('prezentare', { butoane: [
                { text: 'da', la: () => (S.laDa ? S.laDa(api) : intra()) },   // Da: merge inainte, spre poarta
                { text: 'nu', la: () => (S.laNu ? S.laNu(api) : intoarce()) } // Nu: se intoarce in coltul ei
              ] });
            }
            gata(true);
            return;
          }
          rafId = requestAnimationFrame(pas);
        };
        rafId = requestAnimationFrame(pas);
      });
    }

    /* ---- tragere ---- */
    let trag = null, faraClic = false;
    corp.addEventListener('pointerdown', e => {
      if (!S.tragere || trag) return;
      const mouse = e.pointerType === 'mouse';
      if (mouse ? e.button !== 0 : S.tragere !== 'toate') return;
      const a = albina.getBoundingClientRect();
      trag = { id: e.pointerId, x: e.clientX, y: e.clientY, l: a.left, t: a.top, prag: mouse ? 3 : 6, mutat: false };
      corp.setPointerCapture(e.pointerId);
    });
    corp.addEventListener('pointermove', e => {
      if (!trag || e.pointerId !== trag.id) return;
      const dx = e.clientX - trag.x, dy = e.clientY - trag.y;
      if (!trag.mutat) {
        if (Math.hypot(dx, dy) < trag.prag) return;
        trag.mutat = true;
        anuleaza();                    // tragerea anuleaza secventa pornita
        albina.classList.add('nb-trag');
        albina.style.setProperty('--nb-durata', '0ms');
        if (!inreg) { stare('repaus'); faImagine(S.repaus); }
        mutat = true;
      }
      pune(trag.l + dx, trag.t + dy);
      if (inreg) noteaza();
      e.preventDefault();
    });
    function gataTrag(e) {
      if (!trag || e.pointerId !== trag.id) return;
      faraClic = trag.mutat;
      trag = null;
      albina.classList.remove('nb-trag');
      setTimeout(() => { faraClic = false; }, 0);
    }
    corp.addEventListener('pointerup', gataTrag);
    corp.addEventListener('pointercancel', gataTrag);
    corp.addEventListener('lostpointercapture', gataTrag);
    corp.addEventListener('dragstart', e => e.preventDefault());
    corp.addEventListener('click', () => { if (!faraClic && S.laClic) S.laClic(api); });

    /* ---- sunet: oprit la pornire, alegerea ramane in browser ---- */
    let sunetPornit = citeste('neobee-sunet') === '1';
    let btnSunet = null;
    function deseneazaSunet() {
      if (!btnSunet) return;
      const L = limba(), t = sunetPornit ? L.sunetPornit : L.sunetOprit;
      btnSunet.textContent = sunetPornit ? '🔊' : '🔇';
      btnSunet.setAttribute('aria-label', t || 'Son');
      btnSunet.setAttribute('aria-pressed', String(sunetPornit));
      btnSunet.title = t || '';
    }
    function sunet(pornit) {
      sunetPornit = !!pornit;
      scrie('neobee-sunet', sunetPornit ? '1' : '0');
      if (sunetPornit) zumzet.porneste(); else zumzet.opreste();
      deseneazaSunet();
    }
    if (S.butonSunet) {
      btnSunet = document.createElement('button');
      btnSunet.type = 'button'; btnSunet.className = 'nb-sunet';
      btnSunet.addEventListener('click', () => sunet(!sunetPornit));
      albina.appendChild(btnSunet);
    }
    /* Browserul cere un gest inainte de sunet, deci reluam la primul clic sau tasta. */
    const primulGest = () => { if (sunetPornit) zumzet.porneste(); };
    addEventListener('pointerdown', primulGest, { once: true });
    addEventListener('keydown', primulGest, { once: true });
    const vizibil = () => { if (!sunetPornit) return; if (document.hidden) zumzet.opreste(); else zumzet.porneste(); };
    document.addEventListener('visibilitychange', vizibil);

    /* ---- restul ---- */
    bula.addEventListener('click', e => { if (!e.target.closest('a,button')) inchide(); });
    const tasta = e => { if (e.key === 'Escape') inchide(); };
    document.addEventListener('keydown', tasta);
    const redimensionare = () => {
      if (mutat) { const a = albina.getBoundingClientRect(); pune(a.left, a.top); } else acasa();
    };
    addEventListener('resize', redimensionare);

    function destroy() {
      anuleaza(); clearTimeout(tBula); clearTimeout(tIese);
      removeEventListener('resize', redimensionare);
      removeEventListener('pointerdown', primulGest);
      removeEventListener('keydown', primulGest);
      document.removeEventListener('keydown', tasta);
      document.removeEventListener('visibilitychange', vizibil);
      zumzet.inchide(); albina.remove(); bula.remove();
    }

    acasa();
    img.addEventListener('load', aseazaBula, { once: true });
    incarcaMesaje().then(() => {
      corp.setAttribute('aria-label', limba().eticheta || 'NeoBee');
      deseneazaSunet();
    });

    const api = {
      spune, inchide, intra, mergi, secventa, reia, sunet, stare, destroy,
      inregistreaza, opresteInregistrarea, poza, reda, intoarce,
      /* Muta NeoBee cu dx, dy pixeli (sagetile de joc); se noteaza si in inregistrare. */
      muta(dx, dy) {
        anuleaza();
        const a = albina.getBoundingClientRect();
        albina.style.setProperty('--nb-durata', '0ms');
        albina.style.transform = '';
        mutat = true;
        pune(a.left + dx, a.top + dy);
        if (inreg) noteaza();
      },
      seInregistreaza: () => !!inreg,
      seteazaLimba(l) { S.limba = l; corp.setAttribute('aria-label', limba().eticheta || 'NeoBee'); deseneazaSunet(); },
      albina, bula
    };
    return api;
  }

  global.NeoBee = { creeaza, durataBula };

  if (script && script.hasAttribute('data-auto')) {
    const porneste = () => {
      const nb = creeaza({ laClic: n => n.spune(script.dataset.salut || 'bunVenit') });
      global.NeoBee.activ = nb;
      if (script.dataset.salut) nb.spune(script.dataset.salut);
    };
    if (document.body) porneste(); else addEventListener('DOMContentLoaded', porneste);
  }
})(window);
