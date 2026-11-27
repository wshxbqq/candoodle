import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-[560px] flex-col items-center justify-center px-6 text-center">
      <p className="mono mb-3 text-[12px] tracking-[0.2em] text-ink3">404</p>
      <h1 className="font-display text-[24px] font-bold text-ink">这个页面不存在</h1>
      <p className="mt-2 text-[13px] text-ink2">链接可能已经失效，或者作品被移除了。</p>
      <div className="mt-6 flex gap-2">
        <Link href="/" className="btn btn-primary">回到首页</Link>
        <Link href="/gallery" className="btn">作品墙</Link>
      </div>
    </main>
  );
}
