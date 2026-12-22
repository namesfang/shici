# shici 项目 · Agent 指南

## 项目概览

- **名称**：shici（诗词），目前处于 SvelteKit 脚手架 + Prisma 8 / SQLite 数据层搭建阶段，首页仍是默认欢迎页。
- **语言**：TypeScript（`strict`，`module: preserve`，`moduleResolution: bundler`）。
- **包管理器**：pnpm workspace（见 `pnpm-workspace.yaml`）；Node / pnpm 版本约束见 `package.json` 的 `devEngines`（Node `^26.13.1`、pnpm `^12.23.0`）。
- **主要技术**：SvelteKit 3 / Svelte 5（强制 runes）、Prisma 8 RC + SQLite、Vitest 5、Playwright、Prettier、ESLint、`@sveltejs/adapter-node`。
- 详细技术栈与上手说明见 `README.md`；Prisma 8 相关细节见 `prisma-8.md`。

## 常用命令

- `pnpm dev` / `pnpm build` / `pnpm preview`
- `pnpm check`（`svelte-kit sync` + `svelte-check`）、`pnpm check:watch`
- `pnpm lint`（Prettier 检查 + ESLint）、`pnpm format`
- `pnpm test:unit`（Vitest）、`pnpm test:e2e`（Playwright）、`pnpm test`
- `pnpm contract:emit`（修改 `src/lib/server/prisma/contract.prisma` 后必须执行，重新生成 `contract.json` 与 `contract.d.ts`）

## 编码约定

- Svelte 组件使用 runes 模式；`vite.config.ts` 已强制开启（`node_modules` 除外）。
- Prettier：Tab 缩进、单引号、无尾逗号、`printWidth: 100`；改动后保持 `pnpm lint` 通过。
- TypeScript strict；通过 `#lib` 别名引用 `src/lib`。
- 单元测试分两个 Vitest project：`client`（Playwright Chromium，匹配 `src/**/*.svelte.{spec,test}.{js,ts}`）与 `server`（Node，匹配其余 `src/**/*.{spec,test}.{js,ts}`）；每个测试至少要有一个断言。E2E 文件匹配 `**/*.e2e.{ts,js}`，Playwright 会自动 `build && preview`。
- 数据库统一通过 `src/lib/server/prisma/db.ts` 导出的 `db` 访问（`$lib/server/*` / `#lib/server/*` 仅服务端可导入，SvelteKit 会阻止客户端代码引用），连接串来自 `.env` 的 `DATABASE_URL`。
- `src/lib/server/prisma/contract.json`、`src/lib/server/prisma/contract.d.ts` 为生成文件，不要手改，需提交到 git。
- `.env` 已被 git 忽略，仅提交 `.env.example`。

## Svelte / SvelteKit 文档（Svelte MCP）

你可以使用 Svelte MCP 服务，其中包含全面的 Svelte 5 和 SvelteKit 文档。处理 Svelte 或 SvelteKit 相关问题时，按以下方式使用这些工具：

### 1. `list-sections`

首先调用它发现所有可用文档章节，返回包含标题、`use_cases` 和路径的结构化列表。每当被问到 Svelte 或 SvelteKit 主题时，必须在对话开始时使用此工具查找相关章节。

### 2. `get-documentation`

获取指定章节的完整文档内容，支持单个或多个章节。调用 `list-sections` 后，必须分析返回的章节（尤其是 `use_cases` 字段），并使用 `get-documentation` 获取与当前任务相关的所有章节。

### 3. `svelte-autofixer`

分析 Svelte 代码并返回问题与建议。每当编写 Svelte 代码时，在交付给用户前必须使用此工具，并持续调用直到不再返回问题或建议。

### 4. `playground-link`

使用提供的代码生成 Svelte Playground 链接。代码完成后询问用户是否需要 playground 链接；仅在用户确认后调用，且如果代码已写入项目文件则绝不调用。
