// Discipulado: grupos pequenos, cada um com o seu discipulador, os encontros (um por mês ou a cada 45 dias) e os materiais de estudo.
// O discipulador vê e atualiza só os seus grupos. O líder do ministério Discipulado e os administradores veem e organizam todos.
// A API confere tudo de novo: esconder um botão aqui é só conforto.
// © Arthur Ramon da Silva — Todos os direitos reservados.
import { api, sessao, pode, urlFoto } from '../api.js';
import { esc, $, icon, aviso, avisoErro, ocupado, janela, confirmar, foto, fmtData, parseISO, isoLocal, semAcento, filtrarPorNome, maisAchados, nomeComRef } from '../ui.js';
import { parametrosHash } from '../app.js';

let aba = 'grupos';
let mesCal = null;            // 'AAAA-MM' do calendário
let filtroGrupo = '';
let dados = null;
let pessoasCache = null;      // lista para escolher quem entra num grupo (busca uma vez por tela)

// Quem vê a aba no menu: quem está no ministério Discipulado, quem organiza ou administrador (a API decide de verdade)
export const veDiscipulado = () => pode('discipulado.ver_todos') || pode('acessos.gerenciar')
  || (sessao.usuario?.ministerios || []).some((m) => semAcento(m.nome).trim() === 'discipulado');

const SITUACAO = {
  previsto: { nome: 'Marcado', tag: '' },
  aconteceu: { nome: 'Aconteceu', tag: 'ok' },
  nao_aconteceu: { nome: 'Não aconteceu', tag: 'bad' },
};
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

// ---------- Datas ----------
const somarDias = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return isoLocal(d); };
const diasEntre = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
const diaMes = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const primeiroNome = (n) => String(n || '').split(' ')[0];
const nomeGrupo = (g) => g.nome || (g.discipulador_nome ? `Grupo de ${primeiroNome(g.discipulador_nome)}` : `Grupo ${g.id}`);
const quando = (e) => `${fmtData(e.data)}${e.hora ? ` às ${e.hora.replace(':', 'h')}` : ''}`;

// Em dia, perto do prazo ou atrasado: conta a partir do último encontro que aconteceu (ou da criação do grupo)
function andamento(g, hoje) {
  const encs = dados.encontros.filter((e) => e.discipulado_id === g.id);
  const feitos = encs.filter((e) => e.situacao === 'aconteceu');
  const ultimo = feitos[feitos.length - 1] || null;
  const prazo = somarDias(ultimo ? ultimo.data : g.desde, g.frequencia_dias);
  const proximo = encs.find((e) => e.situacao === 'previsto' && e.data >= hoje) || null;
  const pendentes = encs.filter((e) => e.situacao === 'previsto' && e.data < hoje);
  const faltam = diasEntre(hoje, prazo);
  let estado;
  if (g.cd_status !== 1) estado = { id: 'encerrado', rot: 'Encerrado', tag: '' };
  else if (faltam < 0) estado = { id: 'atrasado', rot: `Atrasado ${-faltam} dia${faltam === -1 ? '' : 's'}`, tag: 'bad' };
  else if (!proximo && faltam <= 10) estado = { id: 'perto', rot: faltam ? `Prazo em ${faltam} dia${faltam === 1 ? '' : 's'}` : 'Prazo é hoje', tag: 'warn' };
  else estado = { id: 'em_dia', rot: 'Em dia', tag: 'ok' };
  return { encs, ultimo, prazo, proximo, pendentes, estado, feitos };
}
// Os últimos 6 meses: teve encontro (cheio), marcou e não aconteceu (x) ou nada (vazio)
function trilhaMeses(encs, hoje) {
  const h = parseISO(hoje);
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(h.getFullYear(), h.getMonth() - 5 + i, 1);
    const m = isoLocal(d).slice(0, 7);
    const doMes = encs.filter((e) => e.data.startsWith(m));
    const st = doMes.some((e) => e.situacao === 'aconteceu') ? 'sim' : doMes.some((e) => e.situacao === 'nao_aconteceu') ? 'nao' : doMes.length ? 'marcado' : '';
    const titulo = `${MESES[d.getMonth()]}: ${st === 'sim' ? 'teve encontro' : st === 'nao' ? 'não aconteceu' : st === 'marcado' ? 'encontro marcado' : 'sem encontro'}`;
    return `<span class="disc-mes ${st}" title="${titulo}"><i></i>${MESES[d.getMonth()].slice(0, 3)}</span>`;
  }).join('');
}

// ---------- Tela ----------
export async function render(conteudo) {
  dados = await api('GET', '/discipulado');
  pessoasCache = null;
  const q = parametrosHash();
  if (q.get('aba')) aba = q.get('aba');
  if (!mesCal) mesCal = dados.hoje.slice(0, 7);
  const recarregar = async (abrir) => { await render(conteudo); if (abrir) abrirGrupo(abrir, recarregar); };
  const { organiza } = dados;
  const ativos = dados.grupos.filter((g) => g.cd_status === 1);

  conteudo.innerHTML = `
    <div class="cabecalho"><div><h1>Discipulado</h1>
      <p class="sub">${organiza ? 'Todos os grupos, os encontros de cada um e os materiais para os discipuladores.' : 'Os seus grupos, os encontros e os materiais para se preparar.'} O combinado é um encontro por mês ou a cada 45 dias.</p></div>
      <div class="acoes">${organiza && aba === 'grupos' ? `<button class="btn primary" id="disc-novo">${icon('plus')} Novo grupo</button>` : ''}
        ${organiza && aba === 'materiais' ? `<button class="btn" id="mat-cats">${icon('lapis')} Categorias</button>
          ${dados.categorias.length ? `<button class="btn primary" id="mat-novo">${icon('plus')} Adicionar material</button>` : ''}` : ''}</div></div>
    ${!sessao.usuario.pessoa_id && !organiza ? '<p class="msg aviso" style="margin-bottom:14px">Sua conta ainda não está ligada ao seu cadastro do Hype. Peça a um administrador para ligar em Acessos, senão seus grupos não aparecem.</p>' : ''}
    <div class="abas" id="disc-aba" style="margin-bottom:16px">
      <button data-a="grupos" class="${aba === 'grupos' ? 'ativo' : ''}">${organiza ? 'Grupos' : 'Meus grupos'}<span class="sug-n">${ativos.length}</span></button>
      <button data-a="calendario" class="${aba === 'calendario' ? 'ativo' : ''}">Calendário</button>
      <button data-a="materiais" class="${aba === 'materiais' ? 'ativo' : ''}">Materiais<span class="sug-n">${dados.materiais.length}</span></button>
    </div>
    <div id="disc-corpo"></div>`;

  $('#disc-aba').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || b.dataset.a === aba) return; aba = b.dataset.a; render(conteudo).catch(avisoErro); });
  $('#disc-novo')?.addEventListener('click', () => editarGrupo(null, recarregar));
  $('#mat-novo')?.addEventListener('click', () => editarMaterial(null, recarregar));
  $('#mat-cats')?.addEventListener('click', () => editarCategorias(recarregar));
  const corpo = $('#disc-corpo');
  if (aba === 'calendario') pintarCalendario(corpo, recarregar);
  else if (aba === 'materiais') pintarMateriais(corpo, recarregar);
  else pintarGrupos(corpo, recarregar);
}

