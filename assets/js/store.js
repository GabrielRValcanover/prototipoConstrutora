/* Estado de vendas. No protótipo fica no navegador (localStorage);
   em produção, trocar load/save por chamadas à API da construtora. */
window.STORE = (() => {
  const KEY = 'mare-residence:v3';
  const { unidades, equipe, config } = window.EMP;
  const H = 3600e3;
  let state, subs = [];

  function seed() {
    let s = 20281;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const st = {}, log = [], now = Date.now();
    const corretores = equipe.filter(e => e.papel === 'corretor');
    const clientes = ['Fernanda Lima', 'Paulo Rezende', 'Beatriz Moura', 'Henrique Sato', 'Luiza Ramos', 'Tiago Nunes', 'Camila Duarte'];
    unidades.forEach((u, i) => {
      const r = rnd();
      const c = corretores[i % corretores.length];
      if (u.id === '1102' || (u.tipo !== 'cob' && r < 0.34)) {
        st[u.id] = { s: 'vendido', por: c.id, cliente: clientes[i % clientes.length], em: now - (5 + i) * 24 * H };
      } else if (u.tipo !== 'cob' && r < 0.44) {
        st[u.id] = { s: 'reservado', por: c.id, cliente: clientes[(i + 3) % clientes.length], tel: '(11) 95555-01' + String(10 + i).slice(-2), em: now - (i % 30) * H, ate: now + (config.reservaHoras - (i % 30)) * H };
      }
    });
    Object.entries(st).slice(-6).reverse().forEach(([id, v]) =>
      log.push({ t: v.em, por: v.por, txt: `${v.s === 'vendido' ? 'Venda confirmada' : 'Reserva'} · unidade ${id} · ${v.cliente}` }));
    return { st, log: log.sort((a, b) => b.t - a.t), leads: [] };
  }

  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw); } catch (e) {}
    return seed();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function emit() { subs.forEach(f => f()); }

  function expire() {
    const now = Date.now(); let changed = false;
    Object.entries(state.st).forEach(([id, v]) => {
      if (v.s === 'reservado' && v.ate < now) {
        delete state.st[id]; changed = true;
        state.log.unshift({ t: now, por: v.por, txt: `Reserva expirada · unidade ${id} voltou a ficar disponível` });
      }
    });
    if (changed) save();
    return changed;
  }

  state = load(); expire(); save();
  setInterval(() => { if (expire()) emit(); }, 30e3);
  window.addEventListener('storage', e => { if (e.key === KEY) { state = load(); emit(); } });

  const status = id => (state.st[id] && state.st[id].s) || 'livre';
  const info = id => state.st[id] || null;
  const quem = id => equipe.find(e => e.id === id) || { nome: '—' };

  function act(fn) { expire(); const r = fn(); save(); emit(); return r; }

  return {
    status, info, quem,
    get log() { return state.log; },
    get leads() { return state.leads; },
    on(f) { subs.push(f); },
    contar(tipo) {
      const us = unidades.filter(u => !tipo || u.tipo === tipo);
      const c = { total: us.length, livre: 0, reservado: 0, vendido: 0 };
      us.forEach(u => c[status(u.id)]++);
      return c;
    },
    reservar(id, user, cliente, tel, obs) {
      return act(() => {
        if (status(id) !== 'livre') return 'Esta unidade não está mais disponível.';
        const now = Date.now();
        state.st[id] = { s: 'reservado', por: user.id, cliente, tel, obs, em: now, ate: now + config.reservaHoras * H };
        state.log.unshift({ t: now, por: user.id, txt: `Reserva · unidade ${id} · ${cliente}` });
      });
    },
    cancelar(id, user) {
      return act(() => {
        const v = state.st[id];
        if (!v || v.s !== 'reservado') return 'Não há reserva ativa.';
        if (user.papel !== 'gestor' && v.por !== user.id) return 'Apenas quem reservou ou o gestor pode cancelar.';
        delete state.st[id];
        state.log.unshift({ t: Date.now(), por: user.id, txt: `Reserva cancelada · unidade ${id}` });
      });
    },
    renovar(id, user) {
      return act(() => {
        const v = state.st[id];
        if (!v || v.s !== 'reservado') return 'Não há reserva ativa.';
        if (user.papel !== 'gestor' && v.por !== user.id) return 'Apenas quem reservou ou o gestor pode renovar.';
        v.ate = Date.now() + config.reservaHoras * H;
        state.log.unshift({ t: Date.now(), por: user.id, txt: `Reserva renovada por ${config.reservaHoras}h · unidade ${id}` });
      });
    },
    vender(id, user) {
      return act(() => {
        const v = state.st[id];
        if (user.papel !== 'gestor') return 'Somente o gestor confirma vendas.';
        if (!v || v.s !== 'reservado') return 'A unidade precisa estar reservada.';
        state.st[id] = { ...v, s: 'vendido', em: Date.now(), ate: null };
        state.log.unshift({ t: Date.now(), por: user.id, txt: `Venda confirmada · unidade ${id} · ${v.cliente}` });
      });
    },
    distratar(id, user) {
      return act(() => {
        if (user.papel !== 'gestor') return 'Somente o gestor pode liberar unidades vendidas.';
        delete state.st[id];
        state.log.unshift({ t: Date.now(), por: user.id, txt: `Distrato · unidade ${id} liberada para venda` });
      });
    },
    lead(d) { return act(() => { state.leads.unshift({ ...d, t: Date.now() }); }); },
    resetar() { state = seed(); save(); emit(); }
  };
})();
