# CRUD de Funcionários

Aplicação web para cadastrar, consultar, editar e excluir funcionários.
Antes de salvar, a interface exibe os dados para revisão. A exclusão também
exige confirmação.

## Como executar

O ambiente de desenvolvimento usa Docker e Docker Compose para executar
a interface, a API e o MongoDB com as mesmas versões no Linux, Windows e
macOS. O Yarn 4 instala as dependências durante a construção das imagens.
Não é preciso instalar Node.js, Yarn ou MongoDB na máquina.

### 1. Prepare o ambiente

No Windows e no macOS, use o Docker Desktop. No Windows, selecione
containers Linux. No Linux, você também pode usar o Docker Engine com
o plugin Compose. Com o Docker em execução, confira se os dois comandos
respondem sem erros.

```sh
docker info
docker compose version
```

Se ainda não tiver o projeto, clone o repositório com Git.

```sh
git clone https://github.com/calegariluisfernando/crud-employees.git
cd crud-employees
```

Execute os próximos comandos na raiz do projeto, onde está o arquivo
`docker-compose.development.yaml`.

### 2. Configure o MongoDB

Se já tiver um `.env`, preserve o arquivo e as credenciais existentes.
Na primeira execução, copie [`.env.example`](.env.example) para `.env`.

**Linux e macOS**

```sh
if [ ! -f .env ]; then cp .env.example .env; fi
chmod 600 .env
```

**Windows (PowerShell)**

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Abra o `.env` e preencha **apenas as duas senhas** para usar a configuração
padrão. Gere uma senha diferente para cada usuário com um gerenciador de
senhas ou execute `openssl rand -hex 32` duas vezes se tiver o OpenSSL.
Guarde as senhas no `.env` local e mantenha o `.env.example` sem credenciais.

| Variável | Finalidade |
| --- | --- |
| `MONGO_ROOT_PASSWORD` | Senha do administrador, usada apenas pelo serviço MongoDB. |
| `MONGO_APP_PASSWORD` | Senha do usuário da API, com permissão de leitura e escrita no banco da aplicação. |

O Compose monta a conexão `mongodb://mongodb:27017/employees` a partir do
nome do serviço e de `MONGO_DATABASE`. A API recebe o usuário
(`MONGO_APP_USERNAME`) e a senha separadamente. A porta do banco fica
restrita à rede interna do Compose.

### 3. Inicie os serviços

```sh
docker compose -f docker-compose.development.yaml up -d --build
docker compose -f docker-compose.development.yaml ps
```

