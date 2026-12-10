/* Dália — interações da página */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const D = window.DALIA;
  const mobile = () => innerWidth <= 680;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  /* ---------- abertura ---------- */
  const lf = desenharFlor($('#loaderFlower'));
  lf.petalas.forEach((p, i) => { p.style.animationDelay = (i * 22) + 'ms'; });
  let carregou = false, tempo = false;
  const sair = () => { if (carregou && tempo) { $('#loader').classList.add('sai'); document.body.classList.add('pronto'); } };
  setTimeout(() => { tempo = true; sair(); }, 1700);

  /* ---------- cursor pétala ---------- */
  const cur = $('#cursor');
  let cx = -100, cy = -100, tx = -100, ty = -100;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY; cur.classList.add('on');
    cur.classList.toggle('grande', !!e.target.closest('button, a, .card, .giro__visor, .cam'));
  });
  (function anda() { cx = lerp(cx, tx, .22); cy = lerp(cy, ty, .22); cur.style.translate = `${cx}px ${cy}px`; requestAnimationFrame(anda); })();

  /* ---------- topo some ao descer ---------- */
  let ultimoY = 0;
  const topo = $('#topo');

  /* ---------- 1. herói: quadros do vídeo seguem a rolagem ---------- */
  const N_FLOR = 73;
  const canvas = $('#heroCanvas'), ctx = canvas.getContext('2d');
  const quadros = [];
  let quadroAtual = -1, corFundo = '#EAE0D3';
  const src = i => `assets/flor/f${String(i + 1).padStart(3, '0')}.webp`;
  function carregarQuadro(i) {
    if (quadros[i]) return quadros[i];
    const im = new Image(); im.decoding = 'async'; im.src = src(i);
    quadros[i] = im; return im;
  }
  const primeiro = carregarQuadro(0);
  primeiro.onload = () => {
    // cor do linho, para emendar a imagem com o fundo no celular
    const c = document.createElement('canvas'); c.width = 8; c.height = 8;
    const x = c.getContext('2d'); x.drawImage(primeiro, 0, 0, primeiro.width, 30, 0, 0, 8, 8);
    const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
    for (let k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; b += d[k + 2]; }
    const n = d.length / 4; corFundo = `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`;
    carregou = true; sair(); desenhar(0, true);
    for (let i = 1; i < N_FLOR; i++) carregarQuadro(i);
  };
  primeiro.onerror = () => { carregou = true; sair(); };
  setTimeout(() => { carregou = true; sair(); }, 4000);

  function ajustarCanvas() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
    quadroAtual = -1; desenhar(alvoQuadro, true);
  }
  let alvoQuadro = 0;
  function desenhar(i, forca) {
    i = clamp(Math.round(i), 0, N_FLOR - 1);
    let im = quadros[i];
    if (!im || !im.complete || !im.naturalWidth) { // usa o quadro pronto mais próximo
      for (let k = 1; k < N_FLOR; k++) {
        const a = quadros[i - k], b = quadros[i + k];
        if (a && a.complete && a.naturalWidth) { im = a; break; }
        if (b && b.complete && b.naturalWidth) { im = b; break; }
      }
    }
    if (!im || !im.naturalWidth || (!forca && i === quadroAtual)) return;
    quadroAtual = i;
    const W = canvas.width, H = canvas.height, iw = im.naturalWidth, ih = im.naturalHeight;
    ctx.fillStyle = corFundo; ctx.fillRect(0, 0, W, H);
    let s, x, y;
    if (W / H < .9) { // retrato: o bolo na metade de baixo
      s = Math.max((H * .6) / ih, (W * 1.5) / iw);
      x = W / 2 - iw * s / 2; y = H * .69 - ih * s / 2;
    } else { // paisagem: o bolo à direita, o texto à esquerda
      s = Math.max(H * 1.04 / ih, (W * .62) / iw);
      x = W * .64 - iw * s / 2; x = Math.min(x, W - iw * s + W * .08); y = (H - ih * s) / 2;
    }
    ctx.drawImage(im, x, y, iw * s, ih * s);
    if (x > 0) { // emenda suave à esquerda
      const k = 180 * (W / canvas.clientWidth);
      const g = ctx.createLinearGradient(x, 0, x + k, 0);
      g.addColorStop(0, corFundo); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 1, 0, k + 1, H);
    }
    const dir = x + iw * s;
    if (dir < W) {
      const k = 180 * (W / canvas.clientWidth);
      const g = ctx.createLinearGradient(dir - k, 0, dir, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, corFundo);
      ctx.fillStyle = g; ctx.fillRect(dir - k, 0, k + 1, H);
      ctx.fillStyle = corFundo; ctx.fillRect(dir, 0, W - dir, H);
    }
    if (y > 0) { // emenda suave no topo
      const g = ctx.createLinearGradient(0, y, 0, y + 140 * (W / canvas.clientWidth));
      g.addColorStop(0, corFundo); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y - 1, W, 141 * (W / canvas.clientWidth));
    }
  }

  const heroi = $('.heroi'), falas = $$('.fala');
  const janelas = [[-.2, .16], [.2, .4], [.44, .64], [.74, 1.2]];
  function rolarHeroi() {
    const r = heroi.getBoundingClientRect();
    const total = heroi.offsetHeight - innerHeight;
    const p = clamp(-r.top / total, 0, 1);
    alvoQuadro = clamp(p / .78, 0, 1) * (N_FLOR - 1);
    falas.forEach((f, i) => {
      const [a, b] = janelas[i];
      const entra = clamp((p - a) / .06, 0, 1), sai = clamp((b - p) / .06, 0, 1);
      const v = Math.min(entra, sai);
      f.style.opacity = v;
      f.style.transform = `translateY(${(1 - v) * (p < (a + b) / 2 ? 30 : -30)}px)`;
      f.style.visibility = v > 0 ? 'visible' : 'hidden';
    });
    $('.heroi__rolar').style.opacity = 1 - clamp(p / .08, 0, 1);
  }
  let quadroSuave = 0;
  (function loopHeroi() {
    quadroSuave = lerp(quadroSuave, alvoQuadro, .18);
    if (Math.abs(quadroSuave - alvoQuadro) < .05) quadroSuave = alvoQuadro;
    desenhar(quadroSuave);
    requestAnimationFrame(loopHeroi);
  })();

  /* ---------- 2. frase em curva ---------- */
  const curvaTexto = $('#curvaTexto'), curva = $('.curva');
  function rolarCurva() {
    const r = curva.getBoundingClientRect();
    const p = clamp(1 - (r.top + r.height) / (innerHeight + r.height), 0, 1);
    curvaTexto.setAttribute('startOffset', (-p * 45) + '%');
  }

  /* ---------- 3. sabores ---------- */
  const sab = $('#sabores'), sabImg = $('#saborImg'), lista = $('#saborLista');
  let sabAtual = 0, sabTimer = null, sabMexeu = false;
  D.sabores.forEach((s, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button aria-pressed="${i === 0}"><img src="assets/img/${s.img}.webp" alt=""><span>${s.palavra}</span></button>`;
    li.firstChild.addEventListener('click', () => { sabMexeu = true; trocarSabor(i); });
    lista.appendChild(li);
  });
  D.sabores.forEach(s => { const im = new Image(); im.src = `assets/img/${s.img}.webp`; });
  function aplicarCores(s) {
    sab.style.setProperty('--fundo', s.fundo); sab.style.setProperty('--tinta', s.tinta); sab.style.setProperty('--texto', s.texto);
    if (s.texto !== '#3A241D') sab.setAttribute('data-escuro', ''); else sab.removeAttribute('data-escuro');
  }
  aplicarCores(D.sabores[0]);
  function trocarSabor(i) {
    if (i === sabAtual) return;
    const dir = i > sabAtual ? 1 : -1;
    sabAtual = i; const s = D.sabores[i];
    $$('button', lista).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    aplicarCores(s);
    const pal = $('#saborPalavra');
    pal.animate([{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: `translateX(${-dir * 120}px)` }], { duration: 350, easing: 'ease-in', fill: 'forwards' })
      .onfinish = () => { pal.textContent = s.palavra; pal.animate([{ opacity: 0, transform: `translateX(${dir * 120}px)` }, { opacity: 1, transform: 'translateX(0)' }], { duration: 600, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'forwards' }); };
    sabImg.animate([{ opacity: 1, transform: 'translateY(0) rotate(0) scale(1)' }, { opacity: 0, transform: `translateY(60px) rotate(${dir * 14}deg) scale(.85)` }], { duration: 380, easing: 'ease-in', fill: 'forwards' })
      .onfinish = () => {
        sabImg.src = `assets/img/${s.img}.webp`; sabImg.alt = 'Fatia de ' + s.nome.toLowerCase();
        sabImg.animate([{ opacity: 0, transform: `translateY(-80px) rotate(${-dir * 18}deg) scale(.85)` }, { opacity: 1, transform: 'translateY(0) rotate(0) scale(1)' }], { duration: 800, easing: 'cubic-bezier(.22,1.2,.36,1)', fill: 'forwards' });
      };
    const info = $('.sabores__info');
    info.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 250, fill: 'forwards' }).onfinish = () => {
      $('#saborNum').textContent = `0${i + 1} / 0${D.sabores.length}`;
      $('#saborNome').textContent = s.nome; $('#saborDesc').textContent = s.desc; $('#saborPreco').textContent = s.preco;
      $('#saborBtn').dataset.produto = s.nome;
      info.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, fill: 'forwards' });
    };
  }
  // passa sozinho enquanto ninguém mexe
  new IntersectionObserver(([e]) => {
    clearInterval(sabTimer);
    if (e.isIntersecting && !calmo) sabTimer = setInterval(() => { if (!sabMexeu) trocarSabor((sabAtual + 1) % D.sabores.length); }, 4200);
  }, { threshold: .5 }).observe(sab);
  // arrastar para o lado troca o sabor
  let sx = null;
  sab.addEventListener('pointerdown', e => { sx = e.clientX; });
  sab.addEventListener('pointerup', e => {
    if (sx === null) return; const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 60) { sabMexeu = true; trocarSabor((sabAtual + (dx < 0 ? 1 : -1) + D.sabores.length) % D.sabores.length); }
  });
  // a fatia acompanha o mouse
  sab.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = sab.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
    $('.sabores__fatia').style.transform = `perspective(900px) rotateY(${nx * 14}deg) rotateX(${-ny * 10}deg) translate(${nx * 20}px, ${ny * 14}px)`;
  });

  /* ---------- 4. giro: arraste para girar ---------- */
  const N_GIRO = 60, gc = $('#giroCanvas'), gx = gc.getContext('2d'), giro = [];
  let giroPos = 0, giroVel = 0, arrastando = false, giroVisto = false, giroUltX = 0, giroAuto = true;
  function carregarGiro() {
    if (giroVisto) return; giroVisto = true;
    for (let i = 0; i < N_GIRO; i++) { const im = new Image(); im.src = `assets/giro/g${String(i + 1).padStart(3, '0')}.webp`; giro[i] = im; if (i === 0) im.onload = () => desenharGiro(true); }
  }
  let giroQuadro = -1;
  function desenharGiro(forca) {
    const L = N_GIRO * 2 - 2; // vai e volta
    let p = ((Math.round(giroPos) % L) + L) % L;
    const i = p < N_GIRO ? p : L - p;
    const im = giro[i];
    if (!im || !im.complete || !im.naturalWidth || (i === giroQuadro && !forca)) return;
    giroQuadro = i;
    gx.clearRect(0, 0, gc.width, gc.height);
    const s = gc.width / im.naturalWidth * 1.02;
    gx.drawImage(im, (gc.width - im.naturalWidth * s) / 2, (gc.height - im.naturalHeight * s) / 2 + 10, im.naturalWidth * s, im.naturalHeight * s);
    $('#giroRange').value = i / (N_GIRO - 1) * 100;
  }
  const visor = $('#giroVisor');
  visor.addEventListener('pointerdown', e => { if (e.target.type === 'range') return; arrastando = true; giroAuto = false; giroUltX = e.clientX; visor.setPointerCapture(e.pointerId); $('#giroDica').classList.add('some'); });
  visor.addEventListener('pointermove', e => { if (!arrastando) return; const dx = e.clientX - giroUltX; giroUltX = e.clientX; giroVel = dx * .14; giroPos += dx * .14; });
  visor.addEventListener('pointerup', () => { arrastando = false; });
  visor.addEventListener('pointercancel', () => { arrastando = false; });
  $('#giroRange').addEventListener('input', e => { giroAuto = false; giroVel = 0; giroPos = e.target.value / 100 * (N_GIRO - 1); $('#giroDica').classList.add('some'); });
  let giroNaTela = false;
  new IntersectionObserver(([e]) => { giroNaTela = e.isIntersecting; if (giroNaTela) carregarGiro(); }, { rootMargin: '400px' }).observe(visor);
  (function loopGiro() {
    if (giroNaTela) {
      if (!arrastando) { giroPos += giroVel; giroVel *= .94; if (giroAuto && !calmo) giroPos += .16; }
      desenharGiro();
    }
    requestAnimationFrame(loopGiro);
  })();

  /* ---------- 5. por dentro do bolo ---------- */
  const palco = $('#camadasPalco'), linhas = $('#camadasLinhas'), camLista = $('#camadasLista'), camSec = $('#camadas');
  const ns = 'http://www.w3.org/2000/svg';
  D.camadas.forEach((c, i) => {
    const ponto = document.createElement('span'); ponto.className = 'camadas__ponto';
    ponto.style.left = c.x + '%'; ponto.style.top = c.y + '%'; palco.appendChild(ponto);
    const linha = document.createElementNS(ns, 'line');
    linha.setAttribute('x1', c.x); linha.setAttribute('y1', c.y * .75);
    linha.setAttribute('x2', c.lado === 'esq' ? -4 : 104); linha.setAttribute('y2', c.cy * .75);
    linha.style.transitionDelay = (i * .15) + 's';
    linhas.appendChild(linha);
    const li = document.createElement('li');
    li.innerHTML = `<button class="cam"><img src="assets/img/${c.img}.webp" alt=""><div><b>${c.nome}</b><span>${c.txt}</span></div></button>`;
    const b = li.firstChild;
    b.style.transitionDelay = (.3 + i * .15) + 's';
    b.addEventListener('click', () => { $$('.cam').forEach(x => x.classList.remove('ativa')); b.classList.add('ativa'); ponto.animate([{ scale: 1 }, { scale: 2 }, { scale: 1 }], { duration: 700 }); });
    camLista.appendChild(li);
    b._lado = c.lado; b._cy = c.cy;
  });
  function posicionarCamadas() {
    $$('.cam').forEach(b => {
      if (mobile()) { b.style.left = b.style.right = b.style.top = ''; return; }
      const pr = palco.getBoundingClientRect(), sr = camSec.getBoundingClientRect();
      const top = pr.top - sr.top + pr.height * b._cy / 100;
      b.style.top = top + 'px'; b.style.marginTop = (-b.offsetHeight / 2) + 'px';
      if (b._lado === 'esq') { b.style.left = (pr.left - sr.left - 250) + 'px'; } else { b.style.left = (pr.right - sr.left + 20) + 'px'; }
    });
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting) camSec.classList.add('vivo'); }, { threshold: .3 }).observe(palco);

  /* ---------- 6. vitrine em órbita ---------- */
  const cena = $('#orbitaCena'), orbita = $('#orbita'), grade = $('#grade');
  const cards = D.produtos.map((p, i) => {
    const b = document.createElement('button');
    b.className = 'card'; b.dataset.cat = p.cat; b.dataset.i = i;
    b.innerHTML = `<img src="assets/img/${p.img}-p.webp" alt="${p.nome}" loading="lazy" draggable="false"><div class="card__txt"><small>${p.tag}</small><strong>${p.nome}</strong></div>` +
      (p.extra ? `<span class="card__selo" title="${p.extra.rotulo}">${p.extra.tipo === 'video' ? '▶' : p.extra.tipo === 'giro' ? '↻' : '◎'}</span>` : '');
    return b;
  });
  cards.forEach(c => cena.appendChild(c));
  let atual = 0, alvo = 0, orbVel = 0, orbArr = false, orbX = 0, orbMoveu = 0, filtro = 'todos';
  const n = cards.length;
  function desenharOrbita(t) {
    const R = mobile() ? 300 : Math.min(620, innerWidth * .42);
    const passo = (Math.PI * 2) / n;
    cards.forEach((c, i) => {
      let d = i - atual; d = ((d % n) + n + n / 2) % n - n / 2; // distância circular
      const th = d * passo;
      const x = Math.sin(th) * R, z = (Math.cos(th) - 1) * R * .9;
      const y = Math.sin(t / 900 + i * 1.7) * 8 + Math.abs(d) * 6;
      const ry = -th * 32;
      const frente = Math.cos(th);
      c.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${ry}deg)`;
      c.style.zIndex = Math.round(100 + frente * 100);
      if (!c.classList.contains('fora')) c.style.opacity = clamp(.25 + frente * .9, 0, 1);
    });
  }
  (function loopOrbita(t) {
    if (!grade.hidden) return requestAnimationFrame(loopOrbita);
    if (!orbArr) { orbVel *= .9; alvo += orbVel; if (Math.abs(orbVel) < .002) alvo = lerp(alvo, Math.round(alvo), .12); }
    atual = lerp(atual, alvo, .14);
    desenharOrbita(t || 0);
    requestAnimationFrame(loopOrbita);
  })();
  orbita.addEventListener('pointerdown', e => { if (e.target.closest('.orbita__seta')) return; orbArr = true; orbX = e.clientX; orbMoveu = 0; orbVel = 0; });
  addEventListener('pointermove', e => { if (!orbArr) return; const dx = e.clientX - orbX; orbX = e.clientX; orbMoveu += Math.abs(dx); const v = -dx / (mobile() ? 220 : 320); alvo += v; orbVel = v; });
  addEventListener('pointerup', () => { orbArr = false; });
  cena.addEventListener('click', e => {
    const c = e.target.closest('.card'); if (!c || orbMoveu > 8) return;
    const i = +c.dataset.i;
    let d = i - Math.round(alvo); d = ((d % n) + n + n / 2) % n - n / 2;
    if (Math.abs(d) < .5) abrirDetalhe(i); else alvo = Math.round(alvo) + d;
  });
  $('#orbitaAnt').addEventListener('click', () => { alvo = Math.round(alvo) - 1; });
  $('#orbitaProx').addEventListener('click', () => { alvo = Math.round(alvo) + 1; });
  orbita.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') alvo = Math.round(alvo) - 1; if (e.key === 'ArrowRight') alvo = Math.round(alvo) + 1; });

  $$('.chip').forEach(ch => ch.addEventListener('click', () => {
    filtro = ch.dataset.filtro;
    $$('.chip').forEach(x => { x.classList.toggle('is-on', x === ch); x.setAttribute('aria-selected', x === ch); });
    let primeiro = -1;
    cards.forEach((c, i) => { const ok = filtro === 'todos' || c.dataset.cat === filtro; c.classList.toggle('fora', !ok); if (ok) { c.style.opacity = ''; if (primeiro < 0) primeiro = i; } });
    if (primeiro >= 0 && filtro !== 'todos') { let d = primeiro - Math.round(alvo); d = ((d % n) + n + n / 2) % n - n / 2; alvo = Math.round(alvo) + d; }
  }));
  $$('.modo').forEach(m => m.addEventListener('click', () => {
    $$('.modo').forEach(x => x.classList.toggle('is-on', x === m));
    const g = m.dataset.modo === 'grade';
    if (g) { cards.forEach(c => { c.style.transform = ''; c.style.opacity = ''; c.style.zIndex = ''; grade.appendChild(c); }); grade.hidden = false; orbita.hidden = true; }
    else { cards.forEach(c => cena.appendChild(c)); grade.hidden = true; orbita.hidden = false; }
  }));
  grade.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) abrirDetalhe(+c.dataset.i); });

  /* ---------- detalhe do produto ---------- */
  const det = $('#detalhe');
  let detProduto = null, ultimoFoco = null;
  function abrirDetalhe(i) {
    const p = D.produtos[i]; detProduto = p; ultimoFoco = document.activeElement;
    $('#detTag').textContent = p.tag; $('#detNome').textContent = p.nome; $('#detDesc').textContent = p.desc;
    $('#detDados').innerHTML = p.dados.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
    const m = $('#detMidia');
    const foto = `assets/img/${p.img}.webp`;
    m.innerHTML = `<img src="${foto}" alt="${p.nome}"><div class="lupa" style="background-image:url(${foto})"></div>`;
    if (p.extra) {
      const b = document.createElement('button');
      b.className = 'btn btn--nata detalhe__extra'; b.textContent = p.extra.rotulo;
      b.addEventListener('click', () => {
        if (p.extra.tipo === 'video') {
          m.innerHTML = `<video src="${p.extra.src}" autoplay muted loop playsinline></video>`;
        } else { fecharDetalhe(); document.getElementById(p.extra.tipo === 'giro' ? 'giro' : 'camadas').scrollIntoView({ behavior: 'smooth' }); }
      });
      m.appendChild(b);
    }
    det.hidden = false; document.body.style.overflow = 'hidden';
    $('.fechar', det).focus();
  }
  function fecharDetalhe() { det.hidden = true; document.body.style.overflow = ''; $('#detMidia').innerHTML = ''; if (ultimoFoco) ultimoFoco.focus(); }
  $$('[data-fechar]', det).forEach(b => b.addEventListener('click', fecharDetalhe));
  $('#detMidia').addEventListener('pointermove', e => {
    const l = $('.lupa', e.currentTarget); if (!l) return;
    const r = e.currentTarget.getBoundingClientRect();
    l.style.backgroundSize = (r.width * 2.2) + 'px auto';
    l.style.backgroundPosition = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
  });
  $('#detQuero').addEventListener('click', () => { const nome = detProduto.nome; fecharDetalhe(); window.abrirFormulario && window.abrirFormulario(nome); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !det.hidden) fecharDetalhe(); });

  /* ---------- 7. calda ---------- */
  const calda = $('.calda'), video = $('#caldaVideo');
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { calda.classList.add('vivo'); video.play().catch(() => {}); } else video.pause();
  }, { threshold: .35 }).observe(calda);

  /* ---------- 9. flor final ---------- */
  const ff = desenharFlor($('#finalFlor'), { cor: '#EBD3CC', miolo: '#BF9660' });
  const finalSec = $('.final');

  /* ---------- revelações ---------- */
  const rev = $$('section:not(.heroi) h2, section:not(.heroi) .etiqueta, .passos__lista li, .giro__dados, .vitrine__filtros');
  rev.forEach(el => el.classList.add('revela'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .2 });
  rev.forEach(el => io.observe(el));

  /* ---------- rolagem ---------- */
  function rolar() {
    const y = scrollY;
    topo.classList.toggle('some', y > ultimoY && y > 300 && det.hidden);
    ultimoY = y;
    rolarHeroi(); rolarCurva();
    const fr = finalSec.getBoundingClientRect();
    ff.grupo.setAttribute('transform', `rotate(${(innerHeight - fr.top) * .06})`);
  }
  addEventListener('scroll', () => requestAnimationFrame(rolar), { passive: true });
  addEventListener('resize', () => { ajustarCanvas(); posicionarCamadas(); rolar(); });
  ajustarCanvas(); posicionarCamadas(); rolar();
  addEventListener('load', posicionarCamadas);
})();