// ---------- Grupos ----------
// O que importa agora em cada grupo: a data do próximo encontro (ou até quando marcar) e quanto do prazo já passou
const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const diaSemana = (iso) => DIAS_SEMANA[parseISO(iso).getDay()];
const emDias = (n) => (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n > 0 ? `em ${n} dias` : `há ${-n} dias`);
function proximoPasso(g, a) {
  const hoje = dados.hoje;
  if (g.cd_status !== 1) return { rot: 'Grupo encerrado', data: a.ultimo ? diaMes(a.ultimo.data) : '—', sub: a.ultimo ? 'Último encontro' : 'Sem encontros', cls: '' };
  if (a.proximo) return { rot: 'Próximo encontro', data: diaMes(a.proximo.data), sub: `${diaSemana(a.proximo.data)}${a.proximo.hora ? `, ${a.proximo.hora.replace(':', 'h')}` : ''} · ${emDias(diasEntre(hoje, a.proximo.data))}`, cls: '' };
  const n = diasEntre(hoje, a.prazo);
  if (n < 0) return { rot: 'Prazo do encontro era', data: diaMes(a.prazo), sub: `Passou ${emDias(n)}`, cls: 'bad' };
  return { rot: a.ultimo ? 'Marcar o próximo até' : 'Primeiro encontro até', data: diaMes(a.prazo), sub: `Faltam ${n} dia${n === 1 ? '' : 's'}`, cls: n <= 10 ? 'warn' : '' };
}
// Barra do ciclo: do último encontro (ou da criação) até o prazo
function cicloPct(g, a) {
  const ini = a.ultimo ? a.ultimo.data : g.desde, total = Math.max(1, diasEntre(ini, a.prazo));
  return Math.max(0, Math.min(100, Math.round((diasEntre(ini, dados.hoje) / total) * 100)));
}
const nomesCurtos = (l) => {
  const n = l.map((p) => primeiroNome(p.nome));
  return n.length <= 3 ? n.join(', ').replace(/, ([^,]*)$/, ' e $1') : `${n.slice(0, 2).join(', ')} e mais ${n.length - 2}`;
};

function cartaoGrupo(g) {
  const a = andamento(g, dados.hoje), passo = proximoPasso(g, a);
  const mostrar = g.membros.slice(0, 5);
  return `<button type="button" class="disc-card ${a.estado.id}" data-grupo="${g.id}">
    <div class="disc-card-topo"><div class="cresce"><h3>${esc(nomeGrupo(g))}</h3>
      <span class="disc-quem">${g.discipulador_nome ? `${foto(g.discipulador_nome, urlFoto(g.discipulador_id, g.discipulador_foto_v), 'p')}${esc(g.discipulador_nome)}` : 'Sem discipulador'}</span></div>
      <span class="tag ${a.estado.tag}">${a.estado.rot}</span></div>
    <div class="disc-passo ${passo.cls}"><span class="rot">${passo.rot}</span><b>${passo.data}</b><span class="sub">${passo.sub}</span></div>
    ${g.cd_status === 1 ? `<div class="disc-ciclo ${a.estado.id}" title="${g.frequencia_dias === 45 ? 'Ciclo de 45 dias' : 'Ciclo de um mês'}"><i style="width:${cicloPct(g, a)}%"></i></div>` : ''}
    <div class="disc-pe">${mostrar.length ? `<span class="disc-rostos">${mostrar.map((p) => foto(p.nome, urlFoto(p.id, p.foto_v))).join('')}</span>` : ''}
      <span class="small muted">${g.membros.length ? esc(nomesCurtos(g.membros)) : 'Ninguém no grupo ainda'}</span></div>
    <div class="disc-meses" aria-label="Últimos 6 meses">${trilhaMeses(a.encs, dados.hoje)}</div>
    ${a.pendentes.length && g.cd_status === 1 ? `<span class="disc-pendente">${icon('alerta')} O encontro de ${diaMes(a.pendentes[0].data)} aconteceu? Toque para marcar</span>` : ''}
  </button>`;
}

// Primeiro quem precisa de atenção: atrasados (o mais atrasado antes), perto do prazo e, por fim, os em dia (pelo prazo)
const URGENCIA = { atrasado: 0, perto: 1, em_dia: 2, encerrado: 3 };
function ordenarPorUrgencia(grupos) {
  return grupos.map((g) => ({ g, a: andamento(g, dados.hoje) }))
    .sort((x, y) => URGENCIA[x.a.estado.id] - URGENCIA[y.a.estado.id] || (x.a.pendentes.length ? 0 : 1) - (y.a.pendentes.length ? 0 : 1) || x.a.prazo.localeCompare(y.a.prazo))
    .map((x) => x.g);
}
function pintarGrupos(corpo, recarregar) {
  const { organiza, grupos } = dados;
  const ativos = grupos.filter((g) => g.cd_status === 1), encerrados = grupos.filter((g) => g.cd_status !== 1);
  const estados = ativos.map((g) => andamento(g, dados.hoje).estado.id);
  const pessoas = new Set(ativos.flatMap((g) => g.membros.map((m) => m.id))).size;
  const semEquipe = organiza && !dados.equipe.length;
  corpo.innerHTML = `
    ${organiza && ativos.length ? `<div class="numeros n3 disc-numeros" style="margin-bottom:18px">
      <div><span class="rot">Grupos</span><div class="val">${ativos.length}</div><span class="det">${((n) => `${n} ${n === 1 ? 'discipulador' : 'discipuladores'}`)(new Set(ativos.map((g) => g.discipulador_id)).size)}</span></div>
      <div><span class="rot">Pessoas sendo discipuladas</span><div class="val">${pessoas}</div><span class="det">Nos grupos ativos</span></div>
      <div><span class="rot">Em dia</span><div class="val">${estados.filter((x) => x === 'em_dia').length}<small class="muted" style="font-size:16px"> de ${ativos.length}</small></div>
        <span class="det">${((a, p) => (a || p ? [a ? `${a} ${a === 1 ? 'atrasado' : 'atrasados'}` : '', p ? `${p} perto do prazo` : ''].filter(Boolean).join(', ') : 'Nenhum atrasado'))(estados.filter((x) => x === 'atrasado').length, estados.filter((x) => x === 'perto').length)}</span></div>
    </div>` : ''}
    ${semEquipe ? '<p class="msg aviso" style="margin-bottom:14px">Ainda não há ninguém no ministério Discipulado. Coloque os discipuladores em <a href="#/ministerios">Ministérios → Discipulado</a> para poder montar os grupos.</p>' : ''}
    ${ativos.length ? `<div class="disc-grupos">${ordenarPorUrgencia(ativos).map(cartaoGrupo).join('')}</div>`
      : `<div class="painel vazio"><b>${organiza ? 'Nenhum grupo ainda' : 'Você ainda não tem um grupo'}</b>${organiza ? 'Crie o primeiro grupo: escolha o discipulador e quem ele vai acompanhar.' : 'Quando o líder do Discipulado montar o seu grupo, ele aparece aqui.'}
        ${organiza && !semEquipe ? `<br><button class="btn primary" id="disc-novo2">${icon('plus')} Novo grupo</button>` : ''}</div>`}
    ${encerrados.length ? `<details class="disc-encerrados mt"><summary>Grupos encerrados (${encerrados.length})</summary><div class="disc-grupos">${encerrados.map(cartaoGrupo).join('')}</div></details>` : ''}`;
  corpo.querySelector('#disc-novo2')?.addEventListener('click', () => editarGrupo(null, recarregar));
  corpo.addEventListener('click', (e) => { const c = e.target.closest('[data-grupo]'); if (c) abrirGrupo(Number(c.dataset.grupo), recarregar); });
}

