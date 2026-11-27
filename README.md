# Animalec

Aplicação web sobre animais, feita na UC de Programação Web Avançada (MEIW).

- **Front-end:** Vue 2 (Vue CLI 4, Vuex, Vue Router, Bootstrap-Vue), porta **8081**.
- **Back-end:** Node/Express com Mongoose 5 e autenticação JWT, porta **8080**.
- **Base de dados:** MongoDB (base `test`), local em Docker, porta **27017**.

Esta entrega (Tarefa 3.2) põe a aplicação a funcionar de ponta a ponta com uma cópia local da base de dados da UC, corrige o front-end, completa patrocinadores e especialistas (incluindo ativar/desativar), documenta a API (com coleção Postman) e acrescenta um `Dockerfile` e serviços no Compose.

## Estrutura do repositório

| Pasta / ficheiro | Conteúdo |
|---|---|
| `Back-end_Animalec/` | API REST (Express, Mongoose, JWT) |
| `Front-end_Animalec/` | Aplicação Vue 2 (`src/api/` fala com a API, `src/store/` é o Vuex, `src/views/` e `src/components/` as páginas) |
| `docs/api/` | Documentação da API, coleção Postman e *environment* |
| `docs/wireframes/`, `docs/mockups/` | Entregáveis da Tarefa 3.1 b (draw.io e PDF A4) |
| `Front-end_Animalec/public/prototipos/` | Protótipos HTML5 estáticos da Tarefa 3.1 b |
| `Dockerfile`, `.dockerignore`, `docker/nginx.conf` | Imagens do back-end e do front-end |
| `docker-compose.yml` | Serviços `mongo`, `backend` e `frontend` |
| `.env.example` | Modelo das variáveis de ambiente (copiar para `.env`) |

## Pré-requisitos

- Node 20 e npm
- Docker com Compose (Docker Desktop ou OrbStack)

Não é preciso instalar o MongoDB na máquina: corre num contentor.

## Como replicar e correr (npm + MongoDB em Docker)

1. Arrancar a base de dados e esperar pelo estado `healthy`:

   ```
   docker compose up -d mongo
   docker compose ps
   docker compose exec mongo mongosh --quiet --eval "db.adminCommand('ping')"
   ```

2. Copiar os dados da base da UC para a base `test` do contentor. A URI da base da UC consta no enunciado da UC e é colada no lugar do marcador (como as duas bases se chamam `test`, não é preciso mapear nomes):

   ```
   docker compose exec -T mongo sh -c 'mongodump --uri="$0" --archive | mongorestore --archive' '<URI_DA_BD_DA_UC>'
   ```

   Não guardar dumps no repositório (`*.archive` e `dump/` estão no `.gitignore`). Para ver os dados pode usar-se o DBeaver ou o `mongosh` em `localhost:27017`.

3. Back-end (porta 8080):

   ```
   cd Back-end_Animalec
   npm install
   npm start
   ```

   Em `http://localhost:8080` deve aparecer a mensagem "ANIMALEC API".

4. Front-end (porta 8081). Com Node 20 o webpack 4 do Vue CLI 4 precisa da opção de OpenSSL legacy:

   ```
   cd Front-end_Animalec
   npm install
   NODE_OPTIONS=--openssl-legacy-provider npm run serve   # desenvolvimento
   NODE_OPTIONS=--openssl-legacy-provider npm run build   # produção (gera dist/)
   npx vue-cli-service lint --no-fix                      # lint sem alterar ficheiros
   ```

5. Abrir `http://localhost:8081` e fazer login.

## Variáveis de ambiente

| Variável | Onde | Para que serve | Omissão |
|---|---|---|---|
| `MONGODB_URI` | back-end | Ligação ao MongoDB | `mongodb://localhost:27017/test` |
| `SMTP_SERVICE` | back-end | Serviço de email do `nodemailer` | `Gmail` |
| `SMTP_USER` | back-end | Conta de email que envia as mensagens | vazio |
| `SMTP_PASS` | back-end | Palavra-passe dessa conta | vazio |
| `VUE_APP_API_URL` | front-end (em *build*/`serve`) | Endereço da API que o browser chama | `http://localhost:8080` |
| `API_URL` | `docker build` (argumento) | Valor de `VUE_APP_API_URL` na imagem do front-end | `http://localhost:8080` |

