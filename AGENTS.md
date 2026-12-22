# AGENTS.md — Sistema de Autorização de Saída de Patrimônio

Este documento define o contexto técnico, as convenções de código, as regras de negócio e os limites de segurança que agentes de IA devem seguir ao trabalhar neste repositório.

---

## 1. Visão Geral do Projeto

Aplicação web full-stack para controle, aprovação, impressão de termos e rastreamento de saída e devolução de equipamentos/ativos físicos (patrimônio), substituindo controles manuais em planilhas.

- **Idioma da interface (UI) e mensagens ao usuário:** Português do Brasil (`pt-BR`).
- **Idioma do código (variáveis, funções, arquivos, banco):** Inglês (`en`).

---

## 2. Stack Tecnológica, Versões e Scripts

- **Framework:** Next.js `^16.5.2` (App Router, `output: "standalone"` e `reactCompiler: true` em `next.config.ts`).
- **UI & Estilização:** React `^19.3.1`, TypeScript `^6.0.3`, Tailwind CSS **v4** (`^4.3.5`, `@tailwindcss/postcss`, `tw-animate-css` `^1.5.0`, configurado em `src/app/globals.css`), `shadcn/ui` (estilo `new-york`, pacote `radix-ui` `^1.9.0`), `lucide-react` (`^1.93.0`).
- **Notificações & Datas:** `sonner` (`^2.0.8`), `date-fns` (`^4.4.0`, locale `ptBR`) e `date-fns-tz` (`^3.2.0`, timezone `"America/Sao_Paulo"`).
- **Formulários & Validação:** `react-hook-form` (`^7.93.0`), `@hookform/resolvers` (`^7.0.21`) e **Zod v4** (`^4.6.7`).
- **Banco de Dados & ORM:** PostgreSQL 15 + **Prisma v7** (`prisma`, `@prisma/client` e `@prisma/adapter-pg` alinhados em `^7.10.1`), `pg` (`^8.23.1`) e `dotenv` (`^18.0.10`), configurado via `prisma.config.ts`.
- **Autenticação & Segurança:** Auth.js v5 (`next-auth` `^5.0.0-beta.32`), `bcryptjs` (`^3.0.3`) e `server-only` (`^0.0.1`).
- **Infraestrutura:** Docker (`node:20-alpine` multi-stage standalone) e Docker Compose (container `patrimonio_web` conectando ao PostgreSQL no host via `host.docker.internal`).
- **Scripts (`package.json`):** `npm run dev`, `npm run build` (`prisma generate && next build`), `npm run start` e `npm run lint` (ESLint v10). Seed configurado em `prisma.config.ts` (`npx prisma db seed` -> `npx tsx ./prisma/seed.ts`).

---

## 3. Estrutura de Diretórios

Alias de importação configurado em `tsconfig.json`: `@/*` aponta para `./src/*`.

- `src/app/` — Rotas do App Router:
  - `/` (redireciona conforme sessão), `/login`, `/api/auth/[...nextauth]` (Route Handler do Auth.js), `/dashboard` (`SummaryCards`), `/dashboard/authorizations` (Server Component paginado via `searchParams`), `/dashboard/users` e `/print-authorization/[id]` (impressão de termo em 1 ou 2 vias conforme limite de itens).
- `src/actions/` — Server Actions (`"use server"`) para mutações/autenticação chamadas pelo cliente e módulos de consulta exclusivos de servidor (`import "server-only"`).
- `src/components/` — Componentes por domínio (`authorizations/`, `users/`, `dashboard/`), globais (`app-sidebar.tsx`, `login-form.tsx`, `logout-dialog.tsx`) e primitivos `shadcn/ui` em `ui/`.
- `src/auth.ts`, `src/auth.config.ts` e `src/next-auth.d.ts` — Configuração do NextAuth (`handlers`, `auth`, `signIn`, `signOut`, Credentials com DTO mínimo, `trustHost: true`, `strategy: "jwt"`, `maxAge: 3600` e tipagem de `id`, `role: Role`, `name`).
- `src/proxy.ts` — Interceptador de rotas do Next.js 16 (substitui o antigo `middleware.ts`), exportando `NextAuth(authConfig).auth`.
- `src/lib/dal.ts` — Data Access Layer (`import "server-only"` + React `cache()`) centralizando `getCurrentUser`, `verifySession`, `requireAuth` e `requireAdmin` com validação em tempo real de `accountStatus === "ACTIVE"` e `Role` no banco.
- `src/lib/prisma.ts` — Singleton do `PrismaClient` instanciado com `PrismaPg`. Sempre importar o client daqui.
- `src/lib/schemas.ts` — Schemas Zod v4 e tipos inferidos (`z.infer`).
- `src/lib/date.ts` — Utilitário centralizado de datas e fuso horário (`APP_TIMEZONE = "America/Sao_Paulo"` / `-3 GMT`) para formatação na UI e cálculos de calendário em UTC.
- `src/lib/utils.ts` e `src/hooks/use-mobile.ts` — Utilitário `cn()` e hook de responsividade da sidebar.
- `src/generated/prisma/` — Cliente Prisma gerado localmente (ignorado no Git). Importar tipos (`Prisma`, `PrismaClient`) de `@/generated/prisma/client`, nunca de `@prisma/client`.
- `src/types/index.ts` — Tipagens compartilhadas com relações (`AuthorizationWithRelations`, `UserWithRelations` com `omit: { password: true }`).
- `prisma/` — `schema.prisma` e `seed.ts` (atualmente sem diretório `migrations/`, usando `prisma db push`).
- `prisma.config.ts` — Configuração do Prisma v7 (schema, path de migrations, comando de seed e `DATABASE_URL`).