const mexeNoGrupo = (g) => dados.organiza || (g.discipulador_id && g.discipulador_id === dados.eu);

// Janela do grupo: o próximo passo em cima, a linha do tempo dos encontros e as pessoas
function abrirGrupo(id, recarregar) {
  const g = dados.grupos.find((x) => x.id === id);
  if (!g) return;
  const a = andamento(g, dados.hoje), passo = proximoPasso(g, a);
  const mexe = mexeNoGrupo(g), ativo = g.cd_status === 1;
  const encs = [...a.encs].reverse();
  const naoForam = a.encs.filter((e) => e.situacao === 'nao_aconteceu').length;
  const item = (e) => {
    const pendente = e.situacao === 'previsto' && e.data < dados.hoje;
    const cls = pendente ? 'pendente' : e.situacao === 'previsto' ? (e.data >= dados.hoje ? 'futuro' : '') : e.situacao;
    const rotNota = e.situacao === 'nao_aconteceu' ? 'Por que não aconteceu' : e.situacao === 'aconteceu' ? 'Como foi' : 'Anotações';
    return `<li class="disc-tl-item ${cls}" data-enc="${e.id}"><i class="disc-tl-ponto"></i>
      <div class="cresce">
        <div class="disc-tl-cab">
          <span class="disc-tl-data"><b>${fmtData(e.data)}</b> ${diaSemana(e.data)}${e.hora ? `, ${e.hora.replace(':', 'h')}` : ''}</span>
          <span class="disc-tl-lado">${pendente && mexe
            ? `<span class="disc-marcar"><span class="small muted">Aconteceu?</span><button type="button" class="btn sm" data-marcar="aconteceu">Sim</button><button type="button" class="btn sm" data-marcar="nao_aconteceu">Não</button></span>`
            : `<span class="tag ${pendente ? 'warn' : SITUACAO[e.situacao].tag}">${pendente ? 'Falta marcar' : SITUACAO[e.situacao].nome}</span>`}
          ${mexe ? `<button type="button" class="btn-icone" data-editar title="Editar encontro" aria-label="Editar encontro">${icon('lapis')}</button>` : ''}</span>
        </div>
        ${e.tema ? `<span class="disc-tl-tema">${esc(e.tema)}</span>` : ''}${e.local ? `<small>${icon('local')}${esc(e.local)}</small>` : ''}
        ${e.anotacoes ? `<div class="disc-nota"><span class="disc-nota-rot">${rotNota}</span><p>${esc(e.anotacoes)}</p>
          <button type="button" class="disc-nota-mais" data-mais hidden>Ler tudo</button></div>` : ''}
      </div></li>`;
  };
  janela({
    titulo: nomeGrupo(g),
    larga: true,
    avisarAoSair: false,
    corpo: `<div class="disc-janela">
      <div class="disc-ficha-topo">
        <div class="disc-passo grande ${passo.cls}"><span class="rot">${passo.rot}</span><b>${passo.data}</b><span class="sub">${passo.sub}</span>
          ${ativo ? `<div class="disc-ciclo ${a.estado.id}"><i style="width:${cicloPct(g, a)}%"></i></div>` : ''}</div>
        ${mexe && ativo ? `<div class="disc-acoes"><button type="button" class="btn primary" id="dg-encontro">${icon('agendaMais')} Marcar encontro</button>
          <button type="button" class="btn" id="dg-editar">${icon('lapis')} ${dados.organiza ? 'Editar grupo' : 'Pessoas e observações'}</button></div>` : ''}
        ${mexe && !ativo && dados.organiza ? `<div class="disc-acoes"><button type="button" class="btn" id="dg-reabrir">Reabrir grupo</button>
          ${pode('acessos.gerenciar') ? `<button type="button" class="link-btn danger com-icone" id="dg-apagar">${icon('lixeira')}Excluir grupo</button>` : ''}</div>` : ''}
      </div>
      <dl class="disc-meta">
        <div><dt>Discipulador</dt><dd>${g.discipulador_nome ? esc(g.discipulador_nome) : '—'}</dd></div>
        <div><dt>Frequência</dt><dd>${g.frequencia_dias === 45 ? 'A cada 45 dias' : 'Todo mês'}</dd></div>
        <div><dt>Encontros</dt><dd>${a.feitos.length} ${a.feitos.length === 1 ? 'aconteceu' : 'aconteceram'}${naoForam ? `, ${naoForam} não` : ''}</dd></div>
        <div><dt>Situação</dt><dd><span class="tag ${a.estado.tag}">${a.estado.rot}</span></dd></div>
      </dl>
      ${g.observacoes ? `<p class="disc-obs">${esc(g.observacoes)}</p>` : ''}
      <div class="disc-colunas">
        <section><h3>Encontros</h3>
          <ol class="disc-tl">
            ${ativo && !a.proximo ? `<li class="disc-tl-item vago"><i class="disc-tl-ponto"></i><div class="cresce"><span class="disc-tl-data"><b>${passo.rot.replace(/^Prazo do encontro era/, 'Prazo era')} ${fmtData(a.prazo)}</b></span>
              <small>${a.encs.length ? 'O próximo encontro ainda não tem data.' : 'Coloque a data do primeiro encontro do grupo.'}</small></div>
              ${mexe ? '<button type="button" class="btn sm" id="dg-encontro2">Marcar</button>' : ''}</li>` : ''}
            ${encs.map(item).join('')}
          </ol>
          ${!encs.length && !ativo ? '<p class="muted small">Nenhum encontro registrado.</p>' : ''}</section>
        <section><h3>Pessoas <span class="muted">(${g.membros.length})</span></h3>
          ${g.membros.length ? `<ul class="disc-pessoas">${g.membros.map((p) => { const dentro = `${foto(p.nome, urlFoto(p.id, p.foto_v))}<span class="cresce"><b>${esc(p.nome)}</b>${p.cd_status !== 1 ? ' <span class="tag">Arquivada</span>' : ''}<small>${p.referencia ? `${esc(p.referencia)} · ` : ''}Desde ${diaMes(p.desde)}</small></span>`;
            return `<li>${pode('pessoas.ver') ? `<a class="disc-pessoa-link" href="#/pessoas/${p.id}" title="Abrir a ficha">${dentro}</a>` : dentro}</li>`; }).join('')}</ul>`
            : `<p class="muted small">Ninguém no grupo ainda.${mexe && ativo ? ' Use "Editar grupo" para incluir.' : ''}</p>`}</section>
      </div></div>`,
    aoAbrir: (j, fechar) => {
      const depois = () => { fechar(); recarregar(g.id).catch(avisoErro); };
      // o botão "Ler tudo" só aparece na anotação que não coube nas três linhas
      j.querySelectorAll('.disc-nota').forEach((n) => { const t = n.querySelector('p');
        if (t.scrollHeight - t.clientHeight > 2) n.querySelector('.disc-nota-mais').hidden = false; });
      j.querySelector('#dg-encontro')?.addEventListener('click', () => editarEncontro(g, null, depois));
      j.querySelector('#dg-encontro2')?.addEventListener('click', () => editarEncontro(g, null, depois));
      j.querySelector('#dg-editar')?.addEventListener('click', () => editarGrupo(g, () => { fechar(); return recarregar(g.id); }));
      j.querySelector('#dg-reabrir')?.addEventListener('click', (e) => ocupado(e.currentTarget, async () => {
        try { await api('PUT', `/discipulado/grupos/${g.id}`, { ...corpoGrupo(g), ativo: true }); aviso('Grupo reaberto.'); depois(); } catch (err) { avisoErro(err); }
      }));
      j.querySelector('#dg-apagar')?.addEventListener('click', async () => {
        if (!(await confirmar(`Excluir "${nomeGrupo(g)}" com todos os encontros e anotações? Isso não tem volta.`, { botao: 'Excluir', perigo: true }))) return;
        try { await api('DELETE', `/discipulado/grupos/${g.id}`); aviso('Grupo excluído.'); fechar(); recarregar().catch(avisoErro); } catch (err) { avisoErro(err); }
      });
      j.querySelector('.disc-tl').addEventListener('click', async (ev) => {
        const li = ev.target.closest('[data-enc]'); if (!li) return;
        const e = a.encs.find((x) => x.id === Number(li.dataset.enc));
        const marcar = ev.target.closest('[data-marcar]');
        if (ev.target.closest('[data-editar]')) return mexe && editarEncontro(g, e, depois);
        // "Ler tudo" abre e fecha a anotação ali mesmo (na lista ficam as primeiras linhas)
        const mais = ev.target.closest('[data-mais]');
        if (mais) { const n = mais.closest('.disc-nota'); n.classList.toggle('aberto'); mais.textContent = n.classList.contains('aberto') ? 'Mostrar menos' : 'Ler tudo'; return; }
        if (!marcar) return;
        if (!mexe) return;
        await ocupado(marcar, async () => {
          try { await api('PUT', `/discipulado/encontros/${e.id}`, { ...e, situacao: marcar.dataset.marcar }); aviso('Encontro atualizado.'); depois(); } catch (err) { avisoErro(err); }
        });
      });
    },
  });
}

