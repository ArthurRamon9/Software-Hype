// Gestão do Hype — rotas, menu e layout
// © Arthur Ramon da Silva — Todos os direitos reservados.
import { api, sessao, podeAlgum, urlFoto, usadosNaTela, preaquecer, novaTela } from './api.js';
import { icon, esc, direitos, $, foto } from './ui.js';
import { ligarFotos, esquecerFotos, podeEnviarMini } from './fotos.js';
import './campos.js';
import './abas.js';
import * as acesso from './pages/acesso.js';
import * as inicio from './pages/inicio.js';
import * as pessoas from './pages/pessoas.js';
import * as presenca from './pages/presenca.js';
import * as pastoral from './pages/pastoral.js';
import * as discipulado from './pages/discipulado.js';
import * as relatorios from './pages/relatorios.js';
import * as engajamento from './pages/engajamento.js';
import * as ministerios from './pages/ministerios.js';
import * as usuarios from './pages/usuarios.js';
import * as agenda from './pages/agenda.js';
import * as escalas from './pages/escalas.js';
import * as financeiro from './pages/financeiro.js';
import * as documentos from './pages/documentos.js';
import * as sugestoes from './pages/sugestoes.js';

// Sem zoom de pinça no celular (o Safari do iPhone ignora o user-scalable=no do index.html)
['gesturestart', 'gesturechange'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

const app = document.getElementById('app');

const PUBLICAS = {
  '/entrar': acesso.entrar,
  '/criar-conta': acesso.criarConta,
  '/esqueci-senha': acesso.esqueci,
  '/nova-senha': acesso.novaSenha,
};
// [caminho, tela, permissões (precisa de pelo menos uma)]
// Esconder a tela é só conforto: quem barra de verdade é a API, que confere a permissão em cada pedido.
const PRIVADAS = [
  ['/', inicio.render],
  ['/pessoas', pessoas.lista, ['pessoas.ver']],
  ['/pessoas/nova', pessoas.formulario, ['pessoas.editar']],
  ['/pessoas/:id', pessoas.perfil, ['pessoas.ver']],
  ['/pessoas/:id/editar', pessoas.formulario, ['pessoas.editar']],
  ['/presenca', presenca.render, ['presenca.marcar']],
  ['/pastoral', pastoral.render, ['pastoral.ver']],
  ['/integracao', pastoral.renderIntegracao, ['integracao.ver']],
  ['/discipulado', discipulado.render, () => discipulado.veDiscipulado()],
  ['/relatorios', relatorios.render, ['relatorios.ver']],
  ['/engajamento', engajamento.render, () => engajamento.veEngajamento()],
  ['/ministerios', ministerios.render],   // todos veem (só olhar); editar é de quem tem ministerios.editar
  ['/acessos', usuarios.render, ['acessos.gerenciar']],
  ['/agenda', agenda.render],
  ['/escalas', escalas.render],
  ['/financeiro', financeiro.render, ['financeiro.ver']],
  ['/documentos', documentos.render],
  ['/sugestoes', sugestoes.render],
  ['/conta', acesso.minhaConta],
];

// O que cada tela busca primeiro: o menu já começa a buscar quando a pessoa passa o mouse ou toca
const proximaSextaMes = () => { const d = new Date(); d.setHours(12); while (d.getDay() !== 5) d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const BUSCA_DA_TELA = {
  '/': () => ['/painel'], '/pessoas': () => ['/pessoas', '/ministerios'], '/integracao': () => ['/integracao'], '/pastoral': () => ['/pastoral'], '/discipulado': () => ['/discipulado'],
  '/relatorios': () => ['/encontros'], '/escalas': () => [`/escalas?mes=${proximaSextaMes()}`, '/escalas/minhas'], '/agenda': () => ['/agenda?periodo=proximas'],
  '/ministerios': () => ['/ministerios'], '/acessos': () => ['/acessos'], '/financeiro': () => [`/financeiro?ano=${new Date().getFullYear()}`], '/documentos': () => ['/documentos'], '/sugestoes': () => ['/sugestoes'], '/engajamento': () => ['/engajamento?'],
};
const MENU = [
  { href: '/', rotulo: 'Início', ic: 'inicio', mob: true },
  { href: '/pessoas', rotulo: 'Pessoas', ic: 'pessoas', mob: true, perm: ['pessoas.ver'] },
  { href: '/presenca', rotulo: 'Presença', ic: 'presenca', mob: true, perm: ['presenca.marcar'] },
  { href: '/integracao', rotulo: 'Integração', ic: 'integracao', mob: true, cont: 'integracao', perm: ['integracao.ver'] },
  { href: '/pastoral', rotulo: 'Pastoral', ic: 'pastoral', mob: true, cont: 'pastoral', perm: ['pastoral.ver'] },
  { href: '/discipulado', rotulo: 'Discipulado', ic: 'discipulado', mob: true, perm: () => discipulado.veDiscipulado() },
  { href: '/relatorios', rotulo: 'Relatórios', ic: 'relatorios', mob: true, perm: ['relatorios.ver'] },
  { href: '/escalas', rotulo: 'Escalas', ic: 'escalas', mob: true },
  { href: '/engajamento', rotulo: 'Engajamento', ic: 'engajamento', mob: true, cont: 'engajamentoN', perm: () => engajamento.veEngajamento() },
  { href: '/agenda', rotulo: 'Agenda', ic: 'agenda', mob: true },
  { href: '/documentos', rotulo: 'Documentos', ic: 'documentos' },
  { href: '/financeiro', rotulo: 'Financeiro', ic: 'financeiro', perm: ['financeiro.ver'] },
  { href: '/sugestoes', rotulo: 'Sugestões', ic: 'sugestoes', cont: 'sugestoes' },
  { grupo: 'Cadastros' },
  { href: '/ministerios', rotulo: 'Ministérios', ic: 'ministerios' },
  { href: '/acessos', rotulo: 'Acessos', ic: 'acessos', cont: 'pendentes', perm: ['acessos.gerenciar'] },
];
const permitido = (perms) => !perms || (typeof perms === 'function' ? perms() : podeAlgum(...perms));
const CONTADORES_ZERADOS = { pastoral: 0, pendentes: 0, integracao: 0, sugestoes: 0, novidade: null, engajamento: [], engajamentoN: 0 };
const contadores = { ...CONTADORES_ZERADOS };

// Novidades: a última sprint fechada que esta pessoa ainda não viu (marca fica no navegador)
const CHAVE_NOVIDADE = 'hype_novidade_vista';
export function novidadeNaoVista() {
  const n = contadores.novidade;
  try { return n && Number(localStorage.getItem(CHAVE_NOVIDADE) || 0) < n.id ? n : null; } catch { return null; }
}
export function marcarNovidadeVista(id) {
  try { if (Number(localStorage.getItem(CHAVE_NOVIDADE) || 0) >= id) return; localStorage.setItem(CHAVE_NOVIDADE, String(id)); } catch { return; }
  document.querySelectorAll('.aviso-novidade').forEach((x) => x.remove());
  if ($('#menu')) montarLayout(caminhoAtual());
}
// O Início deixa um lugar (#novidade-slot); o aviso aparece quando os contadores chegam
export function pintarNovidade() {
  const slot = document.getElementById('novidade-slot');
  if (!slot) return;
  // Líder: a sexta que passou ainda sem engajamento marcado
  if (contadores.engajamento.length && !slot.querySelector('.aviso-eng')) {
    slot.insertAdjacentHTML('afterbegin', contadores.engajamento.map((x) => `<div class="aviso-novidade aviso-eng"><span><b>Avalie a equipe:</b> ${esc(x.ministerio)} na sexta ${x.data.slice(8, 10)}/${x.data.slice(5, 7)}. Marque como cada um serviu.</span>
      <a class="btn sm primary" href="#/engajamento?min=${x.ministerio_id}&data=${x.data}">Avaliar agora</a></div>`).join(''));
  }
  const n = novidadeNaoVista();
  if (!n || slot.querySelector('.aviso-novidade:not(.aviso-eng)')) return;
  slot.insertAdjacentHTML('beforeend', `<div class="aviso-novidade"><span><b>Novidades no site:</b> ${n.titulo ? esc(n.titulo) : `Sprint ${n.numero}`}. Veja o que mudou.</span>
    <span class="aviso-acoes"><button type="button" class="link-btn small" id="novidade-fechar" aria-label="Dispensar">Agora não</button><a class="btn sm" href="#/sugestoes?ver=novidades">Ver novidades</a></span></div>`);
  slot.querySelector('#novidade-fechar').addEventListener('click', () => marcarNovidadeVista(n.id));
}

export const navegar = (c) => { location.hash = '#' + c; };
export const caminhoAtual = () => location.hash.replace(/^#/, '').split('?')[0] || '/';
export const parametrosHash = () => new URLSearchParams(location.hash.split('?')[1] || '');

function casar(caminho) {
  for (const [padrao, fn, req] of PRIVADAS) {
    const a = padrao.split('/'), b = caminho.split('/');
    if (a.length !== b.length) continue;
    const params = {};
    try { b.forEach(decodeURIComponent); } catch { return null; }   // link com % quebrado: vai para o Início
    if (a.every((s, i) => (s.startsWith(':') ? ((params[s.slice(1)] = decodeURIComponent(b[i])), true) : s === b[i]))) return { fn, params, req };
  }
  return null;
}

let limpar = null;
let carregando = null;
let vigia = null;
async function rota(silencioso = false) {
  if (typeof limpar === 'function') { try { limpar(); } catch {} }
  limpar = null;
  const minha = novaTela();       // consultas da tela anterior que chegarem atrasadas são ignoradas
  clearTimeout(carregando); vigia?.disconnect();
  if (!silencioso) document.querySelectorAll('.fundo').forEach((m) => m.remove());
  usadosNaTela.clear();
  const caminho = caminhoAtual();

  if (PUBLICAS[caminho] && (caminho === '/nova-senha' || !sessao.usuario)) { document.body.dataset.tela = 'acesso'; return PUBLICAS[caminho](app); }
  if (!sessao.usuario) {
    // Link aberto sem estar logado (ex.: o da mensagem da Pastoral): depois de entrar, volta para ele
    if (caminho !== '/' && !PUBLICAS[caminho]) sessionStorage.setItem('hype_depois', location.hash);
    return navegar('/entrar');
  }
  if (PUBLICAS[caminho]) return navegar('/');
  if (sessao.usuario.cd_status !== 1) return acesso.aguardando(app);

  const m = casar(caminho);
  if (!m) return navegar('/');
  montarLayout(caminho);
  const conteudo = $('#conteudo');
  if (!permitido(m.req)) {
    conteudo.innerHTML = `<div class="painel vazio"><b>Você não tem acesso a esta tela</b>Se precisar, peça a um administrador para incluir você no grupo certo.<br><a class="btn" href="#/" style="margin-top:14px">Ir para o Início</a></div>`;
    return;
  }
  const rolagem = window.scrollY;
  // A tela só mostra o "carregando" se demorar: com a memória ela aparece na hora, sem piscar
  // (e só se a tela ainda não desenhou nada: se já mostrou o topo e espera o resto, não apaga o que está pronto)
  if (!silencioso) {
    vigia = new MutationObserver(() => { clearTimeout(carregando); vigia.disconnect(); });
    carregando = setTimeout(() => { vigia.disconnect(); conteudo.innerHTML = '<div class="boot"><span class="spin"></span></div>'; }, 120);
    vigia.observe(conteudo, { childList: true });
  }
  if (!silencioso) window.scrollTo(0, 0);
  try {
    if (!silencioso) conteudo.classList.add('nova-tela');
    const fim = await m.fn(conteudo, m.params);
    if (minha !== novaTela.atual()) { if (typeof fim === 'function') try { fim(); } catch {} return; }
    limpar = fim;
    clearTimeout(carregando);
    if (!silencioso) setTimeout(() => conteudo.classList.remove('nova-tela'), 450);
    if (silencioso) window.scrollTo(0, rolagem);
  } catch (e) {
    if (minha !== novaTela.atual()) return;   // erro de uma tela que já foi trocada: não mostra na tela nova
    clearTimeout(carregando);
    console.error(e);
    conteudo.innerHTML = `<div class="painel vazio"><p>Não foi possível carregar esta página.</p><p class="small" style="margin:6px 0 14px">${esc(e.message)}</p>
      <button class="btn" id="recarregar">Tentar de novo</button></div>`;
    $('#recarregar').addEventListener('click', () => location.reload());
  }
}

function itemMenu(item, caminho, mobile) {
  const ativo = item.href === '/' ? caminho === '/' : caminho.startsWith(item.href);
  const n = item.cont ? contadores[item.cont] : 0;
  const novo = !n && item.href === '/sugestoes' && novidadeNaoVista();
  return `<a href="#${item.href}" class="${ativo ? 'ativo' : ''}">${icon(item.ic)}<span>${item.rotulo}</span>${n ? `<span class="n">${n}</span>` : novo ? '<span class="n novo">Novo</span>' : ''}</a>`;
}

// Itens do menu que a pessoa pode ver (o celular mostra até 5; se passar, o 5º vira "Mais")
export const menuPermitido = () => MENU.filter((i) => !i.grupo && permitido(i.perm));
export function itensCelular() {
  const todos = menuPermitido(), l = todos.filter((i) => i.mob);
  // Tudo cabe na barra: mostra tudo. Se sobrar alguma tela (mesmo as que não vão na barra), o último vira "Mais"
  if (l.length === todos.length && l.length <= 5) return l;
  return [...l.slice(0, 4), { href: '/conta', rotulo: 'Mais', ic: 'mais', mais: true }];
}

function montarLayout(caminho) {
  const u = sessao.usuario;
  const itens = MENU.filter((i) => permitido(i.perm));
  if (!$('#conteudo')) {
    document.body.dataset.tela = 'app';
    app.innerHTML = `
    <div class="app">
      <aside class="lateral">
        <a class="marca" href="#/" title="Ir para o Início"><img src="assets/img/h-hype.svg" alt="">Gestão do Hype</a>
        <nav class="menu" id="menu"></nav>
        <a class="conta" id="conta" href="#/conta"></a>
      </aside>
      <div class="principal">
        <div class="faixa-ver-como" id="faixa-ver-como" hidden></div>
        <header class="topo-mobile"><a class="marca" href="#/" title="Ir para o Início"><img src="assets/img/h-hype.svg" alt="">Gestão do Hype</a><a href="#/conta" id="conta-mobile"></a></header>
        <main class="conteudo" id="conteudo"></main>
        <footer class="rodape">${direitos()}</footer>
      </div>
      <nav class="nav-mobile" id="nav-mobile"></nav>
    </div>`;
  }
  $('#menu').innerHTML = itens.map((i) => (i.grupo ? `<div class="grupo">${i.grupo}</div>` : itemMenu(i, caminho))).join('');
  const cel = itensCelular();
  $('#nav-mobile').innerHTML = cel.map((i) => (i.mais
    ? `<a href="#/conta" class="${caminho === '/conta' ? 'ativo' : ''}">${icon('mais')}<span>Mais</span></a>` : itemMenu(i, caminho, true))).join('');
  const minhaFoto = u.pessoa_id && u.foto_v ? urlFoto(u.pessoa_id, u.foto_v) : null;
  $('#conta').innerHTML = `${foto(u.nome, minhaFoto)}<div><b>${esc(u.nome)}</b><span>Minha conta</span></div>`;
  $('#conta-mobile').innerHTML = foto(u.nome, minhaFoto);
  // Ver como: faixa fixa avisando de quem é a tela e como voltar
  const faixa = $('#faixa-ver-como');
  if (u.verComoPor) {
    faixa.hidden = false;
    faixa.innerHTML = `<span>Você está vendo o sistema como <b>${esc(u.nome)}</b>. O que fizer aqui fica registrado no seu nome.</span><button class="btn sm" id="voltar-conta">Voltar para a minha conta</button>`;
    $('#voltar-conta').onclick = async () => { try { await api('POST', '/auth/voltar'); } catch {} location.hash = '#/acessos'; location.reload(); };
  } else faixa.hidden = true;
}

export async function atualizarContadores() {
  if (sessao.usuario?.cd_status !== 1) return;
  try {
    Object.assign(contadores, await api('GET', '/contadores', undefined, { sempre: true }));
    contadores.engajamento = contadores.engajamento || [];
    contadores.engajamentoN = contadores.engajamento.length;
    document.querySelectorAll('.aviso-eng').forEach((x) => x.remove());
    if ($('#menu')) montarLayout(caminhoAtual());
    pintarNovidade();
  } catch {}
}

export async function sair() {
  try { await api('POST', '/auth/sair'); } catch {}
  esquecerFotos();
  Object.assign(contadores, CONTADORES_ZERADOS, { engajamento: [] });   // a próxima conta não vê os avisos desta
  sessao.usuario = null;
  app.innerHTML = '';
  navegar('/entrar');
}

// Depois de entrar/criar conta/trocar senha: busca quem é e quais permissões tem
export async function entrou() {
  sessao.usuario = (await api('GET', '/auth/eu')).usuario;
  podeEnviarMini(podeAlgum('pessoas.editar'));
  app.innerHTML = '';
  const depois = sessionStorage.getItem('hype_depois'); sessionStorage.removeItem('hype_depois');
  if (depois && /^#\/[\w/?=&%-]*$/.test(depois)) location.hash = depois;
  else if (caminhoAtual() === '/') await rota(); else navegar('/');
  atualizarContadores();
}

async function iniciar() {
  try { sessao.usuario = (await api('GET', '/auth/eu')).usuario; }
  catch (e) {
    if (!/sessão/i.test(e.message)) {
      app.innerHTML = `<div class="acesso"><div class="acesso-box"><p>${esc(e.message)}</p><p style="margin-top:12px"><button class="btn" id="recarregar">Tentar de novo</button></p></div></div>`;
      $('#recarregar').addEventListener('click', () => location.reload());
      return;
    }
  }
  podeEnviarMini(podeAlgum('pessoas.editar'));
  ligarFotos();
  window.addEventListener('hashchange', () => rota());
  // Esquenta a próxima tela ao passar o mouse/tocar no menu
  const esquentar = (e) => { const a = e.target.closest?.('a[href^="#/"]'); if (!a || !sessao.usuario || sessao.usuario.cd_status !== 1) return; const f = BUSCA_DA_TELA[a.getAttribute('href').slice(1).replace(/\/$/, '') || '/']; if (f) f().forEach(preaquecer); };
  document.addEventListener('pointerover', esquentar, { passive: true });
  document.addEventListener('touchstart', esquentar, { passive: true });
  // Outra pessoa mudou algo que esta tela mostra: redesenha sem piscar (se ninguém estiver digitando ou com janela aberta)
  window.addEventListener('hype:atualizou', (e) => {
    if (!usadosNaTela.has(e.detail) || document.querySelector('.fundo, .pop-campo, .menu-acoes')) return;
    const c = $('#conteudo');
    if (!c || c.dataset.alterado === '1') return;
    const foco = document.activeElement;
    if (foco && c.contains(foco) && /INPUT|TEXTAREA|SELECT/.test(foco.tagName) && foco.value) return;
    rota(true);
  });
  window.addEventListener('hype:tema', () => { if (sessao.usuario && caminhoAtual() !== '/conta') rota(); });   // gráficos trocam de cor
  await rota();
  atualizarContadores();
}

iniciar();
