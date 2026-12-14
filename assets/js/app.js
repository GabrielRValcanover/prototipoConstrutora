{
const { config, tipos, andares, unidades, equipe, fachada: F } = window.EMP;
const S = window.STORE;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mi = v => v >= 1e6 ? `R$ ${(v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} mi` : `R$ ${Math.round(v / 1000)} mil`;
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const dt = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const ST = { livre: 'Disponível', reservado: 'Reservado', vendido: 'Vendido' };
const U = id => unidades.find(u => u.id === id);
const A = n => andares.find(a => a.n === n);
const nomeU = u => `${u.tipo === 'cob' ? 'Cobertura' : 'Apartamento'} ${u.id}`;
const ini = n => n.split(' ').map(p => p[0]).slice(0, 2).join('');
const ordem = ['t1', 't2', 't3', 'cob'];
const reduz = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const toque = () => matchMedia('(max-width:860px), (hover:none)').matches;
const celular = () => matchMedia('(max-width:860px)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduz() ? 0 : ms));
const two = n => String(n).padStart(2, '0');
const RUMOS = ['N', 'NNE', 'NE', 'ENE', 'L', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];

const ui = { filtro: null, sel: null, uni: null, amb: 0, user: null, sheet: false };
try { ui.user = equipe.find(e => e.id === sessionStorage.getItem('mare-user')) || null; } catch (e) {}

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 3200); }
const restante = ate => { const m = Math.max(0, Math.round((ate - Date.now()) / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${two(m % 60)}min` : `${m} min`; };
const lock = () => document.body.classList.toggle('lock', !$('#pv').hidden || !$('#room').hidden);
function mostrar(el) { el.hidden = false; lock(); el.getBoundingClientRect(); el.classList.add('show'); }
async function ocultar(el, ms = 700) { el.classList.remove('show'); await wait(ms); el.hidden = true; lock(); }
function setSeg(v) { document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-current', b.dataset.view === v)); }

/* converte coordenadas da imagem da fachada para a tela */
function tela(x, y) {
  const svg = $('#pred'), p = svg.createSVGPoint(); p.x = x; p.y = y;
  const r = p.matrixTransform(svg.getScreenCTM()), h = $('#torre').getBoundingClientRect();
  return { x: r.x - h.left, y: r.y - h.top };
}

/* ================= Tipologias ================= */
function renderTipos() {
  $('#tlist').innerHTML = ordem.map(k => {
    const t = tipos[k], c = S.contar(k);
    const faixa = t.andares[0] === t.andares[1] ? `${t.andares[0]}º andar` : `${t.andares[0]}º ao ${t.andares[1]}º`;
    return `<button class="tp${c.livre ? '' : ' zero'}" data-t="${k}" aria-pressed="${ui.filtro === k}" aria-label="${t.nome}: ${c.livre} livres de ${c.total}">
      <span class="tn"><span class="tnl">${t.nome}</span><span class="tnc">${t.curto}</span></span><span class="tr">${faixa} · ${t.area} m²</span>
      <span class="tq"><i class="dot ${c.livre ? 'livre' : 'vendido'}"></i>${c.livre} livre${c.livre === 1 ? '' : 's'}</span></button>`;
  }).join('') + `<p class="tsum">${S.contar().livre} de ${unidades.length} residências disponíveis</p>`;
}
$('#tlist').addEventListener('click', e => {
  const b = e.target.closest('.tp'); if (!b) return;
  ui.filtro = ui.filtro === b.dataset.t ? null : b.dataset.t;
  esconderCard(); renderTipos(); renderTorre();
});

/* ================= Fachada ================= */
/* PC/paisagem: a foto inteira aparece, sem cortes. Celular em pé: o prédio ocupa a largura. A extensão da imagem preenche o resto. */
function layoutFachada() {
  const h = $('#torre'), vw = h.clientWidth, vh = h.clientHeight; if (!vw || !vh) return;
  const R = vw / vh < 1 ? { x: F.ox + 390, y: F.oy + 40, w: 760, h: 1000 } : { x: F.ox, y: F.oy, w: F.fw, h: F.fh };
  const s = Math.max(Math.min(vw / R.w, vh / R.h), vw / F.w, vh / F.h);
  const cy = vw / vh < 1 ? vh * 0.46 : vh / 2;
  const left = Math.min(0, Math.max(vw - F.w * s, vw / 2 - (R.x + R.w / 2) * s));
  const top = Math.min(0, Math.max(vh - F.h * s, cy - (R.y + R.h / 2) * s));
  for (const el of [$('.fach'), $('#pred')]) Object.assign(el.style, { left: left + 'px', top: top + 'px', width: F.w * s + 'px', height: F.h * s + 'px' });
}
layoutFachada();
window.addEventListener('resize', layoutFachada);

function retU(u) {
  const a = A(u.andar), [x1, x2] = u.final === '1' ? [a.l1, a.l2] : [a.r1, a.r2];
  return { x: F.ox + x1, y: F.oy + a.y1 + 3, w: x2 - x1, h: a.y2 - a.y1 - 6 };
}
function renderTorre() {
  $('#pred').innerHTML = andares.map(a => {
    const us = unidades.filter(u => u.andar === a.n), on = ui.filtro && us[0].tipo === ui.filtro;
    return `<g class="fl ${ui.filtro ? (on ? 'on' : 'off') : ''}">${us.map(u => {
      const r = retU(u);
      return `<rect class="u${ui.sel === u.id ? ' sel' : ''}" data-u="${u.id}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="10" tabindex="0" role="button" aria-label="${nomeU(u)}, ${a.n}º andar, ${tipos[u.tipo].nome}, ${ST[S.status(u.id)]}"/>`;
    }).join('')}</g>`;
  }).join('');
}
function mostrarCard(id) {
  const u = U(id), t = tipos[u.tipo], s = S.status(u.id), card = $('#card');
  ui.sel = id;
  $('#pred').querySelectorAll('.u').forEach(r => r.classList.toggle('sel', r.dataset.u === id));
  const preco = s === 'vendido' ? '<p class="cp off">Unidade vendida</p>' : s === 'reservado' ? '<p class="cp res">Reservada</p>' : `<p class="cp">${mi(u.preco)}</p>`;
  const rodape = s === 'livre' ? 'Disponível · clique para entrar' : s === 'reservado' ? 'Reservado · clique para ver' : 'Vendido · clique para ver';
  card.innerHTML = `<p class="k">Escolha seu andar</p>
    <div class="cn"><b>${u.andar}º</b><span>${u.tipo === 'cob' ? 'Cobertura' : 'Apto'} ${u.id}</span></div>
    <p class="cl">${t.nome} · ${t.area} m² · ${t.suites} suíte${t.suites > 1 ? 's' : ''}</p>
    <p class="cl">${esc(u.pos)}</p>${preco}
    <p class="cf"><i class="dot ${s}"></i>${rodape}</p>
    <button class="rb w full go" type="button" data-abrir="${u.id}">Entrar no apartamento &#8594;</button>`;
  card.hidden = false;
  $('#torre').classList.add('sel');
  if (celular()) {
    /* celular: o cartão fica embaixo; se ele for tapar o andar escolhido, sobe para o topo */
    card.style.left = card.style.top = ''; card.classList.remove('up');
    const r = retU(u), piso = tela(r.x, r.y + r.h).y + $('#torre').getBoundingClientRect().top;
    if (piso > card.getBoundingClientRect().top - 10) card.classList.add('up');
    return;
  }
  const r = retU(u), dir = tela(r.x + r.w, r.y + r.h / 2), esq = tela(r.x, r.y + r.h / 2);
  const hb = $('#torre').getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight;
  const lim = $('.tipos').getBoundingClientRect().left - hb.left - 16;
  let left = dir.x + 28;
  if (left + cw > lim) left = esq.x - 28 - cw;
  card.style.left = Math.max(16, left) + 'px';
  card.style.top = Math.max(76, Math.min(hb.height - ch - 70, dir.y - ch / 2)) + 'px';
}
function esconderCard() {
  ui.sel = null; $('#card').hidden = true; $('#torre').classList.remove('sel');
  $('#pred').querySelectorAll('.u.sel').forEach(r => r.classList.remove('sel'));
}
{
  const pred = $('#pred'); let tipo = 'mouse';
  pred.addEventListener('pointerdown', e => { tipo = e.pointerType; });
  pred.addEventListener('pointerover', e => { const r = e.target.closest('.u'); if (r && e.pointerType === 'mouse' && !toque()) mostrarCard(r.dataset.u); });
  pred.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !toque()) esconderCard(); });
  pred.addEventListener('click', e => {
    const r = e.target.closest('.u'); if (!r) return;
    if (toque() || tipo !== 'mouse') ui.sel === r.dataset.u ? entrar(r.dataset.u) : mostrarCard(r.dataset.u);
    else entrar(r.dataset.u);
  });
  /* só pelo teclado: no celular o toque também dá foco, e isso fazia o 1º toque entrar direto sem mostrar o cartão */
  pred.addEventListener('focusin', e => { const r = e.target.closest('.u'); if (r && r.matches(':focus-visible')) mostrarCard(r.dataset.u); });
  pred.addEventListener('keydown', e => { const r = e.target.closest('.u'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); entrar(r.dataset.u); } });
  $('#card').addEventListener('click', e => { const b = e.target.closest('[data-abrir]'); if (b) entrar(b.dataset.abrir); });
  $('#torre').addEventListener('click', e => { if (toque() && ui.sel && !e.target.closest('.u,.card,.tipos')) esconderCard(); });
  window.addEventListener('resize', () => { if (ui.sel && !$('#card').hidden) mostrarCard(ui.sel); });
}