const corpoGrupo = (g) => ({ nome: g.nome, discipulador_id: g.discipulador_id, frequencia_dias: g.frequencia_dias, observacoes: g.observacoes, membros: g.membros.map((m) => m.id), antes: g.membros.map((m) => m.id) });

// Novo grupo ou editar: o líder escolhe tudo; o discipulador muda as pessoas e as observações
function editarGrupo(g, depois) {
  const novo = !g, organiza = dados.organiza;
  const antes = g ? g.membros.map((m) => m.id) : [];
  let membros = g ? g.membros.map((m) => ({ id: m.id, nome: m.nome, referencia: m.referencia })) : [];
  const equipe = dados.equipe;
  const nomeDoGrupo = (id) => { const x = dados.grupos.find((y) => y.id === id); return x ? nomeGrupo(x) : 'outro grupo'; };
  janela({
    titulo: novo ? 'Novo grupo de discipulado' : organiza ? 'Editar grupo' : 'Pessoas e observações',
    corpo: `<form id="fg" style="display:grid;gap:14px">
      ${organiza ? `<div class="form-r">
        <div class="field"><label for="fg-disc">Discipulador *</label><select class="input" id="fg-disc" required>
          <option value="">Escolha</option>${equipe.map((p) => `<option value="${p.pessoa_id}" ${g?.discipulador_id === p.pessoa_id ? 'selected' : ''}>${esc(p.nome)}${p.lider ? ' (líder)' : ''}</option>`).join('')}
          ${g?.discipulador_id && !equipe.some((p) => p.pessoa_id === g.discipulador_id) ? `<option value="${g.discipulador_id}" selected>${esc(g.discipulador_nome || 'Atual')} (fora do ministério)</option>` : ''}</select>
          <span class="hint">Aparecem as pessoas do ministério Discipulado.</span></div>
        <div class="field"><label for="fg-nome">Nome do grupo</label><input class="input" id="fg-nome" maxlength="80" value="${esc(g?.nome || '')}" placeholder="Opcional (ex.: Rapazes de quinta)"></div>
        <div class="field full"><span class="label">Frequência dos encontros</span>
          <div class="abas" id="fg-freq"><button type="button" data-f="30" class="${(g?.frequencia_dias || 30) === 30 ? 'ativo' : ''}">Todo mês</button><button type="button" data-f="45" class="${g?.frequencia_dias === 45 ? 'ativo' : ''}">A cada 45 dias</button></div></div>
      </div>` : ''}
      <div class="field"><span class="label">Quem está sendo discipulado</span>
        <ul class="disc-escolhidos" id="fg-membros"></ul>
        <div class="auto-wrap"><input class="input busca" id="fg-busca" type="search" placeholder="Buscar pessoa para incluir" autocomplete="off" data-sem-aviso>
          <div class="sugestoes auto-lista" id="fg-achados" hidden></div></div></div>
      <div class="field"><label for="fg-obs">Observações</label><textarea class="input" id="fg-obs" maxlength="1000" placeholder="Dia e lugar de costume, o que o grupo está estudando...">${esc(g?.observacoes || '')}</textarea></div>
      <div class="janela-acoes rodape-acoes">
        ${!novo && organiza && g.cd_status === 1 ? '<button type="button" class="link-btn danger" id="fg-encerrar">Encerrar grupo</button>' : '<span></span>'}
        <div class="dir-acoes"><button type="button" class="btn" data-fechar>Cancelar</button><button class="btn primary">${novo ? 'Criar grupo' : 'Salvar'}</button></div></div></form>`,
    aoAbrir: (j, fechar) => {
      let freq = g?.frequencia_dias || 30;
      j.querySelector('#fg-freq')?.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; freq = Number(b.dataset.f); j.alterou = true; j.querySelectorAll('#fg-freq button').forEach((x) => x.classList.toggle('ativo', x === b)); });
      const lista = j.querySelector('#fg-membros'), busca = j.querySelector('#fg-busca'), achados = j.querySelector('#fg-achados');
      const pintarMembros = () => {
        lista.innerHTML = membros.length ? membros.map((p) => `<li>${nomeComRef(p)}<button type="button" class="btn-icone" data-tirar="${p.id}" title="Remover do grupo" aria-label="Remover ${esc(p.nome)} do grupo">${icon('xis')}</button></li>`).join('')
          : '<li class="muted small">Ninguém ainda. Busque pelo nome abaixo.</li>';
      };
      pintarMembros();
      lista.addEventListener('click', (e) => { const b = e.target.closest('[data-tirar]'); if (!b) return; membros = membros.filter((m) => m.id !== Number(b.dataset.tirar)); j.alterou = true; pintarMembros(); });
      const procurar = async () => {
        if (!pessoasCache) { try { pessoasCache = await api('GET', '/discipulado/pessoas', undefined, { sempre: true }); } catch (err) { avisoErro(err); return; } }
        const t = busca.value.trim();
        if (!t) { achados.hidden = true; return; }
        const disc = Number(j.querySelector('#fg-disc')?.value || g?.discipulador_id || 0);
        const todos = filtrarPorNome(pessoasCache.filter((p) => !membros.some((m) => m.id === p.id) && p.id !== disc), t), l = todos.slice(0, 12);
        achados.innerHTML = l.length ? l.map((p) => { const outro = p.grupo_id && p.grupo_id !== g?.id;
          return `<button type="button" data-pessoa="${p.id}" ${outro ? 'disabled' : ''}>${nomeComRef(p)}${outro ? `<small> · Já está em: ${esc(nomeDoGrupo(p.grupo_id))}</small>` : ''}</button>`; }).join('')
          : '<div class="auto-novo">Ninguém com esse nome no cadastro.</div>';
        achados.innerHTML += maisAchados(todos.length, l.length);
        achados.hidden = false;
      };
      busca.addEventListener('input', procurar);
      busca.addEventListener('focus', procurar);
      busca.addEventListener('blur', () => setTimeout(() => { achados.hidden = true; }, 150));
      achados.addEventListener('mousedown', (e) => e.preventDefault());
      achados.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pessoa]:not([disabled])'); if (!b) return;
        const p = pessoasCache.find((x) => x.id === Number(b.dataset.pessoa));
        membros.push({ id: p.id, nome: p.nome, referencia: p.referencia }); membros.sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
        j.alterou = true; busca.value = ''; achados.hidden = true; pintarMembros(); busca.focus();
      });
      const corpo = () => ({
        observacoes: j.querySelector('#fg-obs').value, membros: membros.map((m) => m.id), antes,
        ...(organiza ? { nome: j.querySelector('#fg-nome').value, discipulador_id: j.querySelector('#fg-disc').value || null, frequencia_dias: freq } : {}),
      });
      j.querySelector('#fg').addEventListener('submit', async (e) => {
        e.preventDefault();
        await ocupado(e.submitter, async () => {
          try {
            const r = await api(novo ? 'POST' : 'PUT', novo ? '/discipulado/grupos' : `/discipulado/grupos/${g.id}`, corpo());
            aviso(novo ? 'Grupo criado.' : 'Grupo salvo.'); fechar(); await depois(novo ? r.id : g.id);
          } catch (err) { avisoErro(err); }
        });
      });
      j.querySelector('#fg-encerrar')?.addEventListener('click', async () => {
        if (!(await confirmar(`Encerrar "${nomeGrupo(g)}"? O histórico de encontros fica guardado e as pessoas ficam livres para entrar em outro grupo.`, { botao: 'Encerrar grupo', perigo: true }))) return;
        try { await api('PUT', `/discipulado/grupos/${g.id}`, { ...corpoGrupo(g), ativo: false }); aviso('Grupo encerrado.'); fechar(); await depois(); } catch (err) { avisoErro(err); }
      });
    },
  });
}

