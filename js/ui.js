// Utilidades de interface
// © Arthur Ramon da Silva — Todos os direitos reservados.
import { miniPronta } from './fotos.js';

const P = {
  inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  pessoas: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  presenca: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 15l2 2 4-4"/>',
  pastoral: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7z"/>',
  discipulado: '<path d="M2 5.5C4.5 4 7.5 4 12 6c4.5-2 7.5-2 10-.5V19c-2.5-1.5-5.5-1.5-10 .5-4.5-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/>',
  relatorios: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
  integracao: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  ministerios: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  acessos: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  lixeira: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
  whats: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  xis: '<path d="M18 6 6 18M6 6l12 12"/>',
  mais: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  escalas: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M9 4v17M15 4v17"/>',
  agenda: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  alerta: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  local: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  enviar: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  setaBaixo: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  setaCima: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  conta: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  financeiro: '<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M2 10h20M16 15h2"/><path d="M6 6V4h12v2"/>',
  documentos: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  sugestoes: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.1.9 1.8V16h5.4v-.4c0-.7.3-1.3.9-1.8A6 6 0 0 0 12 3z"/>',
  pasta: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  externo: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  lapis: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  ferramenta: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  engajamento: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>',
  planilha: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  girar: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
  clipe: '<path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
  caixa: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>',
  agendaMais: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 13v6M9 16h6"/>',
  olho: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  bloquear: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  zap: '<path d="M20.5 3.5A11.8 11.8 0 0 0 1.9 17.6L.5 23.5l6.1-1.4A11.8 11.8 0 0 0 20.5 3.5zM12 21.4c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.6.9.9-3.5-.2-.4A9.6 9.6 0 1 1 12 21.4zm5.3-7.2c-.3-.1-1.7-.8-2-.9s-.5-.1-.7.1-.8.9-.9 1.1-.3.2-.6.1a7.9 7.9 0 0 1-2.3-1.4 8.8 8.8 0 0 1-1.6-2c-.2-.3 0-.5.1-.6l.4-.5.3-.5a.5.5 0 0 0 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1.1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.5 13.5 0 0 0 5.2 4.6c1.9.8 2.7.9 3.6.7a3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.2-.3-.3-.6-.4z" fill="currentColor" stroke="none"/>',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Mesmo padrão da API: (51) 99172-6412. Serve para mostrar os números antigos e formatar o campo ao sair dele.
export function fmtTel(v) {
  const s = String(v ?? '').trim(); if (!s) return '';
  let d = s.replace(/\D/g, '');
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
  if ((d.length === 11 || d.length === 12) && d.startsWith('0')) d = d.slice(1);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  if (d.length === 9) return `${d.slice(0, 5)}-${d.slice(5)}`;
  if (d.length === 8) return `${d.slice(0, 4)}-${d.slice(4)}`;
  return s;
}
export function formatarAoSair(input) { if (input) input.addEventListener('blur', () => { input.value = fmtTel(input.value); }); }
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const semAcento = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------- Aviso rápido ----------
export function aviso(msg, tipo = 'ok') {
  const el = document.createElement('div');
  el.className = `aviso ${tipo === 'erro' ? 'erro' : ''}`;
  el.textContent = msg;
  $('#avisos').appendChild(el);
  setTimeout(() => el.remove(), tipo === 'erro' ? 5000 : 3000);
}
export const avisoErro = (e) => { console.error(e); aviso(e?.message || String(e), 'erro'); };

// ---------- Janela ----------
// Se a pessoa mexeu em algo e tenta fechar (X, Cancelar, Esc ou clicando fora), o site pergunta antes de perder.
// Mexer = digitar/escolher num campo da janela (menos as buscas) ou a tela avisar com j.alterou = true.
// Depois de salvar, a tela chama fechar() e a janela fecha direto.
export function janela({ titulo, corpo, larga = false, aoAbrir, aoFechar, avisarAoSair = true }) {
  const antes = document.activeElement;   // ao fechar, o foco volta para onde estava
  const fundo = document.createElement('div');
  fundo.className = 'fundo';
  fundo.innerHTML = `<div class="janela ${larga ? 'larga' : ''}" role="dialog" aria-modal="true" tabindex="-1">
    <div class="janela-topo"><h2>${esc(titulo)}</h2><button type="button" data-fechar aria-label="Fechar">×</button></div>
    <div class="janela-corpo">${corpo}</div></div>`;
  const j = fundo.querySelector('.janela');
  j.alterou = false;
  const marcar = (e) => { const t = e.target; if (t.type === 'search' || t.closest('[data-sem-aviso]') || t.classList.contains('busca')) return; j.alterou = true; };
  j.addEventListener('input', marcar);
  j.addEventListener('change', marcar);
  let fechada = false;
  const fechar = () => { if (fechada) return; fechada = true; fundo.remove(); document.removeEventListener('keydown', tecla); if (antes?.isConnected) antes.focus({ preventScroll: true }); aoFechar?.(); };
  const tentarFechar = async () => {
    if (avisarAoSair && j.alterou && !fechada) {
      if (!(await confirmar('Sair sem salvar? O que você mudou aqui vai se perder.', { botao: 'Sair sem salvar', perigo: true, cancelar: 'Continuar editando' }))) return;
    }
    fechar();
  };
  const noTopo = () => [...document.querySelectorAll('.fundo')].pop() === fundo;
  const tecla = (e) => { if (e.key === 'Escape' && noTopo()) { e.stopPropagation(); tentarFechar(); } };
  fundo.addEventListener('mousedown', (e) => { if (e.target === fundo) tentarFechar(); });
  // Qualquer botão com data-fechar fecha, mesmo os que a janela desenha depois
  fundo.addEventListener('click', (e) => { if (e.target.closest('[data-fechar]')) tentarFechar(); });
  document.addEventListener('keydown', tecla);
  document.body.appendChild(fundo);
  aoAbrir?.(j, fechar);
  // O foco entra na janela (senão Enter no botão de trás abriria outra igual)
  if (!j.contains(document.activeElement)) j.focus({ preventScroll: true });
  return fechar;
}

export function confirmar(msg, { botao = 'Confirmar', perigo = false, cancelar = 'Cancelar' } = {}) {
  return new Promise((resolve) => {
    let sim = false;
    janela({
      titulo: 'Confirmar',
      avisarAoSair: false,
      corpo: `<p>${esc(msg)}</p><div class="janela-acoes"><button class="btn" data-fechar>${esc(cancelar)}</button>
        <button class="btn ${perigo ? 'danger' : 'primary'}" data-sim>${esc(botao)}</button></div>`,
      aoAbrir: (j, fechar) => { j.querySelector('[data-sim]').onclick = () => { sim = true; fechar(); }; },
      aoFechar: () => resolve(sim),
    });
  });
}

export async function ocupado(btn, fn) {
  const texto = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span class="spin"></span>';
  try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = texto; }
}

