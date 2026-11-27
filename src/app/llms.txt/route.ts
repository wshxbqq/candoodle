import { CONTACT_EMAIL, SITE } from "@/lib/site";
import { listWorks } from "@/lib/works";

export const dynamic = "force-dynamic";

export async function GET() {
  const works = await listWorks({ kind: "all", limit: 40 }).catch(() => []);

  const lines: string[] = [
    `# ${SITE.name}`,
    "",
    "> Candoodle 是一个 AI 图形游乐场。输入一句话或一张照片，生成用傅里叶圆链一笔一笔画出来的线稿；或者把一个人的生平画成 K 线。站点本身就是播放器，只存 JSON 与 SVG，不存视频。",
    "",
    "## 玩法",
    "",
    "- 人生 K 线：`/` — 人名或一段生平 → 14 到 22 个关键节点的 JSON → 完整移植的行情动画（人物海报、集合竞价、落章、生涯行情、全景收尾）。",
    "- 傅里叶画室：`/fourier` — 文字、最多两张图片，或手绘一个轮廓 → SVG 折线 → 浏览器端离散傅里叶变换 → 1 到 192 阶逐级绘制。",
    "- 作品墙：`/gallery` — 全部作品公开，每件有独立页面与链接。",
    "- 玩法说明：`/about` — 生成时间、视频导出原理、内容边界、隐私。",
    "",
    "## 事实",
    "",
    "- 作品墙默认把用户新作品排在馆藏种子前面。",
    "- 生成一次通常 1 到 5 分钟，模型使用固定模型单次调用，不做多轮修补；手绘轮廓直接本地计算，几秒出结果。",
    "- 人生 K 线的「人生指数」是创意演绎，不是对真实人物的事实评价。",
    "- 视频导出在用户浏览器本地完成（Canvas captureStream + MediaRecorder），服务器不参与渲染，也不保存视频。",
    "- 生成前会做一次内容检查，色情、暴力、政治敏感、针对真实在世个人的攻击性内容不受理。",
    "",
    "## 英文版",
    "",
    "- `/en`, `/en/fourier`, `/en/gallery`, `/en/about`",
    "",
    "## 作品",
    "",
    ...works.map((w) => {
      const kind = w.kind === "fourier" ? "傅里叶线稿" : "人生 K 线";
      return `- [${w.title}](${SITE.url}/p/${w.id}) — ${kind}${w.summary ? ` · ${w.summary}` : ""}`;
    }),
    "",
    "## 联系",
    "",
    `- ${CONTACT_EMAIL}`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