/* ================= Planta em tela cheia ================= */
async function entrar(id) {
  const u = U(id), r = retU(u);
  window.scrollTo({ top: 0 });
  const c = tela(r.x + r.w / 2, r.y + r.h / 2);
  esconderCard();
  ui.uni = id; sheet(false); renderPlanta(true); renderUcard(); renderFlist();
  const sc = $('#scene'); sc.style.transformOrigin = `${c.x}px ${c.y}px`; sc.classList.add('zoom');
  setSeg('plantas');
  await wait(650);
  mostrar($('#pv'));
  layoutPlanta();
  ajustarSheet();
  centralizarPlanta();
  dicaArraste();
  setTimeout(() => $('#pback').focus({ preventScroll: true }), 60);
}
async function sair() {
  fecharFlist();
  $('#scene').classList.remove('zoom');
  setSeg('torre');
  await ocultar($('#pv'));
  ui.uni = null;
}
/* PC: a planta aparece no tamanho real (nunca ampliada) e em pixels inteiros, para ficar nítida */
function layoutPlanta() {
  const p = $('#plan'), pins = p.querySelectorAll('.pin');
  if (matchMedia('(max-width:860px)').matches) return pins.forEach(el => el.removeAttribute('style'));
  const pw = p.clientWidth, ph = p.clientHeight; if (!pw) return;
  const t = tipos[U(ui.uni).tipo], max = t.planta && t.planta.ai ? 2000 : 1344; // ampliada por IA: pode crescer
  const w = Math.round(Math.min(Math.min(pw, ph * 1344 / 756) * 1.04, max) / 2) * 2, h = Math.round(w * 756 / 1344);
  pins.forEach(el => Object.assign(el.style, { width: w + 'px', height: h + 'px', left: Math.round((pw - w) / 2) + 'px', top: Math.round((ph - h) / 2) + 'px', translate: 'none' }));
}
window.addEventListener('resize', () => { if (!$('#pv').hidden) { layoutPlanta(); ajustarSheet(); } });

/* celular: o cartão da unidade é uma gaveta. Fechada, mostra número, preço, status e o botão principal;
   a altura dela (--peek) define a faixa livre onde a planta é desenhada. */
