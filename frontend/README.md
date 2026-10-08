# Lumina — frontend da plataforma de cursos

React, TypeScript, Bootstrap e React Router. A plataforma exige login por e-mail e senha e consulta a API NestJS com PostgreSQL em todas as telas.

## Executar

Na raiz do projeto, execute npm run start:dev (porta 3000). Na pasta frontend, execute npm run dev e abra http://127.0.0.1:5173. O JSON Server não é necessário para a plataforma. npm run build valida o TypeScript e produz dist.

O proxy /backend encaminha requisições para http://127.0.0.1:3000. Em hospedagem, configure esse proxy e fallback de rotas para index.html.

## Contas e permissões

Entre com uma conta cadastrada na API. ADMIN acessa Gestão da plataforma para criar, editar e excluir os recursos, incluindo usuários com perfil ADMIN ou USER. USER encontra a aba com cadeado e a mensagem Acesso restrito. O backend verifica o perfil atual no banco a cada requisição e mantém as permissões de escrita administrativas existentes.

Para habilitar o primeiro administrador existente, execute na raiz npm run admin:grant -- email-da-conta@example.com. No Swagger (/api), faça POST /auth/login, informe o access_token em Authorize e crie usuários com POST /users, definindo profile ADMIN ou USER (padrão USER).

O JWT fica no sessionStorage da aba. Sair remove o token; uma sessão expirada exige novo login. O cabeçalho identifica a conta autenticada. Os antigos registros de db.json continuam disponíveis como material de demonstração, mas não são contas nem dados do PostgreSQL e não são migrados automaticamente.

## Dados reais

Catálogo, trilhas, progresso, certificados e planos usam os registros da API. Alterações na gestão e no Swagger são persistidas no mesmo banco e aparecem ao atualizar as telas. Matrícula, progresso, avaliações e checkout seguem as permissões de escrita já existentes no backend. Não há processamento financeiro real.

## Aprendizado de ADMIN e USER

As ações de matrícula, conclusão de aulas e emissão de certificados usam /learning e identificam a conta pelo JWT. É necessário estar matriculado para concluir aulas e concluir todas as aulas para emitir o certificado. A conclusão da última aula atualiza a matrícula. Os CRUDs de gestão permanecem exclusivos de ADMIN.
