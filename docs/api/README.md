# API do Animalec

Documentação da API REST do back-end (`Back-end_Animalec`, Node/Express/Mongoose). Por omissão corre em `http://localhost:8080`.

Ficheiros desta pasta:

| Ficheiro | Descrição |
| --- | --- |
| `Animalec.postman_collection.json` | Coleção Postman v2.1 (autenticação, animais, patrocinadores e especialistas), com testes simples em cada pedido |
| `local.postman_environment.json` | Ambiente Postman com `baseUrl=http://localhost:8080`, `username`/`password` do utilizador de teste e `token` vazio |

## Formato das respostas

Todas as respostas JSON têm a forma `{ "code", "http", "type", "body" }`:

| Campo | Significado |
| --- | --- |
| `code` | Código textual da mensagem (por exemplo `SponsorCreated`) |
| `http` | Estado HTTP (repetido no corpo) |
| `type` | `success` ou `error` |
| `body` | Dados devolvidos (um objeto, ou uma lista nos pedidos de listagem) |

Notas:

- As operações de **ativar**, **desativar** e **remover** respondem só com `{code,http,type}` (sem `body`).
- Os erros de validação dos campos (`406`) devolvem uma **lista** de erros do `express-validator`, não o formato acima.
- O corpo dos pedidos `POST`/`PUT` é JSON (`Content-Type: application/json`).

## Autenticação

1. `POST /auth` com `{ "username", "password" }`. Se estiver certo, o token JWT vem no **cabeçalho de resposta** `Authorization` e o utilizador (sem a hash da password nem a chave privada) vem em `body`.
2. Todos os outros pedidos desta documentação enviam esse token no cabeçalho `Authorization` (sem prefixo `Bearer`).
3. O token expira ao fim de 15000 segundos (cerca de 4 h 10 min). Depois disso a API responde `401 InvalidToken` e é preciso fazer login de novo.

```bash
# 1. Criar um utilizador de teste (só uma vez; o admin/admin do enunciado não existe nos dados restaurados).
#    Se já existir, a API responde 409 UsernameDuplicate.
curl -s -X POST http://localhost:8080/users -H 'Content-Type: application/json' -d '{
  "name":"JoshuaAlves Teste","type":"admin","birth_date":"2000-01-01","description":"Utilizador de teste",
  "location":{"city":"Lisboa","district":"Lisboa","country":"Portugal"},
  "auth":{"username":"JoshuaAlvesTeste","password":"Teste1234"}}'

# 2. Guardar o token numa variável de shell
TOKEN=$(curl -si -X POST http://localhost:8080/auth \
  -H 'Content-Type: application/json' \
  -d '{"username":"JoshuaAlvesTeste","password":"Teste1234"}' \
  | awk -F': ' 'tolower($1)=="authorization"{print $2}' | tr -d '\r')
```

## Endpoints

Todos exigem o cabeçalho `Authorization: <token>`, exceto os indicados.

### Autenticação

| Método | Caminho | Autenticação | Corpo | Respostas |
| --- | --- | --- | --- | --- |
| `POST` | `/auth` | não | `username` (alfanumérico), `password` | `200 LoginSuccess` (token no cabeçalho `Authorization`), `403 UsernamePasswordWrong`, `406` (validação) |
| `GET` | `/auth` | sim | — | `200 UserInfoRetrieved` (utilizador sem a hash da password nem a chave privada), `401 InvalidToken` |

### Animais

| Método | Caminho | Corpo | Respostas |
| --- | --- | --- | --- |
| `GET` | `/animals` | — | `200 AnimalFound` com a lista em `body` (uma lista vazia se não houver animais); aceita filtros na _query string_ (por exemplo `?group=ave`) |
| `GET` | `/animals/:id/sponsors` | — | `200 SponsorFound`: patrocinadores **ativos** do animal, só `name`, `type`, `logo`, `website` (sem email); animal sem patrocinadores ou inexistente: `body: []` |
| `GET` | `/animals/:id/experts` | — | `200 ExpertFound`: especialistas **ativos** associados ao animal **ou ao grupo do animal**, só `name`, `title`, `institution`, `photo`, `website` (sem email); animal inexistente: `body: []` |

### Patrocinadores (`/sponsors`)