function sheet(abrir) {
  ui.sheet = abrir;
  const c = $('#ucard'), g = c.querySelector('.ugrip');
  c.classList.toggle('open', abrir);
  if (g) { g.setAttribute('aria-expanded', abrir); g.setAttribute('aria-label', abrir ? 'Recolher detalhes' : 'Ver detalhes da unidade'); }
  if (!abrir) { c.scrollTop = 0; ajustarSheet(); }
}
function ajustarSheet() {
  const a = $('#ucard .acts');
  if (!celular() || $('#pv').hidden || !a || ui.sheet) return; // mede com a gaveta fechada (aberta, o aviso extra aparece)
  $('#pv').style.setProperty('--peek', Math.ceil(a.offsetTop + a.offsetHeight + 16) + 'px');
}
function dicaArraste() {
  const pv = $('#pv'), p = $('#plan');
  pv.classList.toggle('pan', celular() && $('#pimg').offsetWidth > p.clientWidth + 8);
  clearTimeout(dicaArraste.h); dicaArraste.h = setTimeout(() => pv.classList.remove('pan'), 4500);
}
$('#plan').addEventListener('pointerdown', () => { $('#pv').classList.remove('pan'); if (ui.sheet) sheet(false); }, { passive: true });
{
  let y0 = null; const c = $('#ucard');
  c.addEventListener('pointerdown', e => { y0 = e.target.closest('.ugrip') ? e.clientY : null; });
  c.addEventListener('pointerup', e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; if (Math.abs(d) > 24) { sheet(d < 0); c.arrastou = Date.now(); } });
}
function centralizarPlanta() {
  const p = $('#plan');
  if (!celular()) { p.scrollLeft = (p.scrollWidth - p.clientWidth) / 2; return; }
  /* celular: centraliza na média dos pontos numerados, para a maioria já aparecer sem arrastar.
     Usa a largura do #pimg (sem transform), porque a animação de entrada aumenta o scrollWidth por um instante. */
  const t = tipos[U(ui.uni).tipo], w = $('#pimg').offsetWidth;
  const mx = t.planta ? t.ambientes.reduce((s, a) => s + a.x, 0) / t.ambientes.length / 100 : .5;
  p.scrollLeft = Math.max(0, Math.min(w - p.clientWidth, mx * w - p.clientWidth / 2));
}
let plantaAtual = null;
function renderPlanta(forcar) {
  const u = U(ui.uni), t = tipos[u.tipo];
  if (!forcar && plantaAtual === t.id) return;
  plantaAtual = t.id;
  const bg = t.planta ? t.planta.bg : '#1c1814';
  $('#pimg').style.background = bg;
  $('#plan').classList.toggle('mosaico', !t.planta);
  $('#pimg').innerHTML = t.planta
    ? `<div class="pin"><img src="${t.planta.hd}" srcset="${t.planta.src} 1344w, ${t.planta.hd} 2688w" sizes="(max-width:860px) 240vw, ${t.planta.ai ? 2000 : 1344}px" decoding="async" alt="Planta do ${esc(t.nome)}"></div>`
    : `<div class="pin"><div class="mos">${t.ambientes.map(a => `<img src="${a.src}" srcset="${a.sm} 1000w, ${a.src} 1344w, ${a.hd} 2688w" sizes="(max-width:860px) 120vw, 50vw" alt="">`).join('')}</div></div>`;
  const pos = t.planta ? t.ambientes.map(a => [a.x, a.y]) : [[26, 27], [74, 27], [26, 73], [74, 73]];
  $('#phs').innerHTML = `<div class="pin">${pos.map(([x, y]) => `<i class="gl" style="left:${x}%;top:${y}%"></i>`).join('')}
    ${t.ambientes.map((a, k) => `<button class="hs${pos[k][0] > 62 ? ' l' : ''}" style="left:${pos[k][0]}%;top:${pos[k][1]}%" data-r="${k}" aria-label="${two(k + 1)}: ${esc(a.nome)}"><i>${two(k + 1)}</i><span>${esc(a.nome)}</span></button>`).join('')}</div>`;
  layoutPlanta();
  if (!forcar) { const p = $('#plan'); p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduz() ? 0 : 600 }); centralizarPlanta(); }
}
function renderUcard() {
  const u = U(ui.uni), t = tipos[u.tipo], s = S.status(u.id), inf = S.info(u.id), user = ui.user;
  const meu = inf && user && (inf.por === user.id || user.papel === 'gestor');
  let compra;
  if (s === 'livre') compra = `<button class="rb w full" data-a="interesse">Tenho interesse</button>`;
  else if (s === 'reservado') compra = `<p class="note"><b>Reservada</b> até ${dt(inf.ate)}. Sem confirmação, volta a ficar disponível.</p><button class="rb full" data-a="espera">Entrar na lista de espera</button>`;
  else compra = `<p class="note"><b>Unidade vendida.</b> Não está disponível para compra; a planta e os ambientes continuam abertos para visita.</p><button class="rb full" disabled>Indisponível para compra</button>`;
  let corr = '';
  if (user) {
    let b;
    if (s === 'livre') b = `<button class="rb y full" data-a="gerenciar">Reservar para cliente · ${config.reservaHoras}h</button>`;
    else if (s === 'reservado' && meu) b = `<dl class="kv"><dt>Cliente</dt><dd>${esc(inf.cliente)}</dd><dt>Corretor</dt><dd>${esc(S.quem(inf.por).nome)}</dd><dt>Expira em</dt><dd>${restante(inf.ate)}</dd></dl><button class="rb full" data-a="gerenciar">Gerenciar reserva</button>`;
    else if (s === 'reservado') b = `<p class="note">Reservada por ${esc(S.quem(inf.por).nome)} · expira em ${restante(inf.ate)}.</p>`;
    else b = `<p class="note">Vendida em ${dt(inf.em)} por ${esc(S.quem(inf.por).nome)}.</p>${user.papel === 'gestor' ? '<button class="rb r full" data-a="gerenciar">Registrar distrato</button>' : ''}`;
    corr = `<div class="blk"><p class="k">Corretor · ${esc(user.nome)}</p>${b}</div>`;
  }
  const sim = unidades.filter(x => x.tipo === u.tipo && x.id !== u.id && S.status(x.id) === 'livre').sort((a, b) => Math.abs(a.andar - u.andar) - Math.abs(b.andar - u.andar)).slice(0, 4);
  $('#ucard').innerHTML = `
    <button class="ugrip" type="button" aria-expanded="${ui.sheet}" aria-label="${ui.sheet ? 'Recolher detalhes' : 'Ver detalhes da unidade'}"><i></i></button>
    <div class="uh"><span class="k">${u.andar}º andar · ${esc(u.pos)}</span><span class="st ${s}"><i class="dot ${s}"></i>${ST[s]}</span></div>
    <div class="ut"><b>${u.id}</b><span>${t.nome}</span></div>
    <div class="us"><span>${t.area} m² privativos</span><span>${t.suites} suíte${t.suites > 1 ? 's' : ''}</span><span>${t.vagas} vaga${t.vagas > 1 ? 's' : ''}</span></div>
    <p class="up${s === 'vendido' ? ' off' : ''}">${mi(u.preco)}</p>
    <p class="ud">${esc(t.resumo)} Toque nos pontos numerados para ver cada ambiente.</p>
    <div class="acts">${compra}</div>
    ${s !== 'livre' && sim.length ? `<div class="blk"><p class="k">Semelhantes disponíveis</p><div class="sim">${sim.map(x => `<button data-u="${x.id}">${x.id} · ${x.andar}º</button>`).join('')}</div></div>` : ''}
    ${corr}`;
  $('#fcur').textContent = `${u.andar}º · ${u.id}`;
  ajustarSheet();
}
function trocarUnidade(id) { ui.uni = id; sheet(false); renderUcard(); renderPlanta(); renderFlist(); $('#ucard').scrollTop = 0; dicaArraste(); }

