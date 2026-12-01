/* =====================================================================
   GESTÃO DO HYPE — Estrutura do banco (SQL Server)
   © Arthur Ramon da Silva — Todos os direitos reservados.

   Pode rodar mais de uma vez: só cria o que ainda não existe.
   Convenção: cd_status 1 = ativo, 0 = inativo
   ===================================================================== */
SET NOCOUNT ON;

/* ---------- Usuários do sistema (quem serve e faz login) ---------- */
IF OBJECT_ID('dbo.usuarios') IS NULL
CREATE TABLE dbo.usuarios (
    id                 INT IDENTITY(1,1) CONSTRAINT pk_usuarios PRIMARY KEY,
    nome               NVARCHAR(120) NOT NULL,
    email              NVARCHAR(200) NOT NULL CONSTRAINT uq_usuarios_email UNIQUE,
    senha_hash         VARCHAR(100)  NOT NULL,   -- bcrypt: impossível recuperar a senha original
    cd_status          TINYINT       NOT NULL CONSTRAINT df_usuarios_status DEFAULT 0
                       CONSTRAINT ck_usuarios_status CHECK (cd_status IN (0,1)),  -- 0 = aguardando/bloqueado
    versao_sessao      INT           NOT NULL CONSTRAINT df_usuarios_versao DEFAULT 1, -- muda = derruba todas as sessões
    dt_criacao         DATETIME2(0)  NOT NULL CONSTRAINT df_usuarios_criacao DEFAULT SYSUTCDATETIME(),
    dt_ultimo_login    DATETIME2(0)  NULL,
    dt_troca_senha     DATETIME2(0)  NULL
);

/* Pedidos de "esqueci a senha" (guarda só o hash do token) */
IF OBJECT_ID('dbo.usuarios_reset_senha') IS NULL
CREATE TABLE dbo.usuarios_reset_senha (
    id          INT IDENTITY(1,1) CONSTRAINT pk_usuarios_reset PRIMARY KEY,
    usuario_id  INT NOT NULL CONSTRAINT fk_reset_usuario REFERENCES dbo.usuarios(id) ON DELETE CASCADE,
    token_hash  CHAR(64) NOT NULL,
    dt_expira   DATETIME2(0) NOT NULL,
    dt_uso      DATETIME2(0) NULL,
    dt_criacao  DATETIME2(0) NOT NULL CONSTRAINT df_reset_criacao DEFAULT SYSUTCDATETIME()
);

/* ---------- Ministérios ---------- */
IF OBJECT_ID('dbo.ministerios') IS NULL
CREATE TABLE dbo.ministerios (
    id          INT IDENTITY(1,1) CONSTRAINT pk_ministerios PRIMARY KEY,
    nome        NVARCHAR(80)  NOT NULL CONSTRAINT uq_ministerios_nome UNIQUE,
    descricao   NVARCHAR(300) NULL,
    cor         VARCHAR(7)    NOT NULL CONSTRAINT df_ministerios_cor DEFAULT '#1d5c4f',
    cd_status   TINYINT       NOT NULL CONSTRAINT df_ministerios_status DEFAULT 1
                CONSTRAINT ck_ministerios_status CHECK (cd_status IN (0,1)),
    dt_criacao  DATETIME2(0)  NOT NULL CONSTRAINT df_ministerios_criacao DEFAULT SYSUTCDATETIME()
);

