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
- `pnpm prisma contract emit`（修改 `src/lib/server/prisma/contract.prisma` 后必须执行，重新生成 `contract.json` 与 `contract.d.ts`；`package.json` 中不存在 `contract:emit` 脚本）
- `pnpm prisma migration plan --name <名称>` → `pnpm prisma db migrate` → `pnpm prisma db verify`（数据库结构变更流程）

## 站点地图（Sitemap）

- `/sitemap.xml` 为站点地图索引，按 sitemap 协议上限（50,000 条/文件）分片：`/sitemap-pages.xml`（固定入口页与朝代页）、`/sitemap-authors-{page}.xml`（诗人页）、`/sitemap-posts-{page}.xml`（诗词页）。
- `/robots.txt` 为静态文件（`static/robots.txt`），禁用 `/adm` 并声明 `Sitemap: /sitemap.xml`；站点使用独立域名时可直接改为完整地址。
- 站点地址优先取环境变量 `SITE_ORIGIN`，未配置时回退请求来源（`resolveSiteOrigin`，见 `src/lib/server/site.ts`）；XML 构建、分页与缓存工具在 `src/lib/server/sitemap.ts`。
- 新增可公开索引的页面时，同步更新 `sitemap-pages.xml` 或对应分片接口。

## 编码约定

- Svelte 组件使用 runes 模式；`vite.config.ts` 已强制开启（`node_modules` 除外）。
- Prettier：Tab 缩进、单引号、无尾逗号、`printWidth: 100`；改动后保持 `pnpm lint` 通过。
- TypeScript strict；通过 `#lib` 别名引用 `src/lib`。
- 单元测试分两个 Vitest project：`client`（Playwright Chromium，匹配 `src/**/*.svelte.{spec,test}.{js,ts}`）与 `server`（Node，匹配其余 `src/**/*.{spec,test}.{js,ts}`）；每个测试至少要有一个断言。E2E 文件匹配 `**/*.e2e.{ts,js}`，Playwright 会自动 `build && preview`。
- 数据库统一通过 `src/lib/server/repository` 导出的 `repositories` 访问（底层为 `src/lib/server/prisma/db.ts` 的 `db`；`$lib/server/*` / `#lib/server/*` 仅服务端可导入，SvelteKit 会阻止客户端代码引用），连接串来自 `.env` 的 `DATABASE_URL`。
- `src/lib/server/prisma/contract.json`、`src/lib/server/prisma/contract.d.ts` 为生成文件，不要手改，需提交到 git。
- `.env` 已被 git 忽略，仅提交 `.env.example`。

## 系统配置约定（Configuration）

- 字段：`parentId`（上下级/分组）、`key`（`@unique`）、`label`、`value`（字符串直接落库，不额外包裹 JSON 双引号）、`value2`（备用文本）、`param`（前端展示元数据 JSON 或空串）、`isClassified`（涉密，默认 `false`）、`orderNumber`（默认 `99`）、`disabled`（默认 `false`）、`desc`。
- 可见性口径：
  - `disabled=true` 的配置项在前台、`control` 下发和服务端按 key 直读（`findEnabledByKey` / `findEnabledValueByKey`）中均不生效；
  - `isClassified=true` 的配置项**不进入前台 `control` 与 `/settings`**，但服务端可按 key 直读、后台仍可见可编辑；敏感键（如 `admin_group_id`）应标记涉密；
  - 有子项的父节点仅作分组，不生成表单项、不进入 `control`。
- 前台 `control`（`(app)/+layout.server.ts`）：只下发公开叶子项，按 `orderNumber, id` 升序组装为 `{ [key]: value }`。
- `param` 协议与解析集中在 `src/lib/components/(adm)/config-param.ts`：`type` ∈ `input|password|email|upload|select|switch|textarea|number`；`options` 支持数组 / `dict://字典key` / `/站内路径`（服务端 GET 代理，返回 `[{label,value}]` 或 `{data:[...]}`，仅允许站内安全路径）；`tips`、`placeholder`、`value`（空值时的默认值）、`attrs`（白名单 `min/max/step/rows/disabled/readonly/required`）；`switch` 前 2 项分别为开/关；`extra` 支持 `encoder`（如 `password_hash` 保存前将明文转为 bcrypt 哈希）与 `filled`（`false` 表示不回显，空提交跳过保存、成功后清空输入框，不下发 `control`）。
- 值编解码统一使用 `decodeConfigValue` / `encodeConfigValue`：保存时字符串原样落库（不加引号），读取 `decodeConfigValue` 兼容历史 JSON 字符串写法与原始文本。
- 动态表单组件为 `src/lib/components/(adm)/ConfigField.svelte`（基于 UI 组件库封装：Input/InputVariant/InputNumber/Textarea/Select/Switch/Upload）；前台设置页 `(app)/settings` 按 `parentId` 分组渲染，仅超管（`requireSuperAdmin`）可保存；后台系统设置页 `(adm)/adm/configuration` 按分组用 `Tabs` 展示配置项并自动保存（输入完成/失焦或选择变更后提交当前字段，输入过程中不提交），分组节点不可直接修改。
- 默认密码配置 `default_password` 通过 `extra.encoder=password_hash` 保存为哈希，`extra.filled=false` 不回显；管理员新增用户留空密码或重置密码时直接将配置值作为 `user_credential.hash` 使用。`disabled_signup` / `disabled_login` 为注册/禁用登录开关（1 表示禁用，服务端直读；缺失时兼容 `allow_signup` / `allow_login` 等历史键回退）。
- 用户自主注册（`(app)/signup`）的默认分组读取启用的配置项 `default_group_id`（`resolveDefaultGroupId`，见 `src/lib/server/auth.ts`），值为已存在的 `user_group.id`，未配置/禁用/分组不存在时 `groupId` 为 `null`。
- 新增配置项读取一律走 `repositories.configuration` 的对应方法，不要直接拼接 ORM 查询绕过 `disabled` / 涉密口径。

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
