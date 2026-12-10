/* A dália da marca desenhada em SVG, pétala por pétala (mesma geometria do logotipo). */
(function () {
  const RINGS = [ // n, base, ponta, vão, giro
    [22, 62, 100, 3.6, 0],
    [16, 33, 59, 3.0, 360 / 32],
    [9, 13, 30, 2.6, 0],
  ];
  const ringW = (n, b, gap) => (2 * Math.PI * b / n - gap) / (2 + 2 * Math.PI / n);

  function petalPath(a, b, w) {
    const c = b - w, h = c - a;
    const f = (x, y) => `${x.toFixed(2)},${y.toFixed(2)}`;
    return `M${f(0, -a)}C${f(w * .5, -(a + h * .08))} ${f(w, -(a + h * .5))} ${f(w, -c)}` +
      `A${w.toFixed(2)},${w.toFixed(2)} 0 0,0 ${f(-w, -c)}` +
      `C${f(-w, -(a + h * .5))} ${f(-w * .5, -(a + h * .08))} ${f(0, -a)}Z`;
  }

  /* Monta a flor dentro de um <svg viewBox="-110 -110 220 220">.
     Devolve a lista de pétalas na ordem de fora para dentro. */
  function desenharFlor(svg, { cor = '#B9736D', miolo = '#BF9660', ordem = 'fora' } = {}) {
    const ns = 'http://www.w3.org/2000/svg';
    svg.innerHTML = '';
    const g = document.createElementNS(ns, 'g');
    svg.appendChild(g);
    const petalas = [];
    RINGS.forEach(([n, a, b, gap, rot], anel) => {
      const w = ringW(n, b, gap);
      const d = petalPath(a, b, w);
      for (let j = 0; j < n; j++) {
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', d);
        p.setAttribute('fill', cor);
        const ang = rot + j * 360 / n;
        p.setAttribute('transform', `rotate(${ang.toFixed(2)})`);
        p.dataset.anel = anel;
        p.classList.add('petala');
        p.style.setProperty('--ang', ang + 'deg');
        g.appendChild(p);
        petalas.push(p);
      }
    });
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('r', '7.5');
    c.setAttribute('fill', miolo);
    c.classList.add('miolo');
    g.appendChild(c);
    // intercala as pétalas de cada anel para a flor crescer por igual
    if (ordem === 'dentro') petalas.reverse();
    return { petalas, miolo: c, grupo: g };
  }

  window.desenharFlor = desenharFlor;
})();