/* ---------- Pessoas (jovens do Hype) ---------- */
IF OBJECT_ID('dbo.pessoas') IS NULL
CREATE TABLE dbo.pessoas (
    id               INT IDENTITY(1,1) CONSTRAINT pk_pessoas PRIMARY KEY,
    nome             NVARCHAR(150) NOT NULL,
    data_nascimento  DATE          NULL,
    sexo             CHAR(1)       NULL CONSTRAINT ck_pessoas_sexo CHECK (sexo IN ('M','F')),
    telefone         VARCHAR(30)   NULL,
    email            NVARCHAR(200) NULL,
    instagram        NVARCHAR(60)  NULL,
    endereco         NVARCHAR(250) NULL,
    tipo             VARCHAR(20)   NOT NULL CONSTRAINT df_pessoas_tipo DEFAULT 'novo_visitante',
    batizado         BIT           NULL,    -- NULL = não informado
    como_conheceu    NVARCHAR(150) NULL,
    observacoes      NVARCHAR(MAX) NULL,
    data_cadastro    DATE          NOT NULL CONSTRAINT df_pessoas_cadastro DEFAULT CAST(GETDATE() AS DATE),
    cd_status        TINYINT       NOT NULL CONSTRAINT df_pessoas_status DEFAULT 1
                     CONSTRAINT ck_pessoas_status CHECK (cd_status IN (0,1)),
    criado_por       INT           NULL,   -- id do usuário (sem FK de propósito: histórico)
    dt_criacao       DATETIME2(0)  NOT NULL CONSTRAINT df_pessoas_criacao DEFAULT SYSUTCDATETIME(),
    dt_atualizacao   DATETIME2(0)  NOT NULL CONSTRAINT df_pessoas_atualizacao DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_pessoas_nome')
    CREATE INDEX ix_pessoas_nome ON dbo.pessoas (nome);

/* Foto fica numa tabela separada para o SELECT * em pessoas continuar leve */
IF OBJECT_ID('dbo.pessoas_foto') IS NULL
CREATE TABLE dbo.pessoas_foto (
    pessoa_id      INT NOT NULL CONSTRAINT pk_pessoas_foto PRIMARY KEY
                   CONSTRAINT fk_foto_pessoa REFERENCES dbo.pessoas(id) ON DELETE CASCADE,
    foto           VARBINARY(MAX) NOT NULL,
    content_type   VARCHAR(30)    NOT NULL CONSTRAINT df_foto_tipo DEFAULT 'image/jpeg',
    dt_atualizacao DATETIME2(0)   NOT NULL CONSTRAINT df_foto_atualizacao DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID('dbo.pessoa_ministerio') IS NULL
CREATE TABLE dbo.pessoa_ministerio (
    pessoa_id      INT NOT NULL CONSTRAINT fk_pm_pessoa REFERENCES dbo.pessoas(id) ON DELETE CASCADE,
    ministerio_id  INT NOT NULL CONSTRAINT fk_pm_ministerio REFERENCES dbo.ministerios(id) ON DELETE CASCADE,
    CONSTRAINT pk_pessoa_ministerio PRIMARY KEY (pessoa_id, ministerio_id)
);

/* ---------- Encontros de sexta e presenças ---------- */
IF OBJECT_ID('dbo.encontros') IS NULL
CREATE TABLE dbo.encontros (
    id           INT IDENTITY(1,1) CONSTRAINT pk_encontros PRIMARY KEY,
    data         DATE NOT NULL CONSTRAINT uq_encontros_data UNIQUE,
    tema         NVARCHAR(200) NULL,
    observacoes  NVARCHAR(MAX) NULL,
    criado_por   INT NULL,
    dt_criacao   DATETIME2(0) NOT NULL CONSTRAINT df_encontros_criacao DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID('dbo.presencas') IS NULL
CREATE TABLE dbo.presencas (
    encontro_id    INT NOT NULL CONSTRAINT fk_presencas_encontro REFERENCES dbo.encontros(id) ON DELETE CASCADE,
    pessoa_id      INT NOT NULL CONSTRAINT fk_presencas_pessoa REFERENCES dbo.pessoas(id) ON DELETE CASCADE,
    presente       BIT NOT NULL,
    justificativa  NVARCHAR(200) NULL,
    marcado_por    INT NULL,
    dt_marcacao    DATETIME2(0) NOT NULL CONSTRAINT df_presencas_marcacao DEFAULT SYSUTCDATETIME(),
    CONSTRAINT pk_presencas PRIMARY KEY (encontro_id, pessoa_id)
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_presencas_pessoa')
    CREATE INDEX ix_presencas_pessoa ON dbo.presencas (pessoa_id) INCLUDE (presente);

/* ---------- Pastoral ---------- */
IF OBJECT_ID('dbo.pastoral_casos') IS NULL
CREATE TABLE dbo.pastoral_casos (
    id                INT IDENTITY(1,1) CONSTRAINT pk_pastoral_casos PRIMARY KEY,
    pessoa_id         INT NOT NULL CONSTRAINT fk_casos_pessoa REFERENCES dbo.pessoas(id) ON DELETE CASCADE,
    responsavel_nome  NVARCHAR(120) NOT NULL,
    responsavel_id    INT NULL,
    motivo            NVARCHAR(200) NULL,
    status            VARCHAR(15) NOT NULL CONSTRAINT df_casos_status DEFAULT 'aberto'
                      CONSTRAINT ck_casos_status CHECK (status IN ('aberto','em_andamento','concluido')),
    dt_abertura       DATETIME2(0) NOT NULL CONSTRAINT df_casos_abertura DEFAULT SYSUTCDATETIME(),
    dt_conclusao      DATETIME2(0) NULL,
    criado_por        INT NULL
);

IF OBJECT_ID('dbo.pastoral_registros') IS NULL
CREATE TABLE dbo.pastoral_registros (
    id          INT IDENTITY(1,1) CONSTRAINT pk_pastoral_registros PRIMARY KEY,
    caso_id     INT NOT NULL CONSTRAINT fk_registros_caso REFERENCES dbo.pastoral_casos(id) ON DELETE CASCADE,
    texto       NVARCHAR(MAX) NOT NULL,
    autor_nome  NVARCHAR(120) NULL,
    autor_id    INT NULL,
    dt_criacao  DATETIME2(0) NOT NULL CONSTRAINT df_registros_criacao DEFAULT SYSUTCDATETIME()
);
GO

/* =====================================================================
   ATUALIZAÇÃO v3 — campos que vieram da planilha do Hype
   (seguro rodar em banco novo ou já existente)
   ===================================================================== */
-- Situação da pessoa: as 6 etapas usadas pelo Hype
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_pessoas_tipo' AND definition LIKE '%frequentador%')
    ALTER TABLE dbo.pessoas DROP CONSTRAINT ck_pessoas_tipo;
IF EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'df_pessoas_tipo' AND definition LIKE '%''visitante''%')
    ALTER TABLE dbo.pessoas DROP CONSTRAINT df_pessoas_tipo;
IF COL_LENGTH('dbo.pessoas', 'tipo') < 20 ALTER TABLE dbo.pessoas ALTER COLUMN tipo VARCHAR(20) NOT NULL;
GO
UPDATE dbo.pessoas SET tipo = 'novo_visitante' WHERE tipo = 'visitante';
UPDATE dbo.pessoas SET tipo = 'visitante_regular' WHERE tipo = 'frequentador';
IF NOT EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'df_pessoas_tipo')
    ALTER TABLE dbo.pessoas ADD CONSTRAINT df_pessoas_tipo DEFAULT 'novo_visitante' FOR tipo;
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_pessoas_tipo')
    ALTER TABLE dbo.pessoas ADD CONSTRAINT ck_pessoas_tipo
        CHECK (tipo IN ('novo_visitante','visitante_regular','ex_visitante','novo_membro','membro','membro_ativo'));

-- Batizado passa a aceitar "não informado" (NULL)
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.pessoas') AND name = 'batizado' AND is_nullable = 0)
BEGIN
    IF EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'df_pessoas_batizado') ALTER TABLE dbo.pessoas DROP CONSTRAINT df_pessoas_batizado;
    ALTER TABLE dbo.pessoas ALTER COLUMN batizado BIT NULL;
END

-- Campos novos
IF COL_LENGTH('dbo.pessoas', 'referencia') IS NULL      ALTER TABLE dbo.pessoas ADD referencia NVARCHAR(150) NULL;       -- ex.: "namorada do Paulo"
IF COL_LENGTH('dbo.pessoas', 'grupo_cultivo') IS NULL   ALTER TABLE dbo.pessoas ADD grupo_cultivo NVARCHAR(300) NULL;
IF COL_LENGTH('dbo.pessoas', 'discipulado_por') IS NULL ALTER TABLE dbo.pessoas ADD discipulado_por NVARCHAR(300) NULL;
IF COL_LENGTH('dbo.pessoas', 'batismo_detalhe') IS NULL ALTER TABLE dbo.pessoas ADD batismo_detalhe NVARCHAR(200) NULL;
IF COL_LENGTH('dbo.pessoas', 'integrado_por') IS NULL   ALTER TABLE dbo.pessoas ADD integrado_por NVARCHAR(120) NULL;
IF COL_LENGTH('dbo.pessoas', 'como_conheceu') < 2000  ALTER TABLE dbo.pessoas ALTER COLUMN como_conheceu NVARCHAR(1000) NULL;
IF COL_LENGTH('dbo.pessoas', 'id_planilha') IS NULL     ALTER TABLE dbo.pessoas ADD id_planilha INT NULL;               -- ID da antiga planilha

-- Situação da pessoa no dia de cada encontro (para os números históricos de membros x visitantes)
IF COL_LENGTH('dbo.presencas', 'tipo_na_data') IS NULL ALTER TABLE dbo.presencas ADD tipo_na_data VARCHAR(20) NULL;

-- Acompanhamentos servem para Pastoral e para Integração
IF COL_LENGTH('dbo.pastoral_casos', 'area') IS NULL
    ALTER TABLE dbo.pastoral_casos ADD area VARCHAR(12) NOT NULL CONSTRAINT df_casos_area DEFAULT 'pastoral'
        CONSTRAINT ck_casos_area CHECK (area IN ('pastoral','integracao'));
GO

/* =====================================================================
   PERMISSÕES POR GRUPO
   usuário  ->  grupos  ->  permissões
   ===================================================================== */
IF OBJECT_ID('dbo.permissoes') IS NULL
CREATE TABLE dbo.permissoes (
    codigo     VARCHAR(40)   NOT NULL CONSTRAINT pk_permissoes PRIMARY KEY,
    descricao  NVARCHAR(150) NOT NULL,
    ordem      INT           NOT NULL
);

IF OBJECT_ID('dbo.grupos') IS NULL
CREATE TABLE dbo.grupos (
    id          INT IDENTITY(1,1) CONSTRAINT pk_grupos PRIMARY KEY,
    nome        NVARCHAR(60)  NOT NULL CONSTRAINT uq_grupos_nome UNIQUE,
    descricao   NVARCHAR(200) NULL,
    sistema     BIT           NOT NULL CONSTRAINT df_grupos_sistema DEFAULT 0,  -- 1 = Administradores (não pode ser apagado)
    dt_criacao  DATETIME2(0)  NOT NULL CONSTRAINT df_grupos_criacao DEFAULT SYSUTCDATETIME()
);

IF OBJECT_ID('dbo.grupo_permissao') IS NULL
CREATE TABLE dbo.grupo_permissao (
    grupo_id   INT         NOT NULL CONSTRAINT fk_gp_grupo REFERENCES dbo.grupos(id) ON DELETE CASCADE,
    permissao  VARCHAR(40) NOT NULL CONSTRAINT fk_gp_permissao REFERENCES dbo.permissoes(codigo) ON DELETE CASCADE,
    CONSTRAINT pk_grupo_permissao PRIMARY KEY (grupo_id, permissao)
);

IF OBJECT_ID('dbo.usuario_grupo') IS NULL
CREATE TABLE dbo.usuario_grupo (
    usuario_id INT NOT NULL CONSTRAINT fk_ug_usuario REFERENCES dbo.usuarios(id) ON DELETE CASCADE,
    grupo_id   INT NOT NULL CONSTRAINT fk_ug_grupo REFERENCES dbo.grupos(id) ON DELETE CASCADE,
    CONSTRAINT pk_usuario_grupo PRIMARY KEY (usuario_id, grupo_id)
);

/* Registro de atividades (auditoria): logins, falhas, alterações e exclusões */
IF OBJECT_ID('dbo.auditoria') IS NULL
CREATE TABLE dbo.auditoria (
    id            BIGINT IDENTITY(1,1) CONSTRAINT pk_auditoria PRIMARY KEY,
    dt            DATETIME2(0)  NOT NULL CONSTRAINT df_auditoria_dt DEFAULT SYSUTCDATETIME(),
    usuario_id    INT           NULL,
    usuario_nome  NVARCHAR(120) NULL,
    acao          VARCHAR(40)   NOT NULL,
    detalhe       NVARCHAR(400) NULL,
    email         NVARCHAR(200) NULL,
    ip            VARCHAR(45)   NULL
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_auditoria_acao_dt')
    CREATE INDEX ix_auditoria_acao_dt ON dbo.auditoria (acao, dt) INCLUDE (ip, email);
GO

/* Permissões existentes no sistema */
MERGE dbo.permissoes AS t
USING (VALUES
    ('pessoas.ver',        N'Ver cadastro e ficha das pessoas', 10),
    ('pessoas.editar',     N'Cadastrar e editar pessoas', 11),
    ('pessoas.excluir',    N'Excluir pessoas', 12),
    ('presenca.marcar',    N'Fazer e corrigir a chamada', 20),
    ('presenca.excluir',   N'Apagar uma chamada inteira', 21),
    ('pastoral.ver',       N'Ver acompanhamentos pastorais', 30),
    ('pastoral.editar',    N'Abrir acompanhamentos e registrar contatos', 31),
    ('pastoral.excluir',   N'Apagar acompanhamentos (Pastoral e Integração)', 32),
    ('relatorios.ver',     N'Ver relatórios e gráficos', 40),
    ('ministerios.editar', N'Cadastrar e editar ministérios', 50),
    ('integracao.ver',     N'Ver o acompanhamento de visitantes (Integração)', 35),
    ('integracao.editar',  N'Registrar contatos com visitantes (Integração)', 36),
    ('pastoral.ver_todos', N'Pastoral: ver os acompanhamentos de todos (sem isso, só os atribuídos a você)', 33),
    ('pastoral.designar',  N'Pastoral: designar e trocar responsáveis', 34),
    ('integracao.ver_todos', N'Integração: ver os acompanhamentos de todos (sem isso, só os atribuídos a você)', 37),
    ('integracao.designar',  N'Integração: designar e trocar quem integra', 38),
    ('relatorios.exportar', N'Baixar e importar planilhas e imprimir relatórios', 41),
    ('financeiro.ver',     N'Ver o financeiro (verba, despesas e entradas)', 70),
    ('financeiro.editar',  N'Lançar e corrigir verba, despesas e entradas', 71),
    ('financeiro.excluir', N'Apagar lançamentos do financeiro', 72),
    ('documentos.gerenciar', N'Documentos: adicionar e corrigir links do Drive de todos os ministérios', 80),
    ('sugestoes.gerenciar', N'Sugestões: aceitar, recusar e organizar a fila de trabalho do site', 90),
    ('acessos.gerenciar',  N'Liberar usuários, gerenciar grupos e ver o registro de atividades', 60)
) AS s (codigo, descricao, ordem) ON t.codigo = s.codigo
WHEN MATCHED THEN UPDATE SET descricao = s.descricao, ordem = s.ordem
WHEN NOT MATCHED THEN INSERT (codigo, descricao, ordem) VALUES (s.codigo, s.descricao, s.ordem);

/* Sementes: o que o sistema cria uma vez só. Se você apagar um grupo ou ministério inicial, ele não volta. */
IF OBJECT_ID('dbo.sementes') IS NULL
CREATE TABLE dbo.sementes (chave NVARCHAR(100) NOT NULL CONSTRAINT pk_sementes PRIMARY KEY, dt DATETIME2(0) NOT NULL CONSTRAINT df_sementes_dt DEFAULT SYSUTCDATETIME());

/* Grupos iniciais */
DECLARE @grupos TABLE (nome NVARCHAR(60), descricao NVARCHAR(200), sistema BIT);
INSERT INTO @grupos VALUES
    (N'Administradores', N'Acesso total ao sistema', 1),
    (N'Pastoral',        N'Cuida dos jovens faltantes: vê e registra os acompanhamentos atribuídos a cada um', 0),
    (N'Integração',      N'Acolhe os visitantes: vê e registra os acompanhamentos atribuídos a cada um', 0),
    (N'Administração',   N'Cadastra pessoas, faz a chamada, cuida dos ministérios e vê relatórios', 0),
    (N'Líderes de equipe', N'Vê pessoas, relatórios e todos os acompanhamentos da Pastoral e da Integração, sem alterar nem apagar', 0);
-- Banco que já existia: os grupos que já estão lá contam como "já criados"
INSERT INTO dbo.sementes (chave) SELECT N'grupo:' + g.nome FROM @grupos g
WHERE EXISTS (SELECT 1 FROM dbo.grupos x WHERE x.nome = g.nome) AND NOT EXISTS (SELECT 1 FROM dbo.sementes s WHERE s.chave = N'grupo:' + g.nome);
-- Cria só os que nunca foram criados
DECLARE @novos TABLE (id INT, nome NVARCHAR(60));
INSERT INTO dbo.grupos (nome, descricao, sistema)
OUTPUT inserted.id, inserted.nome INTO @novos
SELECT g.nome, g.descricao, g.sistema FROM @grupos g
WHERE NOT EXISTS (SELECT 1 FROM dbo.sementes s WHERE s.chave = N'grupo:' + g.nome)
  AND NOT EXISTS (SELECT 1 FROM dbo.grupos x WHERE x.nome = g.nome);
INSERT INTO dbo.sementes (chave) SELECT N'grupo:' + nome FROM @novos;

-- Permissões padrão apenas dos grupos que acabaram de ser criados
INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
SELECT n.id, v.permissao FROM (VALUES
    (N'Pastoral', 'pessoas.ver'), (N'Pastoral', 'pastoral.ver'), (N'Pastoral', 'pastoral.editar'), (N'Pastoral', 'relatorios.ver'),
    (N'Integração', 'pessoas.ver'), (N'Integração', 'pessoas.editar'), (N'Integração', 'integracao.ver'), (N'Integração', 'integracao.editar'),
    (N'Administração', 'pessoas.ver'), (N'Administração', 'pessoas.editar'), (N'Administração', 'presenca.marcar'),
    (N'Administração', 'relatorios.ver'), (N'Administração', 'ministerios.editar'),
    (N'Líderes de equipe', 'pessoas.ver'), (N'Líderes de equipe', 'relatorios.ver'), (N'Líderes de equipe', 'pastoral.ver'), (N'Líderes de equipe', 'integracao.ver'),
    (N'Líderes de equipe', 'pastoral.ver_todos'), (N'Líderes de equipe', 'integracao.ver_todos')
) v(grupo, permissao)
JOIN @novos n ON n.nome = v.grupo;

-- v4 (uma vez só): Líderes de equipe que já existiam passam a ver todos os acompanhamentos
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v4:lideres_ver_todos')
BEGIN
    INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
    SELECT g.id, p.permissao FROM dbo.grupos g CROSS JOIN (VALUES ('pastoral.ver_todos'), ('integracao.ver_todos')) p(permissao)
    WHERE g.nome = N'Líderes de equipe' AND NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = g.id AND x.permissao = p.permissao);
    UPDATE dbo.grupos SET descricao = N'Vê pessoas, relatórios e todos os acompanhamentos da Pastoral e da Integração, sem alterar nem apagar'
    WHERE nome = N'Líderes de equipe' AND descricao LIKE N'Vê tudo (pessoas, chamada%';
    INSERT INTO dbo.sementes (chave) VALUES (N'v4:lideres_ver_todos');
END

-- Administradores sempre têm todas as permissões (inclusive as novas)
INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
SELECT g.id, p.codigo FROM dbo.grupos g CROSS JOIN dbo.permissoes p
WHERE g.sistema = 1 AND NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = g.id AND x.permissao = p.codigo);
GO