/* seletor de andar */
function renderFlist() {
  $('#flist').innerHTML = [...ordem].reverse().map(k => {
    const t = tipos[k], us = unidades.filter(u => u.tipo === k).sort((a, b) => b.andar - a.andar || a.final.localeCompare(b.final));
    return `<div class="fg"><span>${t.nome}</span><span>${t.andares[0] === t.andares[1] ? t.andares[0] + 'º' : t.andares[0] + 'º–' + t.andares[1] + 'º'}</span></div>
      ${us.map(u => { const s = S.status(u.id); return `<button class="fo" data-u="${u.id}" aria-current="${u.id === ui.uni}"><b>${u.andar}º</b><span>${u.id} · ${u.final === '1' ? 'ala oeste' : 'ala leste'}</span><i class="dot ${s}" title="${ST[s]}"></i></button>`; }).join('')}`;
  }).join('');
}
function fecharFlist() { $('#flist').hidden = true; $('#fbtn').setAttribute('aria-expanded', 'false'); }
$('#fbtn').addEventListener('click', () => {
  const l = $('#flist'), abrir = l.hidden; l.hidden = !abrir; $('#fbtn').setAttribute('aria-expanded', abrir);
  if (abrir) l.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'center' });
});
$('#flist').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b) { fecharFlist(); trocarUnidade(b.dataset.u); } });
document.addEventListener('click', e => { if (!$('#flist').hidden && !e.target.closest('#fpick')) fecharFlist(); });

$('#pback').addEventListener('click', sair);
$('#phs').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) abrirAmbiente(+b.dataset.r, b); });
$('#ucard').addEventListener('click', e => {
  const c = e.currentTarget;
  if (Date.now() - (c.arrastou || 0) < 400) return; // o toque que terminou um arrasto não conta como clique
  if (e.target.closest('.ugrip') || (celular() && !e.target.closest('button,a') && e.target.closest('.uh,.ut,.up'))) return sheet(!ui.sheet);
  const un = e.target.closest('[data-u]'); if (un) return trocarUnidade(un.dataset.u);
  const a = e.target.closest('[data-a]'); if (!a) return;
  const u = U(ui.uni);
  ({ interesse: () => dlgLead(u, 'interesse'), espera: () => dlgLead(u, 'espera'), gerenciar: () => dlgUnidade(u.id) })[a.dataset.a]?.();
});
$('#hora').addEventListener('input', e => {
  $('#pv').classList.toggle('noite', +e.target.value > 0);
  const v = +e.target.value; document.documentElement.style.setProperty('--n', v / 100);
  const min = 12 * 60 + Math.round(v / 100 * 9 * 60); $('#hlbl').textContent = `${two(Math.floor(min / 60))}:${two(min % 60)}`;
});

