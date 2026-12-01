// Cópia de segurança do banco: gera um script .sql que recria todos os dados (para rodar no SSMS ou sqlcmd)
// © Arthur Ramon da Silva — Todos os direitos reservados.
//
// Uso: SQL_CONNECTION_STRING="..." node scripts/backup.js <pasta-de-saída>
// Gera <pasta>/hype-dados.sql e <pasta>/resumo.txt. Não mostra nenhum dado na tela (o log do GitHub é público).
//
// Para voltar a cópia: crie o banco, rode sql/01_estrutura.sql e depois o hype-dados.sql (ver BACKUP.md).
const fs = require('fs');
const path = require('path');
const sql = require('mssql');

const saida = process.argv[2] || 'backup';
const POR_INSERT = 50;   // linhas por INSERT (fotos são grandes: pouco por vez)

const DATAS = new Set(['date', 'datetime', 'datetime2', 'smalldatetime', 'time']);
const TEXTO_EXATO = new Set(['decimal', 'numeric', 'money', 'smallmoney', 'float', 'real', 'datetimeoffset', 'uniqueidentifier', 'xml', 'sql_variant']);
const BINARIOS = new Set(['varbinary', 'binary', 'image']);
const NUMEROS = new Set(['int', 'bigint', 'smallint', 'tinyint', 'bit']);

const nomeSql = (n) => `[${String(n).replace(/]/g, ']]')}]`;
const textoSql = (s) => `N'${String(s).replace(/'/g, "''")}'`;

function valorSql(v, tipo) {
  if (v === null || v === undefined) return 'NULL';
  if (BINARIOS.has(tipo)) return Buffer.isBuffer(v) ? (v.length ? '0x' + v.toString('hex') : '0x') : 'NULL';
  if (NUMEROS.has(tipo)) return typeof v === 'boolean' ? (v ? '1' : '0') : String(Number(v));
  return textoSql(v);   // texto, e também datas/decimais que já vêm como texto exato (CONVERT na consulta)
}

async function main() {
  const cs = process.env.SQL_CONNECTION_STRING;
  if (!cs) { console.error('Falta SQL_CONNECTION_STRING.'); process.exit(1); }
  const pool = new sql.ConnectionPool(cs);
  pool.config.options = { ...(pool.config.options || {}), encrypt: true, useUTC: true };
  pool.config.requestTimeout = 300000;
  pool.config.connectionTimeout = 30000;
  await pool.connect();

  const tabelas = (await pool.request().query(`
    SELECT t.object_id, s.name AS esquema, t.name AS tabela,
           CAST(OBJECTPROPERTY(t.object_id, 'TableHasIdentity') AS INT) AS tem_identity
      FROM sys.tables t JOIN sys.schemas s ON s.schema_id = t.schema_id
     WHERE t.is_ms_shipped = 0 ORDER BY s.name, t.name`)).recordset;
  const colunas = (await pool.request().query(`
    SELECT c.object_id, c.name, ty.name AS tipo, c.column_id
      FROM sys.columns c JOIN sys.types ty ON ty.user_type_id = c.user_type_id
     WHERE c.is_computed = 0 AND ty.name NOT IN ('timestamp', 'rowversion')
       AND c.object_id IN (SELECT object_id FROM sys.tables WHERE is_ms_shipped = 0)
     ORDER BY c.object_id, c.column_id`)).recordset;

  fs.mkdirSync(saida, { recursive: true });
  const arq = fs.createWriteStream(path.join(saida, 'hype-dados.sql'), { encoding: 'utf8' });
  const escrever = (s) => new Promise((ok) => { if (arq.write(s)) ok(); else arq.once('drain', ok); });
  const quando = new Date().toISOString();
  const nomes = tabelas.map((t) => `${nomeSql(t.esquema)}.${nomeSql(t.tabela)}`);

  await escrever(`/* Gestão do Hype — cópia dos dados (${quando} UTC)
   © Arthur Ramon da Silva — Todos os direitos reservados. Contém dados pessoais: guarde com cuidado.
   Como voltar: num banco com a estrutura criada (sql/01_estrutura.sql), rode este arquivo inteiro.
   ATENÇÃO: ele APAGA os dados que estiverem no banco e coloca os desta cópia no lugar. */
SET NOCOUNT ON;
SET XACT_ABORT ON;
GO
${nomes.map((n) => `ALTER TABLE ${n} NOCHECK CONSTRAINT ALL;\nDISABLE TRIGGER ALL ON ${n};`).join('\n')}
GO
${nomes.map((n) => `DELETE FROM ${n};`).join('\n')}
GO
`);

  const resumo = [];
  for (const t of tabelas) {
    const cols = colunas.filter((c) => c.object_id === t.object_id);
    if (!cols.length) continue;
    const nome = `${nomeSql(t.esquema)}.${nomeSql(t.tabela)}`;
    const lista = cols.map((c) => nomeSql(c.name)).join(', ');
    const select = cols.map((c) => {
      const n = nomeSql(c.name);
      if (DATAS.has(c.tipo)) return `CONVERT(VARCHAR(40), ${n}, 126) AS ${n}`;
      if (TEXTO_EXATO.has(c.tipo)) return `CONVERT(NVARCHAR(MAX), ${n}${c.tipo === 'float' || c.tipo === 'real' ? ', 3' : ''}) AS ${n}`;
      return n;
    }).join(', ');

    await escrever(`-- ${t.esquema}.${t.tabela}\n${t.tem_identity ? `SET IDENTITY_INSERT ${nome} ON;\n` : ''}`);
    let linhas = 0, lote = [];
    const soltar = async () => {
      if (!lote.length) return;
      await escrever(`INSERT INTO ${nome} (${lista}) VALUES\n${lote.join(',\n')};\n`);
      lote = [];
    };
    // Lê em fluxo: uma tabela com muitas fotos não precisa caber inteira na memória
    await new Promise((resolve, reject) => {
      const req = new sql.Request(pool);
      req.stream = true;
      req.query(`SELECT ${select} FROM ${nome}`);
      req.on('row', (r) => {
        lote.push(`(${cols.map((c) => valorSql(r[c.name], c.tipo)).join(', ')})`);
        linhas++;
        if (lote.length >= POR_INSERT) { req.pause(); soltar().then(() => req.resume(), reject); }
      });
      req.on('error', reject);
      req.on('done', () => soltar().then(resolve, reject));
    });
    await escrever(`${t.tem_identity ? `SET IDENTITY_INSERT ${nome} OFF;\n` : ''}GO\n`);
    resumo.push(`${t.esquema}.${t.tabela}: ${linhas}`);
  }

  await escrever(`${nomes.map((n) => `ENABLE TRIGGER ALL ON ${n};\nALTER TABLE ${n} WITH CHECK CHECK CONSTRAINT ALL;`).join('\n')}
GO
PRINT 'Cópia de ${quando} restaurada.';
`);
  await new Promise((ok) => arq.end(ok));
  fs.writeFileSync(path.join(saida, 'resumo.txt'), `Cópia de ${quando} UTC\nLinhas por tabela:\n${resumo.join('\n')}\n`);
  await pool.close();
  // Só quantas tabelas: nada de nomes de pessoas nem contagens no log público
  console.log(`Cópia gerada: ${resumo.length} tabelas.`);
}

main().catch((e) => { console.error('Falha na cópia:', e.code || '', e.number || '', String(e.message || e).slice(0, 300)); process.exit(1); });
