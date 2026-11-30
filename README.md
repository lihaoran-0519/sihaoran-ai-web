# Sihaoran AI Web

门户 [sihaoran.cn](https://sihaoran.cn/) 下的模型对话前端（`/ai`）。  
后端仓库：`sihaoran-ai-server`（Spring Boot，context-path `/ai/api`）。

## 技术栈

- Vue 3 + Vite + TypeScript
- Vue Router + Pinia
- 流式聊天（对接后端 SSE：`meta` / `delta` / `done` / `error`）
- Markdown（marked + highlight.js 按需语言包）

## 功能（MVP）

1. 注册 / 登录（JWT）
2. 会话列表、新建、删除
3. 流式对话 + 消息 Markdown
4. 基路径 `/ai/`，API `/ai/api/**`

## 本地开发

需同时启动后端（默认 `http://localhost:8080`）。

```bash
npm install
npm run dev
```

打开：`http://localhost:5173/ai/`  
Vite 将 `/ai/api` 代理到 `http://localhost:8080`。

## 与后端契约

统一响应（非 SSE）：`{ "code": 0, "message": "ok", "data": ... }`

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/auth/register` | 注册 |
| POST | `/auth/login` | 登录 |
| POST | `/auth/refresh` | 刷新 Token |
| GET | `/auth/me` | 当前用户 |
| GET/POST/DELETE | `/conversations` | 会话 CRUD |
| PUT | `/conversations/{id}` | 重命名 |
| GET | `/conversations/{id}/messages` | 消息列表 |
| POST | `/chat/completions` | 流式聊天 SSE |

SSE 事件名：`meta` → `delta`* → `done` | `error`

## 构建部署

```bash
npm run build
```

产物 `dist/` 挂到 Nginx `/ai/`。示例见 `deploy/nginx-ai.conf.example`（与后端 `deploy/` 一致）。
