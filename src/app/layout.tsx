import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import AmbientBackground from "@/components/AmbientBackground";

const space = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space",
  display: "swap",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-geist",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} · AI 图形游乐场`,
    template: `%s · ${SITE.name}`,
  },
  description:
    "Candoodle 是一个 AI 图形游乐场：说出一个人名，把一生的高潮低谷画成 K 线；或输入一句话、上传一张照片、亲手画一个轮廓，看傅里叶圆链一笔一笔把你画出来。",
  applicationName: SITE.name,
  authors: [{ name: SITE.name }],
  keywords: [
    "傅里叶变换",
    "傅里叶画图",
    "人生K线",
    "AI 绘画",
    "SVG 动画",
    "vibe coding",
    "Candoodle",
    "Fourier drawing",
  ],
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "zh_CN",
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [{ url: "/candoodle-mark-128.png", type: "image/png" }],
    apple: [{ url: "/candoodle-mark.png" }],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0A0B0D",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${space.variable} ${mono.variable}`}>
      <body>
        <AmbientBackground />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