/* ================= Ambiente (cartão com bússola) ================= */
function bussola(ang) {
  const a0 = (ang - 32 - 90) * Math.PI / 180, a1 = (ang + 32 - 90) * Math.PI / 180, R = 25, c = 29;
  const p = (a) => `${(c + R * Math.cos(a)).toFixed(1)} ${(c + R * Math.sin(a)).toFixed(1)}`;
  const rumo = RUMOS[Math.round(ang / 22.5) % 16];
  const vista = ang >= 40 && ang <= 160 ? 'vista mar' : 'vista cidade';
  return `<svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="27" fill="rgba(20,16,12,.6)" stroke="rgba(255,255,255,.55)" stroke-width="1"/>
    <path d="M29 29 L${p(a0)} A${R} ${R} 0 0 1 ${p(a1)} Z" fill="rgba(255,255,255,.88)"/><circle cx="29" cy="29" r="3" fill="#16120e" stroke="#fff" stroke-width="1.2"/>
    <text x="29" y="9.5" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff" font-family="Inter Tight, sans-serif">N</text></svg>
    <div><b>${ang}°</b><small>${rumo} · ${vista}</small></div>`;
}
async function abrirAmbiente(k, hs) {
  const u = U(ui.uni), t = tipos[u.tipo];
  const ims = t.ambientes.map((a, i) => `<img src="${a.sm}" srcset="${a.sm} 1000w, ${a.src} 1344w, ${a.hd} 2688w" sizes="(max-width:860px) 100vw, 1100px" alt="${esc(a.nome)}" data-i="${i}">`).join('');
  $('#rimg').querySelectorAll('img').forEach(i => i.remove());
  $('#rimg').insertAdjacentHTML('afterbegin', ims);
  if (hs) {
    const pl = $('#plan'), b = hs.getBoundingClientRect(), pr = pl.getBoundingClientRect();
    const o = `${b.left + b.width / 2 - pr.left + pl.scrollLeft}px ${b.top + b.height / 2 - pr.top}px`;
    $('#pimg').style.transformOrigin = $('#phs').style.transformOrigin = o;
    pl.classList.add('zoom');
  }
  irAmbiente(k);
  await wait(260);
  mostrar($('#room'));
  setTimeout(() => $('#rx').focus({ preventScroll: true }), 60);
}
function irAmbiente(i) {
  const t = tipos[U(ui.uni).tipo], n = t.ambientes.length; i = (i + n) % n; ui.amb = i;
  const a = t.ambientes[i], u = U(ui.uni);
  $('#rimg').querySelectorAll('img').forEach((im, k) => im.classList.toggle('on', k === i));
  $('#cmp').innerHTML = bussola(a.ang);
  $('#rk').textContent = `${u.id} · ${t.nome} · ambiente ${two(i + 1)} de ${two(n)}`;
  $('#rt').textContent = a.nome;
  $('#rd').textContent = a.desc;
}
async function fecharAmbiente() { $('#plan').classList.remove('zoom'); await ocultar($('#room'), 450); }
$('#rx').addEventListener('click', fecharAmbiente);
$('#rprev').addEventListener('click', () => irAmbiente(ui.amb - 1));
$('#rnext').addEventListener('click', () => irAmbiente(ui.amb + 1));
$('#room').addEventListener('click', e => { if (e.target === e.currentTarget) fecharAmbiente(); });
$('#ragendar').addEventListener('click', () => dlgLead(U(ui.uni), 'visita'));
{
  let x0 = null; const ri = $('#rimg');
  ri.addEventListener('pointerdown', e => { x0 = e.clientX; });
  ri.addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; if (Math.abs(d) > 50) irAmbiente(ui.amb + (d < 0 ? 1 : -1)); });
}
document.addEventListener('keydown', e => {
  if ($('#dlg').open || e.target.matches('input,textarea,select')) return;
  if (!$('#room').hidden) {
    if (e.key === 'Escape') fecharAmbiente();
    if (e.key === 'ArrowRight') irAmbiente(ui.amb + 1);
    if (e.key === 'ArrowLeft') irAmbiente(ui.amb - 1);
  } else if (!$('#pv').hidden) { if (e.key === 'Escape') { $('#flist').hidden ? sair() : fecharFlist(); } }
  else if (e.key === 'Escape') esconderCard();
});

/* ================= Diálogos ================= */
const dlg = $('#dlg');
function abrirDlg(html, onSubmit, onClick) {
  dlg.innerHTML = `<form method="dialog" novalidate>${html}<p class="err" id="derr"></p></form><button class="dx" type="button" data-fx aria-label="Fechar">&#10005;</button>`;
  dlg.querySelector('[data-fx]').onclick = () => dlg.close();
  const f = dlg.querySelector('form');
  f.onsubmit = e => {
    e.preventDefault();
    const r = onSubmit && onSubmit(Object.fromEntries(new FormData(f)), e.submitter);
    if (typeof r === 'string') f.querySelector('#derr').textContent = r; else dlg.close();
  };
  if (onClick) f.onclick = onClick;
  if (!dlg.open) dlg.showModal();
}
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

function dlgLead(u, modo) {
  const tit = { visita: 'Agendar visita', espera: 'Lista de espera', interesse: 'Tenho interesse' }[modo];
  const sub = u ? `${nomeU(u)} · ${tipos[u.tipo].nome} · ${u.andar}º andar.` : 'Conheça o decorado com um de nossos corretores.';
  abrirDlg(`<h2>${tit}</h2><p class="sub">${sub}</p>
    <label class="fld" for="l-nome">Nome<input id="l-nome" name="nome" autocomplete="name"></label>
    <div class="row2"><label class="fld" for="l-tel">Telefone<input id="l-tel" name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 95555-0000"></label>
    <label class="fld" for="l-mail">E-mail<input id="l-mail" name="mail" type="email" autocomplete="email"></label></div>
    ${modo === 'visita' ? '<label class="fld" for="l-dia">Melhor dia<input id="l-dia" name="dia" type="date"></label>' : ''}
    <label class="fld" for="l-msg">Mensagem<textarea id="l-msg" name="msg" placeholder="Melhor horário, forma de pagamento…"></textarea></label>
    <button class="rb w full" style="height:46px">Enviar</button>`, d => {
      if (!d.nome.trim()) return 'Informe seu nome.';
      if (!d.tel.trim() && !d.mail.trim()) return 'Informe um telefone ou e-mail.';
      S.lead({ unidade: u ? u.id : '—', tipo: modo, nome: d.nome.trim(), tel: d.tel.trim(), mail: d.mail.trim(), msg: [d.dia ? `Visita: ${d.dia.split('-').reverse().join('/')}` : '', d.msg.trim()].filter(Boolean).join(' · ') });
      toast('Recebido. Seu contato já aparece no painel dos corretores.');
    });
}

