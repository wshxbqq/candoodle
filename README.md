# Candoodle

> AI 图形游乐场：把名字、句子和几笔线条，变成会动的图形。

[线上站点](https://candoodle.originalfun.net) · [GitHub](https://github.com/wshxbqq/candoodle)

![Candoodle 首页](docs/screenshot.png)

Candoodle 是一个开源的 AI 图形游乐场。首页有三个入口：

- **人生 K 线**：说出一个人名或贴一段生平，模型把关键节点排成 K 线，再用 Canvas 播放人物海报、集合竞价、生涯行情和全景收尾。
- **傅里叶画室**：输入一句话、上传图片，或直接用画板画一个轮廓，浏览器端做离散傅里叶变换，用 1–192 阶圆链把图形一笔一笔画出来。
- **作品墙**：所有公开作品，用户新作品优先，种子作品垫底。点开任意一个，用浏览器现场播放。

站点本身是播放器：不存视频，只存几 KB 的 JSON / SVG。导出视频在用户浏览器里完成，服务器不参与渲染。

## 给 Candoodle 留一行

如果你用 Candoodle 做了视频，分享时方便的话，欢迎在片尾或简介里提一句。看到自己做的小工具出现在你的作品里，我会很开心。

> 本视频使用 wshxbqq 开源的 Candoodle 制作 · [github.com/wshxbqq/candoodle](https://github.com/wshxbqq/candoodle)

## 功能

- 人生 K 线：14–22 个节点、阶段、人物海报、K 线动画、事件账本、全景收尾。
- 傅里叶画室：文字 / 最多两张图片 / 手绘画板三种输入；手绘直接本地出结果，不调用模型。
- 作品墙：竖版 K 线海报卡、傅里叶线稿卡、用户作品优先、分页加载。
- 生成体验：SSE 流式阶段、最近三条人话日志、推理心跳、2–5 分钟预计、失败/拦截重试。
- 内容安全：生成前审核与生成并行，审核不通过会中断生成流。
- 动效：全局粒子、指针光晕、卡片聚光、悬浮上浮、扫光、入场动画；支持 `prefers-reduced-motion`。
- 双语：中文为根路径，英文加 `/en` 前缀。
- 响应式：桌面三列入口，移动端单列大卡。

## 技术栈

- Next.js 16（App Router）+ React 19
- TypeScript
- Tailwind CSS 4
- PostgreSQL / Neon（`postgres` 客户端，首次查询自动建表）
- SSE（生成流式阶段与日志）
- Canvas 2D（K 线播放器、傅里叶播放器、手绘画板）
- OpenAI-compatible Chat Completions（流式 + JSON 输出）

## 快速开始

要求 Node.js 20+、pnpm 11+。

```bash
pnpm install
cp .env.example .env.local
# 填入下面的环境变量
pnpm dev
```

打开 <http://localhost:3000>。

生产构建：

```bash
pnpm build
pnpm start
```

## 环境变量

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `LLM_BASE_URL` | 是 | OpenAI-compatible API Base URL，通常以 `/v1` 结尾 |
| `LLM_API_KEY` | 是 | 模型 API Key，只放服务端 |
| `LLM_MODEL` | 是 | 支持流式输出和 JSON 的模型名 |
| `DATABASE_URL` | 是 | PostgreSQL / Neon 连接串 |
| `NEXT_PUBLIC_SITE_URL` | 是 | 站点公开地址，用于 canonical、sitemap、llms.txt |
| `IP_SALT` | 是 | 生成限流用的 IP 哈希盐 |
| `SEED_SECRET` | 否 | 调用 `/api/seed` 灌种子数据时的请求头密钥 |
| `RATE_LIMIT_PER_HOUR` | 否 | 每小时生成上限，`0` 表示不限 |

模型请求在 `src/lib/model.ts` 里统一封装。默认会发送 `reasoning.effort`，如果你的模型网关不支持，改这一处即可。

## 数据库

首次请求会自动执行建表：

```sql
create table if not exists works (
  id text primary key,
  kind text not null,
  lang text not null default 'zh',
  title text not null,
  summary text,
  subject text,
  input_text text,
  artifact text,
  meta jsonb,
  status text not null default 'generating',
  stage text,
  error text,
  is_seed boolean not null default false,
  views integer not null default 0,
  ip_hash text,
  created_at timestamptz not null default now()
);
```

不需要手动迁移。生产环境建议用 Neon 或任意托管 PostgreSQL。

## 种子数据

`seed/persons.json` 内置 28 个人物配置，可直接上墙。重新生成：

```bash
node scripts/build-seed.mjs /path/to/person-dir
```

灌入数据库：

```bash
curl -X POST http://localhost:3000/api/seed \
  -H "x-seed-secret: $SEED_SECRET"
```

## 目录结构

```text
src/app/                路由与 API
  api/generate/         生成 SSE：审核 + 生成 + 日志 + 入库
  api/draw/             手绘直出：不调用模型
  api/works/            作品列表、单作品、原始产物
  api/live/             正在生成列表
  api/seed/             种子数据
src/components/         Workbench、DrawPadModal、KLinePoster、
                        AmbientBackground、CardGlow、播放器、作品墙
src/lib/                model、prompts、validate、fourier、db、works
public/kline/           人生 K 线播放器（iframe 嵌入）
seed/persons.json       28 个人物种子
scripts/build-seed.mjs  从人物目录重建种子
```

## 生成流程

### 人生 K 线

1. 输入人名或生平。
2. 审核与生成并行。
3. 模型一次输出 14–22 个节点的 JSON。
4. `normalizeKline()` 修正阶段、glyph、beats、close 等字段。
5. 入库为 JSON，详情页用 `public/kline/` 播放器渲染。
6. 首页 / 作品墙用 `KLinePoster` 渲染竖版海报卡。

### 傅里叶画室

1. 文字 / 图片 / 手绘三种输入。
2. 模型输出 SVG `<polyline>`；手绘走 `/api/draw` 直接归一化。
3. 浏览器端 `src/lib/fourier.ts` 做 4096 点重采样与 DFT。
4. 1–192 阶圆链逐级绘制。

### 手绘画板

画板只在浏览器本地记录笔迹，提交时把折线点传给 `/api/draw`，服务端归一化成 SVG 后入库，不调用模型。

## API

| 路径 | 方法 | 说明 |
| --- | --- | --- |
| `/api/generate` | POST | 生成 SSE，事件：`stage` / `log` / `done` / `rejected` / `error` |
| `/api/draw` | POST | 手绘折线直出入库 |
| `/api/works` | GET | 作品分页，支持 `kind` / `cursor` / `limit` |
| `/api/works/[id]` | GET | 单作品元数据 |
| `/api/works/[id]/raw` | GET | 原始 SVG / JSON |
| `/api/live` | GET | 正在生成列表 |
| `/api/seed` | POST | 种子数据，需要 `x-seed-secret` |

## 部署

推荐 Vercel + Neon：

1. 导入仓库，设置上面的环境变量。
2. 绑定域名，把 `NEXT_PUBLIC_SITE_URL` 改成正式域名。
3. `vercel deploy --prod`。

生成接口的 `maxDuration` 为 300 秒；如果模型排队较久，需要相应调整平台函数上限。

## 内容与边界

- 人生 K 线的「人生指数」是创意演绎，不是对真实人物的事实评价。
- 傅里叶线稿是模型对输入的抽象再创作。
- 生成前会做内容检查；色情、暴力、政治敏感、针对真实在世个人的攻击性内容不受理。
- 不保存视频；导出视频在用户浏览器里完成。
- 作品墙默认公开。如果出现不合适内容，请通过 GitHub Issues 联系维护者。

## License

[MIT](LICENSE)
