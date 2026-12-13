/* Efeitos sonoros sintetizados na hora (WebAudio). O fiu-fiu é o do Registro 1367. */
const Som = (() => {
  const CHAVE = 'clubexdle.som';
  let ligado = true, ctx = null, saida = null;
  try { ligado = localStorage.getItem(CHAVE) !== '0'; } catch (e) { /* sem armazenamento */ }
  const assobio = new Audio('fiufiu.mp3'); assobio.preload = 'auto'; assobio.volume = .7;

  function liga() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); saida = ctx.createGain(); saida.gain.value = .5; saida.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  /* uma nota: frequência, início (s), duração, forma, volume e frequência final */
  function nota(f, t = 0, d = .12, forma = 'triangle', v = .25, fim) {
    if (!ligado || !liga()) return;
    const ini = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = forma; o.frequency.setValueAtTime(f, ini);
    if (fim) o.frequency.exponentialRampToValueAtTime(fim, ini + d);
    g.gain.setValueAtTime(.0001, ini);
    g.gain.exponentialRampToValueAtTime(v, ini + .012);
    g.gain.exponentialRampToValueAtTime(.0001, ini + d);
    o.connect(g).connect(saida); o.start(ini); o.stop(ini + d + .02);
  }

  return {
    get ligado() { return ligado; },
    alterna() {
      ligado = !ligado;
      try { localStorage.setItem(CHAVE, ligado ? '1' : '0'); } catch (e) { /* sem armazenamento */ }
      if (!ligado) assobio.pause(); else this.botao();
      return ligado;
    },
    tecla() { nota(1150 + Math.random() * 250, 0, .035, 'square', .04); },
    botao() { nota(420, 0, .09, 'triangle', .22, 760); },
    janela() { nota(520, 0, .1, 'sine', .18); nota(780, .07, .14, 'sine', .15); },
    /* cada quadrinho do Clássico toca conforme a cor, no tempo em que vira */
    casa(tipo, atraso) {
      if (tipo === 'certo') nota(880, atraso, .16, 'triangle', .22);
      else if (tipo === 'quase') nota(590, atraso, .14, 'triangle', .2);
      else nota(230, atraso, .12, 'square', .09);
    },
    errado() { nota(210, 0, .16, 'sawtooth', .16, 150); nota(150, .15, .24, 'sawtooth', .16, 95); },
    vitoria(atraso = 0) {
      [523, 659, 784, 1047].forEach((f, i) => nota(f, atraso + i * .1, .22, 'triangle', .25));
      [1047, 1319, 1568].forEach(f => nota(f, atraso + .45, .6, 'sine', .14));
    },
    derrota(atraso = 0) {
      [392, 330, 262].forEach((f, i) => nota(f, atraso + i * .22, .3, 'sawtooth', .12));
      if (ligado) setTimeout(() => { assobio.currentTime = 0; assobio.play().catch(() => {}); }, (atraso + .85) * 1000);
    }
  };
})();