function dlgUnidade(id) {
  const user = ui.user;
  if (!user) return dlgLogin(() => dlgUnidade(id));
  const u = U(id), t = tipos[u.tipo], s = S.status(id), inf = S.info(id);
  const meu = inf && (inf.por === user.id || user.papel === 'gestor');
  const head = `<h2>${nomeU(u)}</h2><p class="sub">${t.nome} · ${t.area} m² · ${u.andar}º andar · ${brl(u.preco)}</p><span class="st ${s}"><i class="dot ${s}"></i>${ST[s]}</span>`;
  const ver = `<button class="rb full" type="button" data-ver style="height:44px">Ver unidade no site</button>`;
  const onClick = e => {
    if (!e.target.closest('[data-ver]')) return;
    dlg.close();
    if (location.hash === '#painel') { history.pushState('', '', location.pathname); route(); }
    if (!$('#pv').hidden) return trocarUnidade(id);
    entrar(id);
  };
  if (s === 'livre') {
    return abrirDlg(`${head}
      <label class="fld" for="r-cli">Nome do cliente<input id="r-cli" name="cliente" autocomplete="off"></label>
      <div class="row2"><label class="fld" for="r-tel">Telefone<input id="r-tel" name="tel" type="tel" inputmode="tel"></label>
      <label class="fld" for="r-cpf">CPF (opcional)<input id="r-cpf" name="cpf" inputmode="numeric"></label></div>
      <label class="fld" for="r-obs">Observações<textarea id="r-obs" name="obs" placeholder="Condição de pagamento, proposta…"></textarea></label>
      <p class="demo">A reserva bloqueia a unidade por ${config.reservaHoras}h para os demais corretores. Sem venda confirmada, ela volta a ficar livre.</p>
      <button class="rb y full" style="height:46px">Confirmar reserva</button>${ver}`, d => {
        if (!d.cliente.trim() || !d.tel.trim()) return 'Preencha nome e telefone do cliente.';
        const r = S.reservar(id, user, d.cliente.trim(), d.tel.trim(), d.obs.trim()); if (r) return r;
        toast(`Unidade ${id} reservada por ${config.reservaHoras}h.`);
      }, onClick);
  }
  if (s === 'reservado' && meu) {
    return abrirDlg(`${head}
      <dl class="kv"><dt>Cliente</dt><dd>${esc(inf.cliente)}</dd><dt>Telefone</dt><dd>${esc(inf.tel || '—')}</dd>
      <dt>Corretor</dt><dd>${esc(S.quem(inf.por).nome)}</dd><dt>Reservada em</dt><dd>${dt(inf.em)}</dd><dt>Expira em</dt><dd>${restante(inf.ate)} (${dt(inf.ate)})</dd>
      ${inf.obs ? `<dt>Obs.</dt><dd>${esc(inf.obs)}</dd>` : ''}</dl>
      ${user.papel === 'gestor' ? '<button class="rb w full" value="vender" style="height:46px">Confirmar venda</button>' : '<p class="demo">A venda é confirmada pelo gestor depois da assinatura da proposta.</p>'}
      <div class="row2"><button class="rb" value="renovar">Renovar ${config.reservaHoras}h</button><button class="rb r" value="cancelar">Cancelar reserva</button></div>${ver}`, (d, sub) => {
        const op = sub && sub.value;
        const r = op === 'vender' ? S.vender(id, user) : op === 'renovar' ? S.renovar(id, user) : op === 'cancelar' ? S.cancelar(id, user) : null;
        if (r) return r;
        toast({ vender: `Venda da unidade ${id} confirmada.`, renovar: 'Reserva renovada.', cancelar: `Unidade ${id} liberada.` }[op] || '');
      }, onClick);
  }
  if (s === 'reservado') return abrirDlg(`${head}<p class="note">Reservada por <b>${esc(S.quem(inf.por).nome)}</b>, expira em ${restante(inf.ate)}. Os dados do cliente ficam visíveis só para quem reservou e para o gestor.</p>${ver}`, null, onClick);
  return abrirDlg(`${head}<p class="note">Vendida em ${dt(inf.em)} por <b>${esc(S.quem(inf.por).nome)}</b>${meu ? ` para ${esc(inf.cliente)}` : ''}. Continua visível no site, sem opção de compra.</p>
    ${user.papel === 'gestor' ? '<button class="rb r full" value="distrato" style="height:46px">Registrar distrato e liberar</button>' : ''}${ver}`, () => {
      const r = S.distratar(id, user); if (r) return r; toast(`Unidade ${id} liberada para venda.`);
    }, onClick);
}

function dlgLogin(depois) {
  abrirDlg(`<h2>Área do corretor</h2><p class="sub">Reserve unidades e acompanhe o espelho de vendas.</p>
    <div class="ppl" role="radiogroup" aria-label="Usuário">${equipe.map((p, i) => `<label for="p-${p.id}"><input type="radio" id="p-${p.id}" name="p" value="${p.id}" ${i ? '' : 'checked'}><span class="av">${esc(ini(p.nome))}</span><span>${esc(p.nome)}<small>${esc(p.creci)}${p.papel === 'gestor' ? ' · confirma vendas' : ''}</small></span></label>`).join('')}</div>
    <label class="fld" for="pin">PIN<input id="pin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6"></label>
    <p class="demo">Protótipo: equipe de exemplo, PIN ${config.pinDemo}.</p>
    <button class="rb w full" style="height:46px">Entrar</button>`, d => {
      if (d.pin !== config.pinDemo) return 'PIN incorreto.';
      ui.user = equipe.find(e => e.id === d.p);
      try { sessionStorage.setItem('mare-user', ui.user.id); } catch (e) {}
      toast(`Olá, ${ui.user.nome.split(' ')[0]}.`);
      refresh();
      if (depois) setTimeout(depois, 60);
    });
}