/* =====================================================================
   VIEWS — para consultas e relatórios feitos direto no banco
   ===================================================================== */
CREATE OR ALTER VIEW dbo.vw_pessoas AS
SELECT p.id, p.nome, p.referencia, p.tipo,
       CASE WHEN p.tipo IN ('novo_membro','membro','membro_ativo') THEN 'membro' ELSE 'visitante' END AS grupo_tipo,
       p.data_nascimento,
       CASE WHEN p.data_nascimento IS NULL THEN NULL
            ELSE DATEDIFF(YEAR, p.data_nascimento, GETDATE())
                 - CASE WHEN DATEADD(YEAR, DATEDIFF(YEAR, p.data_nascimento, GETDATE()), p.data_nascimento) > CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END
       END AS idade,
       p.sexo, p.telefone, p.email, p.instagram, p.batizado, p.batismo_detalhe, p.grupo_cultivo, p.discipulado_por,
       p.integrado_por, p.como_conheceu, p.data_cadastro, p.cd_status, p.id_planilha,
       (SELECT STRING_AGG(m.nome, ', ') WITHIN GROUP (ORDER BY m.nome)
          FROM dbo.pessoa_ministerio pm JOIN dbo.ministerios m ON m.id = pm.ministerio_id
         WHERE pm.pessoa_id = p.id) AS ministerios,
       CAST(CASE WHEN f.pessoa_id IS NULL THEN 0 ELSE 1 END AS BIT) AS tem_foto
FROM dbo.pessoas p
LEFT JOIN dbo.pessoas_foto f ON f.pessoa_id = p.id;
GO

CREATE OR ALTER VIEW dbo.vw_presencas AS
SELECT e.id AS encontro_id, e.data, e.tema,
       p.id AS pessoa_id, p.nome, p.referencia, p.tipo AS tipo_atual,
       COALESCE(pr.tipo_na_data, p.tipo) AS tipo_na_data,
       pr.presente, pr.justificativa,
       YEAR(e.data) AS ano, MONTH(e.data) AS mes
FROM dbo.presencas pr
JOIN dbo.encontros e ON e.id = pr.encontro_id
JOIN dbo.pessoas   p ON p.id = pr.pessoa_id;
GO

CREATE OR ALTER VIEW dbo.vw_resumo_encontros AS
SELECT e.id AS encontro_id, e.data, e.tema,
       SUM(CASE WHEN pr.presente = 1 THEN 1 ELSE 0 END)                       AS presentes,
       SUM(CASE WHEN pr.presente = 0 THEN 1 ELSE 0 END)                       AS faltas,
       SUM(CASE WHEN pr.presente = 1 AND COALESCE(pr.tipo_na_data, p.tipo) IN ('novo_membro','membro','membro_ativo') THEN 1 ELSE 0 END) AS membros_presentes,
       SUM(CASE WHEN pr.presente = 1 AND COALESCE(pr.tipo_na_data, p.tipo) NOT IN ('novo_membro','membro','membro_ativo') THEN 1 ELSE 0 END) AS visitantes_presentes,
       SUM(CASE WHEN pr.presente = 1 AND COALESCE(pr.tipo_na_data, p.tipo) = 'novo_visitante' THEN 1 ELSE 0 END) AS novos_visitantes_presentes
FROM dbo.encontros e
LEFT JOIN dbo.presencas pr ON pr.encontro_id = e.id
LEFT JOIN dbo.pessoas   p  ON p.id = pr.pessoa_id
GROUP BY e.id, e.data, e.tema;
GO

CREATE OR ALTER VIEW dbo.vw_frequencia_pessoa AS
SELECT p.id AS pessoa_id, p.nome, p.tipo, p.cd_status,
       COUNT(pr.pessoa_id)                                    AS encontros_marcados,
       SUM(CASE WHEN pr.presente = 1 THEN 1 ELSE 0 END)       AS presencas,
       SUM(CASE WHEN pr.presente = 0 THEN 1 ELSE 0 END)       AS faltas,
       CAST(100.0 * SUM(CASE WHEN pr.presente = 1 THEN 1 ELSE 0 END) / NULLIF(COUNT(pr.pessoa_id), 0) AS DECIMAL(5,1)) AS percentual,
       MAX(CASE WHEN pr.presente = 1 THEN e.data END)         AS ultima_presenca
FROM dbo.pessoas p
LEFT JOIN dbo.presencas pr ON pr.pessoa_id = p.id
LEFT JOIN dbo.encontros e  ON e.id = pr.encontro_id
GROUP BY p.id, p.nome, p.tipo, p.cd_status;
GO

CREATE OR ALTER VIEW dbo.vw_permissoes_usuario AS
SELECT u.id AS usuario_id, u.nome, u.email, u.cd_status, g.nome AS grupo, gp.permissao
FROM dbo.usuarios u
JOIN dbo.usuario_grupo ug ON ug.usuario_id = u.id
JOIN dbo.grupos g ON g.id = ug.grupo_id
JOIN dbo.grupo_permissao gp ON gp.grupo_id = g.id;
GO

/* ---------- Telefones no padrão (51) 99999-9999 ----------
   O site já salva assim. Este bloco arruma os números antigos (ex.: 5191726412 -> (51) 9172-6412).
   Pode rodar quantas vezes quiser: o que já está no padrão, ou não parece telefone, fica como está. */
WITH letra AS (
    SELECT p.id, n.n, SUBSTRING(p.telefone, n.n, 1) AS ch
    FROM dbo.pessoas p
    CROSS APPLY (SELECT TOP (LEN(p.telefone)) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS n FROM sys.all_objects) n
    WHERE p.telefone IS NOT NULL
), d AS (
    SELECT id, STRING_AGG(ch, '') WITHIN GROUP (ORDER BY n) AS dig FROM letra WHERE ch LIKE '[0-9]' GROUP BY id
), sem55 AS (
    SELECT id, CASE WHEN LEN(dig) IN (12, 13) AND LEFT(dig, 2) = '55' THEN STUFF(dig, 1, 2, '') ELSE dig END AS dig FROM d
), sem0 AS (
    SELECT id, CASE WHEN LEN(dig) IN (11, 12) AND LEFT(dig, 1) = '0' THEN STUFF(dig, 1, 1, '') ELSE dig END AS dig FROM sem55
), f AS (
    SELECT id, CASE LEN(dig)
             WHEN 11 THEN '(' + LEFT(dig, 2) + ') ' + SUBSTRING(dig, 3, 5) + '-' + RIGHT(dig, 4)
             WHEN 10 THEN '(' + LEFT(dig, 2) + ') ' + SUBSTRING(dig, 3, 4) + '-' + RIGHT(dig, 4)
             WHEN 9  THEN LEFT(dig, 5) + '-' + RIGHT(dig, 4)
             WHEN 8  THEN LEFT(dig, 4) + '-' + RIGHT(dig, 4)
           END AS novo
    FROM sem0
)
UPDATE p SET telefone = f.novo
FROM dbo.pessoas p JOIN f ON f.id = p.id
WHERE f.novo IS NOT NULL AND f.novo <> p.telefone;
GO

