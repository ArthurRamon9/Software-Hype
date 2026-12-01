/* =====================================================================
   GESTÃO DO HYPE — Usuário só de leitura para a cópia de segurança
   © Arthur Ramon da Silva — Todos os direitos reservados.

   Rode UMA vez no SSMS, conectado no banco do sistema com o usuário principal.
   Antes, troque a senha abaixo por uma forte (e use a mesma no segredo
   BACKUP_SQL_CONNECTION_STRING do GitHub; veja BACKUP.md).

   Este usuário só consegue LER. Mesmo que a senha dele vazasse,
   ninguém conseguiria apagar nem mudar nada no banco com ela.
   ===================================================================== */
IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = 'hype_backup')
    CREATE USER hype_backup WITH PASSWORD = 'TROQUE-por-uma-senha-forte-456!';

ALTER ROLE db_datareader ADD MEMBER hype_backup;
DENY INSERT, UPDATE, DELETE, ALTER ON SCHEMA::dbo TO hype_backup;
GO