| Método | Caminho | Corpo | Respostas |
| --- | --- | --- | --- |
| `GET` | `/sponsors` | — | `200 SponsorFound` (lista em `body`) |
| `GET` | `/sponsors/:id` | — | `200 SponsorFound`, `404 SponsorNotFound`, `406` (id inválido) |
| `POST` | `/sponsors` | ver abaixo | `201 SponsorCreated` (cabeçalho `location`), `422 AnimalNotFound`, `409 SponsorEmailExists`, `406` (validação) |
| `PUT` | `/sponsors/:id` | ver abaixo | `200 SponsorUpdated`, `404 SponsorNotFound`, `422 AnimalNotFound`, `409 SponsorEmailExists`, `406` (validação) |
| `DELETE` | `/sponsors/:id` | — | `200 SponsorDeleted`, `404 SponsorNotFound`, `406` (id inválido) |
| `PUT` | `/sponsors/activate/:id` | — | `200 Activated`, `404 SponsorNotFound`, `406` (id inválido) |
| `PUT` | `/sponsors/deactivate/:id` | — | `200 Deactivated`, `404 SponsorNotFound`, `406` (id inválido) |

Corpo de `POST`/`PUT /sponsors`:

| Campo | Obrigatório | Regra |
| --- | --- | --- |
| `name` | sim | texto não vazio |
| `email` | sim | email válido e **único** (sem distinguir maiúsculas de minúsculas); o próprio patrocinador pode manter o seu email ao ser editado |
| `type` | não | `empresa`, `instituicao` ou `particular` (`""` limpa o campo) |
| `website`, `logo` | não | URL `http`/`https` |
| `description` | não | texto |
| `since` | não | data ISO 8601 (`""` limpa o campo) |
| `animals` | não | lista de ids de animais; **todos têm de existir** |

### Especialistas (`/experts`)

| Método | Caminho | Corpo | Respostas |
| --- | --- | --- | --- |
| `GET` | `/experts` | — | `200 ExpertFound` (lista em `body`) |
| `GET` | `/experts/:id` | — | `200 ExpertFound`, `404 ExpertNotFound`, `406` (id inválido) |
| `POST` | `/experts` | ver abaixo | `201 ExpertCreated`, `422 NoSpecialization`, `422 AnimalNotFound`, `406` (validação) |
| `PUT` | `/experts/:id` | ver abaixo | `200 ExpertUpdated`, `404 ExpertNotFound`, `422 NoSpecialization`, `422 AnimalNotFound`, `406` (validação) |
| `DELETE` | `/experts/:id` | — | `200 ExpertDeleted`, `404 ExpertNotFound`, `406` (id inválido) |
| `PUT` | `/experts/activate/:id` | — | `200 Activated`, `404 ExpertNotFound`, `406` (id inválido) |
| `PUT` | `/experts/deactivate/:id` | — | `200 Deactivated`, `404 ExpertNotFound`, `406` (id inválido) |

Corpo de `POST`/`PUT /experts`:

| Campo | Obrigatório | Regra |
| --- | --- | --- |
| `name` | sim | texto não vazio |
| `email` | sim | email válido |
| `title`, `institution`, `bio` | não | texto |
| `website`, `photo` | não | URL `http`/`https` |
| `specialization.groups` | ver nota | lista com `anfibio`, `ave`, `mamifero`, `peixe`, `reptil` |
| `specialization.animals` | ver nota | lista de ids de animais; **todos têm de existir** |

Nota: tem de haver **pelo menos um grupo ou um animal** na especialização; caso contrário a resposta é `422 NoSpecialization`.

### Outros recursos

A API tem ainda `/questions`, `/quizzes`, `/users`, `/users/levels` e `/emails`, herdados da Tarefa 3.1 (mesmo formato de resposta e mesma autenticação, exceto `POST /users` e `POST /emails`, que são públicos). Nesta tarefa só mudou o tratamento da password e das chaves em `/users`: as respostas de `POST` e `PUT /users` e o login (`POST /auth` e `GET /auth`) já não devolvem a hash nem a `private_key`, e o `PUT /users/:id` só altera a password se for enviado um valor novo e não apaga as credenciais guardadas. `GET /users` e `GET /users/:id` continuam a devolver o documento completo (ver as limitações no README principal).

## Códigos de erro

