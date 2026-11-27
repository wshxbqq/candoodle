import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import StatusStrip, { Dot } from "@/components/StatusStrip";
import { CONTACT_EMAIL, t, type Lang } from "@/lib/site";

const SECTIONS = {
  zh: [
    {
      h: "这是什么",
      p: [
        "Candoodle 是一个 AI 图形游乐场。目前有两个玩法：傅里叶画室，把一句话或一张照片变成用旋转圆链一笔一笔画出来的线稿；人生 K 线，把一个人的生平排成 K 线，从出生开盘，一直画到今天。",
        "所有作品都公开挂在作品墙上，有独立链接，可以分享，也可以被搜索引擎找到。",
      ],
    },
    {
      h: "傅里叶画室怎么玩",
      p: [
        "写一句描述，或者上传最多两张图片。模型会把你的输入转成一组折线，然后我们在你的浏览器里对这些折线做离散傅里叶变换，拆成上百个旋转的圆。",
        "从 1 阶开始，圆很少，只能画出大致轮廓；阶数越高，细节越多。192 阶时几乎能还原原图。这个「越来越像」的过程就是全部乐趣。",
        "上传照片时，模型只描轮廓，不会保留背景和光影。人像建议用正面、光线均匀、背景干净的照片。",
      ],
    },
    {
      h: "人生 K 线怎么玩",
      p: [
        "输入一个人名，或者贴一段生平。模型会一次性输出 14 到 22 个关键节点，每个节点有一个「人生指数」。",
        "这个指数是创意演绎，不是对真实人物的事实评价。它只用来决定柱子往哪边画、画多高。",
        "如果模型对某个日期没把握，它会用更模糊的说法，而不是编一个精确数字。",
      ],
    },
    {
      h: "关于生成时间",
      p: [
        "一次生成通常需要 1 到 5 分钟，模型排队时会接近 5 分钟。页面会显示已经过去的秒数和最近的生成日志，请不要关闭标签页。傅里叶画室也可以直接手绘，画完几秒出结果。",
        "如果不小心关了，作品可能已经生成完了——回作品墙看看有没有。",
      ],
    },
    {
      h: "关于视频导出",
      p: [
        "我们不保存任何视频文件。点「导出视频」，是你的浏览器在自己的算力上把动画一帧一帧录下来，再存到你的下载目录。",
        "所以导出时请不要切换标签页，否则浏览器会降低帧率，录出来的视频会卡。",
      ],
    },
    {
      h: "内容边界",
      p: [
        "色情、暴力、政治敏感、针对真实在世个人的攻击性内容不会被受理。提交时会先做一次内容检查，不通过会立刻告诉你原因。",
        `作品墙上如果出现你认为不合适的作品，请发邮件到 ${CONTACT_EMAIL}，我们会人工复核。`,
      ],
    },
    {
      h: "隐私",
      p: [
        "没有账号，不收集姓名、邮箱或手机号。我们不保存你的原始 IP，只保存一个不可逆的哈希用于限流。",
        "你提交的文字会成为作品的一部分并公开展示，请不要输入个人信息。",
      ],
    },
  ],
  en: [
    {
      h: "What this is",
      p: [
        "Candoodle is an AI drawing playground. Two modes so far: Fourier Studio turns a sentence or a photo into line art drawn by a chain of rotating circles; Life K-Line lays a biography out as a candlestick chart, opening at birth and drawing up to today.",
        "Every work is public on the wall, with its own link — shareable, and findable by search engines.",
      ],
    },
    {
      h: "How Fourier Studio works",
      p: [
        "Write a description, or upload up to two images. The model converts your input into a set of polylines, then your browser runs a discrete Fourier transform on them and splits them into hundreds of rotating circles.",
        "At 1 harmonic the circles can only manage a rough outline. The higher the order, the more detail appears. At 192 it is almost the original drawing. That approach to likeness is the whole point.",
        "With photos, only the contour is traced — no background, no shading. Front-facing, evenly lit, uncluttered photos work best.",
      ],
    },
    {
      h: "How Life K-Line works",
      p: [
        "Type a name, or paste a biography. The model returns 14 to 22 key moments in one shot, each with a life index.",
        "That index is a creative interpretation, not a factual judgement about a real person. It only decides which way a candle points and how tall it is.",
        "When the model is unsure of a date it says so more vaguely rather than inventing a precise number.",
      ],
    },
    {
      h: "About the wait",
      p: [
        "A generation usually takes 1 to 5 minutes, and closer to 5 when the model is queued. The page shows elapsed time and a short live log — please keep the tab open. Fourier Studio also lets you draw by hand and get a result in seconds.",
        "If you close it by accident, the work may still have finished. Check the gallery.",
      ],
    },
    {
      h: "About video export",
      p: [
        "We store no video files. Pressing export makes your browser record the animation frame by frame using your own CPU, then save it to your downloads.",
        "Keep the tab in the foreground while it renders, otherwise the browser throttles the frame rate and the file will stutter.",
      ],
    },
    {
      h: "Content boundaries",
      p: [
        "Sexual content, violence, politically sensitive material, and attacks on real living people are not accepted. Every submission is checked first, and you are told the reason immediately if it fails.",
        `If a work on the wall looks wrong to you, email ${CONTACT_EMAIL} and we will review it by hand.`,
      ],
    },
    {
      h: "Privacy",
      p: [
        "No accounts, and we do not collect names, emails or phone numbers. Your raw IP is not stored — only an irreversible hash, used for rate limiting.",
        "The text you submit becomes part of a public work. Please do not enter personal information.",
      ],
    },
  ],
};

export default function AboutView({ lang }: { lang: Lang }) {
  const d = t(lang);
  const sections = SECTIONS[lang];
  return (
    <>
      <SiteHeader lang={lang} active="about" />
      <StatusStrip
        left={
          <>
            <Dot />
            <em>SPECIFICATION DOCUMENT</em>
            <span className="sep">{"//"}</span>
            <span>OPERATOR MANUAL</span>
          </>
        }
        right={<><span>REV 1.0</span><span className="sep">|</span><span className="on">READ ONLY</span></>}
      />
      <main className="relative z-10 mx-auto max-w-[760px] px-3 pb-10 pt-7 sm:px-5">
        <p className="mono mb-2 text-[9.5px] uppercase tracking-[0.16em] text-ink3">
          SYS.DOC <span className="sep">/</span> MANUAL_01
        </p>
        <h1 className="font-display text-[30px] font-bold tracking-[-0.02em] text-ink sm:text-[38px]">
          {d.about.title}
        </h1>
        <div className="mt-8 space-y-7">
          {sections.map((s, i) => (
            <section key={s.h}>
              <div className="mb-2 flex items-baseline gap-2 border-b border-hairline pb-1.5">
                <span className="mono text-[9.5px] tracking-[0.12em] text-ink3">§{String(i + 1).padStart(2, "0")}</span>
                <h2 className="text-[14px] font-semibold text-ink">{s.h}</h2>
              </div>
              <div className="space-y-2.5">
                {s.p.map((para, i) => (
                  <p key={i} className="text-[13px] leading-[1.8] text-ink2">
                    {para}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
