# Plataforma de cursos — API NestJS

API REST com NestJS, Prisma 7, PostgreSQL, JWT e Swagger. Implementa as 14 entidades do anexo **Plataforma de cursos**, com criação, listagem, consulta, atualização e exclusão.

## Executar

Use Node.js 22.12+ (validado com Node.js 24) e PostgreSQL. Configure `.env`:

```dotenv
DATABASE_URL="postgresql://USUARIO:SENHA@localhost:5432/DBdev?schema=public"
JWT_SECRET="substitua-por-um-segredo-longo-e-aleatorio"
```

```bash
npm install
npm run db:generate
npm run db:migrate
npm run start:dev
```

Swagger: **http://localhost:3000/api**. Para produção: `npm run build` e `npm run start:prod`.

Autentique um usuário existente em `POST /auth/login` e copie o `access_token` para o botão **Authorize** do Swagger. Os CRUDs exigem `Authorization: Bearer <token>`. Somente administradores podem criar, editar e excluir registros, inclusive usuários. A listagem e consulta de usuários também são exclusivas de administradores; os outros GETs permanecem disponíveis para usuários autenticados.

Para habilitar o primeiro administrador, execute localmente para uma conta já existente:

```powershell
npm run admin:grant -- email-da-conta@example.com
```

O comando altera somente o perfil dessa conta para `ADMIN`, sem alterar a senha. Depois, entre na gestão com essa conta. Administradores podem cadastrar e editar usuários com `profile: "USER"` ou `profile: "ADMIN"`. Não existe cadastro público. Em um banco vazio, provisione a primeira conta diretamente no banco com senha bcrypt antes de usar esse comando.

`GET /auth/me` retorna os dados e o perfil atual da sessão. O perfil é consultado no banco a cada requisição autenticada; rebaixar ou excluir uma conta revoga seu acesso administrativo imediatamente, mesmo com um token ainda válido. Ausência de token retorna 401; perfil sem permissão retorna 403.

```json
{"name":"Maria Silva","email":"maria@example.com","password":"senha123"}
```

Login:

```json
{"email":"maria@example.com","password":"senha123"}
```

O hash da senha é armazenado com bcrypt e não aparece nas respostas do CRUD. Alterações de perfil exigem uma requisição autenticada de administrador; usuários comuns não podem promover a própria conta.

## Entidades e rotas

Os nomes em inglês seguem os modelos e a API já existentes (`User`, `Category`). A rota `/category` foi preservada.

| Entidade do anexo | Modelo Prisma | Rota base | Filtros de listagem |
| --- | --- | --- | --- |
| Usuários | User | `/users` | — |
| Categorias | Category | `/category` | — |
| Cursos | Course | `/courses` | categoryId, instructorId |
| Módulos | CourseModule | `/modules` | courseId |
| Aulas | Lesson | `/lessons` | moduleId |
| Matrículas | Enrollment | `/enrollments` | userId, courseId |
| Progresso_Aulas | LessonProgress | `/lesson-progress` | userId, lessonId |
| Avaliações | Review | `/reviews` | userId, courseId |
| Trilhas | LearningTrack | `/tracks` | categoryId |
| Trilhas_Cursos | TrackCourse | `/track-courses` | trackId, courseId |
| Certificados | Certificate | `/certificates` | userId, courseId, trackId |
| Planos | Plan | `/plans` | — |
| Assinaturas | Subscription | `/subscriptions` | userId, planId |
| Pagamentos | Payment | `/payments` | subscriptionId |

Cada rota oferece `POST /recurso`, `GET /recurso`, `GET /recurso/:id`, `PATCH /recurso/:id` e `DELETE /recurso/:id`.

As tabelas associativas usam as chaves compostas do anexo, sem ID artificial:

- Progresso: `GET`, `PATCH` e `DELETE /lesson-progress/:userId/:lessonId`.
- Cursos de trilha: `GET`, `PATCH` e `DELETE /track-courses/:trackId/:courseId`.
- As chaves compostas não são editáveis por `PATCH`; para mudar a associação, exclua e cadastre outra.

Todas as listagens aceitam `skip` (padrão 0) e `take` (padrão 50, máximo 100). Exemplos:

```text
GET /courses?categoryId=1&take=20&skip=0
GET /modules?courseId=1
GET /lessons?moduleId=1
GET /track-courses?trackId=1
```

Módulos, aulas e cursos de trilha são ordenados pelo pai e pelo campo `order`. Os filtros retornam os registros com seus IDs de relacionamento, sem carregar todas as relações em cascata.

## Exemplo de cadastros

Use os IDs retornados pelas requisições anteriores. Os corpos completos, incluindo os campos opcionais, estão no Swagger.