- Com `npm` as variáveis lêem-se do ambiente da *shell* (por exemplo `MONGODB_URI=... npm start`). O ficheiro `.env` **só é lido pelo Docker Compose** (serviço `backend`), nunca vai para o Git nem para as imagens (`.gitignore` e `.dockerignore`).
- Sem `SMTP_USER`/`SMTP_PASS` a aplicação corre normalmente; só o envio de emails não funciona.
- Para usar `.env`: `cp .env.example .env` e preencher.

## Executar em Docker

Tudo (base de dados, back-end e front-end) com um comando:

```
docker compose up -d --build
```

| Serviço | Porta | Notas |
|---|---|---|
| `mongo` | 27017 | Dados no volume `animalec-mongo-data` |
| `backend` | 8080 | Liga-se a `mongodb://mongo:27017/test` (nome do serviço na rede do Compose) |
| `frontend` | 8081 | Nginx a servir o `dist/`, com *fallback* para `index.html` porque o router usa o modo *history* |

As imagens também se podem construir separadamente, por *target* do mesmo `Dockerfile`:

```
docker build --target backend  -t animalec-backend  .
docker build --target frontend -t animalec-frontend .
```

- **Porque é que `API_URL` é `localhost`:** quem chama a API é o **browser** do utilizador, não o contentor do front-end. O endereço fica gravado no JavaScript durante o *build*; para outro anfitrião é preciso reconstruir a imagem com `--build-arg API_URL=http://outro-anfitriao:8080`.
- Não correr ao mesmo tempo os contentores `backend`/`frontend` e o `npm start`/`npm run serve`: usam as mesmas portas 8080 e 8081.
- `docker compose stop backend frontend` pára as aplicações e deixa a base de dados a correr.
- `docker compose down` remove os contentores e **mantém os dados** (volume).
- `docker compose down -v` remove também o volume, ou seja, **apaga os dados** da base local (é preciso repetir a cópia da base da UC).

## Utilizadores de teste

Como indicado no enunciado da UC, o utilizador de teste é `admin` / `admin` (tipo `admin`). Este repositório **não cria** esse utilizador: ele existe (ou não) na base de dados copiada da UC. Se não existir na cópia, é preciso criar um administrador à parte, por exemplo através de `POST /users` com `type: "admin"` (ver `docs/api/README.md`).

Depois do login, o token JWT e o perfil ficam no `localStorage` (`user_token`, `user_profile`); um token expirado é descartado ao abrir a aplicação.

## O que foi feito na Tarefa 3.2

### Front-end funcional (correções)

| Problema | Correção |
|---|---|
| Login perdido ao recarregar a página | O token e o perfil são repostos do `localStorage` (e descartados se o token expirou) |
| Estilos em falta nas rotas aninhadas | `animalec.css` ligado em `public/index.html` com `BASE_URL` |
| `/admin/animals/add` inalcançável | Rota declarada antes de `/admin/animals/:animalId` |
| Páginas de animais sem fotografia ou vídeo falhavam | Imagem e botão de vídeo só aparecem se houver ligação; o formulário de edição também aceita animais sem ligações |
| HTML sem escape no detalhe do animal (`$fire({html})`) | Os valores vindos da API passam por `escapeHtml` (`src/utils/escape.js`) |
| Login devolvia o hash da palavra-passe e a `private_key` | O back-end só envia o utilizador sem esses campos (`user.serializer.js`) |
| Email de patrocinador duplicado dava 500 | Responde 406 `SponsorEmailExists` e o formulário mostra "Já existe um patrocinador com este email." |
| Especialistas ligados só a um grupo não apareciam | `getByAnimal` usa `$or` (animal explícito **ou** grupo do animal) |
| Sem ativar/desativar na interface | Coluna **ESTADO** e botão ATIVAR/DESATIVAR (com confirmação) nas listas de patrocinadores e especialistas |
| Percurso por todas as vistas | Ver abaixo (outras correções) |

Outras correções encontradas ao percorrer todas as vistas:

- **Editar perfil** não gravava: a data de nascimento vinha em formato ISO e o campo `date` ficava vazio e obrigatório; a palavra-passe escrita ficava no estado e a mensagem de sucesso não aparecia.
- **Adicionar animal** só com fotografia falhava, porque enviava ligações de vídeo e som vazias.
- **Recarregar** (F5) uma página de detalhe (editar animal, utilizador, quiz ou questão, e a página pública de um animal) deixava a página em branco, porque a *store* está vazia. Agora volta à lista correspondente.