// ---------- Datas ----------
export function isoLocal(d) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export const hojeISO = () => isoLocal(new Date());
export const parseISO = (s) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
export function fmtData(s) {
  if (!s) return '—';
  const d = s.length === 10 ? parseISO(s) : new Date(s);
  return d.toLocaleDateString('pt-BR');
}
export const fmtDiaMes = (s) => parseISO(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
export function idade(nasc) {
  if (!nasc) return null;
  const n = parseISO(nasc), h = new Date();
  let a = h.getFullYear() - n.getFullYear();
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--;
  return a;
}
export function ultimaSexta(base = new Date()) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() - ((d.getDay() - 5 + 7) % 7));
  return d;
}
// Primeira letra maiúscula (para textos que aparecem sozinhos)
export const maiuscula = (t) => (t ? String(t).charAt(0).toUpperCase() + String(t).slice(1) : t);
export function haQuanto(iso) {
  // Dias de calendário no horário daqui (23h de ontem é "ontem", não "hoje")
  const d = new Date(iso), h = new Date();
  const dias = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 45) return `há ${dias} dias`;
  return `em ${fmtData(iso)}`;
}

// ---------- Pessoas ----------
export function iniciais(nome = '') {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase() || '?';
}
// Cada pessoa ganha sempre a mesma cor (calculada pelo nome)
const CORES_FOTO = ['#f0561d', '#2a78d6', '#1f8a57', '#c2417a', '#7a5af0', '#0e8a8a', '#b8860b', '#d14d72', '#3f6fb5', '#5a8f29'];
export function corDoNome(nome = '') {
  let h = 0; for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CORES_FOTO[h % CORES_FOTO.length];
}
// Foto redonda (ou as iniciais). Nas listas a foto vem em lote e pequena (js/fotos.js); a grande ('g') vem inteira.
export const foto = (nome, url, classe = '') => {
  const m = url && !/(^|\s)g(\s|$)/.test(classe) && /^api\/fotos\/(\d+)\?v=(.+)$/.exec(url);
  if (m) {
    const v = decodeURIComponent(m[2]), pronta = miniPronta(m[1], v);
    return `<span class="foto ${classe}" style="--cor:${corDoNome(nome)}">${pronta ? `<img src="${pronta}" alt="">` : `${esc(iniciais(nome))}<img alt="" data-foto="${m[1]}" data-v="${esc(v)}">`}</span>`;
  }
  return `<span class="foto ${classe}" style="--cor:${corDoNome(nome)}">${url ? `<img src="${esc(url)}" alt="" loading="lazy">` : esc(iniciais(nome))}</span>`;
};
// As 6 situações (a "jornada") usadas pelo Hype, na ordem do caminho de cada pessoa
export const SITUACOES = [
  { id: 'novo_visitante', nome: 'Novo visitante', cor: '#e8336d' },
  { id: 'visitante_regular', nome: 'Visitante regular', cor: '#d98a00' },
  { id: 'novo_membro', nome: 'Novo membro', cor: '#2a9d8f' },
  { id: 'membro', nome: 'Membro', cor: '#2a78d6' },
  { id: 'membro_ativo', nome: 'Membro ativo', cor: '#5b4bd6' },
  { id: 'ex_visitante', nome: 'Ex-visitante', cor: '#8a8679' },
];
export const TIPOS = Object.fromEntries(SITUACOES.map((x) => [x.id, x.nome]));
export const corSituacao = (t) => SITUACOES.find((x) => x.id === t)?.cor || '#8a8679';
export const ehMembro = (t) => ['novo_membro', 'membro', 'membro_ativo'].includes(t);
export const tagTipo = (t) => `<span class="tag situ" style="--c:${corSituacao(t)}">${esc(TIPOS[t] || t)}</span>`;
// ---------- Quem está "no Hype" ----------
// No Hype = veio em alguma sexta dos últimos 3 meses (ou foi cadastrado há menos de 30 dias).
// Afastado = não vem há mais de 3 meses: continua cadastrado com todo o histórico, só sai das listas do dia a dia.
export const DIAS_AFASTADO = 84;
const diasDesde = (iso) => (iso ? Math.floor((Date.now() - new Date(String(iso).slice(0, 10) + 'T12:00:00').getTime()) / 86400000) : null);
export function estaNoHype(p) {
  const d = diasDesde(p.ultima_presenca);
  if (d !== null) return d <= DIAS_AFASTADO;
  const c = diasDesde(p.data_cadastro);
  return c !== null && c <= 30;
}
// "Última vez" contada em sextas: quem veio na sexta mais recente que já aconteceu = "Último Hype".
// Na própria sexta, a referência ainda é a da semana anterior (quem veio hoje também conta como Último Hype).
function sextaDeReferencia() {
  const h = new Date(); const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 1, 12);
  while (d.getDay() !== 5) d.setDate(d.getDate() - 1);
  return d;
}
// Quantas sextas atrás a pessoa veio (1 = no último Hype; 2 = faltou 1 sexta depois disso...)
export function sextasDesde(iso) {
  if (!iso) return null;
  const data = new Date(String(iso).slice(0, 10) + 'T12:00:00');
  return Math.max(1, Math.round((sextaDeReferencia() - data) / (7 * 86400000)) + 1);
}
export function textoUltimaVez(iso) {
  if (!iso) return 'Nunca veio';
  const sextas = sextasDesde(iso);
  if (sextas <= 1) return 'Último Hype';
  if (sextas <= 8) return `Há ${sextas} sextas`;
  const meses = Math.floor(diasDesde(iso) / 30);
  return meses >= 12 ? 'Há mais de um ano' : `Há ${meses} ${meses === 1 ? 'mês' : 'meses'}`;
}
export const minuscula = (t) => (t ? t[0].toLowerCase() + t.slice(1) : t);
// Busca de nomes: cada palavra digitada precisa ser o começo de alguma palavra do nome, em qualquer ordem.
// "lucas" acha "Lucas Henrique Bozio"; "lucas bozio" e "bozio" também. Sem acento e sem diferença de maiúscula.
export function combinaNome(texto, termo) {
  const partes = semAcento(termo).trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return true;
  const palavras = semAcento(texto).split(/[\s()\-.,/]+/).filter(Boolean);
  return partes.every((p) => palavras.some((w) => w.startsWith(p)));
}
// Filtra uma lista pelo nome; quem começa exatamente com o que foi digitado vem primeiro (a ordem da lista se mantém)
export function filtrarPorNome(lista, termo, nomeDe = (x) => x.nome) {
  const b = semAcento(termo).trim().replace(/\s+/g, ' ');
  if (!b) return lista;
  const achados = lista.filter((x) => combinaNome(nomeDe(x), b));
  const primeiro = achados.filter((x) => semAcento(nomeDe(x)).startsWith(b));
  return primeiro.length === achados.length ? achados : [...primeiro, ...achados.filter((x) => !semAcento(nomeDe(x)).startsWith(b))];
}
// Rodapé de uma lista de busca cortada: avisa que tem mais gente com esse nome (ninguém some sem aviso)
export const maisAchados = (total, mostrados) => (total > mostrados
  ? `<div class="auto-novo">Mais ${total - mostrados} com esse nome. Digite também o sobrenome.</div>` : '');
