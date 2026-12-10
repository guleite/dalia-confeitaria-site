/* Dália · vitrine 3D
   Cada bolo é um giro de 72 quadros recortados, com a sombra real do estúdio.
   O giro soma três coisas: um giro lento sozinho, a rolagem da página e o arrasto do dedo/mouse.
   Trocar de bolo não recarrega a página: o bolo do cartão "voa" até o topo (View Transitions). */
(() => {
  const BOLOS = {
    pistache: {
      nome: 'Bolo de pistache', l1: 'Bolo de', l2: 'Pistache', tinta: '#6F7D45', cat: 'Bolos <br>sob encomenda',
      desc: 'Três camadas de massa de pistache, creme de pistache e cobertura de buttercream com pistache picado.',
      dados: [['Inteiro', 'a partir de R$ 220'], ['Fatia', 'R$ 26'], ['Serve', '12 a 15 pessoas']], preco: 'Inteiro a partir de R$ 220',
    },
    cheesecake: {
      nome: 'Cheesecake de frutas vermelhas', l1: 'Cheesecake de', l2: 'Frutas vermelhas', tinta: '#9A5852', cat: 'Cheesecakes <br>sob encomenda',
      desc: 'Base de biscoito amanteigado, creme de cream cheese e calda de frutas vermelhas feita na casa.',
      dados: [['Inteiro (1,2 kg)', 'R$ 168'], ['Fatia', 'R$ 26'], ['Serve', '10 a 12 pessoas']], preco: 'Inteiro (1,2 kg) R$ 168',
    },
  };
  const N = 72;
  const $ = s => document.querySelector(s);
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const daUrl = () => { const q = new URLSearchParams(location.search).get('b'); return BOLOS[q] ? q : 'pistache'; };

  /* ---------- quadros: o primeiro, depois espalhados pelo giro, depois o resto */
  const cache = {};
  function quadros(id, tam) {
    const chave = `${id}/${tam}`;
    if (cache[chave]) return cache[chave];
    const imgs = cache[chave] = new Array(N);
    const ordem = [0]; for (const passo of [12, 6, 3, 1]) for (let i = 0; i < N; i += passo) if (!ordem.includes(i)) ordem.push(i);
    let k = 0;
    const proximo = () => {
      if (k >= ordem.length) return;
      const i = ordem[k++], im = new Image();
      im.decoding = 'async';
      im.onload = () => { imgs[i] = im; proximo(); };
      im.onerror = proximo;
      im.src = `../assets/giro3d/${chave}/${String(i + 1).padStart(3, '0')}.webp`;
    };
    for (let c = 0; c < 4; c++) proximo(); // 4 downloads em paralelo
    return imgs;
  }
  // quadro carregado mais perto do pedido (enquanto o resto chega)
  function perto(imgs, i) {
    if (!imgs) return null;
    for (let d = 0; d < N / 2; d++) { const a = imgs[(i + d) % N] || imgs[(i - d + N) % N]; if (a) return a; }
    return null;
  }
  const idx = v => ((Math.round(v) % N) + N) % N;

  /* ---------- bolo principal */
  const palco = $('#palco'), heroi = $('#heroi'), caixa = $('#bolo'), cv = $('#boloCanvas'), ctx = cv.getContext('2d');
  let id, grandes, desenhado = -1, ang = 0, giroArrasto = 0, vel = 0, arrastando = false, ultimoX = 0, ultimoT = 0, p = 0;
  function medir() {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(caixa.offsetWidth * d);
    if (cv.width !== w) { cv.width = cv.height = w; desenhado = -1; }
  }
  // desenha o quadro i: o grande se já chegou; senão o pequeno do mesmo ângulo; senão o mais perto
  function desenhar(i) {
    const peq = cache[`${id}/p`];
    const im = grandes[i] || (peq && peq[i]) || perto(grandes, i) || perto(peq, i);
    if (!im) return false;
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(im, 0, 0, cv.width, cv.height);
    desenhado = grandes[i] ? i : -1; // se usou um quadro provisório, redesenha quando o certo chegar
    caixa.classList.add('pronto');
    return true;
  }

  caixa.addEventListener('pointerdown', e => {
    arrastando = true; ultimoX = e.clientX; ultimoT = performance.now(); vel = 0;
    caixa.setPointerCapture(e.pointerId); $('#dica').style.opacity = 0;
  });
  caixa.addEventListener('pointermove', e => {
    if (!arrastando) return;
    const t = performance.now(), dx = e.clientX - ultimoX;
    giroArrasto -= dx / 7; vel = -dx / 7 / Math.max(t - ultimoT, 8) * 16;
    ultimoX = e.clientX; ultimoT = t;
  });
  const soltar = () => { arrastando = false; };
  caixa.addEventListener('pointerup', soltar); caixa.addEventListener('pointercancel', soltar);

  /* ---------- textos da página */
  let n = 0;
  const letras = txt => txt.split(' ').map(p => `<span class="linha">${[...p].map(c => `<span class="letra" style="--i:${n++}">${c}</span>`).join('')}</span>`).join(' ');
  function caber() {
    // computador: o nome inteiro numa linha só; celular: cada palavra cabe na largura
    const l2 = $('#tituloL2'); l2.style.fontSize = '';
    const cabe = innerWidth * .92;
    const larg = innerWidth > 760 ? l2.scrollWidth : Math.max(...[...l2.querySelectorAll('.linha')].map(e => e.offsetWidth));
    if (larg > cabe) l2.style.fontSize = `${parseFloat(getComputedStyle(l2).fontSize) * cabe / larg}px`;
  }
  addEventListener('resize', () => { caber(); medir(); });

  /* ---------- outros doces */
  let outros = [];
  function montarOutros() {
    $('#outros').innerHTML = '';
    outros = Object.keys(BOLOS).filter(k => k !== id).map(k => {
      const o = BOLOS[k], a = document.createElement('a');
      a.className = 'doce'; a.href = `?b=${k}`;
      a.innerHTML = `<canvas width="420" height="420" role="img" aria-label="${o.nome}"></canvas><p class="doce__nome">${o.nome}</p><p class="doce__preco">${o.preco}</p>`;
      $('#outros').appendChild(a);
      const c = a.querySelector('canvas');
      const item = { k, c, ctx: c.getContext('2d'), imgs: null, ang: Math.random() * N, rapido: false, desenhado: -1, visivel: false };
      a.addEventListener('pointerenter', () => item.rapido = true);
      a.addEventListener('pointerleave', () => item.rapido = false);
      a.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault(); trocar(k, item);
      });
      item.obs = new IntersectionObserver(([en]) => { item.visivel = en.isIntersecting; if (en.isIntersecting && !item.imgs) item.imgs = quadros(k, 'p'); }, { rootMargin: '300px' });
      item.obs.observe(c);
      return item;
    });
  }

  function mostrar(novo) {
    id = novo; const B = BOLOS[id];
    document.title = `${B.nome} · Dália Confeitaria & Café`;
    document.documentElement.style.setProperty('--tinta', B.tinta);
    $('#metaEsq').innerHTML = B.cat;
    $('#desc').textContent = B.desc;
    $('#dados').innerHTML = B.dados.map(([r, v]) => `<div class="dados__col"><p class="dados__rotulo">${r}</p><p class="dados__valor">${v}</p></div>`).join('');
    const linkForm = `../?produto=${encodeURIComponent(B.nome)}`;
    $('#cta').href = linkForm; $('#cabCta').href = linkForm;
    cv.setAttribute('aria-label', `${B.nome} girando`);
    n = 0;
    $('#tituloL1').innerHTML = letras(B.l1);
    $('#tituloL2').innerHTML = letras(B.l2);
    $('#titulo').setAttribute('aria-label', `${B.l1} ${B.l2}`);
    caber();
    grandes = quadros(id, 'g'); desenhado = -1;
    outros.forEach(o => o.obs.disconnect());
    montarOutros();
  }

  // o bolo do cartão voa até o topo e vira o bolo principal
  function trocar(novo, item) {
    if (novo === id) return;
    history.pushState({ b: novo }, '', `?b=${novo}`);
    const depois = () => {
      outros.forEach(o => o.c.style.viewTransitionName = '');
      mostrar(novo);
      scrollTo({ top: 0, behavior: 'instant' });
      p = 0; palco.style.setProperty('--p', 0);
      if (item) { ang = item.ang; giroArrasto = 0; vel = 0; }
      medir(); desenhar(idx(ang + giroArrasto));
      cv.style.viewTransitionName = item ? 'bolo-voa' : '';
    };
    if (!document.startViewTransition || calmo) { depois(); return; }
    if (item) { cv.style.viewTransitionName = ''; item.c.style.viewTransitionName = 'bolo-voa'; }
    document.startViewTransition(depois).finished.finally(() => { cv.style.viewTransitionName = ''; });
  }
  addEventListener('popstate', () => { const b = daUrl(); if (b !== id) { mostrar(b); scrollTo({ top: 0, behavior: 'instant' }); } });

  /* ---------- quadro a quadro */
  let antes = performance.now();
  function quadro(t) {
    const dt = Math.min(t - antes, 50) / 1000; antes = t;
    // rolagem: 0 no topo, 1 quando o palco solta
    const r = heroi.getBoundingClientRect();
    p = calmo ? 0 : Math.min(1, Math.max(0, -r.top / (heroi.offsetHeight - innerHeight)));
    palco.style.setProperty('--p', p.toFixed(4));
    if (!arrastando) {
      if (!calmo) ang += dt * 5;           // giro lento sozinho (~14 s por volta)
      giroArrasto += vel; vel *= .93;      // inércia depois de soltar
    }
    const i = idx(ang + giroArrasto + p * 36);
    if (i !== desenhado) desenhar(i);
    for (const o of outros) {
      if (!o.visivel || !o.imgs) continue;
      if (!calmo) o.ang += dt * (o.rapido ? 22 : 5);
      const k = idx(o.ang);
      if (k !== o.desenhado) {
        const im = o.imgs[k] || perto(o.imgs, k);
        if (im) { o.ctx.clearRect(0, 0, 420, 420); o.ctx.drawImage(im, 0, 0, 420, 420); o.desenhado = o.imgs[k] ? k : -1; }
      }
    }
    requestAnimationFrame(quadro);
  }

  medir();
  mostrar(daUrl());
  document.fonts.ready.then(caber);
  requestAnimationFrame(quadro);
  window.pronto = true;
})();