### Patrocinadores e especialistas

CRUD completo, vista pública na página do animal (só registos ativos e sem email), ativar/desativar e validação no servidor (ver as secções seguintes e `docs/api/README.md`).

### API

`docs/api/README.md` descreve todos os endpoints (método, caminho, autenticação, corpo, códigos), tem exemplos `curl` com `$TOKEN` e explica como o front-end fala com o servidor (`src/api/*.js`). Em `docs/api/` estão também a **coleção Postman v2.1** (`Animalec.postman_collection.json`) e o *environment* (`local.postman_environment.json`, com `baseUrl` e `token` sem segredos). Para usar: importar os dois ficheiros no Postman, escolher o *environment* `local` e correr primeiro `Autenticação > Login` (o *script* de teste guarda o token).

## Modelo de dados e cardinalidades (Tarefa 3.1 b)

| Relação | Cardinalidade | Onde fica guardada |
|---|---|---|
| Sponsor — Animal | N:M | `sponsor.animals[]` (ObjectId de animais) |
| Expert — Animal | N:M | `expert.specialization.animals[]` |
| Expert — Grupo | N:M | `expert.specialization.groups[]` (enum: `anfibio`, `ave`, `mamifero`, `peixe`, `reptil`) |

- O modelo `Animal` **não foi alterado**.
- O grupo é um enum e não uma entidade. O Animalec só tem `group` (nível superior) e o documento `Animal` (nível da espécie), e a especialização do expert usa esses dois níveis. Como o resumo teórico fala em "espécie ou família", `group` faz de família e o documento `Animal` de espécie.
- O servidor valida emails e URLs, ids de animais existentes, grupos dentro do enum e exige que o expert tenha pelo menos um grupo **ou** um animal. Os grupos dos animais na base da UC não têm acentos, e o servidor normaliza o grupo antes de comparar.
- Todas as rotas exigem JWT. As rotas públicas da página de um animal devolvem só registos ativos e sem email: `GET /animals/:id/sponsors` (`name`, `type`, `logo`, `website`) e `GET /animals/:id/experts` (`name`, `title`, `institution`, `photo`, `website`).

## Onde está cada entregável

| Entregável | Localização |
|---|---|
| Wireframes (draw.io, 8 páginas por entidade: menu, listagem, formulário, detalhe × browser 1280 px / mobile 375 px) | `docs/wireframes/{sponsors,experts}.drawio` (PDF A4 em `docs/wireframes/wireframes.pdf`) |
| Mockups (mesmas 8 páginas, com cores e tipos de letra reais do Animalec) | `docs/mockups/{sponsors,experts}.drawio` (PDF A4 em `docs/mockups/mockups.pdf`) |
| Protótipos HTML5 estáticos, ligados a partir do Admin | `Front-end_Animalec/public/prototipos/{sponsors,experts}.html` (em `/prototipos/sponsors.html` e `/prototipos/experts.html`) |
| Vistas funcionais de patrocinadores e especialistas | `Front-end_Animalec/src/views/{sponsors,experts}/`, `src/components/{SponsorForm,ExpertForm,AnimalPicker,AnimalSponsors,AnimalExperts}.vue` |
| Aplicação a correr com a base de dados da UC copiada para o MongoDB local | secção "Como replicar e correr" |
| Documentação da API e coleção Postman | `docs/api/` |
| Dockerfile e serviços de Compose | `Dockerfile`, `docker/nginx.conf`, `.dockerignore`, `docker-compose.yml` |

Os PDF foram gerados a partir dos `.drawio` com o draw.io (A4) e os wireframes são em tons de cinzento. Os protótipos estáticos não precisam de back-end nem de front-end: basta abrir o ficheiro HTML (os tipos de letra e os ícones vêm de CDN, por isso é preciso Internet). Com o front-end a correr também abrem em `http://localhost:8081/prototipos/sponsors.html` e `.../experts.html`.

## Decisões