// Marcar um encontro (data e, depois do dia, se aconteceu)
function editarEncontro(g, e, depois) {
  const novo = !e;
  const a = andamento(g, dados.hoje);
  const sugestao = novo ? (a.prazo >= dados.hoje ? a.prazo : dados.hoje) : e.data;
  let situacao = e?.situacao || 'previsto';
  janela({
    titulo: novo ? `Encontro: ${nomeGrupo(g)}` : `Encontro de ${fmtData(e.data)}`,
    corpo: `<form id="fe" style="display:grid;gap:14px">
      <div class="form-r">
        <div class="field"><label for="fe-data">Data *</label><input class="input" id="fe-data" type="date" required value="${sugestao}"></div>
        <div class="field"><label for="fe-hora">Horário</label><input class="input" id="fe-hora" type="time" value="${esc(e?.hora || '')}"></div>
        <div class="field full"><label for="fe-tema">Tema</label><input class="input" id="fe-tema" maxlength="200" value="${esc(e?.tema || '')}" placeholder="Ex.: Oração, Identidade em Cristo"></div>
        <div class="field full"><label for="fe-local">Local</label><input class="input" id="fe-local" maxlength="150" value="${esc(e?.local || '')}" placeholder="Ex.: Casa da Ana, café depois do Hype"></div>
      </div>
      <div class="field"><span class="label">Aconteceu?</span>
        <div class="abas" id="fe-sit">${Object.entries(SITUACAO).map(([k, v]) => `<button type="button" data-s="${k}" class="${situacao === k ? 'ativo' : ''}">${k === 'previsto' ? 'Ainda não foi' : v.nome}</button>`).join('')}</div>
        <span class="hint" id="fe-dica"></span></div>
      <div class="field"><label for="fe-notas" id="fe-notas-rot">Anotações</label><textarea class="input" id="fe-notas" rows="7" maxlength="2000" style="min-height:150px">${esc(e?.anotacoes || '')}</textarea>
        <span class="hint">Só o discipulador do grupo, o líder do Discipulado e os administradores veem.</span></div>
      <div class="janela-acoes rodape-acoes">
        ${!novo ? `<button type="button" class="link-btn danger com-icone" id="fe-apagar">${icon('lixeira')}Excluir encontro</button>` : '<span></span>'}
        <div class="dir-acoes"><button type="button" class="btn" data-fechar>Cancelar</button><button class="btn primary">${novo ? 'Salvar encontro' : 'Salvar'}</button></div></div></form>`,
    aoAbrir: (j, fechar) => {
      const data = j.querySelector('#fe-data');
      const ajustar = () => {
        const futuro = data.value > dados.hoje;
        if (futuro && situacao !== 'previsto') { situacao = 'previsto'; j.querySelectorAll('#fe-sit button').forEach((b) => b.classList.toggle('ativo', b.dataset.s === 'previsto')); }
        j.querySelectorAll('#fe-sit button').forEach((b) => { b.disabled = futuro && b.dataset.s !== 'previsto'; });
        j.querySelector('#fe-dica').textContent = futuro ? 'Depois do dia você volta aqui e marca se aconteceu.' : '';
        j.querySelector('#fe-notas-rot').textContent = situacao === 'nao_aconteceu' ? 'Por que não aconteceu?' : situacao === 'aconteceu' ? 'Como foi?' : 'Anotações';
      };
      ajustar();
      data.addEventListener('change', ajustar);
      j.querySelector('#fe-sit').addEventListener('click', (ev) => { const b = ev.target.closest('[data-s]'); if (!b || b.disabled) return; situacao = b.dataset.s; j.alterou = true; j.querySelectorAll('#fe-sit button').forEach((x) => x.classList.toggle('ativo', x === b)); ajustar(); });
      j.querySelector('#fe').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const corpo = { discipulado_id: g.id, data: data.value, hora: j.querySelector('#fe-hora').value, tema: j.querySelector('#fe-tema').value, local: j.querySelector('#fe-local').value, situacao, anotacoes: j.querySelector('#fe-notas').value };
        await ocupado(ev.submitter, async () => {
          try { await api(novo ? 'POST' : 'PUT', novo ? '/discipulado/encontros' : `/discipulado/encontros/${e.id}`, corpo); aviso('Encontro salvo.'); fechar(); depois(); } catch (err) { avisoErro(err); }
        });
      });
      j.querySelector('#fe-apagar')?.addEventListener('click', async () => {
        if (!(await confirmar(`Excluir o encontro de ${fmtData(e.data)}? As anotações dele vão junto.`, { botao: 'Excluir', perigo: true }))) return;
        try { await api('DELETE', `/discipulado/encontros/${e.id}`); aviso('Encontro excluído.'); fechar(); depois(); } catch (err) { avisoErro(err); }
      });
    },
  });
}