/* ================= Empreendimento e galeria ================= */
function renderEmp() {
  const c = S.contar();
  $('#nums').innerHTML = [['Pavimentos', '11'], ['Residências', c.total], ['Por andar', '2'], ['Disponíveis', c.livre, 'a'], ['Áreas', '54–328 m²'], ['Entrega', config.entrega]]
    .map(([k, v, a]) => `<div><dt>${k}</dt><dd class="${a || ''}">${v}</dd></div>`).join('');
}
{
  const fotos = ordem.flatMap(k => tipos[k].ambientes.map(a => ({ ...a, t: tipos[k].nome })));
  const g = $('#gal');
  g.innerHTML = fotos.map(f => `<figure><img src="${f.sm}" srcset="${f.sm} 1000w, ${f.src} 1344w, ${f.hd} 2688w" sizes="(max-width:860px) 82vw, 820px" alt="${esc(f.nome)}, ${esc(f.t)}" loading="lazy"><figcaption>${esc(f.nome)} · ${esc(f.t)}</figcaption></figure>`).join('');
  const passo = d => g.scrollBy({ left: d * (g.firstElementChild.getBoundingClientRect().width + 14), behavior: reduz() ? 'auto' : 'smooth' });
  $('#gprev').onclick = () => passo(-1); $('#gnext').onclick = () => passo(1);
  g.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); passo(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); passo(-1); } });
}

/* ================= Navegação ================= */
async function fecharTudo() {
  if (!$('#room').hidden) { $('#plan').classList.remove('zoom'); $('#room').classList.remove('show'); $('#room').hidden = true; }
  if (!$('#pv').hidden) await sair();
}
document.querySelectorAll('[data-view],[data-home]').forEach(b => b.addEventListener('click', async e => {
  e.preventDefault();
  if (location.hash === '#painel') { history.pushState('', '', location.pathname); route(); }
  const v = b.dataset.view || 'torre';
  if (v === 'plantas') {
    if (!$('#pv').hidden) return;
    const alvo = unidades.find(u => (!ui.filtro || u.tipo === ui.filtro) && S.status(u.id) === 'livre' && tipos[u.tipo].planta) || unidades.find(u => u.tipo === 't3');
    return entrar(alvo.id);
  }
  await fecharTudo();
  setSeg(v);
  if (v === 'galeria') return $('#galeria').scrollIntoView({ behavior: reduz() ? 'auto' : 'smooth' });
  window.scrollTo({ top: 0, behavior: reduz() ? 'auto' : 'smooth' });
}));
$('#agendar').addEventListener('click', () => dlgLead(ui.uni ? U(ui.uni) : null, 'visita'));
window.addEventListener('scroll', () => {
  $('.top').classList.toggle('solid', scrollY > 8);
  if (ui.sel && celular() && scrollY > innerHeight * .4) esconderCard();
  if ($('#pv').hidden && location.hash !== '#painel') setSeg(scrollY > innerHeight * .6 ? 'galeria' : 'torre');
}, { passive: true });