---

## 4. Regras de Negócio Invioláveis

1. **Soft Delete em Autorizações:** Autorizações nunca são removidas fisicamente do banco.
   - A exclusão lógica deve gravar `isDeleted: true` e `deletedAt: new Date()`.
   - Toda consulta de `Authorization` (`findMany`, `count`, buscas por ID, etc.) **deve** considerar `isDeleted: false`, salvo quando explicitamente solicitado o contrário (atenção: como `findUnique` só filtra por `@id`, validar `authorization.isDeleted` ou usar `findFirst` com `where: { id, isDeleted: false }`).
2. **Papéis de Usuário (`Role`):** `USER` (padrão) e `ADMIN`.
   - Apenas `ADMIN` pode cadastrar ou editar usuários.
   - Apenas `ADMIN` ou o próprio criador (`authorization.userId === Number(session.user.id)`) podem editar ou excluir uma autorização.
3. **Status de Conta (`AccountStatus`):** `ACTIVE` (padrão na criação), `INACTIVE` e `SUSPENDED`.
   - Contas `INACTIVE` ou `SUSPENDED` são bloqueadas tanto no login (`src/auth.ts`) quanto imediatamente em sessões ativas via DAL (`src/lib/dal.ts`).
4. **Status de Autorização (`AuthorizationStatus`):** `PENDING` (padrão), `APPROVED`, `REJECTED` e `RETURNED`.
   - Ao acionar a impressão de uma autorização `PENDING`, o status deve ser atualizado para `APPROVED` (`setApproved`) antes de abrir `/print-authorization/[id]`.
   - Autorizações `REJECTED` não podem ser aprovadas nem impressas.
   - O registro de devolução (`RETURNED`) só se aplica a autorizações `APPROVED` e deve gravar `returnedAt` em UTC a partir da data selecionada pelo usuário (`parseAppDateToUTC`, com padrão na data atual em `"America/Sao_Paulo"`), bloqueando datas anteriores à solicitação (`createdAt`) ou posteriores à data atual.
   - Editar uma autorização existente reseta seu status para `PENDING` e substitui seus itens (`AuthorizationItem`).

---

## 5. Convenções Técnicas e Armadilhas Conhecidas

### Next.js 16 (App Router) e Autenticação

- **`proxy.ts` em vez de `middleware.ts`:** No Next.js 16 a proteção de rotas fica em `src/proxy.ts`. Nunca criar um `src/middleware.ts` paralelo.
- **`searchParams` e `params` são assíncronos:** Em `page.tsx`, tipar como `Promise<...>` e sempre usar `await searchParams` / `await params`.
- **Paginação via URL:** Usar `usePathname` e `useSearchParams` para atualizar `?page=N` preservando demais filtros.
- **Tipo do ID do Usuário:** No banco (`Prisma`), `User.id` e `Authorization.userId` são `Int`, mas em `session.user.id` (NextAuth) o valor é `string`. Sempre converter com `Number(session.user.id)` (ou usar diretamente `user.id` retornado pelo DAL).
- **Defesa em Profundidade (Proxy + DAL):** `src/proxy.ts` faz apenas verificação otimista via cookie JWT; toda página protegida, consulta de leitura e Server Action **deve** validar sessão e permissões via `src/lib/dal.ts` (`verifySession()` em Server Components/leituras — sempre chamado antes do `try/catch` para não capturar `NEXT_REDIRECT` — e `requireAuth()` / `requireAdmin()` em Server Actions, que já retornam `user.id` como `number` e `user.role` atualizado do banco).
- **`"use server"` vs. `import "server-only"`:** Usar `"use server"` apenas em mutações/actions chamadas pelo cliente; consultas usadas apenas por Server Components devem usar `import "server-only"` para não expor endpoints HTTP POST públicos.
- **Minimização de Dados e Segurança de Login:** Nunca retornar o campo `password` em queries de `User` para a camada de UI (`omit: { password: true }` ou `select` explícito), normalizar e-mails com `.trim().toLowerCase()` e sanitizar `redirectTo` no servidor contra Open Redirect.
- **React Compiler ativo:** Evitar `useMemo` e `useCallback` manuais desnecessários.