/* ---------- Ministérios iniciais (criados uma vez só; edite pelo sistema depois) ---------- */
DECLARE @mins TABLE (nome NVARCHAR(80), cor VARCHAR(7));
INSERT INTO @mins VALUES
    (N'Pastoral', '#c2417a'), (N'Integração', '#f0561d'), (N'Administração', '#2a78d6'),
    (N'Comunicação', '#5b4bd6'), (N'Cozinha', '#e0a020'), (N'Mídias', '#2a9d8f'), (N'Decoração', '#b03a2e'),
    (N'Diaconato', '#1f8a57'), (N'Líderes de equipe', '#4b4852');
INSERT INTO dbo.sementes (chave) SELECT N'ministerio:' + m.nome FROM @mins m
WHERE EXISTS (SELECT 1 FROM dbo.ministerios x WHERE x.nome = m.nome) AND NOT EXISTS (SELECT 1 FROM dbo.sementes s WHERE s.chave = N'ministerio:' + m.nome);
DECLARE @mnovos TABLE (nome NVARCHAR(80));
INSERT INTO dbo.ministerios (nome, cor) OUTPUT inserted.nome INTO @mnovos
SELECT m.nome, m.cor FROM @mins m
WHERE NOT EXISTS (SELECT 1 FROM dbo.sementes s WHERE s.chave = N'ministerio:' + m.nome)
  AND NOT EXISTS (SELECT 1 FROM dbo.ministerios x WHERE x.nome = m.nome);
INSERT INTO dbo.sementes (chave) SELECT N'ministerio:' + nome FROM @mnovos;
GO

/* =====================================================================
   ATUALIZAÇÃO v4 — vínculo login ↔ cadastro, responsáveis, líderes, Agenda e Escalas
   Só acrescenta: o site da versão anterior continua funcionando com o banco atualizado.
   ===================================================================== */
-- Login ligado à pessoa do cadastro (o administrador confirma em Acessos)
IF COL_LENGTH('dbo.usuarios', 'pessoa_id') IS NULL
    ALTER TABLE dbo.usuarios ADD pessoa_id INT NULL CONSTRAINT fk_usuarios_pessoa REFERENCES dbo.pessoas(id) ON DELETE SET NULL;
GO
-- (Uma pessoa do cadastro só pode estar ligada a uma conta: o site confere isso ao ligar.
--  Sem índice filtrado de propósito: ele exigiria configurações especiais em toda gravação de usuários.)
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ux_usuarios_pessoa') DROP INDEX ux_usuarios_pessoa ON dbo.usuarios;

-- Responsável do acompanhamento = pessoa do cadastro (sem FK: o histórico fica mesmo se a pessoa sair)
IF COL_LENGTH('dbo.pastoral_casos', 'responsavel_pessoa_id') IS NULL ALTER TABLE dbo.pastoral_casos ADD responsavel_pessoa_id INT NULL;
-- Quando o caso foi enviado ao responsável pelo WhatsApp
IF COL_LENGTH('dbo.pastoral_casos', 'dt_enviado') IS NULL ALTER TABLE dbo.pastoral_casos ADD dt_enviado DATETIME2(0) NULL;
GO
-- Casos antigos: liga ao cadastro quando o nome do responsável bate com uma pessoa só
UPDATE c SET responsavel_pessoa_id = p.id
FROM dbo.pastoral_casos c
CROSS APPLY (SELECT MIN(x.id) AS id, COUNT(*) AS n FROM dbo.pessoas x WHERE x.nome = c.responsavel_nome AND x.cd_status = 1) p
WHERE c.responsavel_pessoa_id IS NULL AND p.n = 1;

-- Líder do ministério (pode haver mais de um)
IF COL_LENGTH('dbo.pessoa_ministerio', 'lider') IS NULL
    ALTER TABLE dbo.pessoa_ministerio ADD lider BIT NOT NULL CONSTRAINT df_pm_lider DEFAULT 0;
GO

/* ---------- Agenda: reuniões dos ministérios ---------- */
IF OBJECT_ID('dbo.reunioes') IS NULL
CREATE TABLE dbo.reunioes (
    id             INT IDENTITY(1,1) CONSTRAINT pk_reunioes PRIMARY KEY,
    ministerio_id  INT NOT NULL CONSTRAINT fk_reunioes_ministerio REFERENCES dbo.ministerios(id) ON DELETE CASCADE,
    titulo         NVARCHAR(150) NOT NULL,
    inicio         DATETIME2(0) NOT NULL,     -- horário de Brasília
    fim            DATETIME2(0) NOT NULL,
    local          NVARCHAR(250) NULL,
    descricao      NVARCHAR(1000) NULL,
    cancelada      BIT NOT NULL CONSTRAINT df_reunioes_cancelada DEFAULT 0,
    sequencia      INT NOT NULL CONSTRAINT df_reunioes_seq DEFAULT 0,   -- muda a cada alteração (convite de agenda)
    criado_por     INT NULL,
    dt_criacao     DATETIME2(0) NOT NULL CONSTRAINT df_reunioes_criacao DEFAULT SYSUTCDATETIME()
);
IF OBJECT_ID('dbo.reuniao_pessoa') IS NULL
CREATE TABLE dbo.reuniao_pessoa (
    reuniao_id   INT NOT NULL CONSTRAINT fk_rp_reuniao REFERENCES dbo.reunioes(id) ON DELETE CASCADE,
    pessoa_id    INT NOT NULL CONSTRAINT fk_rp_pessoa REFERENCES dbo.pessoas(id) ON DELETE CASCADE,
    dt_convite   DATETIME2(0) NULL,          -- último convite enviado por e-mail
    CONSTRAINT pk_reuniao_pessoa PRIMARY KEY (reuniao_id, pessoa_id)
);

/* ---------- Escalas das sextas ---------- */
IF OBJECT_ID('dbo.escala_funcoes') IS NULL
CREATE TABLE dbo.escala_funcoes (
    id             INT IDENTITY(1,1) CONSTRAINT pk_escala_funcoes PRIMARY KEY,
    ministerio_id  INT NOT NULL CONSTRAINT fk_ef_ministerio REFERENCES dbo.ministerios(id) ON DELETE CASCADE,
    nome           NVARCHAR(60) NOT NULL,
    ordem          INT NOT NULL CONSTRAINT df_ef_ordem DEFAULT 0
);
IF OBJECT_ID('dbo.escala_itens') IS NULL
CREATE TABLE dbo.escala_itens (
    id             INT IDENTITY(1,1) CONSTRAINT pk_escala_itens PRIMARY KEY,
    ministerio_id  INT NOT NULL CONSTRAINT fk_ei_ministerio REFERENCES dbo.ministerios(id) ON DELETE CASCADE,
    data           DATE NOT NULL,
    funcao         NVARCHAR(60) NULL,        -- texto: a escala antiga não muda se a função for apagada
    pessoa_id      INT NOT NULL CONSTRAINT fk_ei_pessoa REFERENCES dbo.pessoas(id) ON DELETE CASCADE,
    criado_por     INT NULL,
    dt_criacao     DATETIME2(0) NOT NULL CONSTRAINT df_ei_criacao DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_escala_itens_data')
    CREATE INDEX ix_escala_itens_data ON dbo.escala_itens (data, ministerio_id) INCLUDE (pessoa_id, funcao);
GO

/* =====================================================================
   v5 (tudo só acrescenta; cada ajuste de grupo roda uma vez só)
   ===================================================================== */
/* Escalas: quantas pessoas cada função precisa (ex.: Entrada 3, Saída 5). Vazio = sem número fixo */
IF COL_LENGTH('dbo.escala_funcoes', 'vagas') IS NULL
    ALTER TABLE dbo.escala_funcoes ADD vagas INT NULL;
GO
/* Pastoral/Integração: como o acompanhamento terminou */
IF COL_LENGTH('dbo.pastoral_casos', 'desfecho') IS NULL
    ALTER TABLE dbo.pastoral_casos ADD desfecho NVARCHAR(40) NULL;
GO
/* Financeiro: verba do ano, despesas e entradas (ofertas, doações) */
IF OBJECT_ID('dbo.fin_lancamentos') IS NULL
CREATE TABLE dbo.fin_lancamentos (
    id          INT IDENTITY(1,1) CONSTRAINT pk_fin_lancamentos PRIMARY KEY,
    ano         INT NOT NULL,
    tipo        VARCHAR(10) NOT NULL CONSTRAINT ck_fin_tipo CHECK (tipo IN ('verba', 'despesa', 'entrada')),
    data        DATE NOT NULL,
    descricao   NVARCHAR(200) NOT NULL,
    categoria   NVARCHAR(60) NULL,
    valor       DECIMAL(12, 2) NOT NULL CONSTRAINT ck_fin_valor CHECK (valor > 0),
    criado_por  INT NULL,
    dt_criacao  DATETIME2(0) NOT NULL CONSTRAINT df_fin_criacao DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_fin_ano')
    CREATE INDEX ix_fin_ano ON dbo.fin_lancamentos (ano, data);
GO

/* Grupo Administração: baixa relatórios e cuida do financeiro (continua sem apagar nada) */
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v5:administracao')
BEGIN
    INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
    SELECT g.id, p.permissao FROM dbo.grupos g CROSS JOIN (VALUES ('relatorios.exportar'), ('financeiro.ver'), ('financeiro.editar')) p(permissao)
    WHERE g.nome = N'Administração' AND NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = g.id AND x.permissao = p.permissao);
    UPDATE dbo.grupos SET descricao = N'Cadastra pessoas, faz a chamada, cuida dos ministérios, vê e baixa relatórios e cuida do financeiro. Não apaga nada'
    WHERE nome = N'Administração';
    INSERT INTO dbo.sementes (chave) VALUES (N'v5:administracao');
END
GO

/* "Cadastro" e "Presença" viram um grupo só: quem faz a chamada também cadastra o visitante */
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v5:cadastro_chamada')
BEGIN
    SET XACT_ABORT ON; BEGIN TRAN;
    IF NOT EXISTS (SELECT 1 FROM dbo.grupos WHERE nome = N'Cadastro e chamada')
        INSERT INTO dbo.grupos (nome, descricao, sistema) VALUES (N'Cadastro e chamada', N'Cadastra e atualiza pessoas e faz a chamada das sextas. Não apaga nem baixa nada', 0);
    DECLARE @cc INT = (SELECT id FROM dbo.grupos WHERE nome = N'Cadastro e chamada');
    INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
    SELECT @cc, p.permissao FROM (VALUES ('pessoas.ver'), ('pessoas.editar'), ('presenca.marcar')) p(permissao)
    WHERE NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = @cc AND x.permissao = p.permissao);
    -- quem estava em Cadastro ou Presença passa para o grupo novo
    INSERT INTO dbo.usuario_grupo (usuario_id, grupo_id)
    SELECT DISTINCT ug.usuario_id, @cc FROM dbo.usuario_grupo ug JOIN dbo.grupos g ON g.id = ug.grupo_id
    WHERE g.nome IN (N'Cadastro', N'Presença') AND g.sistema = 0
      AND NOT EXISTS (SELECT 1 FROM dbo.usuario_grupo x WHERE x.usuario_id = ug.usuario_id AND x.grupo_id = @cc);
    DELETE FROM dbo.grupos WHERE nome IN (N'Cadastro', N'Presença') AND sistema = 0;   -- leva junto as permissões e os vínculos antigos
    INSERT INTO dbo.sementes (chave) VALUES (N'v5:cadastro_chamada');
    COMMIT;
