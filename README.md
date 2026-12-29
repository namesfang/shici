# shici

基于 SvelteKit 的诗词（shici）项目，包含诗词浏览、检索、用户账号、后台管理与系统配置等模块，数据层使用 Prisma 8（SQLite）。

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

| 命令                                       | 说明                                                          |
| ------------------------------------------ | ------------------------------------------------------------- |
| `pnpm dev`                                 | 启动开发服务器                                                |
| `pnpm build`                               | 生产构建（adapter-node）                                      |
| `pnpm preview`                             | 预览生产构建                                                  |
| `pnpm check`                               | `svelte-kit sync` + `svelte-check` 类型检查                   |
| `pnpm check:watch`                         | 监听模式类型检查                                              |
| `pnpm lint`                                | Prettier 检查 + ESLint                                        |
| `pnpm format`                              | Prettier 格式化                                               |
| `pnpm test:unit`                           | Vitest（watch 模式）                                          |
| `pnpm test:e2e`                            | Playwright E2E（自动 build + preview）                        |
| `pnpm test`                                | 单元测试 + E2E                                                |
| `pnpm prisma contract emit`                | 重新生成 Prisma 契约文件（修改 `contract.prisma` 后必须执行） |
| `pnpm prisma migration plan --name <名称>` | 生成迁移计划                                                  |
| `pnpm prisma db migrate`                   | 应用迁移到 `DATABASE_URL` 指向的数据库                        |
| `pnpm prisma db verify`                    | 校验迁移后的数据库结构与契约一致                              |

## 项目结构

```
src/
├── routes/
│   ├── +layout.svelte          # 全局布局
│   └── +page.svelte            # 首页
├── lib/
│   ├── server/
│   │   └── prisma/             # Prisma 8 数据层（仅服务端可导入）
│   │       ├── contract.prisma # 数据契约（18 个模型）
│   │       ├── contract.json   # 生成的契约（需提交）
│   │       ├── contract.d.ts   # 生成的类型（需提交）
│   │       └── db.ts           # 数据库客户端
│   ├── components/             # 公共组件（(adm)/ 含 ConfigField 动态配置字段与 config-param 解析）
│   ├── server/repository/      # 数据仓储层（含 configuration.repository.ts）
│   └── index.ts                # #lib 别名入口
├── app.html
└── app.d.ts
prisma.config.ts                # Prisma CLI 配置
prisma-8.md                     # Prisma 8 上手文档
migrations/                     # Prisma 8 迁移记录
.env.example                    # DATABASE_URL 示例
pnpm-workspace.yaml             # workspace / skills 配置
```

前台路由含 `(app)/settings`（按 `param` 动态渲染的站点设置页）；后台路由含 `(adm)/adm/configuration`（配置项维护）与 `(adm)/adm/dict`（字典维护）。

## 数据库（Prisma 8 + SQLite）

数据契约位于 `src/lib/server/prisma/contract.prisma`，当前定义了 18 个模型（`Dynasty`、`Author`、`Form`、`Post`、`Content`、`Quote`、`Tag`、`PostTag`、`UserGroup`、`User`、`UserCredential`、`PasswordResetToken`、`UserCollection`、`Correction`、`Donation`、`Dict`、`Configuration`、`Menu`）；连接串由 `.env` 中的 `DATABASE_URL` 指定（SQLite 文件路径，默认 `./dev.db`）。

修改数据的流程：

1. 编辑 `src/lib/server/prisma/contract.prisma`
2. 运行 `pnpm prisma contract emit` 重新生成 `src/lib/server/prisma/contract.json` 和 `src/lib/server/prisma/contract.d.ts`（两个生成文件需提交到 git）
3. 运行 `pnpm prisma migration plan --name <名称>` 生成迁移，再 `pnpm prisma db migrate` 应用、`pnpm prisma db verify` 校验
4. 在代码中通过 `src/lib/server/repository` 导出的 `repositories` 访问数据库（底层由 `src/lib/server/prisma/db.ts` 的 `db` 提供），IDE 会自动补全类型

更多命令与说明见 `prisma-8.md`。

## 系统配置（configuration）

`Configuration` 模型不仅存配置键值，还承担**配置分组**与**前端展示元数据**的职责：

| 字段           | 类型             | 说明                                                                                         |
| -------------- | ---------------- | -------------------------------------------------------------------------------------------- |
| `id`           | `Int`            | 主键，自增                                                                                   |
| `parentId`     | `Int?`           | 父级配置 id，用于组织上下级；有下级的父节点仅作**分组标题**，不生成表单、不进入 `control`    |
| `key`          | `String @unique` | 配置键，全局唯一                                                                             |
| `label`        | `String`         | 配置名称（前台展示与分组标题）                                                               |
| `value`        | `String`         | 配置值，**必须是合法 JSON 字符串**（如 `"经典"`、`"1"`、`{"data":{"a":1}}`），保存时统一编码 |
| `value2`       | `String`         | 备用值字段，默认空串                                                                         |
| `param`        | `String`         | 前端展示元数据（JSON 或空串），见下表                                                        |
| `isClassified` | `Boolean`        | 涉密标记，默认 `false`；`true` 时不下发到前台 / `control`，仅服务端可读，后台仍可见可编辑    |
| `orderNumber`  | `Int`            | 排序号，默认 `99`，按升序展示                                                                |
| `disabled`     | `Boolean`        | 是否禁用，默认 `false`；禁用后前台与 `control` 不下发，服务端按 key 直读也不生效             |
| `desc`         | `String`         | 备注/说明，给后台维护者看                                                                    |

