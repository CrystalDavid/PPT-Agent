# PPT-Agent

PPT-Agent 通过访谈梳理演示需求，生成调研底稿、大纲和逐页策划，支持预览、修改和导出可编辑的 PowerPoint。

## 本地运行

使用 Node.js 24 LTS 和 npm。在项目根目录运行 `npm ci`。首次配置模型时，按 `configs/.env.example` 填写 `configs/.env`，已有配置可以直接使用。

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 同时启动 Next.js 开发服务和 Express API |
| `npm run check` | 生成路由类型并执行 TypeScript 检查 |
| `npm run build` | 生成生产版本到 `.next/` |
| `npm start` | 启动已构建的网页和 API |

默认从 [本地网页](http://localhost:3000) 打开工作台。Express 默认监听 3001 端口。浏览器直接向 Express 发送生成和导出请求，项目也保留了 Next 的 `/api/` 转发入口。模型密钥只供 Express 读取。

## 文件放哪里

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
| `docs/` | [项目报告](docs/PPT-Agent报告.pdf)和[界面说明](docs/PPT-Agent界面.pdf)。 |
| `output/` | 执行导出或保存渲染结果时生成，存放演示文稿、预览、SVG 和会话文件。 |

会话在服务运行期间保存在内存中。需要下次接着编辑时，在导出面板选择“导出当前会话数据”，下次从欢迎页导入该文件。
