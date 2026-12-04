# Animalec

Aplicação web sobre animais, feita na UC de Programação Web Avançada (MEIW). Esta entrega (Tarefa 3.2) põe a aplicação a funcionar com uma cópia local da base de dados da UC, corrige o front-end, completa patrocinadores e especialistas (incluindo ativar/desativar), documenta a API e acrescenta `Dockerfile` e Compose.

- **Front-end:** Vue 2 (Vue CLI 4, Vuex, Vue Router, Bootstrap-Vue), porta **8081**.
- **Back-end:** Node/Express, Mongoose 5 e JWT, porta **8080**.
- **Base de dados:** MongoDB (base `test`) em Docker, porta **27017**.

## Estrutura do repositório

| Pasta / ficheiro | Conteúdo |
|---|---|
| `Back-end_Animalec/` | API REST |
| `Front-end_Animalec/` | Aplicação Vue 2 (`src/api/`, `src/store/`, `src/views/`, `src/components/`) |
| `docs/api/` | Documentação da API, coleção e *environment* Postman |
| `docs/wireframes/`, `docs/mockups/` | Wireframes e mockups (draw.io e PDF A4) |
| `Front-end_Animalec/public/prototipos/` | Protótipos HTML5 estáticos |
| `Dockerfile`, `docker/nginx.conf`, `docker-compose.yml`, `.env.example` | Imagens, serviços e modelo de variáveis |

## Replicar e correr (npm + MongoDB em Docker)

Pré-requisitos: Node 20 com npm e Docker com Compose. O MongoDB corre num contentor.

```
# 1. Base de dados (esperar pelo estado healthy)
docker compose up -d mongo
docker compose ps

# 2. Copiar a base da UC (URI do enunciado no lugar do marcador) para a base test local
docker compose exec -T mongo sh -c 'mongodump --uri="$0" --archive | mongorestore --archive' '<URI_DA_BD_DA_UC>'

# 3. Back-end (http://localhost:8080 mostra "ANIMALEC API")
cd Back-end_Animalec && npm install && npm start

# 4. Front-end (http://localhost:8081), noutro terminal
cd Front-end_Animalec && npm install
NODE_OPTIONS=--openssl-legacy-provider npm run serve   # ou npm run build (gera dist/)
```

O `NODE_OPTIONS=--openssl-legacy-provider` é necessário em Node 17+ porque o Vue CLI 4 usa webpack 4. Os dumps não vão para o Git (`*.archive` e `dump/` estão no `.gitignore`).

## Variáveis de ambiente

| Variável | Onde | Omissão |
|---|---|---|
| `MONGODB_URI` | back-end | `mongodb://localhost:27017/test` |
| `SMTP_SERVICE`, `SMTP_USER`, `SMTP_PASS` | back-end (envio de emails com `nodemailer`) | `Gmail`, vazio, vazio |
| `VUE_APP_API_URL` | front-end (em `serve`/`build`) | `http://localhost:8080` |
| `API_URL` | argumento do `docker build` (vira `VUE_APP_API_URL`) | `http://localhost:8080` |

Com npm as variáveis vêm da *shell* (`MONGODB_URI=... npm start`). O `.env` (`cp .env.example .env`) só é lido pelo Docker Compose e fica fora do Git e das imagens. Sem SMTP tudo funciona exceto o envio de emails.

## Executar em Docker

```
docker compose up -d --build
```

| Serviço | Porta | Notas |
|---|---|---|
| `mongo` | 27017 | Dados no volume `animalec-mongo-data` |
| `backend` | 8080 | Usa `mongodb://mongo:27017/test` |
| `frontend` | 8081 | Nginx a servir o `dist/`, com *fallback* para `index.html` (router em modo *history*) |

- A cópia da base da UC (passo 2 acima) faz-se da mesma forma.
- `API_URL` é `localhost` porque quem chama a API é o browser; fica gravado no *build* (`--build-arg API_URL=...` para outro anfitrião).
- Não correr os contentores `backend`/`frontend` ao mesmo tempo que o npm (mesmas portas).
- `docker compose down` mantém os dados; `docker compose down -v` apaga o volume.
- Imagens isoladas: `docker build --target backend -t animalec-backend .` (idem com `frontend`).

## Utilizadores de teste

O enunciado indica `admin` / `admin`, mas esse utilizador **não existe** nos dados restaurados e este repositório não o cria. É preciso criar um administrador de teste, por exemplo com `POST /users` e `type: "admin"` (ver `docs/api/README.md`). O token e o perfil ficam no `localStorage` (`user_token`, `user_profile`); um token expirado é descartado.

## Onde está cada entregável

| Entregável | Localização |
|---|---|
| Wireframes (browser 1280 px / mobile 375 px) | `docs/wireframes/{sponsors,experts}.drawio`, `docs/wireframes/wireframes.pdf` |
| Mockups | `docs/mockups/{sponsors,experts}.drawio`, `docs/mockups/mockups.pdf` |
| Protótipos HTML5 (abrem diretamente ou em `http://localhost:8081/prototipos/`) | `Front-end_Animalec/public/prototipos/{sponsors,experts}.html` |
| Vistas de patrocinadores e especialistas | `Front-end_Animalec/src/views/{sponsors,experts}/`, `src/components/{SponsorForm,ExpertForm,AnimalPicker,AnimalSponsors,AnimalExperts}.vue` |
| Documentação da API e coleção Postman | `docs/api/` (ver `docs/api/README.md`) |
| Dockerfile e Compose | `Dockerfile`, `docker/nginx.conf`, `.dockerignore`, `docker-compose.yml` |