// Bolinha: verde = vem vindo (até 3 semanas), amarela = sumindo (até 3 meses), escura = afastado
export function estadoFreq(p) {
  if (!estaNoHype(p)) return 'nao';
  const d = diasDesde(p.ultima_presenca);
  return d !== null && d > 21 ? 'sumindo' : 'sim';
}
const TITULO_FREQ = { sim: 'Vem vindo', sumindo: 'Sumindo: faz mais de 3 semanas', nao: 'Afastado: mais de 3 meses sem vir' };
export const ultimaVez = (p) => { const e = estadoFreq(p); return `<span class="freq ${e}" title="${TITULO_FREQ[e]}${p.ultima_presenca ? ` · veio em ${fmtData(p.ultima_presenca)}` : ''}"><i></i>${textoUltimaVez(p.ultima_presenca)}</span>`; };

export const nomeComRef = (p) => `${esc(p.nome)}${p.referencia ? ` <span class="ref">${esc(p.referencia)}</span>` : ''}`;
export const linkWhats = (tel, mensagem = '') => {
  const n = String(tel || '').replace(/\D/g, '');
  if (n.length < 10) return null;
  return `https://wa.me/${n.length <= 11 ? '55' + n : n}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ''}`;
};

// Lista de opções embaixo de um campo de texto (no lugar do <datalist>, que cada navegador desenha de um jeito).
// Mostra as opções que combinam com o que foi digitado; dá para escolher com o mouse, o dedo ou as setas + Enter.
// `novo(texto)` (opcional) devolve o rótulo da última linha quando o texto não existe ainda (ex.: 'Novo item: "Feijão"').
export function autocompletar(input, opcoes, { novo = null, max = 8 } = {}) {
  const caixa = document.createElement('div');
  caixa.className = 'auto-wrap';
  input.replaceWith(caixa);
  caixa.append(input);
  const lista = document.createElement('div');
  lista.className = 'sugestoes auto-lista';
  lista.setAttribute('role', 'listbox');
  lista.hidden = true;
  caixa.append(lista);
  input.setAttribute('autocomplete', 'off');
  let marcada = -1, visiveis = [];
  const fechar = () => { lista.hidden = true; marcada = -1; };
  const pintar = () => {
    const t = semAcento(input.value.trim());
    visiveis = opcoes.filter((o) => !t || semAcento(o).includes(t)).slice(0, max);
    const exato = opcoes.some((o) => semAcento(o) === t);
    const extra = novo && t && !exato ? novo(input.value.trim()) : '';
    if (visiveis.length === 1 && semAcento(visiveis[0]) === t) visiveis = [];
    lista.innerHTML = visiveis.map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i === marcada ? 'marcada' : ''}" tabindex="-1">${esc(o)}</button>`).join('')
      + (extra ? `<div class="auto-novo">${esc(extra)}</div>` : '');
    lista.hidden = !lista.innerHTML;
  };
  let escolhendo = false;
  const escolher = (i) => { input.value = visiveis[i]; fechar(); escolhendo = true; input.dispatchEvent(new Event('input', { bubbles: true })); escolhendo = false; input.dispatchEvent(new Event('change', { bubbles: true })); };
  input.addEventListener('focus', () => { marcada = -1; pintar(); });
  input.addEventListener('input', () => { marcada = -1; if (!escolhendo) pintar(); });
  input.addEventListener('blur', () => setTimeout(fechar, 150));
  input.addEventListener('keydown', (e) => {
    if (lista.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!visiveis.length) return;
      marcada = (marcada + (e.key === 'ArrowDown' ? 1 : -1) + visiveis.length) % visiveis.length; pintar();
    } else if (e.key === 'Enter' && marcada >= 0) { e.preventDefault(); escolher(marcada); }
    else if (e.key === 'Escape') { e.stopPropagation(); fechar(); }
  });
  lista.addEventListener('mousedown', (e) => e.preventDefault());   // não tira o foco do campo
  lista.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) escolher(Number(b.dataset.i)); });
}

