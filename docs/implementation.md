# PPT-Agent 实现说明

## 源码目录

| 位置 | 职能 |
| --- | --- |
| `src/app/` | Next.js App Router 的网页入口。`page.tsx` 组成首页，`layout.tsx` 设置网页标题、语言和全局布局，`globals.css` 提供全局样式。 |
| `src/ui/` | `workspace/` 管欢迎页、导航和操作记录，`panels/` 管制作步骤及其共用控件。 |
| `src/prompts/` | 各阶段发送给模型的提示词。 |
| `src/generation/` | 访谈、大纲、策划和 SVG 的生成与修改，以及模型调用。 |
| `src/workflow/` | `stages.ts` 定义流程阶段，`useWorkflow.ts` 管理编辑进度和操作，`restoreSession.ts` 恢复导入的编辑状态。 |
| `src/api/` | `client.ts` 供浏览器请求和下载，`routes.js` 处理 HTTP 请求，`server.js` 启动 Express。 |
| `src/exports/` | HTML 演示稿、PDF 和可编辑 PPTX 的生成。 |
| `src/storage/` | `sessions.js` 管理内存会话和会话快照，`outputPaths.js` 管理生成文件的路径。 |
| `configs/` | 服务端环境变量、TypeScript 配置和 Tailwind 扫描规则。项目根目录的 `next.config.js` 配置 API 转发和类型配置路径；`package.json` 的 `postcss` 字段登记样式插件。 |
| `output/` | 执行导出或保存渲染结果时生成，存放演示文稿、预览、SVG 和会话文件。 |

## 运行与检查

`npm run dev` 同时启动 Next.js 和 Express。网页默认使用 3000 端口，API 默认使用 3001 端口。浏览器默认直接向 Express 发送生成和导出请求，Next.js 也提供 `/api/` 转发。模型密钥由 Express 从环境中读取。

- `npm run check` 生成路由类型并执行 TypeScript 检查。
- `npm run build` 将生产版本写入 `.next/`。
- `npm start` 同时启动已构建的网页和 API。

首次运行的环境配置见[项目首页](../README.md#本地运行)。
