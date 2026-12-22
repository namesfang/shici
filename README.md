# shici

基于 SvelteKit 的诗词（shici）项目。目前处于脚手架 + 数据层搭建阶段：首页仍是默认欢迎页，数据契约已接入 Prisma 8（SQLite）。

## 技术栈

- **框架**：SvelteKit 3 + Svelte 5（强制 runes 模式）
- **语言**：TypeScript 6（strict）
- **包管理**：pnpm 12 workspace（Node 26，版本约束见 `package.json` 的 `devEngines`）
- **数据库**：Prisma 8 RC + SQLite，配合 `temporal-polyfill` 支持 `temporal.UpdatedAt` 字段
- **部署**：`@sveltejs/adapter-node`
- **测试**：Vitest 5（client 浏览器 + server Node）、Playwright E2E
- **规范**：Prettier、ESLint

## 环境要求

- Node.js `^26.13.1`
- pnpm `^12.23.0`

版本由 `devEngines` 约束，不满足时会自动下载对应版本。

## 快速开始

```bash
pnpm install
cp .env.example .env       # 配置 DATABASE_URL，默认 ./dev.db
pnpm dev                   # 启动开发服务器
```

## 常用命令

| 命令                 | 说明                                        |
| -------------------- | ------------------------------------------- |
| `pnpm dev`           | 启动开发服务器                              |
| `pnpm build`         | 生产构建（adapter-node）                    |
| `pnpm preview`       | 预览生产构建                                |
| `pnpm check`         | `svelte-kit sync` + `svelte-check` 类型检查 |
| `pnpm check:watch`   | 监听模式类型检查                            |
| `pnpm lint`          | Prettier 检查 + ESLint                      |
| `pnpm format`        | Prettier 格式化                             |
| `pnpm test:unit`     | Vitest（watch 模式）                        |
| `pnpm test:e2e`      | Playwright E2E（自动 build + preview）      |
| `pnpm test`          | 单元测试 + E2E                              |
| `pnpm contract:emit` | 重新生成 Prisma 契约文件                    |

## 项目结构

```
src/
├── routes/
│   ├── +layout.svelte          # 全局布局，注入 favicon
│   └── +page.svelte            # 首页
├── lib/
│   ├── assets/                 # 静态资源（favicon）
│   ├── server/
│   │   └── prisma/             # Prisma 8 数据层（仅服务端可导入）
│   │       ├── contract.prisma # 数据契约（10 个模型）
│   │       ├── contract.json   # 生成的契约（需提交）
│   │       ├── contract.d.ts   # 生成的类型（需提交）
│   │       └── db.ts           # 数据库客户端
│   ├── vitest-examples/        # Vitest 示例组件与测试
│   └── index.ts                # #lib 别名入口
├── app.html
└── app.d.ts
prisma.config.ts                # Prisma CLI 配置
prisma-8.md                     # Prisma 8 上手文档
.env.example                    # DATABASE_URL 示例
pnpm-workspace.yaml             # workspace / skills 配置
```

## 数据库（Prisma 8 + SQLite）

数据契约位于 `src/lib/server/prisma/contract.prisma`，当前定义了 10 个模型（`Dynasty`、`Author`、`Form`、`Post`、`Content`、`User`、`UserFavorite`、`Correction`、`Dict`、`Configuration`）；连接串由 `.env` 中的 `DATABASE_URL` 指定（SQLite 文件路径，默认 `./dev.db`）。

修改数据的流程：

1. 编辑 `src/lib/server/prisma/contract.prisma`
2. 运行 `pnpm contract:emit` 重新生成 `src/lib/server/prisma/contract.json` 和 `src/lib/server/prisma/contract.d.ts`（两个生成文件需提交到 git）
3. 在代码中通过 `src/lib/server/prisma/db.ts` 导出的 `db` 查询，IDE 会自动补全类型

更多命令与说明见 `prisma-8.md`。

## 测试

- `pnpm test:unit` 运行两个 Vitest project：
  - `client`：在 Playwright Chromium 浏览器中运行 `src/**/*.svelte.{spec,test}.{js,ts}`
  - `server`：在 Node 环境中运行其余 `src/**/*.{spec,test}.{js,ts}`
  - 每个测试至少需要一个断言（`requireAssertions: true`）
- `pnpm test:e2e` 匹配 `**/*.e2e.{ts,js}`，自动 `build && preview` 并在 4173 端口启动服务。
