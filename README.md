# PPT-Agent

PPT-Agent 通过访谈梳理演示需求，依次生成调研底稿、大纲和逐页策划。你可以预览并修改每页幻灯片，最后导出可编辑的 PowerPoint、PDF 或 HTML 演示稿。

## 本地运行

1. 安装 Node.js 24，在项目根目录运行 `npm ci`。
2. 首次运行时，参考[环境配置示例](configs/.env.example)创建 `configs/.env`，填写模型密钥 `DEEPSEEK_API_KEY`。已有配置可以直接使用。
3. 运行 `npm run dev`，打开[本地工作台](http://localhost:3000/)。

会话在服务运行期间保存在内存中。要下次继续编辑，请在导出面板选择“导出当前会话数据”；下次从欢迎页导入该文件。

## 文档

- [项目报告（PDF）](docs/PPT-Agent报告.pdf)
- [界面说明（PDF）](docs/PPT-Agent界面.pdf)
- [实现说明](docs/implementation.md)包含源码目录、服务端口、检查和生产构建命令。