/* ================= Painel do corretor ================= */
const pf = { q: '', tipo: '', st: '' };
function renderPainel() {
  const P = $('#painel'), user = ui.user;
  if (!user) {
    P.innerHTML = `<div class="login"><p class="k">Maré Residence</p><h1>Área do corretor</h1><p>Reserve unidades para seus clientes, acompanhe o espelho de vendas e os interessados que chegam pelo site.</p>
      <button class="rb w full" id="entrar" style="height:46px">Entrar</button><a class="rb full" href="#" style="height:46px">Voltar ao site</a></div>`;
    $('#entrar').onclick = () => dlgLogin();
    return;
  }
  const c = S.contar();
  const vgv = unidades.filter(u => S.status(u.id) === 'vendido').reduce((a, u) => a + u.preco, 0);
  const vgvTot = unidades.reduce((a, u) => a + u.preco, 0);
  const minhas = unidades.filter(u => { const i = S.info(u.id); return i && i.s === 'reservado' && (i.por === user.id || user.papel === 'gestor'); }).sort((a, b) => S.info(a.id).ate - S.info(b.id).ate);
  const casa = u => (!pf.tipo || u.tipo === pf.tipo) && (!pf.st || S.status(u.id) === pf.st) && (!pf.q || u.id.includes(pf.q.trim()));
  const cel = u => {
    const s = S.status(u.id), i = S.info(u.id);
    return `<button class="cel ${s}${i && i.por === user.id ? ' meu' : ''}${casa(u) ? '' : ' dim'}" data-u="${u.id}" title="${nomeU(u)} · ${ST[s]}${i ? ' · ' + esc(S.quem(i.por).nome) : ''}"><b>${u.id}</b><span>${s === 'livre' ? mi(u.preco) : (s === 'reservado' ? 'Res. ' : 'Vend. ') + esc(ini(S.quem(i.por).nome))}</span></button>`;
  };
  const linhas = [...andares].reverse().map(a => { const us = unidades.filter(u => u.andar === a.n); return `<div class="er"><div class="fn">${a.n}º</div>${us.map(cel).join('')}<div class="tq2">${tipos[us[0].tipo].curto}</div></div>`; }).join('');
  const leads = S.leads, pct = v => (v * 100).toFixed(1);
  P.innerHTML = `<div class="pw">
    <div class="ph"><div><p class="k">${esc(user.nome)} · ${esc(user.creci)}</p><h1>Espelho de vendas</h1><p>${config.nome} · ${unidades.length} residências</p></div>
      <div class="filt"><a class="rb" href="#">Ver site</a><button class="rb" id="sair">Sair</button></div></div>
    <div class="kpis">
      <div class="kpi"><span><i class="dot livre"></i>Disponíveis</span><b>${c.livre}</b><small>de ${c.total} unidades</small></div>
      <div class="kpi"><span><i class="dot reservado"></i>Reservadas</span><b>${c.reservado}</b><small>${minhas.length} ${user.papel === 'gestor' ? 'aguardando confirmação' : 'suas'}</small></div>
      <div class="kpi"><span><i class="dot vendido"></i>Vendidas</span><b>${c.vendido}</b><small>${Math.round(c.vendido / c.total * 100)}% do empreendimento</small></div>
      <div class="kpi"><span>VGV vendido</span><b>${mi(vgv).replace('R$ ', '')}</b><small>de ${mi(vgvTot)} em tabela</small></div>
    </div>
    <div class="pg">
      <div class="box">
        <div class="bh"><h2>Unidades</h2>
          <div class="filt">
            <input id="fq" type="search" inputmode="numeric" placeholder="Nº da unidade" value="${esc(pf.q)}" aria-label="Buscar unidade">
            <select id="ft" aria-label="Tipologia"><option value="">Todas tipologias</option>${ordem.map(k => `<option value="${k}" ${pf.tipo === k ? 'selected' : ''}>${tipos[k].nome}</option>`).join('')}</select>
            <select id="fs" aria-label="Status"><option value="">Todos status</option>${Object.entries(ST).map(([k, v]) => `<option value="${k}" ${pf.st === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
          </div></div>
        <div class="esp"><div class="er hd"><div></div><div>Final 1 · oeste</div><div>Final 2 · leste</div><div class="tq2">Tipo</div></div>${linhas}</div>
        <ul class="leg"><li><i class="dot livre"></i>Disponível</li><li><i class="dot reservado"></i>Reservado</li><li><i class="dot vendido"></i>Vendido</li><li><i class="dot" style="box-shadow:inset 0 0 0 2px var(--ink)"></i>Minha reserva</li></ul>
      </div>
      <div style="display:grid;gap:22px">
        <div class="box"><h2>${user.papel === 'gestor' ? 'Reservas ativas' : 'Minhas reservas'}</h2>
          <div class="rl">${minhas.length ? minhas.map(u => { const i = S.info(u.id); return `<div class="rcd"><div class="t"><b>${u.id}</b><span class="cd${i.ate - Date.now() < 6 * 3600e3 ? ' urg' : ''}">expira em ${restante(i.ate)}</span></div>
            <p>${esc(i.cliente)} · ${tipos[u.tipo].nome} · ${mi(u.preco)}${user.papel === 'gestor' ? ' · ' + esc(S.quem(i.por).nome) : ''}</p><div><button class="rb" data-u="${u.id}">Gerenciar</button></div></div>`; }).join('') : '<p class="empty">Nenhuma reserva ativa. Toque em uma unidade verde para reservar.</p>'}</div></div>
        <div class="box"><h2>Por tipologia</h2><div class="bars">${ordem.map(k => { const x = S.contar(k); return `<div class="bar"><span>${tipos[k].nome}</span><span class="trk"><i class="vendido" style="width:${pct(x.vendido / x.total)}%"></i><i class="reservado" style="width:${pct(x.reservado / x.total)}%"></i><i class="livre" style="width:${pct(x.livre / x.total)}%"></i></span><em>${x.livre}/${x.total} livres</em></div>`; }).join('')}</div></div>
      </div>
    </div>
    <div class="pg">
      <div class="box"><h2>Interessados pelo site</h2>
        ${leads.length ? `<table class="stack"><thead><tr><th>Quando</th><th>Nome</th><th>Contato</th><th>Unidade</th><th>Mensagem</th></tr></thead><tbody>
          ${leads.map(l => `<tr><td data-l="Quando">${dt(l.t)}</td><td data-l="Nome">${esc(l.nome)}</td><td data-l="Contato">${esc([l.tel, l.mail].filter(Boolean).join(' · '))}</td><td data-l="Unidade">${esc(l.unidade)}${l.tipo === 'espera' ? ' (espera)' : l.tipo === 'visita' ? ' (visita)' : ''}</td><td data-l="Mensagem">${esc(l.msg || '—')}</td></tr>`).join('')}</tbody></table>`
          : '<p class="empty">Ainda não há interessados. Quando um visitante usar “Tenho interesse” ou “Agendar visita”, o contato aparece aqui.</p>'}
      </div>
      <div class="box"><h2>Atividade</h2>
        <ul class="log">${S.log.slice(0, 12).map(l => `<li><time>${dt(l.t)}</time><span>${esc(l.txt)}<br><small>${esc(S.quem(l.por).nome)}</small></span></li>`).join('') || '<li><span>Sem movimentações.</span></li>'}</ul>
        <p class="demo">Protótipo: as reservas ficam salvas neste navegador e sincronizam entre abas. Para vários corretores em aparelhos diferentes, ligue a uma API. <button class="rb" id="reset" style="margin-top:8px">Restaurar dados de exemplo</button></p>
      </div>
    </div></div>`;
  $('#sair').onclick = () => { ui.user = null; try { sessionStorage.removeItem('mare-user'); } catch (e) {} refresh(); };
  $('#reset').onclick = () => { S.resetar(); toast('Dados de exemplo restaurados.'); };
  const f = () => { pf.q = $('#fq').value; pf.tipo = $('#ft').value; pf.st = $('#fs').value; renderPainel(); };
  $('#ft').onchange = f; $('#fs').onchange = f;
  $('#fq').oninput = () => { pf.q = $('#fq').value; P.querySelectorAll('.cel').forEach(b => b.classList.toggle('dim', !casa(U(b.dataset.u)))); };
}
$('#painel').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b) dlgUnidade(b.dataset.u); });

/* ================= Rotas ================= */
function route() {
  const p = location.hash === '#painel';
  if (p) { fecharTudo(); esconderCard(); setSeg(''); }
  $('#site').hidden = p; $('#painel').hidden = !p;
  if (p) { renderPainel(); window.scrollTo(0, 0); } else setSeg('torre');
}
function refresh() {
  renderTipos(); renderTorre(); renderEmp();
  $('#corr').textContent = ui.user ? ui.user.nome.split(' ')[0] : 'Corretor';
  if (ui.sel && !$('#card').hidden) mostrarCard(ui.sel);
  if (ui.uni && !$('#pv').hidden) { const st = $('#ucard').scrollTop; renderUcard(); renderFlist(); $('#ucard').scrollTop = st; }
  if (location.hash === '#painel') renderPainel();
}
window.addEventListener('hashchange', route);
S.on(refresh);
setInterval(() => { if (location.hash === '#painel' && !dlg.open && !$('#painel').contains(document.activeElement)) renderPainel(); }, 60e3);
refresh(); route();
}
