# sloth music · The Composer Library & Studio (v0.8)

基于 **Sloth Music PRD v0.8**、**网页交互设计文档 v0.8** 及 4 张高保真设计稿实现的古典谱例分析、教学课件与音乐人文网站。

## 核心工程架构：开发 1（页面样式）↔ 开发 2（交互与动效）彻底解耦

| 分工 | 专属工具与文件 | 独立验收方式 |
| --- | --- | --- |
| **开发 1（页面样式与多图层摆放）** | `#/studio` 可视化多图层设计平台 + `public/layouts/*.layout.json` + `public/layouts/tokens.json`（详见 [DESIGNER_GUIDE.md](./DESIGNER_GUIDE.md)） | 拖拽/调整样式或使用 Codex / Claude Code / Antigravity 直接改 JSON；本地保存直写仓库，线上支持即时草稿/导出 JSON/可选 GitHub PAT 直推自动部署，**开发 2 零改代码** |
| **开发 2（页面组织、交互与动效）** | `src/contracts/slots.ts`（语义锚点契约）+ `src/motion/`（M01–M10 动效引擎）+ `src/components/LayerRenderer.tsx`（双层 DOM 变换隔离壳） | 打开 `#/motion-lab` 切换 **中立骨架模式**、**0.25x–2x 倍速**、**减弱动效** 与 **布局随机扰动压测**，不依赖视觉样式独立验收全套动效 |

## 本地运行与测试

```bash
npm install
npm run dev            # 本地开发（内置 /__studio/save-layout 直写仓库中间件）
npm run typecheck      # TypeScript 严格检查
npm run validate:layouts # 校验 10 份页面布局 JSON 与必填 slotId 契约
npm test               # Vitest 自动化测试（含解耦扰动测试与权限隔离测试）
npm run build          # 生产打包
```

## 主要入口（Hash 路由，100% 兼容 GitHub Pages）

- `#/shelf` — 作曲家书架首页（微风树影 M01、1 封面 + 8 书脊 3D 书架 M02–M04、时期与年代时间轴 M05）
- `#/composer/ravel` — 读谱与体裁手风琴目录（M06–M08）
- `#/composer/ravel/analysis/ravel-oiseaux-tristes` — 器乐分析（《悲鸟》）
- `#/composer/schubert/analysis/schubert-gretchen` — 艺术歌曲德汉/德英逐行对译（《纺车旁的格蕾琴》D 118）
- `#/work/ravel-oiseaux-tristes` — 完整分析文章试读、可选曲式表、独立付费购买与关联课件
- `#/ppt` — 音乐历史 PPT（单曲型/专题型、横版纸叠样页预览 M09）
- `#/terms` — 双语音乐术语与跨作品对比
- `#/stories` — 音乐小故事与纵向漫画阅读
- `#/about` — 关于与辅导咨询
- `#/purchases` — 已购资料、邮箱验证找回与订单状态机
- `#/admin` — 站长内容后台 CMS（书封定制、富文本/HTML 双编辑、标注谱全部免费/自定义预览逐页勾选）
- `#/studio` — **开发 1 多图层页面设计平台**
- `#/motion-lab` — **开发 2 独立动效验收台**