| Estado | `code` | Quando |
| --- | --- | --- |
| `401` | `InvalidToken` | Falta o token, é inválido ou expirou |
| `403` | `UsernamePasswordWrong` | Utilizador ou password errados no login |
| `404` | `SponsorNotFound` / `ExpertNotFound` | O id não existe |
| `422` | `AnimalNotFound` | Algum animal associado não existe |
| `409` | `SponsorEmailExists` | Já existe um patrocinador com esse email |
| `422` | `NoSpecialization` | Especialista sem grupos nem animais |
| `406` | (lista de erros) | Campo inválido ou id que não é um `ObjectId` |
| `500` | `InternalError` | Erro inesperado no servidor |

## Exemplos com `curl`

Assume `TOKEN` definido como acima.

```bash
# Animais (guardar o id do primeiro)
curl -s http://localhost:8080/animals -H "Authorization: $TOKEN"

# Criar um patrocinador associado a um animal
curl -s -X POST http://localhost:8080/sponsors \
  -H "Authorization: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"JoshuaAlves-Exemplo","type":"empresa","email":"exemplo@example.com","animals":["<ID_ANIMAL>"]}'

# Repetir o mesmo email dá 409 SponsorEmailExists
curl -s -X POST http://localhost:8080/sponsors \
  -H "Authorization: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"JoshuaAlves-Outro","email":"EXEMPLO@example.com"}'

# Desativar / ativar / remover
curl -s -X PUT    http://localhost:8080/sponsors/deactivate/<ID> -H "Authorization: $TOKEN"
curl -s -X PUT    http://localhost:8080/sponsors/activate/<ID>   -H "Authorization: $TOKEN"
curl -s -X DELETE http://localhost:8080/sponsors/<ID>            -H "Authorization: $TOKEN"

# Criar um especialista de um grupo inteiro (aparece em todos os animais desse grupo)
curl -s -X POST http://localhost:8080/experts \
  -H "Authorization: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"JoshuaAlves-Especialista","email":"esp@example.com","specialization":{"groups":["mamifero"],"animals":[]}}'

# Sem grupos nem animais dá 422 NoSpecialization
curl -s -X POST http://localhost:8080/experts \
  -H "Authorization: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"JoshuaAlves-Vazio","email":"vazio@example.com"}'

# Vista pública de um animal
curl -s http://localhost:8080/animals/<ID_ANIMAL>/sponsors -H "Authorization: $TOKEN"
curl -s http://localhost:8080/animals/<ID_ANIMAL>/experts  -H "Authorization: $TOKEN"
```

## Coleção Postman

1. Importe `Animalec.postman_collection.json` e `local.postman_environment.json` e escolha o ambiente «Animalec local» (traz `baseUrl`, `username` e `password` do utilizador de teste).
2. Execute **Criar utilizador de teste** (só uma vez; 409 se já existir) e depois **Login**: o teste do Login guarda o cabeçalho `Authorization` da resposta na variável `token` (só em caso de 200).
3. Execute as pastas por ordem (ou com o Collection Runner). **Listar animais** guarda o `animalId` usado nos patrocinadores e especialistas, e cada pasta cria e remove os seus próprios dados (prefixo `JoshuaAlves-`).

## Como o front-end comunica com o servidor

O front-end (Vue 2) usa a API `fetch` do browser, sem bibliotecas extra, e cada recurso tem o seu serviço em `Front-end_Animalec/src/api/`:

- `src/api/config.js` define o endereço base (`VUE_APP_API_URL`, por omissão `http://localhost:8080`).
- Cada pedido envia JSON e o cabeçalho `Authorization` com o token (`headers(token)` em `sponsor.service.js` e `expert.service.js`). No login (`auth.service.js`) o token é lido de `response.headers.get("Authorization")`.
- A função `request(url, options)` devolve `response.json()` quando `response.ok` e, caso contrário, lança um `Error` com uma mensagem em português escolhida por `handleResponses(status)` (por exemplo `401` «Não está autorizado…» e `406` «Dados inválidos…»).
- Os serviços são chamados pelas ações dos módulos Vuex em `src/store/*/*.module.js` (`animals`, `auth`, `experts`, `questions`, `quizzes`, `sponsors`, `users`). As ações passam o token guardado em `state.token`, guardam o resultado (`body`) no estado e as vistas mostram os erros com `$alert`.
- O token e o perfil ficam em `localStorage` (`user_token`, `user_profile`) para o login sobreviver a recarregar a página.