END
GO

/* Quem só serve num ministério (Cozinha, Mídias, Decoração...): vê Início, escalas, agenda e relatórios */
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v5:equipe')
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.grupos WHERE nome = N'Equipe dos ministérios')
        INSERT INTO dbo.grupos (nome, descricao, sistema) VALUES (N'Equipe dos ministérios', N'Quem serve nos ministérios: vê o Início, as escalas, a agenda e os relatórios', 0);
    INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
    SELECT g.id, 'relatorios.ver' FROM dbo.grupos g WHERE g.nome = N'Equipe dos ministérios'
      AND NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = g.id AND x.permissao = 'relatorios.ver');
    INSERT INTO dbo.sementes (chave) VALUES (N'v5:equipe');
END
GO

/* Privacidade (LGPD): os detalhes da Pastoral e da Integração ficam só com o líder do ministério,
   os administradores e o responsável. Líderes de equipe deixam de ver os acompanhamentos de todos. */
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v5:lideres_privacidade')
BEGIN
    DELETE gp FROM dbo.grupo_permissao gp JOIN dbo.grupos g ON g.id = gp.grupo_id
    WHERE g.nome = N'Líderes de equipe' AND gp.permissao IN ('pastoral.ver_todos', 'integracao.ver_todos');
    UPDATE dbo.grupos SET descricao = N'Vê pessoas e relatórios. Os acompanhamentos da Pastoral e da Integração ficam com o líder de cada um e com os responsáveis'
    WHERE nome = N'Líderes de equipe';
    INSERT INTO dbo.sementes (chave) VALUES (N'v5:lideres_privacidade');
END
GO

/* Líder de ministério = líder de equipe: quem já está marcado como líder entra no ministério "Líderes de equipe" */
DECLARE @le INT = (SELECT id FROM dbo.ministerios WHERE nome = N'Líderes de equipe');
IF @le IS NOT NULL
    INSERT INTO dbo.pessoa_ministerio (pessoa_id, ministerio_id, lider)
    SELECT DISTINCT pm.pessoa_id, @le, 0 FROM dbo.pessoa_ministerio pm
    WHERE pm.lider = 1 AND pm.ministerio_id <> @le
      AND NOT EXISTS (SELECT 1 FROM dbo.pessoa_ministerio x WHERE x.pessoa_id = pm.pessoa_id AND x.ministerio_id = @le);
GO

/* Documentos: os arquivos ficam no Google Drive; o site guarda só os links (não pesa no banco) */
IF COL_LENGTH('dbo.ministerios', 'drive_url') IS NULL
    ALTER TABLE dbo.ministerios ADD drive_url NVARCHAR(500) NULL;   -- pasta do ministério no Drive
GO
IF OBJECT_ID('dbo.configuracoes') IS NULL
CREATE TABLE dbo.configuracoes (
    chave  VARCHAR(60) NOT NULL CONSTRAINT pk_configuracoes PRIMARY KEY,
    valor  NVARCHAR(1000) NULL
);
IF OBJECT_ID('dbo.documentos') IS NULL
CREATE TABLE dbo.documentos (
    id             INT IDENTITY(1,1) CONSTRAINT pk_documentos PRIMARY KEY,
    ministerio_id  INT NULL CONSTRAINT fk_doc_ministerio REFERENCES dbo.ministerios(id) ON DELETE SET NULL,   -- vazio = geral
    titulo         NVARCHAR(200) NOT NULL,
    assunto        NVARCHAR(500) NULL,       -- temas e assuntos (ex.: pauta da reunião)
    data           DATE NULL,
    url            NVARCHAR(500) NOT NULL,
    criado_por     INT NULL,
    dt_criacao     DATETIME2(0) NOT NULL CONSTRAINT df_doc_criacao DEFAULT SYSUTCDATETIME()
);
GO
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v6:documentos')
BEGIN
    INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
    SELECT g.id, 'documentos.gerenciar' FROM dbo.grupos g WHERE g.nome = N'Administração'
      AND NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = g.id AND x.permissao = 'documentos.gerenciar');
    INSERT INTO dbo.sementes (chave) VALUES (N'v6:documentos');
END
GO

/* =========================================================================
   v7: categorias do financeiro (lista fixa para escolher no lançamento).
   O lançamento continua guardando o nome da categoria em texto.
   ========================================================================= */
IF OBJECT_ID('dbo.fin_categorias') IS NULL
CREATE TABLE dbo.fin_categorias (
    id          INT IDENTITY(1,1) CONSTRAINT pk_fin_categorias PRIMARY KEY,
    nome        NVARCHAR(60) NOT NULL,
    ordem       INT NOT NULL CONSTRAINT df_fin_cat_ordem DEFAULT 0,
    dt_criacao  DATETIME2(0) NOT NULL CONSTRAINT df_fin_cat_criacao DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ux_fin_categorias_nome')
    CREATE UNIQUE INDEX ux_fin_categorias_nome ON dbo.fin_categorias (nome);
GO
/* As categorias já digitadas nos lançamentos viram a lista inicial */
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v7:fin_categorias')
BEGIN
    INSERT INTO dbo.fin_categorias (nome, ordem)
    SELECT c.categoria, ROW_NUMBER() OVER (ORDER BY c.categoria)
      FROM (SELECT DISTINCT LTRIM(RTRIM(categoria)) AS categoria FROM dbo.fin_lancamentos WHERE categoria IS NOT NULL AND LTRIM(RTRIM(categoria)) <> N'') c
     WHERE NOT EXISTS (SELECT 1 FROM dbo.fin_categorias x WHERE x.nome = c.categoria);
    INSERT INTO dbo.sementes (chave) VALUES (N'v7:fin_categorias');
END
GO

/* =========================================================================
   v8: a Administração passa a poder apagar lançamentos do financeiro
   (antes só administrador). Dá para tirar no grupo, em Acessos.
   ========================================================================= */
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v8:financeiro_excluir')
BEGIN
    INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
    SELECT g.id, 'financeiro.excluir' FROM dbo.grupos g WHERE g.nome = N'Administração'
      AND NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = g.id AND x.permissao = 'financeiro.excluir');
    UPDATE dbo.grupos SET descricao = N'Cadastra pessoas, faz a chamada, cuida dos ministérios, vê e baixa relatórios e cuida do financeiro (inclusive apagar lançamentos)'
     WHERE nome = N'Administração' AND descricao = N'Cadastra pessoas, faz a chamada, cuida dos ministérios, vê e baixa relatórios e cuida do financeiro. Não apaga nada';
    INSERT INTO dbo.sementes (chave) VALUES (N'v8:financeiro_excluir');
END
GO

/* =========================================================================
   v9: Sugestões. Qualquer conta liberada sugere ideias e melhorias para o site;
   quem tem sugestoes.gerenciar (administradores) aceita ou recusa, e o que foi
   aceito vira a fila de trabalho (a fazer -> fazendo -> feita).
   ========================================================================= */