```text
POST /category
{"name":"Programação","description":"Desenvolvimento de software"}

POST /courses
{"title":"NestJS","description":"Criação de APIs","instructorId":1,"categoryId":1,"level":"BEGINNER","totalLessons":10,"totalHours":5.5}

POST /modules
{"courseId":1,"title":"Introdução","order":1}

POST /lessons
{"moduleId":1,"title":"Primeira API","contentType":"VIDEO","contentUrl":"https://example.com/aula","durationMinutes":30,"order":1}

POST /enrollments
{"userId":1,"courseId":1}

POST /lesson-progress
{"userId":1,"lessonId":1,"status":"COMPLETED"}

POST /reviews
{"userId":1,"courseId":1,"rating":5,"comment":"Ótimo curso"}

POST /tracks
{"title":"Backend","description":"Formação em APIs","categoryId":1}

POST /track-courses
{"trackId":1,"courseId":1,"order":1}

POST /certificates
{"userId":1,"courseId":1,"trackId":1}

POST /plans
{"name":"Anual","description":"Acesso por 12 meses","price":199.9,"durationMonths":12}

POST /subscriptions
{"userId":1,"planId":1,"startsAt":"2026-09-26T00:00:00Z","endsAt":"2027-09-26T00:00:00Z"}

POST /payments
{"subscriptionId":1,"amount":199.9,"paidAt":"2026-09-26T00:00:00Z","method":"PIX","gatewayTransactionId":"transacao-001","endsAt":"2027-09-26T00:00:00Z"}
```

## Validações e decisões de modelagem

- Todos os relacionamentos têm chaves estrangeiras. Registros com dependências não podem ser excluídos; remova os dependentes primeiro. A exceção é a trilha opcional de um certificado, que vira `null` quando a trilha é excluída.
- E-mail, nome de categoria, código de certificado e ID de transação são únicos. Há uma matrícula e uma avaliação por usuário/curso. A ordem é única dentro de cada curso, módulo ou trilha.
- `level`: `BEGINNER`, `INTERMEDIATE`, `ADVANCED`. `contentType`: `VIDEO`, `TEXT`, `QUIZ`. `status` de progresso: `IN_PROGRESS`, `COMPLETED`.
- `rating` é inteiro de 1 a 5; ordens, IDs e duração do plano são inteiros positivos. Duração de aula, totais e valores monetários não podem ser negativos.
- `price` e `amount` usam `Decimal(12,2)`; `totalHours` usa `Decimal(10,2)`. A API recebe números com até duas casas decimais e retorna decimais como strings para preservar precisão.
- Datas usam ISO 8601. Datas finais não podem anteceder as iniciais, inclusive em atualizações parciais. `completedAt` de matrícula pode ser `null`.
- Ao concluir uma aula, `completedAt` é preenchido automaticamente quando omitido. Ao mudar para `IN_PROGRESS`, a data é limpa. O código de certificado é um UUID gerado automaticamente quando omitido.
- Campos desconhecidos, IDs inválidos e `null` em campos obrigatórios retornam 400. Registros ausentes retornam 404. Duplicidades e conflitos de relacionamento retornam 409.
- `User.name` permanece anulável no schema para compatibilidade com a tabela existente; o cadastro via API exige nome completo.
- No anexo, `DataFim` está duplicada em Assinaturas: foi representada uma única vez, por `endsAt`. `ValorPago` foi interpretado como valor monetário (`amount`), relacionado ao plano por meio da assinatura. A `DataFim` listada em Pagamentos foi mantida como `endsAt`.
- O escopo é a persistência e os CRUDs. `totalLessons`/`totalHours` são campos informados pelo cliente; emissão de certificados, matrícula e registro de pagamento são operações explícitas, sem cálculo automático de conclusão, processamento real de cobrança ou integração com gateway.

## Migrations

`prisma/migrations/20260926000000_course_platform/migration.sql` adiciona as 12 tabelas restantes às tabelas `User` e `Category` existentes, com índices, FKs e restrições de integridade. Não altera nem exclui os dados atuais dessas duas tabelas. As migrations antigas foram preservadas.

Algumas regras (`CHECK`, como intervalo de notas, valores não negativos e datas) estão no SQL da migration, pois não são representadas pelo schema Prisma. Use as migrations para criar o banco completo.

## Verificação

```bash
npx prisma validate
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run test:integration
```

O teste de integração usa o PostgreSQL de `DATABASE_URL`, cria um schema aleatório `crud_test_<uuid>`, aplica as migrations nele e o remove ao finalizar. O usuário do banco precisa poder criar schemas. Os testes exercitam os 14 CRUDs por HTTP, JWT, proteção de senhas, validações, filtros, ordenação, erros de integridade e documentação Swagger, sem usar os registros do schema da aplicação.

## Login da plataforma

Inicie o backend com npm run start:dev e o frontend com npm run dev na pasta frontend. A plataforma exige login por e-mail e senha; usa a API NestJS e o PostgreSQL, sem depender do JSON Server. O botão Sair encerra a sessão. ADMIN pode abrir Gestão da plataforma e gerenciar os recursos; USER vê Acesso restrito nessa aba. As permissões de escrita continuam protegidas também no backend.

No Swagger em /api, autentique uma conta ADMIN em POST /auth/login, informe o access_token em Authorize e use POST /users com profile ADMIN ou USER. O padrão é USER. Todas as operações de escrita dos módulos são persistidas no PostgreSQL. Para uma base sem administrador, use o procedimento admin:grant já documentado neste projeto.
