# 开发 1 视觉布局与多图层编辑指南（DESIGNER_GUIDE）

> 本文档面向 **开发 1（页面视觉与多图层排版）** 以及直接使用 **Codex / Claude Code / Antigravity** 调整页面样式的协作流程。
> **核心保证**：按本指南调整任意元素的位置、宽高、图层叠放顺序、按钮样式或文字样式，**均无需开发 2 修改任何交互/动效代码，且已绑定的交互与动效绝不失效**。

---

## 1. 你可以编辑的所有文件（纯声明式 JSON）

| 文件路径 | 负责内容 |
| --- | --- |
| `public/layouts/tokens.json` | 全站颜色 Token（纸色、墨蓝、砖红小标题、选中底色）、中英文字体栈与基础字号 |
| `public/layouts/chrome-header.layout.json` | 顶部全局导航栏（Brand、四个主栏目、已购/搜索/中英切换） |
| `public/layouts/shelf.layout.json` | 作曲家书架首页（微风树影、标题、前后按钮、3D 书架舞台、木板、时间轴） |
| `public/layouts/reader-catalog.layout.json` | 读谱页 · 右栏体裁手风琴目录（左右 50/50 布局） |
| `public/layouts/reader-analysis.layout.json` | 读谱页 · 右栏器乐分析 / 艺术歌曲歌词对译 |
| `public/layouts/work-article.layout.json` | 作品完整分析文章与付费购买页 |
| `public/layouts/ppt.layout.json` | 音乐历史 PPT 横版纸叠预览页 |
| `public/layouts/terms.layout.json` | 音乐术语双语索引页 |
| `public/layouts/stories.layout.json` | 音乐小故事与漫画单栏阅读页 |
| `public/layouts/about.layout.json` | 关于与辅导咨询页 |
| `public/layouts/purchases.layout.json` | 已购资料与订单找回页 |

所有布局文件都遵循 `public/layouts/layout.schema.json` 规范，可通过 `npm run validate:layouts` 一键校验。

---

## 2. 两种编辑方式（完全互通）

### 方式 A：可视化多图层设计平台（推荐拖拽排版）
1. 本地启动 `npm run dev` 后打开 `http://localhost:5173/#/studio`（或直接访问已部署的 GitHub Pages 地址加 `#/studio`）。
2. 在左侧「多图层列表」选择/排序图层，或在中央 **1440 × 900 画布** 直接拖拽位置、缩放尺寸、新增装饰文字/按钮/图片/色块，在右侧「属性面板」调整字体、颜色、边框、圆角、阴影及全站 Token。
3. **保存即生效**：
   - 本地 `npm run dev` 下点击 **「保存到仓库」**：直接写回 `public/layouts/*.layout.json`，切回前台立刻呈现新设计。
   - GitHub Pages 线上访问时：点击 **「保存本地预览」** 即时在浏览器生效；点击 **「导出 JSON」** 下载布局文件；或填入仓库 PAT 一键 **「直推 GitHub 发布」**，GitHub Actions 将自动部署新样式。

### 方式 B：用 Codex / Claude Code / Antigravity 直接调整
直接向 AI 下达指令即可，例如：
- 「帮我把 `public/layouts/shelf.layout.json` 里的 `shelf_open_btn` 改成深蓝底白字圆角按钮，并下移 20px」
- 「在 `public/layouts/reader-analysis.layout.json` 中新增一个装饰分割线图层，并把作品标题字号加大」
- 「把 `public/layouts/tokens.json` 的砖红小标题颜色调整为更深一点的酒红色」

---

## 3. 唯一铁律：保留 `slot` 语义锚点

每个与开发 2 交互/动效关联的图层都有一个 `"slot": "..."` 字段（例如 `"slot": "shelf.openCollectionBtn"`）。

- ✅ **可以自由修改**：`frame`（`x`, `y`, `w`, `h`, `zIndex`, `mobileOrder`）、`style`（字体、颜色、背景、边框、圆角、阴影、内边距、悬停色、`customCss`）、`content`（中英文显示文案）、新增任意装饰图层（不带 `slot`）。
- ❌ **请勿修改或删除**：必填交互图层的 `"slot"` 字符串值。即使不慎删漏，运行时 `layoutValidator.ts` 也会自动按契约补回默认锚点并在控制台与设计台发出提醒，保证线上永不崩溃。

---

## 4. 开发 2 如何独立验收动效？

打开 `#/motion-lab`：
- 切换 **「中立骨架模式」** 可剥离所有页面皮肤，独立验收 M01–M10 全部交互与动效；
- 点击 **「布局随机扰动压测」** 可实时验证即使开发 1 大幅移动图层坐标或改变样式，开发 2 的动效绑定依然 100% 有效。