// ---------- Calendário ----------
function pintarCalendario(corpo, recarregar) {
  const grupos = dados.grupos.filter((g) => g.cd_status === 1 || dados.encontros.some((e) => e.discipulado_id === g.id && e.data.startsWith(mesCal)));
  const gs = filtroGrupo ? grupos.filter((g) => String(g.id) === filtroGrupo) : grupos;
  const ids = new Set(gs.map((g) => g.id));
  const encs = dados.encontros.filter((e) => ids.has(e.discipulado_id) && e.data.startsWith(mesCal));
  // Prazo de cada grupo ativo sem encontro marcado: aparece tracejado no dia
  const prazos = gs.filter((g) => g.cd_status === 1).map((g) => ({ g, a: andamento(g, dados.hoje) })).filter(({ a }) => !a.proximo && a.prazo.startsWith(mesCal));
  const [ano, mes] = mesCal.split('-').map(Number);
  const primeiro = new Date(ano, mes - 1, 1), dias = new Date(ano, mes, 0).getDate();
  const celulas = [];
  for (let i = 0; i < primeiro.getDay(); i++) celulas.push('<div class="dcal-dia fora"></div>');
  for (let d = 1; d <= dias; d++) {
    const iso = `${mesCal}-${String(d).padStart(2, '0')}`;
    const doDia = encs.filter((e) => e.data === iso), prazoDia = prazos.filter((p) => p.a.prazo === iso);
    // Cabem 3 por dia; com mais (vários prazos no mesmo dia, por exemplo) aparece "+N" e a lista do dia abre numa janela
    const itens = [
      ...doDia.map((e) => { const g = dados.grupos.find((x) => x.id === e.discipulado_id); return `<button type="button" class="dcal-ev ${e.situacao}${e.situacao === 'previsto' && iso < dados.hoje ? ' pendente' : ''}" data-grupo="${g.id}" title="${esc(nomeGrupo(g))}: ${SITUACAO[e.situacao].nome}">${esc(nomeGrupo(g))}</button>`; }),
      ...prazoDia.map(({ g }) => `<button type="button" class="dcal-ev prazo" data-grupo="${g.id}" title="Prazo do próximo encontro">Prazo: ${esc(nomeGrupo(g))}</button>`),
    ];
    const cabe = itens.length > 3 ? 2 : 3;
    celulas.push(`<div class="dcal-dia ${iso === dados.hoje ? 'hoje' : ''}"><span class="dcal-n">${d}</span>
      ${itens.slice(0, cabe).join('')}${itens.length > cabe ? `<button type="button" class="dcal-mais" data-dia="${iso}">+${itens.length - cabe}</button>` : ''}</div>`);
  }
  // Os atrasados sem data aparecem no topo do mês atual (o prazo deles ficou num mês que já passou)
  const atrasados = gs.filter((g) => g.cd_status === 1).map((g) => ({ g, a: andamento(g, dados.hoje) })).filter(({ a }) => !a.proximo && a.prazo < dados.hoje);
  const listaMes = [...encs.map((e) => ({ data: e.data, e })), ...prazos.map((p) => ({ data: p.a.prazo, p }))].sort((x, y) => x.data.localeCompare(y.data));
  const feitos = encs.filter((e) => e.situacao === 'aconteceu').length;
  corpo.innerHTML = `<section class="painel">
    <div class="filtros">
      <div class="dcal-nav"><button type="button" class="btn icone" id="dcal-ant" aria-label="Mês anterior">‹</button><b>${MESES[mes - 1]} de ${ano}</b><button type="button" class="btn icone" id="dcal-prox" aria-label="Próximo mês">›</button></div>
      ${mesCal !== dados.hoje.slice(0, 7) ? '<button type="button" class="btn sm" id="dcal-hoje">Hoje</button>' : ''}
      ${grupos.length > 1 ? `<select class="input" id="dcal-grupo" aria-label="Grupo"><option value="">Todos os grupos</option>${grupos.map((g) => `<option value="${g.id}" ${String(g.id) === filtroGrupo ? 'selected' : ''}>${esc(nomeGrupo(g))}</option>`).join('')}</select>` : ''}
      <span class="muted small dcal-resumo">${feitos} encontro${feitos === 1 ? '' : 's'} aconteceu${feitos === 1 ? '' : 'ram'} em ${gs.length} grupo${gs.length === 1 ? '' : 's'}</span>
    </div>
    ${mesCal === dados.hoje.slice(0, 7) && atrasados.length ? `<div class="dcal-atrasados"><span>${atrasados.length === 1 ? 'Atrasado' : `${atrasados.length} atrasados`}, sem encontro marcado:</span>
      ${atrasados.map(({ g, a }) => `<button type="button" class="dcal-ev prazo atrasado" data-grupo="${g.id}">${esc(nomeGrupo(g))} · prazo ${diaMes(a.prazo)}</button>`).join('')}</div>` : ''}
    <div class="dcal"><div class="dcal-sem">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => `<span>${d}</span>`).join('')}</div><div class="dcal-grade">${celulas.join('')}</div></div>
    <div class="dcal-legenda small muted"><span><i class="aconteceu"></i>Aconteceu</span><span><i class="previsto"></i>Marcado</span><span><i class="nao_aconteceu"></i>Não aconteceu</span><span><i class="prazo"></i>Prazo sem encontro marcado</span></div>
  </section>
  <section class="painel mt"><div class="painel-topo"><h2>No mês</h2></div>
    <div class="painel-corpo">${listaMes.length ? `<ul class="disc-encontros">${listaMes.map(({ e, p }) => {
      if (p) return `<li class="clicavel" data-grupo="${p.g.id}"><div class="cresce"><span><b>${fmtData(p.a.prazo)}</b> · ${esc(nomeGrupo(p.g))}</span><small>Prazo para o próximo encontro, ainda sem data marcada</small></div><span class="tag warn">Prazo</span></li>`;
      const g = dados.grupos.find((x) => x.id === e.discipulado_id);
      return `<li class="clicavel" data-grupo="${g.id}"><div class="cresce"><span><b>${quando(e)}</b> · ${esc(nomeGrupo(g))}</span>${e.tema ? `<small>${esc(e.tema)}</small>` : ''}</div>
        <span class="tag ${e.situacao === 'previsto' && e.data < dados.hoje ? 'warn' : SITUACAO[e.situacao].tag}">${e.situacao === 'previsto' && e.data < dados.hoje ? 'Falta marcar' : SITUACAO[e.situacao].nome}</span></li>`;
    }).join('')}</ul>` : '<p class="muted">Nenhum encontro neste mês.</p>'}</div></section>`;
  const mudarMes = (n) => { const d = new Date(ano, mes - 1 + n, 1); mesCal = isoLocal(d).slice(0, 7); pintarCalendario(corpo, recarregar); };
  corpo.querySelector('#dcal-ant').addEventListener('click', () => mudarMes(-1));
  corpo.querySelector('#dcal-prox').addEventListener('click', () => mudarMes(1));
  corpo.querySelector('#dcal-hoje')?.addEventListener('click', () => { mesCal = dados.hoje.slice(0, 7); pintarCalendario(corpo, recarregar); });
  corpo.querySelector('#dcal-grupo')?.addEventListener('change', (e) => { filtroGrupo = e.target.value; pintarCalendario(corpo, recarregar); });
  corpo.onclick = (e) => {
    const dia = e.target.closest('[data-dia]');
    if (dia) {
      const iso = dia.dataset.dia, l = listaMes.filter((x) => x.data === iso);
      return janela({ titulo: `${diaSemana(iso)}, ${fmtData(iso)}`, avisarAoSair: false,
        corpo: `<ul class="disc-encontros">${l.map(({ e, p }) => { const g = p ? p.g : dados.grupos.find((x) => x.id === e.discipulado_id);
          return `<li class="clicavel" data-grupo="${g.id}"><div class="cresce"><b>${esc(nomeGrupo(g))}</b><small>${p ? 'Prazo para o próximo encontro' : `${SITUACAO[e.situacao].nome}${e.tema ? ` · ${esc(e.tema)}` : ''}`}</small></div>
            <span class="tag ${p ? 'warn' : SITUACAO[e.situacao].tag}">${p ? 'Prazo' : SITUACAO[e.situacao].nome}</span></li>`; }).join('')}</ul>`,
        aoAbrir: (j, fechar) => j.addEventListener('click', (ev) => { const b = ev.target.closest('[data-grupo]'); if (b) { fechar(); abrirGrupo(Number(b.dataset.grupo), recarregar); } }) });
    }
    const b = e.target.closest('[data-grupo]'); if (b) abrirGrupo(Number(b.dataset.grupo), recarregar);
  };
}

