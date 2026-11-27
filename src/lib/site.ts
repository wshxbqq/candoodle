export type Lang = "zh" | "en";

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contact@example.com";

export const SITE = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://candoodle.originalfun.net",
  name: "Candoodle",
  nameEn: "Candoodle",
  tagline: "AI 图形游乐场",
  taglineEn: "AI DRAWING PLAYGROUND",
  repo: "https://github.com/wshxbqq/candoodle",
};

export const KINDS = ["fourier", "kline"] as const;
export type Kind = (typeof KINDS)[number];

export type Dict = typeof dict.zh;

const dict = {
  zh: {
    langLabel: "EN",
    langHref: "/en",
    nav: {
      fourier: "傅里叶画室",
      kline: "人生 K 线",
      gallery: "作品墙",
      about: "玩法说明",
    },
    home: {
      title: "让模型把你画出来",
      sub:
        "输入一句话，或者上传一张照片。六十秒后，看傅里叶圆链一笔一笔画完。",
      heroTitle: "Candoodle",
      heroSub: "把名字、句子和几笔线条，变成会动的图形。",
      placeholder: "描述你想画的东西，例如：一只蜷着睡觉的猫的侧影",
      upload: "上传图片",
      uploadHint: "最多 2 张，模型会照着你给的图转成线稿",
      submit: "免费生成",
      submitKline: "免费生成",
      freeNote: "预计 2–5 分钟",
      entryCurrent: "当前",
      entryGo: "进入",
      entryKline: "人生 K 线",
      entryKlineDesc: "说出一个人名，把一生的高潮与低谷排成 K 线。",
      entryFourier: "傅里叶画室",
      entryFourierDesc: "一句话、一张照片，或亲手画一笔，看圆链一笔笔复原。",
      entryGallery: "作品墙",
      entryGalleryDesc: "所有人做出来的线稿与人生 K 线，点开即播。",
      examplesTitle: "试试这些",
      liveTitle: (n: number) => `${n} 人正在生成`,
      liveIdle: "现在没人排队，你可以立刻开始",
      wallTitle: "最近的作品",
      wallAll: "全部",
      wallMore: "看全部作品",
      disclaimer: "创意演绎 · 虚拟评分",
      logTitle: "实时日志",
      logWaiting: "正在读你的描述…",
      logEta: "请不要关闭页面 · 预计 2–5 分钟",
    },
    kline: {
      title: "把一生画成一根 K 线",
      sub:
        "说出一个人名，或者贴一段生平。模型会把他的高潮和低谷排成 K 线，从出生开盘，一直画到今天。",
      placeholder: "输入一个人名，或者贴一段生平：\n例如：周星驰，1962 年生于香港……",
      examplesTitle: "试试这些",
    },
    stages: {
      submitting: "正在提交…",
      auditing: "内容检查中",
      generating: "正在生成",
      captioning: "正在写解说",
      parsing: "正在整理图形",
      done: "完成",
    },
    generating: {
      title: "正在生成中",
      leave: "请不要关闭页面",
      elapsed: "已用",
      seconds: "秒",
      stageLabel: "阶段",
      eta: "预计 2–5 分钟",
    },
    draw: {
      title: "傅里叶画室",
      sub: "画一个轮廓，圆链会一笔一笔把它描出来",
      tabDraw: "手绘画板",
      tabText: "文字描述",
      tabDrawHint: "直接画，几秒出结果",
      tabTextHint: "写一句话，模型来画，约 1–2 分钟",
      open: "打开画板，自己画",
      brush: "笔刷",
      undo: "撤销",
      clear: "清空",
      hint: "画完直接生成，不用等模型",
      generate: "用这个图形生成",
      empty: "先在画板上画几笔",
      tooSmall: "再多画几笔，线条太短了",
      localNote: "本地计算 · 几秒出结果",
      strokes: (n: number) => `${n} 条线`,
      points: (n: number) => `${n} 个点`,
      saving: "正在保存…",
      close: "关闭画板",
    },
    reject: {
      title: "这个题目做不了",
      retry: "换个说法",
    },
    fail: {
      title: "生成失败了",
      retry: "重试",
      timeout: "模型排队太久，请重试",
    },
    player: {
      play: "播放",
      pause: "暂停",
      replay: "重播",
      order: "阶数",
      reference: "显示底图",
      export: "导出视频",
      exporting: "正在用你的浏览器渲染…",
      exportingHint: "渲染期间请不要切换标签页",
      exportDone: "已保存到下载目录",
      exportFail: "这个浏览器不支持录制，换 Chrome 试试",
      loading: "载入中",
      error: "播放器载入失败",
    },
    detail: {
      back: "返回作品墙",
      copy: "复制链接",
      copied: "已复制",
      make: "做一个我的",
      events: "事件",
      views: "浏览",
      disclaimer:
        "本作品由 AI 生成，评分是创意演绎，不代表对真实人物的事实评价。",
      fourierDisclaimer: "本作品由 AI 生成，线条为模型对输入的抽象再创作。",
    },
    about: {
      title: "玩法说明",
    },
    footer: {
      disclaimer: "创意演绎 · 虚拟评分",
      about: "关于",
      guide: "玩法",
      privacy: "隐私",
    },
    common: {
      loading: "载入中",
      empty: "还没有作品，做第一个",
      retry: "重试",
      close: "关闭",
      cancel: "取消",
      confirmLeave: "确定离开？",
      leaveBody: "还在生成，关闭后需要重新开始。",
      stay: "留在这里",
      leave: "仍然离开",
    },
  },
  en: {
    langLabel: "中",
    langHref: "/",
    nav: {
      fourier: "Fourier Studio",
      kline: "Life K-Line",
      gallery: "Gallery",
      about: "How it works",
    },
    home: {
      title: "Let the model draw you",
      sub:
        "Type a sentence, or upload a photo. Sixty seconds later, watch Fourier circles trace it out one stroke at a time.",
      heroTitle: "Candoodle",
      heroSub: "Names, sentences, and a few strokes — turned into moving pictures.",
      placeholder: "Describe what to draw — e.g. the silhouette of a sleeping cat",
      upload: "Upload image",
      uploadHint: "Up to 2 images. The model turns them into line art.",
      submit: "Generate free",
      submitKline: "Generate free",
      freeNote: "About 2–5 minutes",
      entryCurrent: "Current",
      entryGo: "Enter",
      entryKline: "Life K-Line",
      entryKlineDesc: "Name a person and turn their highs and lows into candlesticks.",
      entryFourier: "Fourier Studio",
      entryFourierDesc: "A sentence, a photo, or a drawing — watch the circles trace it.",
      entryGallery: "Gallery",
      entryGalleryDesc: "Everything people have made, ready to play.",
      examplesTitle: "Try these",
      liveTitle: (n: number) => `${n} generating now`,
      liveIdle: "No queue right now — start immediately",
      wallTitle: "Recent works",
      wallAll: "All",
      wallMore: "See all works",
      disclaimer: "Creative interpretation · fictional score",
      logTitle: "Live log",
      logWaiting: "Reading your description…",
      logEta: "Please keep this tab open · about 2–5 minutes",
    },
    kline: {
      title: "Turn a life into a candlestick chart",
      sub:
        "Name a person, or paste a short biography. The model lays their highs and lows out as candles, opening at birth and drawing up to today.",
      placeholder: "Type a name, or paste a biography:\n e.g. Charlie Chaplin, born 1889 in London…",
      examplesTitle: "Try these",
    },
    stages: {
      submitting: "Submitting…",
      auditing: "Checking content",
      generating: "Generating",
      captioning: "Writing captions",
      parsing: "Assembling",
      done: "Done",
    },
    generating: {
      title: "Generating",
      leave: "Please keep this tab open",
      elapsed: "Elapsed",
      seconds: "s",
      stageLabel: "Stage",
      eta: "About 2–5 minutes",
    },
    draw: {
      title: "Fourier Studio",
      sub: "Draw an outline — the circles will trace it stroke by stroke",
      tabDraw: "Draw",
      tabText: "Describe",
      tabDrawHint: "Draw it yourself, result in seconds",
      tabTextHint: "Write a line, the model draws, 1–2 minutes",
      open: "Open the pad and draw",
      brush: "Brush",
      undo: "Undo",
      clear: "Clear",
      hint: "Generated right here — no model wait",
      generate: "Use this drawing",
      empty: "Draw a few strokes first",
      tooSmall: "A little more — the line is too short",
      localNote: "Computed locally · result in seconds",
      strokes: (n: number) => `${n} strokes`,
      points: (n: number) => `${n} points`,
      saving: "Saving…",
      close: "Close the pad",
    },
    reject: {
      title: "This one can't be made",
      retry: "Rephrase",
    },
    fail: {
      title: "Generation failed",
      retry: "Retry",
      timeout: "The model queue is busy. Please retry.",
    },
    player: {
      play: "Play",
      pause: "Pause",
      replay: "Replay",
      order: "Harmonics",
      reference: "Show reference",
      export: "Export video",
      exporting: "Rendering in your browser…",
      exportingHint: "Please don't switch tabs while rendering",
      exportDone: "Saved to downloads",
      exportFail: "This browser can't record. Try Chrome.",
      loading: "Loading",
      error: "Player failed to load",
    },
    detail: {
      back: "Back to gallery",
      copy: "Copy link",
      copied: "Copied",
      make: "Make my own",
      events: "Events",
      views: "views",
      disclaimer:
        "AI-generated. The score is a creative interpretation, not a factual judgement of a real person.",
      fourierDisclaimer: "AI-generated. The strokes are the model's abstract re-drawing of the input.",
    },
    about: {
      title: "How it works",
    },
    footer: {
      disclaimer: "Creative interpretation · fictional score",
      about: "About",
      guide: "Guide",
      privacy: "Privacy",
    },
    common: {
      loading: "Loading",
      empty: "No works yet — make the first one",
      retry: "Retry",
      close: "Close",
      cancel: "Cancel",
      confirmLeave: "Leave this page?",
      leaveBody: "Still generating. You'll have to start over.",
      stay: "Stay",
      leave: "Leave anyway",
    },
  },
} as const;

export function t(lang: Lang): Dict {
  return dict[lang] as Dict;
}

export function path(lang: Lang, p: string): string {
  const clean = p.startsWith("/") ? p : `/${p}`;
  if (lang === "zh") return clean;
  return clean === "/" ? "/en" : `/en${clean}`;
}

/** Life K-line lives at the root now; Fourier moved to /fourier. */
export function studioPath(lang: Lang, kind: Kind): string {
  return path(lang, kind === "kline" ? "/" : "/fourier");
}