export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
export const direitos = () => `© ${new Date().getFullYear()} Gestão do Hype. Todos os direitos reservados a Arthur Ramon da Silva.`;

export function saudacao() {
  const h = new Date().getHours();
  return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

// ---------- Tema claro / escuro ----------
export const temaAtual = () => { try { return localStorage.getItem('hype_tema') || 'auto'; } catch { return 'auto'; } };
export function aplicarTema(escolha = temaAtual()) {
  try { localStorage.setItem('hype_tema', escolha); } catch {}
  const escuro = escolha === 'escuro' || (escolha === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro';
  window.dispatchEvent(new Event('hype:tema'));
}
// Automático: acompanha quando o celular muda de claro para escuro
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (temaAtual() === 'auto') aplicarTema('auto'); }); } catch {}

// Menu "⋯": guarda as ações que não são do dia a dia num botão só.
// itens: [{ rot, ic, acao, href }] (itens falsos são ignorados). Fecha com Esc, clique fora ou ao escolher.
export function menuAcoes(botao, itens) {
  let aberto = null;
  const fechar = () => { if (!aberto) return; aberto.remove(); aberto = null; botao.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', fora, true); document.removeEventListener('keydown', tecla, true); };
  const fora = (e) => { if (aberto && !aberto.contains(e.target) && !botao.contains(e.target)) fechar(); };
  const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); botao.focus(); } };
  botao.setAttribute('aria-haspopup', 'menu'); botao.setAttribute('aria-expanded', 'false');
  botao.addEventListener('click', () => {
    if (aberto) { fechar(); return; }
    const lista = itens.filter(Boolean);
    aberto = document.createElement('div');
    aberto.className = 'menu-acoes'; aberto.setAttribute('role', 'menu');
    aberto.innerHTML = lista.map((it, i) => (it.href
      ? `<a role="menuitem" href="${esc(it.href)}" data-i="${i}">${it.ic ? icon(it.ic) : ''}<span>${esc(it.rot)}</span></a>`
      : `<button type="button" role="menuitem" data-i="${i}">${it.ic ? icon(it.ic) : ''}<span>${esc(it.rot)}</span></button>`)).join('');
    document.body.append(aberto);
    const r = botao.getBoundingClientRect(), w = aberto.offsetWidth;
    aberto.style.top = `${r.bottom + window.scrollY + 6}px`;
    aberto.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + window.scrollX}px`;
    aberto.addEventListener('click', (e) => { const el = e.target.closest('[data-i]'); if (!el) return; const it = lista[Number(el.dataset.i)]; fechar(); it.acao?.(); });
    botao.setAttribute('aria-expanded', 'true');
    aberto.querySelector('[data-i]')?.focus();
    document.addEventListener('pointerdown', fora, true); document.addEventListener('keydown', tecla, true);
  });
  window.addEventListener('hashchange', fechar, { once: true });
}
