# Backend PT CJR 2026.2 — Grupo 10

API REST desenvolvida em **NestJS 12** com **Prisma ORM** e **PostgreSQL** para o processo trainee da empresa júnior **CJR** (Universidade de Brasília). O projeto provê a infraestrutura de backend da plataforma de e-commerce **Stock.io**, incluindo autenticação JWT, gestão de usuários, lojas, catálogo de produtos com suporte a hierarquia de categorias e múltiplas imagens, avaliações de produtos e lojas, sistema de comentários com threads e recuperação de senha por e-mail com proteção contra abusos (rate limiting).

---

## Sumário

- [Tecnologias](#tecnologias)
- [Arquitetura e Recursos](#arquitetura-e-recursos)
- [Pré-requisitos](#pré-requisitos)
- [Como rodar o projeto](#como-rodar-o-projeto)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Povoamento do Banco (Seed)](#povoamento-do-banco-seed)
- [Scripts Disponíveis](#scripts-disponíveis)
- [Documentação da API (Endpoints)](#documentação-da-api-endpoints)
  - [Autenticação](#autenticação)
  - [Usuários](#usuários)
  - [Lojas](#lojas)
  - [Categorias](#categorias)
  - [Produtos](#produtos)
  - [Imagens de Produtos](#imagens-de-produtos)
  - [Avaliações de Produtos](#avaliações-de-produtos)
  - [Avaliações de Lojas](#avaliações-de-lojas)
  - [Comentários e Respostas](#comentários-e-respostas)
- [Fluxo de Autenticação e Segurança](#fluxo-de-autenticação-e-segurança)
- [Banco de Dados e Modelagem](#banco-de-dados-e-modelagem)
- [Estrutura de Pastas](#estrutura-de-pastas)
- [Testando a API](#testando-a-api)

---

## Tecnologias

| Área | Tecnologia | Versão / Detalhes |
| :--- | :--- | :--- |
| **Framework** | NestJS (Express) | ^12.0.1 |
| **Linguagem** | TypeScript (ESM) | ^6.0.2 / Node 22+ |
| **Banco de Dados** | PostgreSQL | 17 (via Docker Compose ou local) |
| **ORM** | Prisma ORM | ^7.10.0 com `@prisma/adapter-pg` |
| **Autenticação** | JWT & Bcrypt | `@nestjs/jwt`, `bcrypt` (hash salt 10) |
| **Segurança / Limitação** | NestJS Throttler | `@nestjs/throttler` (Rate limit global e por endpoint) |
| **Validação de DTOs** | Class Validator | `class-validator`, `class-transformer` |
| **Envio de E-mail** | Nodemailer | `nodemailer` (com fallback de link no console em dev) |
| **Testes** | Vitest & Supertest | Vitest v4 (Unitários e E2E) |
| **Linter / Formatação** | oxlint & Prettier | `oxlint`, `prettier` |

---

## Arquitetura e Recursos

- **Proteção Global por Padrão**: Todas as rotas da aplicação requerem autenticação via Bearer Token JWT através de um `AuthGuard` global, salvo aquelas explicitamente anotadas com `@Public()`.
- **Rate Limiting (Throttling)**: Limitador de taxa global configurado para 100 requisições por minuto por IP. Rotas sensíveis (como `/auth/login`, `/auth/forgot-password` e `/auth/reset-password`) contam com limites ainda mais estritos para prevenir ataques de força bruta.
- **Hierarquia de Categorias**: Suporte nativo a categorias em árvore (categorias raiz e subcategorias), com proteção contra ciclos e busca recursiva de produtos.
- **Sistema de Avaliações Duplo**: Avaliações independentes para produtos (`/reviews`) e lojas (`/store-reviews`), ambas com nota (1 a 5) e comentário, garantindo no máximo uma avaliação por usuário para cada item/loja.
- **Comentários e Threads**: Comentários vinculáveis tanto a avaliações de produto quanto a avaliações de loja, com suporte a respostas aninhadas (`comentarioPaiId`).
- **Recuperação Segura de Senha**: Geração de tokens de uso único com expiração e envio por e-mail via SMTP (ou exibição direta no console para facilidade em desenvolvimento).

---

## Pré-requisitos

Antes de iniciar, verifique se possui instalado:

- [Node.js](https://nodejs.org/) (versão 22 ou superior) e `npm`
- [Docker](https://www.docker.com/) e Docker Compose (recomendado para inicializar o PostgreSQL rapidamente) ou uma instância do PostgreSQL 17 rodando localmente

---

## Como rodar o projeto

### 1. Clonar e Instalar Dependências

Entre na pasta do backend e execute a instalação. O gatilho `postinstall` executará automaticamente o `prisma generate`:

```bash
cd PT-2026-2-GRUPO-10-Backend
npm install
```

### 2. Configurar as Variáveis de Ambiente

Crie o arquivo `.env` na raiz do backend baseado no arquivo `.env.example`:

```bash
# Linux / macOS / Git Bash
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env

# Windows (cmd)
copy .env.example .env
```

Ajuste os valores de `DATABASE_URL` e `JWT_SECRET` conforme seu ambiente (veja a seção [Variáveis de Ambiente](#variáveis-de-ambiente)).

### 3. Subir o Banco de Dados

Caso utilize o Docker Compose integrado:

```bash
npm run db:up
```

O container subirá um banco de dados PostgreSQL na porta padrão `5432`.

### 4. Executar as Migrations do Banco

Crie e aplique o esquema no banco de dados:

```bash
npm run prisma:migrate
```

### 5. Popular o Banco com Dados Iniciais (Opcional)

Para carregar dados de demonstração completos (usuários, lojas, categorias, produtos com fotos, avaliações e comentários):

```bash
npm run seed
```

### 6. Iniciar a Aplicação

Em modo de desenvolvimento com hot-reload (watch):

```bash
npm run start:dev
```

A API estará disponível em: **`http://localhost:3000`**

---

## Variáveis de Ambiente

Configurações suportadas pelo arquivo `.env`:

| Variável | Obrigatória | Padrão / Exemplo | Descrição |
| :--- | :---: | :--- | :--- |
| `PORT` | Não | `3000` | Porta onde o servidor HTTP escutará |
| `POSTGRES_USER` | Sim (Docker) | `postgres` | Usuário do banco de dados |
| `POSTGRES_PASSWORD` | Sim (Docker) | `postgres` | Senha do banco de dados |
| `POSTGRES_DB` | Sim (Docker) | `pt_grupo10` | Nome do banco de dados da aplicação |
| `DATABASE_URL` | Sim | `postgresql://postgres:postgres@localhost:5432/pt_grupo10?schema=public` | String de conexão utilizada pelo Prisma |
| `JWT_SECRET` | Sim | `sua-chave-secreta-longa-e-aleatoria` | Segredo criptográfico para assinar e verificar tokens JWT |
| `FRONTEND_URL` | Não | `http://localhost:3001` | URL base do frontend (usada nos links de redefinição de senha) |
| `SMTP_HOST` | Não | `smtp.exemplo.com` | Host SMTP para envio de e-mails. Se vazio, o link é logado no console |
| `SMTP_PORT` | Não | `587` | Porta do servidor SMTP |
| `SMTP_SECURE` | Não | `false` | Conexão segura SSL/TLS (`true` ou `false`) |
| `SMTP_USER` | Não | `seu_usuario` | Credencial de usuário SMTP |
| `SMTP_PASS` | Não | `sua_senha` | Credencial de senha SMTP |
| `MAIL_FROM` | Não | `CJR <no-reply@seudominio.com>` | Remetente configurado para os e-mails disparados |

---

## Povoamento do Banco (Seed)

O projeto conta com um script de seed robusto localizado em `prisma/seed.js`. Ele reinicia as tabelas com integridade relacional (`TRUNCATE CASCADE`) e popula o banco com:

- Usuários de teste (com senhas criptografadas em bcrypt: `Senha123!`)
- Lojas comerciais completas com logos e banners
- Estrutura completa de categorias raiz e subcategorias
- Produtos variados com descrições, estoque, preços e múltiplas imagens
- Avaliações detalhadas de produtos e de lojas
- Comentários e respostas em cascata

Para executar o seed:

```bash
npm run seed
# ou
npm run db:seed
```

---

## Scripts Disponíveis

| Script | Finalidade |
| :--- | :--- |
| `npm run start:dev` | Inicia a aplicação NestJS em modo de desenvolvimento com watch |
| `npm run start:debug` | Inicia a aplicação com depuração ativa e watch |
| `npm run build` | Compila os arquivos TypeScript para a pasta `dist/` |
| `npm run start:prod` | Executa o build compilado de produção (`node dist/main`) |
| `npm test` | Executa a suíte de testes unitários com Vitest |
| `npm run test:watch` | Executa os testes em modo interativo (watch) |
| `npm run test:cov` | Gera relatório de cobertura de código dos testes |
| `npm run test:e2e` | Executa os testes de ponta a ponta (E2E) com Vitest |
| `npm run lint` | Executa a análise estática ultrarrápida de código com `oxlint` |
| `npm run format` | Formata todo o código-fonte seguindo o padrão Prettier |
| `npm run prisma:generate` | Gera os tipos do Prisma Client em `src/generated/prisma` |
| `npm run prisma:migrate` | Cria e aplica migrações do banco em ambiente de dev |
| `npm run prisma:studio` | Abre a interface visual Prisma Studio no navegador |
| `npm run seed` | Executa o povoamento com dados simulados (`prisma/seed.js`) |
| `npm run db:up` | Sobe o container PostgreSQL em segundo plano via Docker |
| `npm run db:down` | Para e remove os containers do Docker Compose |

---

## Documentação da API (Endpoints)

> **Nota de Autenticação**:
> - Rotas com **Pública**: Não exigem token.
> - Rotas com **Token**: Exigem o cabeçalho `Authorization: Bearer <seu_token_jwt>`.

### Autenticação

| Método | Endpoint | Acesso | Limite (Rate Limit) | Descrição |
| :--- | :--- | :---: | :---: | :--- |
| `POST` | `/auth/login` | Pública | 5 req / min | Autentica com e-mail e senha, retornando o `access_token` |
| `GET` | `/auth/me` | Token | Padrão | Retorna os dados decodificados do usuário da sessão atual |
| `POST` | `/auth/forgot-password` | Pública | 3 req / min | Solicita envio de e-mail de recuperação de senha |
| `POST` | `/auth/reset-password` | Pública | 5 req / min | Redefine a senha utilizando o token de recuperação |

### Usuários

| Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :---: | :--- |
| `POST` | `/user` | Pública | Cria um novo usuário na plataforma (cadastro) |
| `GET` | `/user` | Token | Lista todos os usuários cadastrados |
| `GET` | `/user/:id` | Token | Retorna os dados de um usuário pelo ID |
| `PATCH` | `/user/:id` | Token | Atualiza dados cadastrais ou senha (apenas o próprio usuário) |
| `DELETE` | `/user/:id` | Token | Remove a conta do usuário (apenas o próprio usuário) |

### Lojas

| Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/lojas` | Pública | Lista todas as lojas cadastradas (inclui a categoria principal) |
| `GET` | `/lojas/:id` | Token | Retorna os detalhes de uma loja específica por ID |
| `POST` | `/lojas` | Token | Cria uma nova loja vinculada ao usuário autenticado |
| `PATCH` | `/lojas/:id` | Token | Atualiza os dados de uma loja (apenas o dono da loja) |
| `DELETE` | `/lojas/:id` | Token | Remove uma loja e seus relacionamentos (apenas o dono da loja) |

### Categorias

| Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/categories` | Pública | Lista as categorias com suas subcategorias. Filtros: `?raiz=true`, `?nome=` |
| `GET` | `/categories/opcoes` | Token | Retorna lista plana formatada com caminho completo para seleção |
| `GET` | `/categories/:id` | Pública | Retorna detalhes da categoria, sua categoria pai e subcategorias |
| `POST` | `/categories` | Token | Cria uma categoria (com ou sem `categoriaPaiId`) |
| `PATCH` | `/categories/:id` | Token | Edita nome ou pai da categoria (previne dependência cíclica) |
| `DELETE` | `/categories/:id` | Token | Exclui uma categoria (`409` se contiver produtos; filhas viram raiz) |

### Produtos

| Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/products` | Pública | Lista produtos com filtros (`?categoria=`, `?lojaId=`, `?busca=`) e ordenação (`?ordenarPor=recentes\|nome\|preco\|relevancia` e `?ordem=asc\|desc`). A busca por categoria inclui subcategorias recursivamente |
| `GET` | `/products/:id` | Pública | Retorna detalhes do produto, fotos, dados da loja, `mediaNotas` e `totalAvaliacoes` |
| `POST` | `/products` | Token | Cria um produto em uma loja pertencente ao usuário logado |
| `PATCH` | `/products/:id` | Token | Edita informações do produto (apenas o dono da loja) |
| `DELETE` | `/products/:id` | Token | Apaga um produto (fotos e avaliações são apagadas em cascata) |

### Imagens de Produtos

| Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/product-images` | Pública | Lista imagens ordenadas por ordem sequencial. Filtro: `?produtoId=` |
| `GET` | `/product-images/:id` | Pública | Retorna detalhes de uma imagem |
| `POST` | `/product-images` | Token | Vincula uma nova URL de imagem a um produto (apenas o dono da loja) |
| `PATCH` | `/product-images/:id` | Token | Atualiza URL da imagem ou ordem de exibição |
| `DELETE` | `/product-images/:id` | Token | Remove uma imagem do produto |

### Avaliações de Produtos

| Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/reviews` | Pública | Lista avaliações de produtos. Filtros: `?produtoId=`, `?usuarioId=` |
| `GET` | `/reviews/:id` | Pública | Retorna detalhes de uma avaliação e seus comentários/respostas |
| `POST` | `/reviews` | Token | Cria avaliação de produto (nota de 1 a 5; máximo de 1 por usuário/produto) |
| `PATCH` | `/reviews/:id` | Token | Edita nota ou comentário da avaliação (apenas o autor) |
| `DELETE` | `/reviews/:id` | Token | Remove a avaliação do produto (apenas o autor) |

### Avaliações de Lojas

| Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/store-reviews` | Pública | Lista avaliações de lojas. Filtros: `?lojaId=`, `?usuarioId=` |
| `GET` | `/store-reviews/:id` | Pública | Retorna uma avaliação de loja específica |
| `POST` | `/store-reviews` | Token | Cria avaliação de loja (nota de 1 a 5; máximo de 1 por usuário/loja) |
| `PATCH` | `/store-reviews/:id` | Token | Atualiza nota ou texto da avaliação (apenas o autor) |
| `DELETE` | `/store-reviews/:id` | Token | Exclui avaliação da loja (apenas o autor) |

### Comentários e Respostas

| Método | Endpoint | Acesso | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/comments` | Pública | Lista comentários e respostas aninhadas. Requer `?avaliacaoProdutoId=` ou `?avaliacaoLojaId=` |
| `GET` | `/comments/:id` | Pública | Retorna detalhes do comentário e suas respostas diretas |
| `POST` | `/comments` | Token | Comenta uma avaliação ou responde a um comentário existente (`comentarioPaiId`) |
| `PATCH` | `/comments/:id` | Token | Atualiza o texto do comentário (apenas o autor) |
| `DELETE` | `/comments/:id` | Token | Remove o comentário (respostas vinculadas são removidas em cascata) |

---

## Fluxo de Autenticação e Segurança

1. **Cadastro**: O usuário envia seus dados (`username`, `nome`, `email`, `senhaHash`, `fotoPerfilUrl`) via `POST /user`. A senha é recebida em texto puro e hasheada com Bcrypt (10 rounds) antes da gravação no banco.
2. **Login**: O cliente envia `email` e `senha` para `POST /auth/login`. O `AuthService` valida as credenciais e emite um JWT com payload `{ sub: usuario.id, email: usuario.email }` e validade padrão de **1 dia**.
3. **Autorização**: As requisições subsequentes devem conter o header HTTP `Authorization: Bearer <access_token>`. O `AuthGuard` global intercepta e valida o token.
4. **Decorators Utilitários**:
   - `@Public()`: Marca um controller ou rota como livre de autenticação.
   - `@CurrentUser('sub')`: Injeta os dados do usuário autenticado diretamente nos métodos do controller.
5. **Recuperação de Senha**: Ao solicitar redefinição, um token criptográfico é armazenado na tabela `tokens_recuperacao_senha` e enviado para o e-mail cadastrado ou exibido no terminal em ambiente de teste.

---

## Banco de Dados e Modelagem

O esquema do banco de dados está modelado via Prisma (`prisma/schema.prisma`):

| Modelo Prisma | Tabela PostgreSQL | Descrição |
| :--- | :--- | :--- |
| `Usuario` | `usuarios` | Contas de usuário e credenciais |
| `TokenRecuperacaoSenha` | `tokens_recuperacao_senha` | Tokens temporários para redefinição de senha |
| `Loja` | `lojas` | Lojas cadastradas pertencentes a um usuário |
| `Categoria` | `categorias` | Árvore hierárquica de categorias de produtos |
| `Produto` | `produtos` | Catálogo de produtos vinculados a loja e categoria |
| `ImagemProduto` | `imagens_produto` | Galeria de imagens de cada produto com ordenação |
| `AvaliacaoProduto` | `avaliacoes_produto` | Avaliações (nota e texto) de produtos |
| `AvaliacaoLoja` | `avaliacoes_loja` | Avaliações (nota e texto) de lojas |
| `ComentarioAvaliacao` | `comentarios_avaliacao` | Comentários e respostas em threads |

Para visualizar o banco via interface gráfica interativa:

```bash
npm run prisma:studio
```

---

## Estrutura de Pastas

```text
PT-2026-2-GRUPO-10-Backend/
├── prisma/
│   ├── migrations/            # Histórico de migrações do banco de dados
│   ├── schema.prisma          # Modelagem de dados do Prisma
│   └── seed.js                # Script de povoamento inicial do banco
├── src/
│   ├── auth/                  # Módulo de Autenticação (JWT, Login, Recuperação)
│   │   ├── decorators/        # @Public() e @CurrentUser()
│   │   ├── dto/               # DTOs de login e redefinição de senha
│   │   ├── guards/            # AuthGuard (global)
│   │   ├── middleware/        # Middlewares de validação de payload
│   │   └── types/             # Tipagens de requisições autenticadas
│   ├── user/                  # Módulo de Usuários (CRUD e gestão de conta)
│   ├── lojas/                 # Módulo de Lojas
│   ├── categories/            # Módulo de Categorias e Árvore hierárquica
│   ├── products/              # Módulo de Produtos
│   ├── product-images/        # Módulo de Imagens de Produtos
│   ├── reviews/               # Módulo de Avaliações de Produtos
│   ├── store-reviews/         # Módulo de Avaliações de Lojas
│   ├── comments/              # Módulo de Comentários e Respostas
│   ├── mail/                  # Módulo de Envio de E-mails (Nodemailer)
│   ├── prisma/                # PrismaModule e PrismaService
│   ├── generated/prisma/      # Código do Prisma Client gerado automaticamente
│   ├── app.controller.ts      # Controller raiz (health check)
│   ├── app.module.ts          # Módulo principal da aplicação
│   └── main.ts                # Ponto de entrada (bootstrap) da API
├── test/                      # Testes E2E (Vitest + Supertest)
├── Testes_Insomnia/           # Workspace exportado do Insomnia com requisições prontas
├── docker-compose.yml         # Definição do serviço PostgreSQL 17
├── vitest.config.ts           # Configuração de testes unitários
└── vitest.config.e2e.ts       # Configuração de testes E2E
```

---

## Testando a API

O repositório disponibiliza na pasta `Testes_Insomnia/` uma coleção pronta para importação no [Insomnia](https://insomnia.rest/):

1. Abra o Insomnia e importe o arquivo JSON da pasta `Testes_Insomnia/`.
2. Execute a requisição `Login` com as credenciais cadastradas (ou utilize o usuário padrão gerado pelo seed: `admin@stockles.com` / `Senha123!`).
3. Copie o `access_token` retornado e configure o cabeçalho `Authorization: Bearer <access_token>` nas requisições que demandam autenticação.