Aguarde até que `api` e `mongodb` apareçam como `healthy` e a `gui` esteja
em execução. Abra a interface em **[http://localhost:5173](http://localhost:5173)**.
Um banco novo começa com a lista vazia.

| Verificação | Resultado esperado |
| --- | --- |
| [API em execução](http://localhost:3000/v1/health/live) | HTTP 200 enquanto a API estiver respondendo, mesmo se o banco estiver indisponível. |
| [Conexão com o MongoDB](http://localhost:3000/v1/health/ready) | HTTP 200 com `"database": "ok"` quando a conexão estiver pronta. |
| [Lista de funcionários](http://localhost:3000/v1/employees) | Lista em JSON, inicialmente `[]`. |

Durante a inicialização, `/v1/health/ready` pode retornar 503 enquanto o
MongoDB cria os usuários. Se o problema persistir, consulte os logs.

```sh
docker compose -f docker-compose.development.yaml logs --tail=100 api mongodb gui
```

Se uma porta já estiver em uso, altere `GUI_PORT` (5173) ou `APP_PORT` (3000)
no `.env`, repita o comando de inicialização e use a nova porta nos links
acima. Entre containers, a API continua em `http://api:3000`.

### 4. Encerre o ambiente

```sh
docker compose -f docker-compose.development.yaml down
```

Esse comando remove os containers e preserva os registros no volume
`mongodb_data`. Para voltar a trabalhar, repita o comando de inicialização.
**A opção `-v` também remove o volume e apaga os dados locais.**

## Decisões técnicas

A API em [`api/`](api/) usa Node.js 24, TypeScript e Express. A organização
das classes segue um padrão inspirado no Laravel, que já utilizo há bastante
tempo. Essa divisão mantém as regras de negócio coesas e facilita ampliar a
API sem concentrar validação, acesso ao banco e respostas HTTP no controller.

A estrutura inicial da API (bootstrap, exceções, middlewares e configuração)
partiu um template meu

No cadastro, por exemplo, a requisição `POST /v1/employees` percorre quatro etapas.

1. [EmployeeRequest](api/src/app/Http/Requests/EmployeeRequest.ts) estende
   `FormRequest` e valida os campos com Zod antes de chamar o controller.
2. [EmployeeController](api/src/app/Http/Controllers/EmployeeController.ts)
   encaminha os dados validados ao serviço e monta a resposta HTTP.
3. [EmployeeService](api/src/app/Services/EmployeeService.ts) aplica as
   regras de negócio e coordena a gravação.
4. O modelo [Employee](api/src/app/Models/Employee.ts) define o esquema
   e dá acesso ao MongoDB 9.0 por meio do Mongoose.

A interface em [`gui/`](gui/) usa HTML, Bootstrap e jQuery. O Moment.js
calcula os dias e as horas no navegador durante o preenchimento do formulário.
A API faz a filtragem, a ordenação e a paginação para que a interface receba
somente os registros da página solicitada.

Durante o desenvolvimento, o Node.js reinicia a API ao detectar alterações
em `api/src` e o Vite atualiza a interface ao detectar mudanças em `gui/src`.
Após alterar dependências, repita o comando de inicialização com `--build`.

## Filtros, ordenação e paginação

Use **Filtrar** para combinar nome, situação, fechamento e período de admissão.
As duas datas do intervalo são inclusivas. Para ordenar, use **Ordenar por**
ou clique nos títulos **Nome** e **Admissão**. **Limpar** remove os filtros
e restaura a ordem da admissão mais antiga para a mais recente.

Se houver filtros pendentes, **Anterior** e **Próxima** aplicam os novos
critérios e voltam à primeira página. Com um intervalo de datas inválido,
a tabela mantém a última ordenação aplicada.

A cada consulta, a API informa o total de funcionários que atendem aos filtros
e a quantidade de páginas nos cabeçalhos `X-Total-Count` e `X-Total-Pages`.
Use **Atualizar** para voltar à primeira página e consultar a lista novamente.

`GET /v1/employees?page=2` retorna a segunda página, com até 20 registros.
O parâmetro `page` aceita inteiros positivos e vale 1 quando omitido.
Mantenha os filtros e a ordenação ao mudar de página.
O ID desempata registros com o mesmo nome ou data de admissão.

Os filtros aceitos são `name`, `status` (`active` ou `dismissed`), `closingPeriod`,
`admissionFrom` e `admissionTo` (datas em `YYYY-MM-DD`). A ordenação aceita
`sort=admissionDate` ou `sort=name` e `order=asc` ou `order=desc`.

## Regras de negócio

- O nome do funcionário não pode conter números.
- A data de demissão é opcional.
- A data de demissão não pode ser anterior à admissão.
- O horário final não pode ser anterior ao inicial.
- O expediente deve iniciar e terminar no mesmo dia.
- Os dias trabalhados são calculados somente quando informada
  a data de demissão. A contagem inclui os dias de admissão e demissão.
- A periodicidade de fechamento pode ser mensal, bimestral,
  trimestral, semestral ou anual.

## Manutenção do ambiente

O Compose usa `/v1/health/ready` para verificar a API. A rota `/v1/health`
tem o mesmo comportamento. As variáveis `DB_*` controlam o pool de conexões
por processo e os prazos de acesso ao banco. Mantenha `SHUTDOWN_TIMEOUT_MS`
abaixo do prazo de parada do Compose (15 segundos).

### Volumes existentes

O MongoDB cria os usuários na primeira inicialização de um volume vazio.
Em volumes já inicializados, alterar o `.env` não recria usuários nem troca
senhas. Preserve as credenciais existentes. Para migrar um volume antigo
sem usuários ou retomar uma migração interrompida, faça um backup, inicie
o MongoDB com a nova configuração e execute o comando abaixo. O script
preserva os usuários existentes e cria os que faltam.

```bash
docker compose -f docker-compose.development.yaml exec mongodb mongosh --quiet --file /docker-entrypoint-initdb.d/init.js
```
