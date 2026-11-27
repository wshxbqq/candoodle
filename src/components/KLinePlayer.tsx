"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  workId: string;
  title: string;
}

export default function KLinePlayer({ workId, title }: Props) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [ready, setReady] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      const d = e.data as { type?: string; message?: string } | null;
      if (!d?.type) return;
      if (d.type === "kline-ready") setReady(true);
      if (d.type === "kline-export-start") setExporting(true);
      if (d.type === "kline-export-done") {
        setExporting(false);
        setNotice("已保存到下载目录");
        setTimeout(() => setNotice(null), 4000);
      }
      if (d.type === "kline-export-error") {
        setExporting(false);
        setNotice(`导出失败：${d.message ?? "未知错误"}`);
        setTimeout(() => setNotice(null), 5000);
      }
    }
    window.addEventListener("message", onMessage);
    const fallback = setTimeout(() => setReady(true), 6000);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(fallback);
    };
  }, []);

  function handleExport() {
    frameRef.current?.contentWindow?.postMessage({ type: "export" }, "*");
    setExporting(true);
  }

  const src = `/kline/index.html?embed=1&config=${encodeURIComponent(`/api/works/${workId}/raw`)}`;

  return (
    <div className="flex h-full w-full flex-col">
      <div className="relative min-h-0 flex-1">
        <iframe
          ref={frameRef}
          name="kline-embed"
          src={src}
          title={title}
          className="h-full w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-downloads allow-popups"
          allow="autoplay; fullscreen"
          onLoad={() => setReady(true)}
        />
        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-canvas">
            <span className="mono text-[10px] uppercase tracking-[0.12em] text-ink3">LOADING PLAYER</span>
          </div>
        )}
        {exporting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0a0b0d]/85">
            <div className="h-[2px] w-40 overflow-hidden bg-white/10">
              <div className="h-full w-1/3 animate-pulse bg-action" />
            </div>
            <p className="mono text-[10.5px] uppercase tracking-[0.1em] text-ink">RENDERING IN YOUR BROWSER</p>
            <p className="mono text-[9.5px] uppercase tracking-[0.08em] text-ink3">KEEP THIS TAB FOREGROUND</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-hairline px-3 py-2">
        <p className="mono text-[9.5px] uppercase tracking-[0.08em] text-ink3">
          FULL PORT · POSTER → AUCTION → STAMP → CANDLES → PANORAMA
        </p>
        <div className="flex items-center gap-2">
          {notice && <span className="mono text-[10px] text-ink2">{notice}</span>}
          <button
            type="button"
            className="mono text-[10px] uppercase tracking-[0.1em] text-ink2 transition-colors hover:text-action"
            onClick={handleExport}
            disabled={exporting}
          >
            ↓ 导出视频
          </button>
        </div>
      </div>
    </div>
  );
}