// ---------- Materiais ----------
// As categorias são do líder: ele cria as que quiser, com título e descrição (igual às funções das escalas).
function pintarMateriais(corpo, recarregar) {
  const { materiais, categorias, organiza } = dados;
  if (!categorias.length) {
    corpo.innerHTML = `<div class="painel vazio"><b>Nenhuma categoria ainda</b>${organiza
      ? 'As categorias organizam os materiais (ex.: Teologia, Treinamento, Roteiros dos encontros). Crie as suas e depois adicione os materiais.<br><button class="btn primary" id="mat-cats2">Criar categorias</button>'
      : 'Quando o líder do Discipulado organizar os materiais, eles aparecem aqui.'}</div>`;
    corpo.querySelector('#mat-cats2')?.addEventListener('click', () => editarCategorias(recarregar));
    return;
  }
  corpo.innerHTML = categorias.map((c, n) => {
    const l = materiais.filter((m) => m.categoria_id === c.id);
    return `<section class="painel ${n ? 'mt' : ''}"><div class="painel-topo"><h2>${esc(c.nome)}</h2>${c.descricao ? `<span class="sub">${esc(c.descricao)}</span>` : ''}</div>
      <div class="painel-corpo">${l.length ? `<ul class="disc-materiais">${l.map((m) => `<li class="${organiza ? 'clicavel' : ''}" data-mat="${m.id}">
          <div class="cresce"><b>${esc(m.titulo)}</b>${m.descricao ? `<small>${esc(m.descricao)}</small>` : ''}</div>
          ${m.url ? `<a class="btn sm" href="${esc(m.url)}" target="_blank" rel="noopener" data-nao-editar>${icon('externo')} Abrir</a>` : ''}</li>`).join('')}</ul>`
        : `<p class="muted small">Nada aqui ainda.${organiza ? ' Use "Adicionar material".' : ''}</p>`}</div></section>`;
  }).join('');
  corpo.onclick = (e) => {
    if (!organiza || e.target.closest('[data-nao-editar]')) return;
    const li = e.target.closest('[data-mat]'); if (li) editarMaterial(materiais.find((m) => m.id === Number(li.dataset.mat)), recarregar);
  };
}