- Os erros de validação de negócio (animal inexistente, especialista sem especialização, email de patrocinador repetido) respondem **406**, tal como os ids e emails inválidos já existentes.
- Uma lista pública vazia devolve 200 e a vista mostra "Sem … associados".
- `active` só muda por `activate` ou `deactivate`; o `PUT` exige o payload completo validado, com lista de campos permitidos. As respostas de ativar, desativar e remover não têm `body`.
- No objeto `auth`, o `PUT /users/:id` só escreve o nome de utilizador e uma palavra-passe nova em texto (que é cifrada); ignora um hash enviado de volta, para o perfil não poder substituir a chave privada nem gravar um hash por cima.
- Ao recarregar uma página de detalhe volta-se à lista (um *guard* no router), em vez de ir buscar os dados em cada uma das seis vistas originais: uma alteração pequena em vez de mexer em vários componentes do livro.
- A imagem do front-end compila em `node:20-alpine` (as dependências são só JavaScript), o que poupa espaço em disco face a `node:20`.
- O `package-lock.json` do front-end ganhou a entrada `jquery@3.8.0` (dependência *peer* do Bootstrap) para o `npm ci` do Docker funcionar.
- A semântica HTML5 usa `<main>` em `App.vue`, `section[aria-labelledby]`, `nav[aria-label]`, tabelas com `caption` e `th scope`, `fieldset` e `legend`, `label for`, inputs `email`, `url` e `date`, e ícones `aria-hidden`. Os botões de ativar/desativar têm `aria-label` com o nome da entidade.

## Coleções partilhadas com outros alunos

A base da UC já traz as coleções `sponsors` e `experts`, preenchidas por outros alunos com campos que nem sempre coincidem com os deste projeto. Mantive esses nomes, porque o enunciado manda correr o projeto sobre essa base (`test`) e as entidades da Tarefa 3.1 chamam-se assim. Os dados de teste que criei levam o prefixo `JoshuaAlves-`, para se distinguirem dos dos outros.

O que isto implica:

- **Campo `active` em falta.** Há registos antigos sem `active`. Contam como **ativos**: aparecem como "Ativo" na listagem de administração e também na página pública do animal (a consulta é `active: { $ne: false }`; só `active: false` os esconde).
- **Email único.** O modelo de patrocinador declara `unique: true` no email, por isso o índice único é criado também numa base nova (a base da UC já o tem). Além disso, o servidor compara os emails sem distinguir maiúsculas de minúsculas e responde 406 `SponsorEmailExists`, o que inclui emails já usados por patrocinadores de outros alunos.
- **Ids de animais que não existem.** Alguns patrocinadores e especialistas de outros alunos referem animais que não estão nesta base. O `populate` ignora-os sem erro e não são alterados nem apagados.
- **Campos extra.** O `PUT` só grava os campos previstos (`$set`), por isso editar um registo não apaga campos desconhecidos que ele já tinha.

## Limitações conhecidas

Estas limitações já existiam ou ficaram fora do âmbito da tarefa; não foram alteradas.

- `GET /users` e `GET /users/:id` continuam a devolver o hash da palavra-passe e a `private_key` de cada utilizador (só o login e a edição foram corrigidos). Qualquer utilizador autenticado consegue ler esses dados.
- `POST /users` não exige autenticação e aceita `type`, por isso qualquer pessoa pode registar-se como administrador. O `PUT /users/:id` também deixa qualquer utilizador autenticado alterar outro utilizador (incluindo o `type`).
- `GET /animals` passa `req.query` diretamente a `Animal.find`.
- O `/ranking` mostra um aviso de chaves repetidas se houver dois utilizadores com o mesmo nome (acontece nos dados da UC).
- O formulário de adicionar animal usa o mesmo `id="txtPhoto"` nos campos de fotografia e vídeo.
- O `npm run lint` devolve cerca de 900 avisos, todos de formatação (`prettier/prettier`) em código dos livros da UC; não há erros. Não foram corrigidos para não alterar ficheiros originais sem necessidade.
- O token JWT expira ao fim de 15 000 s; depois disso é preciso fazer login outra vez.

## Segredos

- Este repositório não contém ligações à base de dados da UC, palavras-passe nem contas de email. As variáveis sensíveis vêm do ambiente ou do `.env` (fora do Git e fora das imagens).
- As credenciais do MongoDB Atlas e da conta Gmail que estavam no `config/config.js` da Tarefa 3.1 **continuam no histórico do Git desse repositório** e devem ser **rodadas** (mudar as palavras-passe) e nunca reutilizadas.
- A URI da base de dados da UC só aparece neste README como o marcador `<URI_DA_BD_DA_UC>`. Não a escrever em ficheiros, scripts nem commits.