**暴露规则**

- 前台页面通过 `(app)/+layout.server.ts` 下发 `control`：仅包含 `disabled=false` 且 `isClassified=false` 的**叶子节点**（有子项的父节点不进入），按 `orderNumber, id` 升序；`row.key -> row.value`。
- 服务端按 key 直读（如 `login`、`signup`、`adm/user`）需使用 `findEnabledByKey` / `findEnabledValueByKey`，同样受 `disabled` 控制，不受 `isClassified` 限制。
- 敏感配置（如 `admin_group_id`、`default_group_id`）应勾选「涉密」，避免随 `control` 暴露到浏览器。
- 用户自主注册时按 `default_group_id`（启用的配置项，值为已存在的 `user_group.id`）写入 `user.groupId`；未配置、已禁用或分组不存在时不归属任何分组。

**`param` 展示协议**

```json
{
	"type": "input",
	"options": [{ "label": "选项一", "value": "1" }],
	"tips": "配置提示信息",
	"placeholder": "请输入",
	"value": "默认值",
	"attrs": { "min": 0, "max": 10, "rows": 4 },
	"extra": { "encoder": "password_hash", "filled": false }
}
```

- `type`：支持 `input`、`password`、`email`、`upload`、`select`、`switch`、`textarea`、`number`，缺省按 `input` 处理。
- `extra`：`encoder` 在保存前转换输入值（`password_hash` 将明文编码为 bcrypt 哈希）；`filled: false` 表示该字段不回显（页面与前台 `control` 均不下发原值），空提交跳过保存，保存成功后清空输入框。
- `options` 三种来源，按形态自动识别：
  1. 数组：`[{ label, value }]`，`select` / `switch` 适用；`switch` 取前 2 项，**第 1 项为开、第 2 项为关**；
  2. `dict://字典key`：取该 key 下启用（`enabled`）的字典项，按字典 `orderNumber` 排序；
  3. `/站内路径`：走服务端代理 GET 请求，接口返回 `[{label,value}]` 或 `{data:[...]}`；仅允许站内安全绝对路径（单个 `/` 开头，禁止 `//`、`\`、空白与 `..`），否则忽略。
- `tips`：前台用户看到的提示；`placeholder`：`input` / `password` 占位文本；`value`：当 `configuration.value` 解码为空时的默认值。
- `attrs`：控件附加属性，仅白名单 `min`、`max`、`step`、`rows`、`disabled`、`readonly`、`required`。
- 容错：`param` 非法 JSON 时按无展示配置处理，不中断页面渲染。
- 值编解码：`configuration.value` 解成表单文本用 `decodeConfigValue`，提交时用 `encodeConfigValue` 编码回合法 JSON（文本 `新的标题` 存为 `"新的标题"`）。

**相关入口**

- 后台维护：`(adm)/adm/configuration`，仅超管可访问；按分组使用 `Tabs` 展示配置项，修改后自动提交当前字段；`default_password` 保存时经 `extra.encoder=password_hash` 转为哈希且不回显，管理员新增用户留空密码或重置密码时直接将该配置值作为 `user_credential.hash`。
- 前台设置页：`(app)/settings`，按 `parentId` 分组渲染公开叶子配置项；`options` 在服务端解析（`dict://` 查仓库、`/path` 走后端代理）；提交保存仅超管可执行，并按白名单校验提交的 key、仅更新公开叶子项。

## 站点地图

- `/sitemap.xml`：站点地图索引，按 sitemap 协议上限（50,000 条/文件）分片指向 `/sitemap-pages.xml`（固定入口与朝代页）、`/sitemap-authors-{page}.xml`（诗人页）与 `/sitemap-posts-{page}.xml`（诗词页），条目附带 `lastmod`。
- `/robots.txt`：静态文件（`static/robots.txt`），保留 `Disallow: /adm` 并声明 `Sitemap: /sitemap.xml`；如站点使用独立域名，可直接改为完整地址。
- 站点地址优先取环境变量 `SITE_ORIGIN`，未配置时取请求来源；XML 工具与分页逻辑位于 `src/lib/server/sitemap.ts`。

## 测试

- `pnpm test:unit` 运行两个 Vitest project：
  - `client`：在 Playwright Chromium 浏览器中运行 `src/**/*.svelte.{spec,test}.{js,ts}`
  - `server`：在 Node 环境中运行其余 `src/**/*.{spec,test}.{js,ts}`
  - 每个测试至少需要一个断言（`requireAssertions: true`）
- `pnpm test:e2e` 匹配 `**/*.e2e.{ts,js}`，自动 `build && preview` 并在 4173 端口启动服务。