IF OBJECT_ID('dbo.sugestoes') IS NULL
CREATE TABLE dbo.sugestoes (
    id          INT IDENTITY(1,1) CONSTRAINT pk_sugestoes PRIMARY KEY,
    titulo      NVARCHAR(150)  NOT NULL,
    detalhe     NVARCHAR(2000) NULL,
    tipo        VARCHAR(20)    NOT NULL CONSTRAINT df_sug_tipo DEFAULT 'melhoria'
                CONSTRAINT ck_sug_tipo CHECK (tipo IN ('ideia', 'melhoria', 'problema')),
    status      VARCHAR(20)    NOT NULL CONSTRAINT df_sug_status DEFAULT 'nova'
                CONSTRAINT ck_sug_status CHECK (status IN ('nova', 'aceita', 'fazendo', 'feita', 'recusada')),
    resposta    NVARCHAR(500)  NULL,      -- recado de quem cuida do site para quem sugeriu
    criado_por  INT NULL CONSTRAINT fk_sug_usuario REFERENCES dbo.usuarios(id) ON DELETE SET NULL,
    dt_criacao  DATETIME2(0) NOT NULL CONSTRAINT df_sug_criacao DEFAULT SYSUTCDATETIME(),
    dt_status   DATETIME2(0) NULL         -- quando o status mudou pela última vez
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_sugestoes_status')
    CREATE INDEX ix_sugestoes_status ON dbo.sugestoes (status, dt_criacao);
GO

/* =========================================================================
   v10: participação nas escalas, quantidade/estoque e nota fiscal no financeiro,
   grupo Financeiro (só quem cuida do dinheiro vê o financeiro).
   ========================================================================= */
-- Escala: como cada um serviu (2 = participou, 1 = mais ou menos, 0 = não participou; vazio = não marcado)
IF COL_LENGTH('dbo.escala_itens', 'participou') IS NULL
    ALTER TABLE dbo.escala_itens ADD participou TINYINT NULL CONSTRAINT ck_ei_participou CHECK (participou IN (0, 1, 2));
GO
-- Financeiro: quantidade comprada (ex.: 5 kg de arroz) e o item do estoque
IF COL_LENGTH('dbo.fin_lancamentos', 'quantidade') IS NULL
    ALTER TABLE dbo.fin_lancamentos ADD quantidade DECIMAL(10, 2) NULL, unidade NVARCHAR(12) NULL;
GO
IF OBJECT_ID('dbo.fin_itens') IS NULL
CREATE TABLE dbo.fin_itens (
    id          INT IDENTITY(1,1) CONSTRAINT pk_fin_itens PRIMARY KEY,
    nome        NVARCHAR(80) NOT NULL CONSTRAINT uq_fin_itens_nome UNIQUE,
    unidade     NVARCHAR(12) NULL,              -- kg, un, pct, L, cx...
    minimo      DECIMAL(10, 2) NULL,            -- abaixo disso aparece o aviso "Comprar"
    cd_status   TINYINT NOT NULL CONSTRAINT df_fin_itens_status DEFAULT 1,
    dt_criacao  DATETIME2(0) NOT NULL CONSTRAINT df_fin_itens_criacao DEFAULT SYSUTCDATETIME()
);
-- Movimentos do estoque: positivo entra (compra, doação), negativo sai (usado numa sexta)
IF OBJECT_ID('dbo.fin_estoque') IS NULL
CREATE TABLE dbo.fin_estoque (
    id             INT IDENTITY(1,1) CONSTRAINT pk_fin_estoque PRIMARY KEY,
    item_id        INT NOT NULL CONSTRAINT fk_fe_item REFERENCES dbo.fin_itens(id) ON DELETE CASCADE,
    data           DATE NOT NULL,
    quantidade     DECIMAL(10, 2) NOT NULL CONSTRAINT ck_fe_qtd CHECK (quantidade <> 0),
    lancamento_id  INT NULL CONSTRAINT fk_fe_lancamento REFERENCES dbo.fin_lancamentos(id) ON DELETE CASCADE,  -- a compra que trouxe
    obs            NVARCHAR(200) NULL,
    criado_por     INT NULL,
    dt_criacao     DATETIME2(0) NOT NULL CONSTRAINT df_fe_criacao DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_fin_estoque_item')
    CREATE INDEX ix_fin_estoque_item ON dbo.fin_estoque (item_id, data);
GO
-- Nota fiscal do lançamento (opcional): foto reduzida no celular (JPEG) ou PDF, até 1 MB
IF OBJECT_ID('dbo.fin_notas') IS NULL
CREATE TABLE dbo.fin_notas (
    lancamento_id  INT NOT NULL CONSTRAINT pk_fin_notas PRIMARY KEY
                   CONSTRAINT fk_fn_lancamento REFERENCES dbo.fin_lancamentos(id) ON DELETE CASCADE,
    tipo           VARCHAR(40) NOT NULL CONSTRAINT ck_fn_tipo CHECK (tipo IN ('image/jpeg', 'application/pdf')),
    nome           NVARCHAR(150) NULL,
    tamanho        INT NOT NULL,
    dados          VARBINARY(MAX) NOT NULL,
    enviado_por    INT NULL,
    dt_envio       DATETIME2(0) NOT NULL CONSTRAINT df_fn_envio DEFAULT SYSUTCDATETIME()
);
GO
-- Grupo Financeiro: o financeiro sai da Administração e fica só com quem cuida do dinheiro
-- (depois de rodar, coloque essas pessoas no grupo Financeiro em Acessos → Grupos)
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v10:grupo_financeiro')
BEGIN
    SET XACT_ABORT ON;
    BEGIN TRAN;
    IF NOT EXISTS (SELECT 1 FROM dbo.grupos WHERE nome = N'Financeiro')
        INSERT INTO dbo.grupos (nome, descricao, sistema) VALUES (N'Financeiro', N'Vê e cuida do financeiro: verba, despesas, entradas, estoque e notas fiscais', 0);
    INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
    SELECT g.id, p.codigo FROM dbo.grupos g CROSS JOIN (VALUES ('financeiro.ver'), ('financeiro.editar'), ('financeiro.excluir')) p (codigo)
     WHERE g.nome = N'Financeiro' AND NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = g.id AND x.permissao = p.codigo);
    DELETE gp FROM dbo.grupo_permissao gp JOIN dbo.grupos g ON g.id = gp.grupo_id
     WHERE g.nome = N'Administração' AND gp.permissao IN ('financeiro.ver', 'financeiro.editar', 'financeiro.excluir');
    UPDATE dbo.grupos SET descricao = N'Cadastra pessoas, faz a chamada, cuida dos ministérios e vê e baixa relatórios. O financeiro fica com o grupo Financeiro'
     WHERE nome = N'Administração';
    INSERT INTO dbo.sementes (chave) VALUES (N'v10:grupo_financeiro');
    COMMIT;
END
GO

/* =========================================================================
   v10: sprints de 15 dias e Novidades. A sugestão aceita fica no backlog até
   entrar numa sprint; ao fechar a sprint (de preferência numa segunda, que é
   quando publica), o que ficou pronto vira a nota das Novidades.
   ========================================================================= */
IF OBJECT_ID('dbo.sprints') IS NULL
CREATE TABLE dbo.sprints (
    id          INT IDENTITY(1,1) CONSTRAINT pk_sprints PRIMARY KEY,
    numero      INT NOT NULL CONSTRAINT uq_sprints_numero UNIQUE,
    titulo      NVARCHAR(80)  NULL,          -- ex.: "Versão 10" (opcional)
    inicio      DATE NOT NULL,
    fim         DATE NOT NULL,
    status      VARCHAR(12) NOT NULL CONSTRAINT df_sprints_status DEFAULT 'aberta'
                CONSTRAINT ck_sprints_status CHECK (status IN ('aberta', 'fechada')),
    notas       NVARCHAR(4000) NULL,         -- a nota das Novidades (uma linha por novidade)
    dt_fechada  DATETIME2(0) NULL,           -- quando foi fechada e publicada
    criado_por  INT NULL,
    dt_criacao  DATETIME2(0) NOT NULL CONSTRAINT df_sprints_criacao DEFAULT SYSUTCDATETIME(),
    CONSTRAINT ck_sprints_datas CHECK (fim >= inicio)
);
GO
IF COL_LENGTH('dbo.sugestoes', 'sprint_id') IS NULL
    ALTER TABLE dbo.sugestoes ADD sprint_id INT NULL CONSTRAINT fk_sug_sprint REFERENCES dbo.sprints(id) ON DELETE SET NULL;
GO
-- Sprint 0 = esta versão (v10): já vem com a nota escrita para o Arthur revisar e fechar ao publicar
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v10:sprint0')
BEGIN
    SET XACT_ABORT ON;
    BEGIN TRAN;
    IF NOT EXISTS (SELECT 1 FROM dbo.sprints WHERE numero = 0)
        INSERT INTO dbo.sprints (numero, titulo, inicio, fim, status, notas) VALUES (0, N'Versão 10', '2026-11-09', '2026-11-22', 'aberta',
N'- Os líderes não somem mais dos ministérios quando alguém edita o cadastro da pessoa.
- Clicar rápido entre as telas sempre abre a última que você escolheu.
- Escalas: botão "Montar" para escolher a sexta inteira de uma vez e "Copiar ou limpar" para várias sextas.
- Engajamento (novo, para os líderes): depois da sexta, o líder marca como cada um da escala serviu e conta como foi. O relatório mostra o gráfico do mês e quem precisa de uma conversa.
- Escalas: "Enviar para o grupo" manda a imagem e os nomes. No computador, a imagem já vai copiada, com o passo a passo. As opções menos usadas ficaram no botão "⋯".
- "Suas próximas escalas" não mostra mais as sextas que já passaram.
- Agenda: os líderes veem as reuniões de todos os ministérios, e dá para avisar o grupo no WhatsApp ao marcar uma reunião.
- Pastoral e Integração: quando alguém em acompanhamento vem ao Hype, o responsável recebe um aviso.
- Chamada: botão "Marcar restantes como ausentes".
- Pessoas: dá para arquivar quem parou de vir. Se a pessoa voltar, sai do arquivo sozinha ao ser marcada na chamada.
- Financeiro: quantidade, estoque e nota fiscal anexada. Agora só o grupo Financeiro vê o financeiro.
- Fotos: ao escolher, dá para arrastar, dar zoom e girar para enquadrar o rosto. Clicar na foto abre ela grande.
- Todo mundo com acesso vê Escalas, Agenda, Documentos e Ministérios.
- Sugestões: sprints de 15 dias e esta página de Novidades.');
    -- o que já estava pronto ou sendo feito entra na Sprint 0
    UPDATE dbo.sugestoes SET sprint_id = (SELECT id FROM dbo.sprints WHERE numero = 0)
     WHERE sprint_id IS NULL AND status IN ('feita', 'fazendo');
    INSERT INTO dbo.sementes (chave) VALUES (N'v10:sprint0');
    COMMIT;
END
GO

/* =====================================================================
   v11 — Engajamento de sexta (ideia do Yuri)
   O líder marca como cada um da escala serviu e responde três perguntas sobre a sexta.
   Só acrescenta: o site antigo continua funcionando com o banco novo.
   ===================================================================== */
-- Como cada um serviu: serviu, parcial (serviu parcialmente), nao_serviu (compareceu e não serviu),
-- ausente (ausente no dia), trocou (trocou de escala; substituto_id = quem serviu no lugar)
IF COL_LENGTH('dbo.escala_itens', 'engajamento') IS NULL
    ALTER TABLE dbo.escala_itens ADD engajamento VARCHAR(12) NULL
        CONSTRAINT ck_ei_engajamento CHECK (engajamento IN ('serviu', 'parcial', 'nao_serviu', 'ausente', 'trocou'));
IF COL_LENGTH('dbo.escala_itens', 'substituto_id') IS NULL
    ALTER TABLE dbo.escala_itens ADD substituto_id INT NULL;   -- sem chave estrangeira: a pessoa apagada só some do relatório
GO
-- A marcação antiga (participou) vira engajamento
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'v11:engajamento')
BEGIN
    UPDATE dbo.escala_itens
       SET engajamento = CASE participou WHEN 2 THEN 'serviu' WHEN 1 THEN 'parcial' WHEN 0 THEN 'nao_serviu' END
     WHERE engajamento IS NULL AND participou IS NOT NULL;
    INSERT INTO dbo.sementes (chave) VALUES (N'v11:engajamento');
END
GO
-- O que o líder respondeu sobre a sexta (uma por ministério e sexta)
IF OBJECT_ID('dbo.escala_avaliacoes') IS NULL
CREATE TABLE dbo.escala_avaliacoes (
    ministerio_id  INT NOT NULL CONSTRAINT fk_ea_ministerio REFERENCES dbo.ministerios(id) ON DELETE CASCADE,
    data           DATE NOT NULL,
    o_que          NVARCHAR(2000) NULL,   -- O que aconteceu de errado ou defasado?
    acoes          NVARCHAR(2000) NULL,   -- Que ações foram tomadas?
    avancar        NVARCHAR(400) NULL,    -- Precisamos avançar de outra forma? (opções marcadas, separadas por ;)
    avancar_outro  NVARCHAR(400) NULL,
    atualizado_por INT NULL,
    dt_atualizacao DATETIME2(0) NOT NULL CONSTRAINT df_ea_atualizacao DEFAULT SYSUTCDATETIME(),
    CONSTRAINT pk_escala_avaliacoes PRIMARY KEY (ministerio_id, data)
);
GO

/* ---------- v12: miniatura das fotos (listas carregam bem mais rápido) ----------
   mini = a foto reduzida (128 px) que o site mostra nas listas; mini_v = de qual versão da foto ela foi feita.
   Fotos antigas ganham a miniatura sozinhas na primeira vez que aparecem numa lista. */
IF COL_LENGTH('dbo.pessoas_foto', 'mini') IS NULL
    ALTER TABLE dbo.pessoas_foto ADD mini VARBINARY(MAX) NULL;
IF COL_LENGTH('dbo.pessoas_foto', 'mini_v') IS NULL
    ALTER TABLE dbo.pessoas_foto ADD mini_v VARCHAR(30) NULL;
GO

/* ---------- v12: Pastoral — "Não acompanhar" ----------
   Quem tem motivo para vir menos (ex.: serve em outra área da igreja) sai da lista "Sem acompanhamento".
   ate = até quando (NULL = sem prazo); passou a data, volta a aparecer normalmente. */
IF OBJECT_ID('dbo.pastoral_dispensas') IS NULL
CREATE TABLE dbo.pastoral_dispensas (
    pessoa_id   INT NOT NULL CONSTRAINT pk_pastoral_dispensas PRIMARY KEY
                CONSTRAINT fk_pd_pessoa REFERENCES dbo.pessoas(id) ON DELETE CASCADE,
    motivo      NVARCHAR(200) NOT NULL,
    ate         DATE NULL,
    criado_por  INT NULL,
    dt_criacao  DATETIME2(0) NOT NULL CONSTRAINT df_pd_criacao DEFAULT SYSUTCDATETIME()
);
GO

/* =====================================================================
   v13 — Discipulado (pedido do Lucas Bozio)
   Grupos pequenos: cada discipulador acompanha as suas pessoas e registra os encontros
   (um por mês ou a cada 45 dias). O líder do ministério Discipulado e os administradores veem todos.
   Só acrescenta: o site antigo continua funcionando com o banco novo.
   ===================================================================== */
MERGE dbo.permissoes AS t
USING (VALUES ('discipulado.ver_todos', N'Discipulado: ver e organizar todos os grupos e materiais (sem isso, só o líder do ministério e os discipuladores)', 39))
  AS s (codigo, descricao, ordem) ON t.codigo = s.codigo
WHEN MATCHED THEN UPDATE SET descricao = s.descricao, ordem = s.ordem
WHEN NOT MATCHED THEN INSERT (codigo, descricao, ordem) VALUES (s.codigo, s.descricao, s.ordem);
-- Administradores sempre têm todas as permissões
INSERT INTO dbo.grupo_permissao (grupo_id, permissao)
SELECT g.id, p.codigo FROM dbo.grupos g CROSS JOIN dbo.permissoes p
WHERE g.sistema = 1 AND NOT EXISTS (SELECT 1 FROM dbo.grupo_permissao x WHERE x.grupo_id = g.id AND x.permissao = p.codigo);
GO
-- Ministério Discipulado (criado uma vez só; o líder é escolhido em Ministérios)
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'ministerio:Discipulado')
BEGIN
    IF NOT EXISTS (SELECT 1 FROM dbo.ministerios WHERE nome = N'Discipulado')
        INSERT INTO dbo.ministerios (nome, descricao, cor) VALUES (N'Discipulado', N'Discipuladores dos grupos pequenos', '#8a5a2b');
    INSERT INTO dbo.sementes (chave) VALUES (N'ministerio:Discipulado');
