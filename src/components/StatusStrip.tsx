import type { ReactNode } from "react";

export default function StatusStrip({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className="strip">
      <div className="mx-auto flex h-8 max-w-[1240px] items-center justify-between gap-4 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 truncate">{left}</div>
        {right && <div className="hidden shrink-0 items-center gap-2 md:flex">{right}</div>}
      </div>
    </div>
  );
}

export function Dot() {
  return <span className="live-dot inline-block h-[5px] w-[5px] shrink-0 rounded-full bg-action" />;
}