### Prisma v7 e Docker

- A configuração de datasource fica em `prisma.config.ts` usando `url: process.env["DATABASE_URL"]` (para não quebrar o `prisma generate` durante o `docker build` sem `.env`). Não adicionar `url` no `schema.prisma`, manter `generator client` com `provider = "prisma-client"` e `output = "../src/generated/prisma"`, e manter `prisma`, `@prisma/client` e `@prisma/adapter-pg` sempre na mesma versão.
- Comandos do Prisma CLI (`npx prisma db push`, `npx prisma migrate deploy`, `npx prisma generate`, `npx prisma db seed`) devem ser executados **na máquina local (host)**, e **não** dentro do container `patrimonio_web` (imagem `standalone` enxuta).
- Preservar no `Dockerfile` os ajustes de rede corporativa (`NODE_TLS_REJECT_UNAUTHORIZED=0` no `prisma generate`, repositórios `apk` e `NEXT_TELEMETRY_DISABLED=1`), a menos que solicitado o contrário.
- Em consultas paginadas, usar `prisma.$transaction` para executar `findMany` e `count` em paralelo, retornando:
  ```ts
  {
    data: T[],
    metadata: { totalCount, totalPages, currentPage, limit }
  }
  ```
- **Datas e Fuso Horário (`UTC` no Back-end, `-3 GMT` na UI):** O banco, o Prisma e todas as Server Actions armazenam e retornam instâncias `Date` nativas em **UTC** (nunca pré-formatar datas como strings nas Server Actions). Toda formatação visual deve ocorrer na camada de UI usando os helpers de `src/lib/date.ts` (`formatTableDateTime`, `formatFullDateTime`, `formatFullDate`, `formatReceiptDateTime` em `"America/Sao_Paulo"`), entradas de data civil usam `formatDateInputValue` / `parseAppDateToUTC`, e filtros de calendário local para queries no Prisma devem calcular o instante em UTC (ex: `getStartOfCurrentMonthUTC`).

### Server Actions, Formulários, Zod v4 e shadcn/ui

- **Contratos de Retorno das Server Actions:**
  - Mutações padrão: retornar `{ success: true }` ou `{ error: string }` e revalidar as rotas afetadas com `revalidatePath` (ex: `/dashboard` e `/dashboard/authorizations`).
  - Autenticação (`authenticate`): compatível com `useActionState`, retornando `{ message: string, timestamp: number } | undefined`.
- **Reaproveitamento de Schemas (Zod v4):** Para edição, usar `.extend()` a partir do schema de criação. Campos de senha na edição devem ser opcionais aceitando string vazia: `.optional().or(z.literal(""))` (e, ao atualizar usuário, só fazer hash/sobrescrever a senha no banco se uma nova senha não vazia for enviada).
- **Select do shadcn com React Hook Form:** Sempre conectar `onValueChange={field.onChange}` e `defaultValue={field.value}` no `<Select>`, envolvendo `<SelectTrigger>` com `<FormControl>`.
- **Modais acionados por `DropdownMenu`:** Renderizar `Dialog` / `AlertDialog` **fora** do `<DropdownMenuContent>` (como irmãos de `<DropdownMenu open={menuOpen} onOpenChange={setMenuOpen} modal={false}>`), controlando qual modal está aberto via estado no componente pai e fechando o menu no `onSelect` do `<DropdownMenuItem>` (sem `e.preventDefault()`). Assim o menu fecha imediatamente ao abrir o modal/ação e evita desmontagem prematura ou trava de foco/`pointer-events`.
- **Modais de Formulário:** Controlar abertura/fechamento via `useState` (`open` / `onOpenChange`) para fechar automaticamente em caso de sucesso.
- **Feedback Visual:** Usar `toast.success` / `toast.error` do `sonner` ao tratar retornos das Server Actions.
- **Textos longos em detalhes (Tailwind v4):** Aplicar `wrap-break-word whitespace-pre-wrap` em campos como `motive` e `observations`.

---

## 6. Limites de Segurança e Checklist de Validação

### Proibições (Nunca executar sem autorização explícita)

- **NUNCA** ler, modificar, expor ou commitar arquivos `.env` ou credenciais.
- **NUNCA** executar comandos destrutivos de banco ou Docker (`prisma migrate reset`, `prisma db push --force-reset`, `docker compose down -v`, `DROP TABLE`, etc.).
- **NUNCA** alterar arquivos fora do escopo da tarefa solicitada.

### Validação Obrigatória após Alterações

1. Executar `npx tsc --noEmit` para garantir zero erros de TypeScript.
2. Se houver alteração em `prisma/schema.prisma`, avisar o usuário antes de sincronizar/gerar migrações e rodar `npx prisma generate`.
3. Verificar se todas as strings visíveis ao usuário final estão em Português (`pt-BR`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
