"use client";

import { useEffect, useRef } from "react";

/** Pointer-following spotlight used inside hoverable cards. */
export default function CardGlow({ tone = "green" }: { tone?: "green" | "gold" }) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;

    const onMove = (event: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      el.style.setProperty("--my", `${event.clientY - rect.top}px`);
    };

    parent.addEventListener("pointermove", onMove, { passive: true });
    return () => parent.removeEventListener("pointermove", onMove);
  }, []);

  return <span ref={ref} aria-hidden data-tone={tone} className="card-glow" />;
}