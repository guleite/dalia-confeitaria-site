/* Dália — formulário de encomenda. Cada resposta faz a dália desabrochar mais um pouco. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const D = window.DALIA;
  const form = $('#form'), passoEl = $('#formPasso'), nav = $('#formNav');
  const btnVoltar = $('#formVoltar'), btnAvancar = $('#formAvancar');
  const flor = desenharFlor($('#formFlor'), { cor: '#EBD3CC', miolo: '#BF9660' });
  // a flor abre do miolo para fora; em cada anel as pétalas aparecem espalhadas
  const petalas = flor.petalas.map((p, i) => ({ p, anel: +p.dataset.anel, k: (i * 0.618034) % 1 }))
    .sort((a, b) => (b.anel - a.anel) || (a.k - b.k)).map(o => o.p);

  const novo = () => ({ nome: '', ocasiao: '', data: '', dataTxt: '', pessoas: 30, produtos: [], entrega: '', bairro: '', orcamento: '', fone: '', obs: '' });
  let st = novo(), passo = 0, mesVisto = null, ultimoLink = '', autoProduto = null;

  const OCASIOES = [['🎂', 'Aniversário'], ['💍', 'Casamento'], ['🍼', 'Chá de bebê'], ['💼', 'Evento da empresa'], ['🎁', 'Presente'], ['☕', 'Só vontade de doce']];
  const ORCAMENTOS = ['Até R$ 300', 'R$ 300 a R$ 600', 'R$ 600 a R$ 1.000', 'Acima de R$ 1.000', 'Ainda não sei'];

  const passos = [
    { // 1
      chave: 'nome',
      html: () => `<span class="etiqueta">Pétala 1 · Apresentação</span>
        <h3>Oi! Como podemos te chamar?</h3><p class="ajuda">Só o primeiro nome já está ótimo.</p>
        <input class="campo" id="fNome" type="text" autocomplete="given-name" placeholder="Seu nome" value="${esc(st.nome)}" maxlength="40">
        <p class="erro" id="fErro"></p>`,
      montar: () => { const i = $('#fNome'); i.focus(); i.addEventListener('input', () => st.nome = i.value.trim()); },
      ok: () => st.nome.length >= 2 || 'Escreva seu nome para a gente continuar.',
    },
    { // 2
      chave: 'ocasiao',
      html: () => `<span class="etiqueta">Pétala 2 · Ocasião</span>
        <h3>Prazer, ${esc(primeiro())}! Qual é a ocasião?</h3><p class="ajuda">Toque em uma opção.</p>
        <div class="opcoes">${OCASIOES.map(([ic, t]) => `<button class="opcao" data-v="${t}" aria-pressed="${st.ocasiao === t}"><span class="ico">${ic}</span>${t}</button>`).join('')}</div>
        <p class="erro" id="fErro"></p>`,
      montar: () => escolhaUnica('ocasiao', true),
      ok: () => !!st.ocasiao || 'Escolha uma ocasião.',
    },
    { // 3
      chave: 'data',
      html: () => `<span class="etiqueta">Pétala 3 · Data</span>
        <h3>Para quando é a festa?</h3><p class="ajuda">Encomendas com pelo menos 3 dias de antecedência.</p>
        <div class="cal" id="fCal"></div>
        <div class="opcoes" style="margin-top:14px;max-width:420px"><button class="opcao" data-semdata aria-pressed="${st.data === 'indefinida'}">Ainda não sei a data</button></div>
        <p class="erro" id="fErro"></p>`,
      montar: () => {
        calendario();
        $('[data-semdata]').addEventListener('click', e => { st.data = 'indefinida'; st.dataTxt = 'ainda sem data definida'; calendario(); e.currentTarget.setAttribute('aria-pressed', true); setTimeout(avancar, 350); });
      },
      ok: () => !!st.data || 'Escolha um dia no calendário.',
    },
    { // 4
      chave: 'pessoas',
      html: () => `<span class="etiqueta">Pétala 4 · Convidados</span>
        <h3>Quantas pessoas vão provar?</h3><p class="ajuda">Arraste até o número aproximado. Cada vela acesa são 10 pessoas.</p>
        <div class="regua">
          <div class="regua__num"><span id="fNum">${st.pessoas}</span><small>pessoas</small></div>
          <div class="velas" id="fVelas">${'<i></i>'.repeat(20)}</div>
          <input type="range" id="fPessoas" min="5" max="200" step="5" value="${st.pessoas}" aria-label="Número de pessoas">
          <p class="regua__dica" id="fDica"></p>
        </div>`,
      montar: () => {
        const r = $('#fPessoas');
        const at = () => {
          st.pessoas = +r.value; $('#fNum').textContent = st.pessoas;
          $$('#fVelas i').forEach((v, k) => v.classList.toggle('acesa', k < Math.ceil(st.pessoas / 10)));
          $('#fDica').textContent = sugestao(st.pessoas);
        };
        r.addEventListener('input', at); at(); r.focus();
      },
      ok: () => true,
    },
    { // 5
      chave: 'produtos',
      html: () => `<span class="etiqueta">Pétala 5 · Doces</span>
        <h3>O que não pode faltar?</h3><p class="ajuda">Pode escolher mais de um.</p>
        <div class="opcoes opcoes--fotos">${D.produtos.map(p => `<button class="opcao" data-v="${p.nome}" aria-pressed="${st.produtos.includes(p.nome)}"><img src="assets/img/${p.img}-p.webp" alt="">${p.nome}</button>`).join('')}</div>
        <p class="erro" id="fErro"></p>`,
      montar: () => {
        $$('.opcao', passoEl).forEach(b => b.addEventListener('click', () => {
          const v = b.dataset.v, k = st.produtos.indexOf(v);
          if (k >= 0) st.produtos.splice(k, 1); else st.produtos.push(v);
          autoProduto = null; // a escolha agora é da pessoa
          b.setAttribute('aria-pressed', k < 0); estourar(b); mostrarEscolha();
        }));
      },
      ok: () => st.produtos.length > 0 || 'Escolha pelo menos um doce.',
    },
    { // 6
      chave: 'entrega',
      html: () => `<span class="etiqueta">Pétala 6 · Entrega</span>
        <h3>Retira na loja ou recebe em casa?</h3><p class="ajuda">A entrega tem taxa conforme o bairro.</p>
        <div class="opcoes"><button class="opcao" data-v="Retirar na loja" aria-pressed="${st.entrega === 'Retirar na loja'}"><span class="ico">🛍️</span>Retirar na loja</button>
        <button class="opcao" data-v="Receber em casa" aria-pressed="${st.entrega === 'Receber em casa'}"><span class="ico">🚗</span>Receber em casa</button></div>
        <div id="fBairroBox" ${st.entrega === 'Receber em casa' ? '' : 'hidden'} style="margin-top:22px"><input class="campo" id="fBairro" placeholder="Seu bairro" value="${esc(st.bairro)}" maxlength="50"></div>
        <p class="erro" id="fErro"></p>`,
      montar: () => {
        escolhaUnica('entrega', false, v => { const box = $('#fBairroBox'); box.hidden = v !== 'Receber em casa'; if (!box.hidden) $('#fBairro').focus(); else setTimeout(avancar, 350); });
        $('#fBairro').addEventListener('input', e => st.bairro = e.target.value.trim());
      },
      ok: () => !st.entrega ? 'Escolha uma opção.' : (st.entrega === 'Receber em casa' && st.bairro.length < 2 ? 'Escreva o bairro para a entrega.' : true),
    },
    { // 7
      chave: 'orcamento',
      html: () => `<span class="etiqueta">Pétala 7 · Orçamento</span>
        <h3>Quanto você pensa em investir?</h3><p class="ajuda">Assim a gente sugere o que cabe melhor.</p>
        <div class="opcoes">${ORCAMENTOS.map(t => `<button class="opcao" data-v="${t}" aria-pressed="${st.orcamento === t}">${t}</button>`).join('')}</div>
        <p class="erro" id="fErro"></p>`,
      montar: () => escolhaUnica('orcamento', true),
      ok: () => !!st.orcamento || 'Escolha uma faixa.',
    },
    { // 8
      chave: 'fone',
      html: () => `<span class="etiqueta">Pétala 8 · Contato</span>
        <h3>Qual o seu WhatsApp?</h3><p class="ajuda">É por ele que vamos mandar o orçamento.</p>
        <input class="campo" id="fFone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(61) 90000-0000" value="${esc(st.fone)}">
        <input class="campo" id="fObs" type="text" placeholder="Algum recado? (opcional)" value="${esc(st.obs)}" maxlength="200" style="margin-top:18px;font-size:1.5rem">
        <p class="erro" id="fErro"></p>`,
      montar: () => {
        const f = $('#fFone'); f.focus();
        f.addEventListener('input', () => { f.value = mascara(f.value); st.fone = f.value; });
        $('#fObs').addEventListener('input', e => st.obs = e.target.value.trim());
      },
      ok: () => st.fone.replace(/\D/g, '').length >= 10 || 'Confira o número, com DDD.',
    },
    { // revisão
      chave: 'revisao',
      html: () => `<span class="etiqueta">A dália está pronta</span>
        <h3>Confira seu pedido, ${esc(primeiro())}.</h3><p class="ajuda">Ao enviar, o WhatsApp abre com a mensagem pronta.</p>
        <ul class="resumo">
          <li><span>Ocasião</span><b>${esc(st.ocasiao)}</b></li>
          <li><span>Data</span><b>${esc(st.dataTxt)}</b></li>
          <li><span>Pessoas</span><b>${st.pessoas}</b></li>
          <li><span>Doces</span><b>${esc(st.produtos.join(', '))}</b></li>
          <li><span>Entrega</span><b>${esc(st.entrega)}${st.entrega === 'Receber em casa' ? ' · ' + esc(st.bairro) : ''}</b></li>
          <li><span>Orçamento</span><b>${esc(st.orcamento)}</b></li>
          <li><span>WhatsApp</span><b>${esc(st.fone)}</b></li>
        </ul>`,
      montar: () => {},
      ok: () => true,
    },
  ];
  const TOTAL = passos.length - 1; // 8 pétalas de pergunta

  function esc(s) { return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function primeiro() { return (st.nome || '').split(' ')[0]; }
  function mascara(v) {
    const d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }
  function sugestao(n) {
    if (n <= 15) return 'Sugestão: um bolo inteiro e uma caixa com 25 docinhos.';
    if (n <= 40) return `Sugestão: um bolo para ${n} pessoas e ${Math.round(n * 3 / 10) * 10} docinhos.`;
    if (n <= 80) return `Sugestão: um bolo de dois andares e ${Math.round(n * 3 / 50) * 50} docinhos.`;
    return `Sugestão: o Bolo Dália, uma mesa de cheesecakes e ${Math.round(n * 3 / 50) * 50} docinhos.`;
  }
  function escolhaUnica(chave, auto, depois) {
    $$('.opcao[data-v]', passoEl).forEach(b => b.addEventListener('click', () => {
      st[chave] = b.dataset.v;
      $$('.opcao[data-v]', passoEl).forEach(x => x.setAttribute('aria-pressed', x === b));
      estourar(b);
      if (depois) depois(b.dataset.v); else if (auto) setTimeout(avancar, 380);
    }));
  }

  /* calendário */
  function calendario() {
    const box = $('#fCal'); if (!box) return;
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const minimo = new Date(hoje); minimo.setDate(minimo.getDate() + 3);
    if (!mesVisto) mesVisto = new Date(minimo.getFullYear(), minimo.getMonth(), 1);
    const ano = mesVisto.getFullYear(), mes = mesVisto.getMonth();
    const nm = mesVisto.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), nomeMes = nm[0].toUpperCase() + nm.slice(1);
    const inicio = new Date(ano, mes, 1).getDay(), dias = new Date(ano, mes + 1, 0).getDate();
    let h = `<div class="cal__topo"><button type="button" data-m="-1" aria-label="Mês anterior">←</button><b>${nomeMes}</b><button type="button" data-m="1" aria-label="Próximo mês">→</button></div><div class="cal__grade">`;
    h += ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => `<span>${d}</span>`).join('');
    for (let i = 0; i < inicio; i++) h += '<i></i>';
    for (let d = 1; d <= dias; d++) {
      const dt = new Date(ano, mes, d), iso = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      h += `<button type="button" data-d="${iso}" ${dt < minimo ? 'disabled' : ''} aria-pressed="${st.data === iso}" aria-label="${dt.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}">${d}</button>`;
    }
    h += '</div>';
    box.innerHTML = h;
    $$('[data-m]', box).forEach(b => b.addEventListener('click', () => {
      const novoMes = new Date(ano, mes + +b.dataset.m, 1);
      if (novoMes < new Date(hoje.getFullYear(), hoje.getMonth(), 1)) return;
      mesVisto = novoMes; calendario();
    }));
    $$('[data-d]', box).forEach(b => b.addEventListener('click', () => {
      st.data = b.dataset.d;
      const [a, m, d] = st.data.split('-').map(Number);
      st.dataTxt = new Date(a, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
      const sd = $('[data-semdata]'); if (sd) sd.setAttribute('aria-pressed', false);
      calendario(); setTimeout(avancar, 380);
    }));
  }

  /* a flor */
  function florescer(k) {
    const alvo = Math.round(petalas.length * Math.min(k, TOTAL) / TOTAL);
    petalas.forEach((p, i) => {
      const viva = i < alvo;
      if (viva && !p.classList.contains('viva')) p.style.transitionDelay = ((i % 8) * 30) + 'ms';
      p.classList.toggle('viva', viva);
      p.setAttribute('fill', viva ? (+p.dataset.anel === 0 ? '#EBD3CC' : +p.dataset.anel === 1 ? '#D9A5A0' : '#B9736D') : '#EBD3CC');
    });
    flor.miolo.classList.toggle('viva', k >= TOTAL);
    $('#formProgresso').textContent = k >= TOTAL ? 'Flor completa' : `Pétala ${k + 1} de ${TOTAL}`;
  }

  function mostrar(i) {
    passo = i;
    const p = passos[i];
    passoEl.classList.remove('entra'); void passoEl.offsetWidth; passoEl.classList.add('entra');
    passoEl.innerHTML = p.html();
    p.montar();
    nav.hidden = false;
    btnVoltar.style.visibility = i === 0 ? 'hidden' : 'visible';
    btnAvancar.textContent = i === passos.length - 1 ? 'Enviar pelo WhatsApp' : 'Continuar';
    florescer(i); mostrarEscolha();
    passoEl.scrollTop = 0;
  }
  // o doce escolhido fica à vista desde a primeira pétala
  function mostrarEscolha() {
    const box = $('#formEscolha'), lista = st.produtos.map(n => D.produtos.find(p => p.nome === n)).filter(Boolean);
    box.hidden = !lista.length || nav.hidden;
    if (box.hidden) return;
    const vis = lista.slice(0, 3), resto = lista.length - vis.length;
    box.innerHTML = `<small>${lista.length > 1 ? 'Doces escolhidos' : 'Doce escolhido'}</small>` +
      vis.map(p => `<span><img src="assets/img/${p.img}-p.webp" alt="">${p.nome}</span>`).join('') +
      (resto > 0 ? `<em>e mais ${resto}</em>` : '');
  }
  function avancar() {
    const r = passos[passo].ok();
    if (r !== true) { const e = $('#fErro'); if (e) { e.textContent = r; e.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 300 }); } return; }
    if (passo === passos.length - 1) return enviar();
    mostrar(passo + 1);
  }
  btnAvancar.addEventListener('click', avancar);
  btnVoltar.addEventListener('click', () => { if (passo > 0) mostrar(passo - 1); });
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'range') { e.preventDefault(); avancar(); }
    if (e.key === 'Escape') fechar();
  });

  /* WhatsApp */
  function mensagem() {
    const linhas = [
      `Olá, Dália! Meu nome é ${st.nome} e quero fazer uma encomenda.`, '',
      `• Ocasião: ${st.ocasiao}`,
      `• Data: ${st.dataTxt}`,
      `• Pessoas: ${st.pessoas}`,
      `• Doces: ${st.produtos.join(', ')}`,
      `• Entrega: ${st.entrega}${st.entrega === 'Receber em casa' ? ' (' + st.bairro + ')' : ''}`,
      `• Orçamento: ${st.orcamento}`,
      `• Meu WhatsApp: ${st.fone}`,
    ];
    if (st.obs) linhas.push(`• Recado: ${st.obs}`);
    linhas.push('', '(Enviado pelo site)');
    return linhas.join('\n');
  }
  function enviar() {
    ultimoLink = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(mensagem())}`;
    window.open(ultimoLink, '_blank', 'noopener');
    florescer(TOTAL);
    nav.hidden = true; mostrarEscolha();
    passoEl.classList.remove('entra'); void passoEl.offsetWidth; passoEl.classList.add('entra');
    passoEl.innerHTML = `<div class="fim">
      <svg class="fim__check" viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="50"/><path d="M34 57 l14 14 l28 -30"/></svg>
      <h3>Pedido enviado, ${esc(primeiro())}!</h3>
      <p>Abrimos o WhatsApp com a sua mensagem pronta. É só tocar em enviar por lá. A gente responde em até 1 hora, no horário da loja.</p>
      <div class="fim__botoes">
        <a class="btn btn--cacau" id="fDeNovo" href="${ultimoLink}" target="_blank" rel="noopener">Abrir o WhatsApp de novo</a>
        <button class="btn btn--linha" id="fRefazer">Refazer o formulário</button>
      </div></div>`;
    $('#fRefazer').addEventListener('click', () => { st = novo(); mesVisto = null; mostrar(0); });
    chuva();
  }

  /* pétalas que caem ao concluir e ao escolher */
  function estourar(el) {
    const r = el.getBoundingClientRect();
    for (let k = 0; k < 7; k++) petalaVoando(r.left + r.width / 2, r.top + r.height / 2, (Math.PI * 2 * k) / 7, 50 + Math.random() * 30, 600);
  }
  function chuva() {
    for (let k = 0; k < 46; k++) setTimeout(() => petalaVoando(Math.random() * innerWidth, -20, Math.PI / 2 + (Math.random() - .5), innerHeight * (.6 + Math.random() * .5), 2600 + Math.random() * 1400), k * 40);
  }
  function petalaVoando(x, y, ang, dist, dur) {
    const p = document.createElement('i');
    const cores = ['#B9736D', '#D9A5A0', '#EBD3CC', '#BF9660'];
    p.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:12px;height:18px;border-radius:50% 50% 50% 50% / 65% 65% 35% 35%;background:${cores[Math.random() * 4 | 0]};pointer-events:none;z-index:95`;
    document.body.appendChild(p);
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist, giro = (Math.random() - .5) * 720;
    p.animate([{ transform: 'translate(-50%,-50%) rotate(0) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${giro}deg) scale(.6)`, opacity: 0 }], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
  }

  /* abrir / fechar */
  let focoAntes = null;
  window.abrirFormulario = function (produto) {
    focoAntes = document.activeElement;
    const terminou = nav.hidden && passoEl.innerHTML !== '';
    if (terminou) { st = novo(); mesVisto = null; passo = 0; autoProduto = null; }
    if (produto && D.produtos.some(p => p.nome === produto)) {
      // veio de "Quero esse sabor": troca o doce marcado automaticamente antes, sem acumular
      if (autoProduto && autoProduto !== produto) st.produtos = st.produtos.filter(n => n !== autoProduto);
      if (!st.produtos.includes(produto)) { st.produtos.push(produto); autoProduto = produto; }
    }
    form.hidden = false; document.body.style.overflow = 'hidden';
    mostrar(passo);
  };
  function fechar() { form.hidden = true; document.body.style.overflow = ''; if (focoAntes) focoAntes.focus(); }
  $('#formFechar').addEventListener('click', fechar);
  $('.form__fundo').addEventListener('click', fechar);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open-form]'); if (!b) return;
    e.preventDefault(); window.abrirFormulario(b.dataset.produto);
  });
  // veio da vitrine 3D com ?produto=: abre o formulário já com o doce marcado
  const pedido = new URLSearchParams(location.search).get('produto');
  if (pedido && D.produtos.some(p => p.nome === pedido)) {
    history.replaceState(null, '', location.pathname + location.hash);
    window.abrirFormulario(pedido);
  }
})();
