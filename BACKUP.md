# Cópia de segurança do banco

O plano grátis do MonsterASP não faz cópia automática (isso é só no Premium). Então a Gestão do Hype tem duas cópias, as duas de graça e sem cartão:

1. **Todo dia, sozinha (GitHub):** às 3h da manhã o GitHub copia todos os dados, tranca o arquivo com uma senha sua e guarda por 90 dias.
2. **De vez em quando, na mão (MonsterASP):** um arquivo `.bak` completo, pelo painel. Bom fazer antes de publicar uma versão grande.

## 1. Cópia automática (configurar uma vez)

### Passo 1: criar o usuário que só lê
No SSMS, conectado no banco oficial com o usuário principal:
1. Abra `sql/04_usuario_backup.sql`.
2. Troque a senha `TROQUE-por-uma-senha-forte-456!` por uma forte.
3. Rode (F5).

Esse usuário só consegue **ler**. Mesmo que a senha dele vazasse, ninguém apagaria nada com ela.

**Se der o erro 33233** ("You can only create a user with a password in a contained database"): o MonsterASP grátis não deixa criar usuários. Pule este passo e, no passo 3, use o **usuário principal** do banco (o mesmo `User Id` e `Password` do SQL_CONNECTION_STRING do Netlify). O script de cópia só faz leitura; o cuidado é que essa senha fica guardada como segredo no GitHub (escondida, nenhum log mostra, e cópias do repositório não recebem segredos).

### Passo 2: inventar a senha do arquivo
Escolha uma frase longa (pelo menos 16 letras), por exemplo quatro palavras soltas com números.
**Guarde num lugar seguro fora do computador** (gerenciador de senhas, papel na gaveta). Sem ela, ninguém abre as cópias, nem você.

### Passo 3: colocar os dois segredos no GitHub
No GitHub, no repositório Software-Hype: **Settings → Secrets and variables → Actions → New repository secret**.

| Nome | Valor |
|---|---|
| `BACKUP_SQL_CONNECTION_STRING` | `Server=SEU_SERVIDOR;Database=SEU_BANCO;User Id=hype_backup;Password=SENHA_DO_PASSO_1;Encrypt=True;TrustServerCertificate=True;` (o mesmo Server e Database do Netlify; sem o usuário só-leitura, User Id e Password do usuário principal) |
| `BACKUP_SENHA` | a senha do passo 2 |

Os segredos ficam escondidos: nem quem vê o repositório nem o registro das execuções mostram o que está ali.

### Passo 4: testar
A cópia começa a funcionar quando este arquivo chegar no `main`. Depois disso:
**Actions → Backup do banco → Run workflow → Run workflow**. Em um ou dois minutos aparece um tique verde.
Se der erro, o GitHub manda um e-mail para você (o mesmo acontece se a cópia da madrugada falhar).

## Onde ficam e como baixar
**Actions → Backup do banco →** clique numa execução **→ Artifacts →** `hype-backup-AAAA-MM-DD_03h00`.
Vem um `.zip` com o `.7z` dentro. Abra o `.7z` com o [7-Zip](https://www.7-zip.org) e digite a senha do passo 2. Dentro tem:
- `hype-dados.sql`: todos os dados (pessoas, fotos, presenças, escalas, financeiro, acessos...).
- `resumo.txt`: quantas linhas cada tabela tinha.

Cada cópia fica 90 dias e depois some sozinha. O repositório é público, mas o arquivo está trancado com AES-256: sem a senha é só um monte de bytes.

## Como voltar uma cópia
**Primeiro teste num banco de teste** (o `hype_teste` do seu computador, ver `sql/00_banco_de_teste.sql`), nunca direto no oficial.

1. Num banco vazio, rode `sql/01_estrutura.sql`.
2. Rode o `hype-dados.sql`. Ele **apaga o que estiver no banco** e coloca os dados da cópia no lugar.
   - Se o arquivo for grande demais para o SSMS abrir, use o prompt:
     `sqlcmd -S SERVIDOR -d BANCO -U USUARIO -P SENHA -f 65001 -i hype-dados.sql`
     (o `-f 65001` mantém os acentos).
3. No banco oficial, só faça isso se os dados se perderam de verdade, e com o usuário principal (o `hype_app` do site não tem permissão para isso, de propósito).

## 2. Cópia manual pelo painel do MonsterASP
1. Entre no painel (admin.monsterasp.net) → **Databases** → seu banco → **Backups**.
2. **Create BAK file**. Quando aparecer na lista, **Download**.
3. Guarde o `.bak` no seu computador ou Google Drive pessoal (não em pasta compartilhada: tem dados pessoais).

Para voltar um `.bak`: na mesma tela, **Restore** (deixe marcado "Create a safety backup of the current data first").
Ajuda oficial: [Backup](https://help.monsterasp.net/databases/mssql/backup) e [Restore](https://help.monsterasp.net/databases/mssql/restore).

---

© Arthur Ramon da Silva. Todos os direitos reservados.
