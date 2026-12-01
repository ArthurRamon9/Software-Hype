// Início — cada bloco só aparece para quem tem permissão
// © Arthur Ramon da Silva — Todos os direitos reservados.
import { api, urlFoto, sessao, pode } from '../api.js';
import { esc, foto, fmtData, fmtDiaMes, parseISO, isoLocal, pct, SITUACOES, ehMembro, idade, saudacao, estaNoHype } from '../ui.js';
import { barras, tabelaDados, COR } from '../charts.js';
import { pintarNovidade } from '../app.js';

const DIA = 86400000;

// Próxima sexta (hoje, se hoje for sexta)
function proximaSexta() {
  const h = new Date(); const d = new Date(h.getFullYear(), h.getMonth(), h.getDate());
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  return d;
}

export async function render(conteudo) {
  const hoje = new Date(), mes = hoje.getMonth();
  const primeiroNome = esc(sessao.usuario.nome.split(' ')[0]);
  const ola = `<div class="ola"><h1>${saudacao()}, ${primeiroNome}</h1>
    <p>${hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())}</p></div>`;

  if (!sessao.usuario.permissoes.length) return inicioBasico(conteudo, ola);

  const [{ pessoas: cadastro, encontros: recentes, casosAbertos, alertas, esperaPastoral, integracao, meusCasos = [] }, blocoMinhaSexta] = await Promise.all([
    api('GET', '/painel'),
    // quem não vê os números do Hype (ex.: só Financeiro) sempre tem estes quadros; os outros, quando houver escala ou reunião
    minhaSexta(!pode('relatorios.ver') && !pode('pessoas.ver'))]);
  // Só conta quem está "no Hype": veio nos últimos 3 meses (quem sumiu continua no cadastro, fora destes números)
  const pessoas = cadastro ? cadastro.filter(estaNoHype) : null;
  const afastados = cadastro ? cadastro.length - pessoas.length : 0;
  const enc = (recentes || []).slice().reverse().map((e) => ({ ...e, outros: e.total - e.membros }));
  const ult = enc[enc.length - 1], ant = enc[enc.length - 2];
  const ult4 = enc.slice(-4);
  const media4 = ult4.length ? Math.round(ult4.reduce((s, e) => s + e.total, 0) / ult4.length) : null;
  const nomeMes = hoje.toLocaleDateString('pt-BR', { month: 'long' });
  const link = (id, html, classe = '') => (pode('pessoas.ver') ? `<a class="${classe}" href="#/pessoas/${id}">${html}</a>` : `<div class="${classe}">${html}</div>`);

  // ---- Destaque: próxima sexta / hoje tem Hype
  const sexta = proximaSexta();
  const ehHoje = isoLocal(sexta) === isoLocal(hoje);
  const faltam = Math.round((sexta - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / DIA);
  const chamadaHoje = ehHoje && ult && ult.data === isoLocal(hoje) ? ult : null;
  let destaque = `<section class="destaque"><div>`;
  if (ehHoje) {
    destaque += `<div class="quando">Hoje</div><h2>Hoje tem Hype!</h2>
      <p>${chamadaHoje ? `Chamada salva: <b>${chamadaHoje.total}</b> presentes${chamadaHoje.visitantes ? `, sendo ${chamadaHoje.visitantes} visitante${chamadaHoje.visitantes > 1 ? 's' : ''}` : ''}.` : 'A chamada de hoje ainda não foi feita.'}</p>`;
  } else {
    destaque += `<div class="quando">Próximo encontro</div>
      <h2>${sexta.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())}</h2>
      <p style="font-size:16px;color:#fff">${faltam === 1 ? 'É amanhã!' : `Faltam ${faltam} dias.`}</p>`;
  }
  if (ult && !ehHoje && ult.tema) destaque += `<p>Tema da última sexta: <b style="color:#fff">${esc(ult.tema)}</b></p>`;
  if (ult && !ehHoje && ult.visitantes) {
    destaque += `<p>Na última sexta, ${ult.visitantes} visitante${ult.visitantes > 1 ? 's vieram' : ' veio'}. Que tal mandar uma mensagem para ${ult.visitantes > 1 ? 'eles' : 'ele'}?${pode('integracao.ver') ? ' <a href="#/integracao" style="color:#fff;text-decoration:underline">Abrir a Integração</a>' : ''}</p>`;
  }
  destaque += '</div>';
  if (ehHoje && pode('presenca.marcar')) destaque += `<a class="btn primary" href="#/presenca">${chamadaHoje ? 'Ver chamada' : 'Fazer a chamada'}</a>`;
  destaque += '</section>';

  // ---- Números
  const numeros = [];
  if (pessoas) {
    // Frequente = veio em pelo menos 2 das últimas 8 sextas. Quem veio uma vez só não entra na conta.
    const frequentes = pessoas.filter((p) => (p.vezes_ult8 || 0) >= 2);
    const mem = frequentes.filter((p) => ehMembro(p.tipo)).length;
    numeros.push(['Frequentes', frequentes.length, `${mem} membros · ${frequentes.length - mem} visitantes<br>vieram 2+ das últimas 8 sextas`]);
  }
  if (recentes) {
    let comp = 'Presentes';
    if (ult && ant) { const d = ult.total - ant.total; comp = d === 0 ? 'Igual à semana anterior' : `<span class="${d > 0 ? 'sobe' : 'desce'}">${d > 0 ? '+' : ''}${d}</span> sobre a anterior`; }
    numeros.push([`Última sexta${ult ? ` · ${fmtDiaMes(ult.data)}` : ''}`, ult ? ult.total : '—', ult ? `${comp}${media4 !== null ? ` · média ${media4}` : ''}` : 'Nenhuma chamada ainda']);
  }
  if (integracao !== null && integracao !== undefined) numeros.push(['Integração', integracao, integracao ? '<span class="desce">Visitantes esperando contato</span>' : 'Todos os visitantes contatados']);
  // Pastoral: o número grande é quem precisa de alguém (igual à Integração); embaixo, quantos já estão sendo acompanhados
  if (casosAbertos !== null && casosAbertos !== undefined) {
    const sem = esperaPastoral ?? alertas?.length ?? 0, emAcomp = `${casosAbertos} em acompanhamento`;
    numeros.push(['Pastoral', sem, sem ? `<span class="desce">Sem acompanhamento</span> · ${emAcomp}` : `Ninguém esperando · ${emAcomp}`]);
  }

  // ---- Gráfico e faltando
  const blocoGrafico = recentes ? `<section class="painel">
      <div class="painel-topo"><h2>Presentes por sexta</h2><span class="sub">Últimos ${enc.length || 12} encontros</span></div>
      <div class="painel-corpo">
        ${enc.length ? `<div class="grafico"><canvas id="g-presenca" role="img" aria-label="Presentes por encontro"></canvas></div>
          ${tabelaDados(enc.map((e) => fmtData(e.data)), [{ rotulo: 'Membros', dados: enc.map((e) => e.membros) }, { rotulo: 'Visitantes', dados: enc.map((e) => e.outros) }, { rotulo: 'Total', dados: enc.map((e) => e.total) }])}`
        : `<div class="vazio"><b>Nenhuma chamada ainda</b>O gráfico aparece depois da primeira chamada salva.${pode('presenca.marcar') ? '<br><a class="btn" href="#/presenca">Fazer a primeira chamada</a>' : ''}</div>`}
      </div></section>` : '';

  const blocoFaltando = alertas ? `<section class="painel">
      <div class="painel-topo"><h2>Sentindo falta</h2></div>
      <div class="painel-corpo">
        ${alertas.length ? `<div class="lista">${[...alertas].sort((x, y) => x.faltas - y.faltas || x.pessoa.nome.localeCompare(y.pessoa.nome)).slice(0, 6).map((a) => link(a.pessoa.id, `${foto(a.pessoa.nome, urlFoto(a.pessoa.id, a.pessoa.foto_v))}
            <div class="cresce">${esc(a.pessoa.nome)}<span>${a.faltas} Hypes sem vir${a.ultimaPresenca ? ` · veio em ${fmtData(a.ultimaPresenca)}` : ''}</span></div>`)).join('')}</div>
          <p class="small" style="margin-top:10px"><a href="#/pastoral">${alertas.length > 6 ? `Ver todos os ${alertas.length} na Pastoral` : 'Abrir Pastoral'}</a></p>`
        : '<div class="vazio" style="padding:20px 0"><b>Todo mundo por perto</b>Ninguém com faltas seguidas sem acompanhamento.</div>'}
      </div></section>` : '';

  // ---- Pessoas: aniversários, chegaram há pouco, composição
  let blocosPessoas = '';
  if (pessoas) {
    const aniversariantes = pessoas.filter((p) => p.data_nascimento && parseISO(p.data_nascimento).getMonth() === mes)
      .sort((a, b) => parseISO(a.data_nascimento).getDate() - parseISO(b.data_nascimento).getDate());
    const limite = isoLocal(new Date(Date.now() - 30 * DIA));
    const chegada = (p) => p.primeira_presenca || p.data_cadastro;
    const novos = pessoas.filter((p) => ['novo_visitante', 'visitante_regular'].includes(p.tipo) && chegada(p) >= limite).sort((a, b) => chegada(b).localeCompare(chegada(a)));
    const idades = pessoas.map((p) => idade(p.data_nascimento)).filter((x) => x !== null);

    blocosPessoas = `<div class="colunas c2 mt">
      <section class="painel">
        <div class="painel-topo"><h2>Aniversários de ${nomeMes}</h2><span class="sub">${aniversariantes.length || 'Nenhum'}</span></div>
        <div class="painel-corpo">
          ${aniversariantes.length ? `<div class="rostos">${aniversariantes.map((p) => {
            const d = parseISO(p.data_nascimento); const eHoje = d.getDate() === hoje.getDate();
            return link(p.id, `${foto(p.nome, urlFoto(p.id, p.foto_v), 'm')}<b>${esc(p.nome.split(' ')[0])}</b><span>${eHoje ? 'Hoje!' : `Dia ${d.getDate()}`}</span>`, `rosto${eHoje ? ' hoje' : ''}`);
          }).join('')}</div>` : '<p class="muted">Ninguém faz aniversário este mês.</p>'}
        </div>
      </section>
      <section class="painel">
        <div class="painel-topo"><h2>Chegaram há pouco</h2><span class="sub">Visitantes dos últimos 30 dias</span></div>
        <div class="painel-corpo">
          ${novos.length ? `<div class="rostos">${novos.slice(0, 12).map((p) => link(p.id, `${foto(p.nome, urlFoto(p.id, p.foto_v), 'm')}<b>${esc(p.nome.split(' ')[0])}</b><span>${fmtDiaMes(chegada(p))}</span>`, 'rosto')).join('')}</div>
            ${novos.length > 12 ? `<p class="small muted" style="margin-top:10px">e mais ${novos.length - 12}</p>` : ''}`
          : '<p class="muted">Nenhum visitante novo nos últimos 30 dias.</p>'}
        </div>
      </section>
    </div>
    <section class="painel mt">
      <div class="painel-topo"><h2>A jornada do Hype</h2><span class="sub">${pessoas.length} pessoas vieram nos últimos 3 meses${idades.length ? ` · idade média ${Math.round(idades.reduce((a, b) => a + b, 0) / idades.length)} anos` : ''}</span></div>
      <div class="painel-corpo"><div class="barras-tipo">
        ${SITUACOES.map((s) => { const n = pessoas.filter((p) => p.tipo === s.id).length; return `<${pode('pessoas.ver') ? 'a href="#/pessoas"' : 'div'} class="linha" data-situacao="${s.id}"><span>${s.nome}</span>
          <div class="trilho"><i style="width:${pct(n, pessoas.length)}%;background:${s.cor}"></i></div><span class="dir num"><b>${n}</b> <span class="muted">${pct(n, pessoas.length)}%</span></span></${pode('pessoas.ver') ? 'a' : 'div'}>`; }).join('')}
      </div>
      ${afastados ? `<p class="hint" style="margin-top:12px">Fora da conta: ${afastados} pessoas do cadastro que não vêm há mais de 3 meses (afastadas). Elas continuam em Pessoas, no filtro "Afastados".</p>` : ''}
      </div>
    </section>`;
  }

  // Seus acompanhamentos: os casos da Pastoral/Integração que estão com você
  const AREA_NOME = { pastoral: 'Pastoral', integracao: 'Integração' };
  const blocoMeus = meusCasos.length ? `<section class="painel mt">
      <div class="painel-topo"><h2>Seus acompanhamentos <span class="contador">${meusCasos.length}</span></h2><span class="sub">Quem está com você para cuidar</span></div>
      <div class="painel-corpo"><div class="lista">${meusCasos.slice(0, 8).map((c) => `<a href="#/${c.area}?caso=${c.id}">${foto(c.pessoa_nome, urlFoto(c.pessoa_id, c.foto_v))}
          <div class="cresce">${esc(c.pessoa_nome)}<span>${AREA_NOME[c.area]} · ${c.contatos ? `${c.contatos} contato${c.contatos === 1 ? '' : 's'}` : 'Ainda sem contato'}${c.motivo ? ` · ${esc(c.motivo)}` : ''}</span></div>
          <span class="tag">${c.status === 'aberto' ? 'Aberto' : 'Em andamento'}</span></a>`).join('')}</div>
        ${meusCasos.length > 8 ? `<p class="small" style="margin-top:10px"><a href="#/${meusCasos[0].area}">Ver todos os ${meusCasos.length}</a></p>` : ''}
      </div></section>` : '';
  const meio = [blocoGrafico, blocoFaltando].filter(Boolean);
  conteudo.innerHTML = `${ola}<div id="novidade-slot"></div>${destaque}
    ${numeros.length ? `<div class="numeros n${Math.min(numeros.length, 4)}">${numeros.map(([r, v, d]) => `<div><div class="rot">${r}</div><div class="val">${v}</div><div class="det">${d}</div></div>`).join('')}</div>` : ''}
    ${blocoMinhaSexta}
    ${blocoMeus}
    ${meio.length ? `<div class="colunas ${meio.length === 2 ? 'c21' : ''} mt">${meio.join('')}</div>` : ''}
    ${blocosPessoas}`;
  pintarNovidade();

  conteudo.querySelectorAll('[data-situacao]').forEach((l) => l.addEventListener('click', () => sessionStorage.setItem('hype_filtro_tipo', l.dataset.situacao)));

  let grafico = null;
  if (enc.length && document.getElementById('g-presenca')) {
    grafico = barras(document.getElementById('g-presenca'), {
      rotulos: enc.map((e) => fmtDiaMes(e.data)),
      empilhado: true,
      series: [
        { rotulo: 'Membros', dados: enc.map((e) => e.membros), cor: COR.s1 },
        { rotulo: 'Visitantes', dados: enc.map((e) => e.outros), cor: COR.s2 },
      ],
    });
  }
  return () => grafico?.destroy();
}

// Início de quem não está em nenhum grupo (vê Escalas, Agenda, Documentos, Ministérios e Sugestões):
// a próxima sexta, as escalas em que a pessoa está e as próximas reuniões dela.
async function inicioBasico(conteudo, ola) {
  const hoje = new Date(), sexta = proximaSexta();
  const ehHoje = isoLocal(sexta) === isoLocal(hoje);
  const faltam = Math.round((sexta - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / DIA);
  const destaque = `<section class="destaque"><div>${ehHoje
    ? '<div class="quando">Hoje</div><h2>Hoje tem Hype!</h2>'
    : `<div class="quando">Próximo encontro</div><h2>${sexta.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())}</h2>
      <p style="font-size:16px;color:#fff">${faltam === 1 ? 'É amanhã!' : `Faltam ${faltam} dias.`}</p>`}</div></section>`;
  // Quem só tem estas telas vê poucos quadros: o dos ministérios dela fecha a linha e dá o que fazer em seguida
  const mins = sessao.usuario.ministerios || [];
  const cartaoMinisterios = `<section class="painel"><div class="painel-topo"><h2>${mins.length === 1 ? 'Seu ministério' : 'Seus ministérios'}</h2>
      <a class="link-btn small" href="#/ministerios">Ver ministérios</a></div>
    ${mins.length ? `<ul class="lista-simples">${mins.map((m) => `<li><a href="#/documentos"><span class="ponto" style="background:var(--accent)"></span><b>${esc(m.nome)}</b><span>${m.lider ? 'Você lidera' : 'Arquivos e documentos'}</span></a></li>`).join('')}</ul>`
      : '<p class="muted" style="margin:0;padding:4px 18px 16px">Você ainda não está em nenhum ministério. Veja os ministérios do Hype e fale com o líder do que você quer servir.</p>'}</section>`;
  conteudo.innerHTML = `${ola}<div id="novidade-slot"></div>${destaque}${await minhaSexta(true, cartaoMinisterios)}
    <p class="hint" style="margin-top:16px">Tem uma ideia para o site? Mande em <a href="#/sugestoes">Sugestões</a>. Os arquivos dos ministérios ficam em <a href="#/documentos">Documentos</a>.</p>`;
  pintarNovidade();
}

// "Suas escalas" e "Próximos encontros" da própria pessoa (todo mundo tem). sempre = mostra mesmo vazio.
// extras = quadros a mais na mesma linha (o Início de quem tem poucas telas não fica com buraco).
async function minhaSexta(sempre, extras = '') {
  const [minhas, agenda] = await Promise.all([api('GET', '/escalas/minhas').catch(() => ({ vinculado: false, itens: [] })),
    api('GET', '/agenda?periodo=proximas').catch(() => ({ reunioes: [] }))]);
  const eu = sessao.usuario.pessoa_id;
  // só as reuniões em que a pessoa está (líder vê as de todos na Agenda, mas aqui é "as suas")
  const reunioes = (agenda.reunioes || []).filter((r) => !r.cancelada && (r.eu_participo || r.pode_editar || !eu)).slice(0, 3);
  if (!sempre && !minhas.itens.length && !reunioes.length) return '';
  // encontro do discipulado entra aqui junto com as reuniões (quem mexe nele é a tela Discipulado)
  const soDiscipulado = reunioes.length && reunioes.every((r) => r.discipulado);
  const diaSemana = (iso) => parseISO(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace(/^./, (c) => c.toUpperCase());
  const escalas = minhas.itens.length
    ? `<ul class="lista-simples">${minhas.itens.slice(0, 4).map((i) => `<li><a href="#/escalas"><span class="ponto" style="background:${esc(i.cor)}"></span><b>${diaSemana(i.data)}</b><span>${esc(i.ministerio)}${i.funcao ? ` · ${esc(i.funcao)}` : ''}</span></a></li>`).join('')}</ul>`
    : `<p class="muted" style="margin:0;padding:4px 18px 16px">${minhas.vinculado ? 'Você não está em nenhuma escala por enquanto.' : 'Sua conta ainda não está ligada ao seu cadastro. Peça a um administrador para ligar: aí suas escalas aparecem aqui.'}</p>`;
  const agendaHtml = reunioes.length
    ? `<ul class="lista-simples">${reunioes.map((r) => `<li><a href="#/agenda"><span class="ponto" style="background:${esc(r.cor)}"></span><b>${diaSemana(r.inicio.slice(0, 10))} · ${r.inicio.slice(11, 16).replace(':', 'h')}</b><span>${esc(r.titulo)}${soDiscipulado ? '' : ` · ${esc(r.ministerio)}`}</span></a></li>`).join('')}</ul>`
    : '<p class="muted" style="margin:0;padding:4px 18px 16px">Nada marcado para você por enquanto.</p>';
  const cartoes = `<section class="painel"><div class="painel-topo"><h2>Suas escalas</h2><a class="link-btn small" href="#/escalas">Ver escalas</a></div>${escalas}</section>
      <section class="painel"><div class="painel-topo"><h2>${soDiscipulado ? 'Seu discipulado' : 'Próximos encontros'}</h2><a class="link-btn small" href="#/agenda">Ver agenda</a></div>${agendaHtml}</section>
      ${extras}`;
  return `<div class="grade-cartoes${extras ? ' c3' : ''}">${cartoes}</div>`;
}