## Correções no front-end

- Login reposto do `localStorage` ao recarregar; estilos corrigidos nas rotas aninhadas; `/admin/animals/add` acessível.
- Animais sem fotografia ou vídeo já não falham; adicionar animal só com fotografia funciona.
- HTML do modal de detalhe da lista de animais escapado (`src/utils/escape.js`); o login, `GET /auth` e as respostas de `POST`/`PUT /users` deixaram de devolver o hash e a `private_key` (`user.serializer.js`).
- Email de patrocinador repetido dá 409 `SponsorEmailExists` em vez de 500.
- Especialistas de um grupo aparecem nos animais desse grupo (`$or`).
- Coluna **ESTADO** e botão ATIVAR/DESATIVAR nas listas de patrocinadores e especialistas.
- Editar perfil volta a gravar; recarregar (F5) uma página de detalhe volta à lista em vez de ficar em branco.

## Modelo de dados e decisões

- Sponsor—Animal N:M (`sponsor.animals[]`); Expert—Animal N:M (`expert.specialization.animals[]`); Expert—Grupo N:M (`expert.specialization.groups[]`, enum `anfibio`, `ave`, `mamifero`, `peixe`, `reptil`). O modelo `Animal` não foi alterado; `group` faz de família e o documento `Animal` de espécie.
- O servidor valida emails, URLs, ids de animais e grupos, e exige pelo menos um grupo ou animal no especialista. Os erros de negócio respondem **409** (email repetido) ou **422** (animal inexistente, especialista sem grupo nem animal); a validação dos campos mantém o **406** da API base. O 409 é um conflito com o estado atual (unicidade do email) e o 422 uma regra de negócio que falha num pedido bem formado; o 406 da validação é herdado e, a rigor, um 400 seria mais correto, porque o 406 é de negociação de conteúdo (`Accept`).
- `active` só muda por `activate`/`deactivate`. As vistas por animal `GET /animals/:id/sponsors` e `/experts` (exigem sessão, como o resto da API) devolvem só registos ativos e sem email.
- Detalhes dos endpoints e códigos em `docs/api/README.md`.

## Coleções partilhadas com outros alunos

As coleções `sponsors` e `experts` da base da UC são partilhadas com outros alunos; os meus dados de teste têm o prefixo `JoshuaAlves-`. Consequências:

- Registos sem `active` contam como **ativos** (consulta `active: { $ne: false }`).
- O email do patrocinador é único (`unique: true`) e comparado sem distinguir maiúsculas, incluindo emails de outros alunos (409 `SponsorEmailExists`).
- Ids de animais inexistentes nos registos guardados são ignorados pelo `populate` nas leituras. Ao gravar pela API são rejeitados (422 `AnimalNotFound`) e, ao editar no front-end, só são reenviados os ids que existem, por isso os pendentes desaparecem quando o registo é gravado.
- O `PUT` grava só os campos previstos com `$set`, sem apagar campos extra.

## Limitações conhecidas

Já existiam ou ficaram fora do âmbito; não foram alteradas.

- **Segurança:** `GET /users` e `GET /users/:id` devolvem o hash da palavra-passe e a `private_key` a qualquer autenticado.
- **Segurança:** `POST /users` é público e aceita `type` (qualquer pessoa se regista como admin); `PUT /users/:id` deixa qualquer autenticado alterar outro utilizador, incluindo o `type`.
- **Segurança:** as rotas de Sponsors e Experts usam só `checkAuth`, como as restantes entidades da API: confirma a sessão mas não distingue papéis. Qualquer utilizador autenticado pode criar, editar, apagar, ativar e desativar registos, e `GET /sponsors` e `GET /experts` devolvem o documento completo (incluindo o email). Um 403 para quem não é administrador só seria efetivo depois de corrigir `POST /users` e `PUT /users/:id` (ponto anterior); ficou fora do âmbito para manter o comportamento base da API.
- **Segurança:** há saídas de HTML sem escape herdadas (comentários e vídeo em `Animal.vue`, listas de utilizadores, perguntas e quizzes, `v-html` em `Quiz.vue`), por isso um comentário malicioso pode executar código no browser de quem o vê. `POST /emails` é público e, com SMTP configurado, envia email para o endereço indicado no pedido.
- **Segurança:** `GET /animals` passa `req.query` diretamente a `Animal.find` (o mesmo acontece em `GET /users`, `/quizzes`, `/questions` e `/users/levels`).
- `/ranking` avisa de chaves repetidas com nomes de utilizador iguais; o formulário de animal repete `id="txtPhoto"`.
- `npm run lint` dá cerca de 900 avisos de formatação (`prettier/prettier`), a maior parte em código original e alguns em ficheiros desta tarefa; nenhum erro.
- O token JWT expira ao fim de 15 000 s.

## Segredos

- O repositório não contém a ligação à base da UC, palavras-passe nem contas de email; os valores sensíveis vêm do ambiente ou do `.env`.
- As credenciais do MongoDB Atlas e do Gmail que estavam no `config/config.js` da Tarefa 3.1 **continuam no histórico do Git desse repositório** e devem ser **rodadas** por quem as gere (vêm do código original do Animalec).
- A URI da base da UC só aparece aqui como `<URI_DA_BD_DA_UC>`; não a escrever em ficheiros, scripts nem commits.
