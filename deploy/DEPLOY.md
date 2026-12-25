# shici 线上部署说明

本目录是 `@sveltejs/adapter-node` 的生产构建产物，仅包含运行所需文件，不依赖源码与开发工具。

## 环境要求

- Node.js >= 22.17（项目开发使用 Node 26 / `^26.13.1`，建议服务器安装 Node 22 LTS 以上版本）
- pnpm >= 12（`package.json` 与 `pnpm-workspace.yaml` 使用 pnpm 12 配置；低版本可能忽略 `allowBuilds`）
- PM2

## 目录结构

```
shici/
├── build/                 # SvelteKit adapter-node 构建产物（服务入口 build/index.js）
├── data/                  # SQLite 数据库目录（需单独上传 .db 文件到这里）
├── logs/                  # PM2 日志输出目录
├── package.json           # 仅生产依赖
├── pnpm-lock.yaml         # 生产锁文件
├── pnpm-workspace.yaml    # pnpm 12 构建脚本白名单（esbuild）
├── .npmrc                 # 镜像源配置
├── .env                   # 环境变量（含随机 SESSION_SECRET，已生成，可直接修改）
├── .env.example           # 环境变量示例
├── ecosystem.config.cjs   # PM2 启动配置
└── DEPLOY.md              # 本说明
```

## 首次部署

1. 上传并解压压缩包到服务器，例如：

   ```bash
   unzip shici-0.0.1-xxxxxxxx-xxxxxx.zip -d /www
   cd /www/shici
   ```

2. 将你单独上传的数据库文件放到 `data/shici.db`（与 `.env` 中 `DATABASE_URL` 保持一致；
   若文件路径或名称不同，请同步修改 `.env` 的 `DATABASE_URL`）。
   请确保运行用户对 `data/` 目录及 `.db` 文件有读写权限（SQLite 会在同目录生成 `-wal` / `-shm` 临时文件）。

   > 注意：数据库需要与本次构建的 Prisma 数据契约一致；若服务启动后日志提示
   > `CONTRACT.SIGNATURE_MISMATCH`，说明上传的数据库结构与当前代码不匹配。

3. 按需检查 `.env`（压缩包内已自动生成一份可用的 `.env`，包含随机 `SESSION_SECRET` 与默认端口）：

   - 修改端口：`PORT`（默认 `3000`）
   - 如通过 Nginx 反向代理且仅本机监听，可把 `HOST` 改为 `127.0.0.1`
   - 配置域名/邮件/OSS 等可选变量，参考 `.env.example` 内注释

4. 安装生产依赖（`node_modules` 未打包，需在服务器安装）：

   ```bash
   pnpm install
   ```

   已提供 `pnpm-lock.yaml`，等价于 `pnpm install --prod --frozen-lockfile`；`package.json` 中已移除开发依赖，
   默认只会安装运行时依赖，无需加 `--prod`。

5. 用 PM2 启动：

   ```bash
   pm2 start ecosystem.config.cjs
   pm2 save
   pm2 startup        # 按提示执行输出的命令，配置开机自启
   pm2 logs shici     # 查看启动日志
   ```

6. 访问 `http://服务器IP:3000` 验证服务是否正常（或通过 Nginx 反代域名访问）。

## HTTPS 与反向代理

- 生产模式（`NODE_ENV=production`）下登录态等 Cookie 带 `Secure` 标记，**只能通过 HTTPS 域名访问**；
  如果直接用 `http://IP:3000` 访问，浏览器不会回传登录 Cookie，表现为登录后仍处于未登录状态。
  请为站点配置 HTTPS（Nginx / Caddy 等反向代理 + 证书）。
- 反向代理示例（Nginx）：

  ```nginx
  server {
      listen 443 ssl http2;
      server_name www.example.com;

      location / {
          proxy_pass http://127.0.0.1:3000;
          proxy_set_header Host $host;
          proxy_set_header X-Forwarded-Proto $scheme;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
          proxy_set_header X-Real-IP $remote_addr;
      }
  }
  ```

  使用反代时 `.env` 中设置 `HOST=127.0.0.1`，并配置
  `SITE_ORIGIN=https://www.example.com`、`ORIGIN=https://www.example.com`（避免表单来源校验失败）。

- 若只是临时用 HTTP 调试验证，可将 `ecosystem.config.cjs` 中 `NODE_ENV` 临时改为 `development` 后
  `pm2 restart shici`（不推荐长期这样运行）。

## 更新部署

1. 上传新压缩包并解压到新目录（或覆盖旧目录中的 `build/`、`package.json`、`pnpm-lock.yaml`、
   `pnpm-workspace.yaml`、`.npmrc`、`ecosystem.config.cjs`）；
2. **保留服务器上已有的 `data/`、`.env`、`logs/`，不要覆盖**；
3. 执行 `pnpm install`，然后 `pm2 restart shici`（或 `pm2 reload shici`）。

## 常用 PM2 命令

```bash
pm2 start ecosystem.config.cjs   # 启动
pm2 restart shici                # 重启
pm2 stop shici                   # 停止
pm2 delete shici                 # 删除
pm2 logs shici                   # 查看日志
pm2 status                       # 查看状态
```

## 环境变量说明

| 变量                    | 说明                                                                         |
| ----------------------- | ---------------------------------------------------------------------------- |
| `DATABASE_URL`          | SQLite 文件路径（如 `./data/shici.db` 或绝对路径），相对路径基于进程工作目录 |
| `SESSION_SECRET`        | 会话签名密钥，生产环境必须设置足够长的随机值                                 |
| `HOST` / `PORT`         | 监听地址与端口，默认 `0.0.0.0:3000`                                          |
| `TITLE`                 | 站点标题，默认 `中华诗词网`                                                  |
| `SITE_ORIGIN`           | 站点对外访问地址，用于邮件链接                                               |
| `ORIGIN`                | 反向代理场景下用于 SvelteKit 表单 CSRF 来源校验                              |
| `SMTP_*` / `MAIL_FROM*` | 邮件发送配置                                                                 |
| `OSS_*`                 | 阿里云 OSS 上传配置                                                          |