END
GO
-- O grupo: quem discipula e de quanto em quanto tempo deve ter encontro
IF OBJECT_ID('dbo.discipulados') IS NULL
CREATE TABLE dbo.discipulados (
    id              INT IDENTITY(1,1) CONSTRAINT pk_discipulados PRIMARY KEY,
    nome            NVARCHAR(80)   NULL,          -- opcional (sem nome, o site mostra "Grupo do <discipulador>")
    discipulador_id INT            NULL,          -- pessoa do cadastro (sem FK: o histórico fica se a pessoa sair)
    frequencia_dias SMALLINT       NOT NULL CONSTRAINT df_disc_freq DEFAULT 30
                    CONSTRAINT ck_disc_freq CHECK (frequencia_dias IN (30, 45)),
    observacoes     NVARCHAR(1000) NULL,
    cd_status       TINYINT        NOT NULL CONSTRAINT df_disc_status DEFAULT 1
                    CONSTRAINT ck_disc_status CHECK (cd_status IN (0,1)),   -- 0 = grupo encerrado
    criado_por      INT            NULL,
    dt_criacao      DATETIME2(0)   NOT NULL CONSTRAINT df_disc_criacao DEFAULT SYSUTCDATETIME()
);
-- Quem está sendo discipulado em cada grupo
IF OBJECT_ID('dbo.discipulado_membros') IS NULL
CREATE TABLE dbo.discipulado_membros (
    discipulado_id INT  NOT NULL CONSTRAINT fk_dm_disc REFERENCES dbo.discipulados(id) ON DELETE CASCADE,
    pessoa_id      INT  NOT NULL CONSTRAINT fk_dm_pessoa REFERENCES dbo.pessoas(id) ON DELETE CASCADE,
    dt_entrada     DATE NOT NULL CONSTRAINT df_dm_entrada DEFAULT CAST(GETDATE() AS DATE),
    CONSTRAINT pk_discipulado_membros PRIMARY KEY (discipulado_id, pessoa_id)
);
-- Os encontros: marcado (previsto), aconteceu ou não aconteceu
IF OBJECT_ID('dbo.discipulado_encontros') IS NULL
CREATE TABLE dbo.discipulado_encontros (
    id             INT IDENTITY(1,1) CONSTRAINT pk_discipulado_encontros PRIMARY KEY,
    discipulado_id INT            NOT NULL CONSTRAINT fk_de_disc REFERENCES dbo.discipulados(id) ON DELETE CASCADE,
    data           DATE           NOT NULL,
    hora           CHAR(5)        NULL,
    local          NVARCHAR(150)  NULL,
    tema           NVARCHAR(200)  NULL,
    situacao       VARCHAR(14)    NOT NULL CONSTRAINT df_de_situacao DEFAULT 'previsto'
                   CONSTRAINT ck_de_situacao CHECK (situacao IN ('previsto', 'aconteceu', 'nao_aconteceu')),
    anotacoes      NVARCHAR(2000) NULL,
    criado_por     INT            NULL,
    dt_criacao     DATETIME2(0)   NOT NULL CONSTRAINT df_de_criacao DEFAULT SYSUTCDATETIME()
);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_disc_encontros')
    CREATE INDEX ix_disc_encontros ON dbo.discipulado_encontros (discipulado_id, data);
-- Materiais de estudo para os discipuladores (só o link: o arquivo fica no Drive, YouTube...)
IF OBJECT_ID('dbo.discipulado_materiais') IS NULL
CREATE TABLE dbo.discipulado_materiais (
    id          INT IDENTITY(1,1) CONSTRAINT pk_discipulado_materiais PRIMARY KEY,
    titulo      NVARCHAR(200) NOT NULL,
    categoria   VARCHAR(12)   NOT NULL CONSTRAINT ck_dmat_categoria CHECK (categoria IN ('pessoal', 'teologia', 'encontro')),
    descricao   NVARCHAR(500) NULL,
    url         NVARCHAR(500) NULL,
    criado_por  INT           NULL,
    dt_criacao  DATETIME2(0)  NOT NULL CONSTRAINT df_dmat_criacao DEFAULT SYSUTCDATETIME()
);
GO

/* =====================================================================
   ATUALIZAÇÃO v14 — Situação automática das pessoas
   - data_membro: dia em que a pessoa virou membro (vem da planilha da
     igreja ou é preenchida ao marcar "Novo membro" na ficha).
   - vw_situacao_automatica: a situação que cada pessoa deveria ter pelas
     regras abaixo. O site grava essa situação depois de cada chamada e
     uma vez por dia. Dá para conferir antes direto no banco:
       SELECT * FROM dbo.vw_situacao_automatica WHERE tipo <> tipo_automatico;
   Regras (contando só as sextas que tiveram chamada):
     Novo visitante  -> Visitante regular: 10 presenças.
     Visitante (novo ou regular) -> Ex-visitante: 8 Hypes seguidos sem vir
       (quem nunca veio conta desde a data do cadastro).
     Ex-visitante que volta a vir: volta a Novo visitante (ou Visitante
       regular, se já tem 10 presenças). Isso é feito ao salvar a chamada.
     Novo membro -> Membro: 180 dias depois de data_membro.
     Membro <-> Membro ativo: 60% ou mais de presença nos Hypes dos
       últimos 90 dias.
     Virar membro continua manual. Arquivados (cd_status 0) ficam como estão.
   ===================================================================== */