// Categorias dos materiais: título à esquerda, descrição à direita; só grava ao salvar
function editarCategorias(depois) {
  let linhas = dados.categorias.map((c) => ({ id: c.id, nome: c.nome, descricao: c.descricao || '' }));
  const quantos = (id) => dados.materiais.filter((m) => m.categoria_id === id).length;
  janela({
    titulo: 'Categorias dos materiais',
    larga: true,
    corpo: `<form id="dc-form" style="display:grid;gap:12px">
      <p class="hint">Cada categoria vira um bloco na aba Materiais. Dê um título e, se quiser, uma descrição curta dizendo para que ela serve.</p>
      <div class="dc-cab"><span>Categoria</span><span>Descrição</span><span></span></div>
      <div id="dc-lista" class="dc-lista"></div>
      <button type="button" class="btn sm dc-add" id="dc-add">${icon('plus')} Adicionar categoria</button>
      <div class="janela-acoes rodape-acoes"><span></span>
        <div class="dir-acoes"><button type="button" class="btn" data-fechar>Cancelar</button><button class="btn primary">Salvar</button></div></div></form>`,
    aoAbrir: (j, fechar) => {
      const box = j.querySelector('#dc-lista');
      const ler = () => { linhas = [...box.querySelectorAll('.dc-linha')].map((l) => ({ id: l.dataset.id ? Number(l.dataset.id) : null, nome: l.querySelector('.dc-nome').value, descricao: l.querySelector('.dc-desc').value })); };
      const pintar = (focar) => {
        box.innerHTML = linhas.map((c) => { const n = c.id ? quantos(c.id) : 0;
          return `<div class="dc-linha" ${c.id ? `data-id="${c.id}"` : ''}>
            <input class="input dc-nome" value="${esc(c.nome)}" maxlength="80" placeholder="Ex.: Teologia" aria-label="Título da categoria">
            <input class="input dc-desc" value="${esc(c.descricao)}" maxlength="200" placeholder="Para que serve (opcional)" aria-label="Descrição da categoria">
            <button type="button" class="btn-icone dc-tirar" ${n ? 'disabled' : ''} title="${n ? `Tem ${n} ${n === 1 ? 'material' : 'materiais'}. Mude ${n === 1 ? 'ele' : 'eles'} de categoria antes de excluir.` : 'Excluir esta categoria'}" aria-label="Excluir esta categoria">${icon('lixeira')}</button></div>`;
        }).join('') || '<p class="muted small dc-vazio">Nenhuma categoria ainda.</p>';
        if (focar) box.querySelector('.dc-linha:last-child .dc-nome')?.focus();
      };
      pintar();
      j.querySelector('#dc-add').addEventListener('click', () => { ler(); linhas.push({ id: null, nome: '', descricao: '' }); j.alterou = true; pintar(true); });
      box.addEventListener('click', (e) => {
        const b = e.target.closest('.dc-tirar:not([disabled])'); if (!b) return;
        ler(); linhas.splice([...box.querySelectorAll('.dc-linha')].indexOf(b.closest('.dc-linha')), 1); j.alterou = true; pintar();
      });
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('dc-nome')) { e.preventDefault(); j.querySelector('#dc-add').click(); } });
      if (!linhas.length) j.querySelector('#dc-add').click();
      j.alterou = false;
      j.querySelector('#dc-form').addEventListener('submit', async (e) => {
        e.preventDefault(); ler();
        const categorias = linhas.filter((c) => c.nome.trim()).map((c) => ({ id: c.id, nome: c.nome.trim(), descricao: c.descricao.trim() }));
        const saem = dados.categorias.filter((c) => !categorias.some((x) => x.id === c.id));
        if (saem.length && !(await confirmar(`Excluir ${saem.map((c) => `"${c.nome}"`).join(', ')}? ${saem.length === 1 ? 'A categoria some' : 'As categorias somem'} da aba Materiais.`, { botao: 'Excluir e salvar', perigo: true }))) return;
        await ocupado(e.submitter, async () => {
          try { await api('PUT', '/discipulado/categorias', { categorias }); aviso('Categorias salvas.'); fechar(); depois(); } catch (err) { avisoErro(err); }
        });
      });
    },
  });
}

function editarMaterial(m, depois) {
  const novo = !m;
  const cats = dados.categorias;
  janela({
    titulo: novo ? 'Adicionar material' : 'Editar material',
    corpo: `<form id="fm" style="display:grid;gap:14px">
      <div class="field"><label for="fm-tit">Título *</label><input class="input" id="fm-tit" required maxlength="200" value="${esc(m?.titulo || '')}" placeholder="Ex.: Estudo sobre oração"></div>
      <div class="field"><label for="fm-cat">Categoria *</label><select class="input" id="fm-cat">${cats.map((c) => `<option value="${c.id}" ${m?.categoria_id === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
      <div class="field"><label for="fm-url">Link</label><input class="input" id="fm-url" maxlength="500" value="${esc(m?.url || '')}" placeholder="Google Drive, YouTube, site... (https://)"></div>
      <div class="field"><label for="fm-desc">Descrição</label><textarea class="input" id="fm-desc" maxlength="500" placeholder="Do que se trata e quando usar">${esc(m?.descricao || '')}</textarea></div>
      <div class="janela-acoes rodape-acoes">
        ${!novo ? `<button type="button" class="link-btn danger com-icone" id="fm-apagar">${icon('lixeira')}Excluir material</button>` : '<span></span>'}
        <div class="dir-acoes"><button type="button" class="btn" data-fechar>Cancelar</button><button class="btn primary">${novo ? 'Adicionar' : 'Salvar'}</button></div></div></form>`,
    aoAbrir: (j, fechar) => {
      j.querySelector('#fm-tit').focus();
      j.querySelector('#fm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const corpo = { titulo: j.querySelector('#fm-tit').value, categoria_id: Number(j.querySelector('#fm-cat').value), url: j.querySelector('#fm-url').value, descricao: j.querySelector('#fm-desc').value };
        await ocupado(e.submitter, async () => {
          try { await api(novo ? 'POST' : 'PUT', novo ? '/discipulado/materiais' : `/discipulado/materiais/${m.id}`, corpo); aviso(novo ? 'Material adicionado.' : 'Material salvo.'); fechar(); depois(); } catch (err) { avisoErro(err); }
        });
      });
      j.querySelector('#fm-apagar')?.addEventListener('click', async () => {
        if (!(await confirmar(`Excluir o material "${m.titulo}"? Ele sai da lista para todos os discipuladores.`, { botao: 'Excluir', perigo: true }))) return;
        try { await api('DELETE', `/discipulado/materiais/${m.id}`); aviso('Material excluído.'); fechar(); depois(); } catch (err) { avisoErro(err); }
      });
    },
  });
}