IF COL_LENGTH('dbo.pessoas', 'data_membro') IS NULL ALTER TABLE dbo.pessoas ADD data_membro DATE NULL;
GO
CREATE OR ALTER VIEW dbo.vw_situacao_automatica AS
WITH hoje AS (SELECT CAST(DATEADD(HOUR, -3, SYSUTCDATETIME()) AS DATE) AS d),
enc AS (SELECT e.id, e.data FROM dbo.encontros e CROSS JOIN hoje h
         WHERE e.data <= h.d AND EXISTS (SELECT 1 FROM dbo.presencas x WHERE x.encontro_id = e.id)),
pres AS (SELECT pr.pessoa_id, COUNT(*) AS n, MAX(enc.data) AS ultima,
                SUM(CASE WHEN enc.data > DATEADD(DAY, -90, h.d) THEN 1 ELSE 0 END) AS veio_3m
           FROM dbo.presencas pr JOIN enc ON enc.id = pr.encontro_id CROSS JOIN hoje h
          WHERE pr.presente = 1 GROUP BY pr.pessoa_id),
base AS (
  SELECT p.id, p.nome, p.tipo, p.data_membro, p.data_cadastro, h.d AS hoje,
         ISNULL(pres.n, 0) AS presencas, pres.ultima AS ultima_presenca,
         (SELECT COUNT(*) FROM enc WHERE enc.data > ISNULL(pres.ultima, DATEADD(DAY, -1, p.data_cadastro))) AS hypes_sem_vir,
         (SELECT COUNT(*) FROM enc WHERE enc.data > DATEADD(DAY, -90, h.d)) AS hypes_3m,
         ISNULL(pres.veio_3m, 0) AS veio_3m
    FROM dbo.pessoas p CROSS JOIN hoje h LEFT JOIN pres ON pres.pessoa_id = p.id
   WHERE p.cd_status = 1)
SELECT id, nome, tipo, data_membro, data_cadastro, presencas, ultima_presenca, hypes_sem_vir, hypes_3m, veio_3m,
       CASE WHEN hypes_3m > 0 THEN CAST(ROUND(100.0 * veio_3m / hypes_3m, 0) AS INT) END AS pct_3m,
       CASE
         WHEN tipo IN ('novo_visitante', 'visitante_regular') AND hypes_sem_vir >= 8 THEN 'ex_visitante'
         WHEN tipo = 'novo_visitante' AND presencas >= 10 THEN 'visitante_regular'
         WHEN tipo = 'novo_membro' AND (data_membro IS NULL OR data_membro > DATEADD(DAY, -180, hoje)) THEN 'novo_membro'
         WHEN tipo IN ('novo_membro', 'membro', 'membro_ativo') THEN
           CASE WHEN hypes_3m > 0 AND veio_3m * 100 >= 60 * hypes_3m THEN 'membro_ativo'
                WHEN hypes_3m > 0 OR tipo = 'novo_membro' THEN 'membro'
                ELSE tipo END
         ELSE tipo
       END AS tipo_automatico,
       -- Ex-visitante que voltou (veio na última sexta com chamada)
       CASE WHEN tipo = 'ex_visitante' AND hypes_sem_vir = 0 AND presencas > 0
            THEN CASE WHEN presencas >= 10 THEN 'visitante_regular' ELSE 'novo_visitante' END END AS tipo_se_voltou
  FROM base;
GO

/* =====================================================================
   v16 — Discipulado: as categorias dos materiais agora são do líder
   Antes eram três fixas no código (Desenvolvimento pessoal, Teologia e
   Preparação dos encontros). Agora o líder cria as que quiser, com
   título e descrição, igual às funções das escalas.
   Só acrescenta: a coluna antiga "categoria" fica no lugar para a
   versão anterior do site continuar funcionando com o banco novo.
   ===================================================================== */
IF OBJECT_ID('dbo.discipulado_categorias') IS NULL
CREATE TABLE dbo.discipulado_categorias (
    id         INT IDENTITY(1,1) CONSTRAINT pk_discipulado_categorias PRIMARY KEY,
    nome       NVARCHAR(80)  NOT NULL,
    descricao  NVARCHAR(200) NULL,
    ordem      INT           NOT NULL CONSTRAINT df_dcat_ordem DEFAULT 1,
    dt_criacao DATETIME2(0)  NOT NULL CONSTRAINT df_dcat_criacao DEFAULT SYSUTCDATETIME()
);
GO
IF COL_LENGTH('dbo.discipulado_materiais', 'categoria_id') IS NULL
    ALTER TABLE dbo.discipulado_materiais ADD categoria_id INT NULL
        CONSTRAINT fk_dmat_categoria REFERENCES dbo.discipulado_categorias(id);
GO
-- A coluna antiga deixa de ser obrigatória (o site novo grava só a categoria_id)
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'ck_dmat_categoria')
    ALTER TABLE dbo.discipulado_materiais DROP CONSTRAINT ck_dmat_categoria;
GO
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('dbo.discipulado_materiais') AND name = 'categoria' AND is_nullable = 0)
    ALTER TABLE dbo.discipulado_materiais ALTER COLUMN categoria VARCHAR(12) NULL;
GO
-- As três categorias que existiam viram linhas da tabela (uma vez só)
IF NOT EXISTS (SELECT 1 FROM dbo.sementes WHERE chave = N'discipulado:categorias')
BEGIN
    INSERT INTO dbo.discipulado_categorias (nome, descricao, ordem) VALUES
        (N'Desenvolvimento pessoal', N'Para a vida e o crescimento de cada discipulador', 1),
        (N'Teologia',                N'Estudos para firmar a base bíblica',               2),
        (N'Preparação dos encontros', N'Roteiros, temas e perguntas para usar no grupo',  3);
    INSERT INTO dbo.sementes (chave) VALUES (N'discipulado:categorias');
END
GO
-- Os materiais que já existiam vão para a categoria de mesmo sentido
UPDATE m SET categoria_id = c.id
  FROM dbo.discipulado_materiais m
  JOIN dbo.discipulado_categorias c ON c.nome = CASE m.categoria
         WHEN 'pessoal'  THEN N'Desenvolvimento pessoal'
         WHEN 'teologia' THEN N'Teologia'
         WHEN 'encontro' THEN N'Preparação dos encontros' END
 WHERE m.categoria_id IS NULL AND m.categoria IS NOT NULL;
GO

/* ---------------------------------------------------------------------
   v16 — O encontro do discipulado também vira compromisso na Agenda
   Quem está no grupo (e o discipulador) vê o encontro na Agenda e no
   Início, junto com as outras reuniões. Quem mexe é o Discipulado: na
   Agenda ele é só para ver, e some junto com o encontro.
   --------------------------------------------------------------------- */
IF COL_LENGTH('dbo.reunioes', 'discipulado_encontro_id') IS NULL
    ALTER TABLE dbo.reunioes ADD discipulado_encontro_id INT NULL
        CONSTRAINT fk_reunioes_disc_encontro REFERENCES dbo.discipulado_encontros(id) ON DELETE CASCADE;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_reunioes_disc_encontro')
    CREATE INDEX ix_reunioes_disc_encontro ON dbo.reunioes (discipulado_encontro_id);
GO
-- Os encontros que já estavam marcados ganham o compromisso na Agenda (só os que ainda vêm)
DECLARE @mdisc INT = (SELECT TOP 1 id FROM dbo.ministerios WHERE nome = N'Discipulado');
IF @mdisc IS NOT NULL
BEGIN
    INSERT INTO dbo.reunioes (ministerio_id, titulo, inicio, fim, local, descricao, cancelada, discipulado_encontro_id)
    SELECT @mdisc,
           LEFT(ISNULL(NULLIF(d.nome, N''),
                N'Grupo de ' + ISNULL(LEFT(dp.nome, CHARINDEX(' ', dp.nome + ' ') - 1), N'um discipulador')), 150),
           z.ini, DATEADD(MINUTE, 90, z.ini), e.local, e.tema,
           CASE WHEN e.situacao = 'nao_aconteceu' THEN 1 ELSE 0 END, e.id
      FROM dbo.discipulado_encontros e
      JOIN dbo.discipulados d ON d.id = e.discipulado_id
      LEFT JOIN dbo.pessoas dp ON dp.id = d.discipulador_id
      CROSS APPLY (SELECT DATEADD(MINUTE, DATEDIFF(MINUTE, 0, CAST(ISNULL(e.hora, '19:00') AS TIME)), CAST(e.data AS DATETIME2(0))) AS ini) z
     WHERE e.data >= CAST(DATEADD(HOUR, -3, GETUTCDATE()) AS DATE)
       AND NOT EXISTS (SELECT 1 FROM dbo.reunioes r WHERE r.discipulado_encontro_id = e.id);
    INSERT INTO dbo.reuniao_pessoa (reuniao_id, pessoa_id)
    SELECT r.id, x.pessoa_id
      FROM dbo.reunioes r
      JOIN dbo.discipulado_encontros e ON e.id = r.discipulado_encontro_id
     CROSS APPLY (SELECT m.pessoa_id FROM dbo.discipulado_membros m WHERE m.discipulado_id = e.discipulado_id
                  UNION SELECT d2.discipulador_id FROM dbo.discipulados d2 WHERE d2.id = e.discipulado_id AND d2.discipulador_id IS NOT NULL) x
      JOIN dbo.pessoas p ON p.id = x.pessoa_id AND p.cd_status = 1
     WHERE e.data >= CAST(DATEADD(HOUR, -3, GETUTCDATE()) AS DATE)
       AND NOT EXISTS (SELECT 1 FROM dbo.reuniao_pessoa rp WHERE rp.reuniao_id = r.id AND rp.pessoa_id = x.pessoa_id);
END
GO
