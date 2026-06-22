"use client";

import { useEffect, useRef, useState } from "react";
import { HelpCircle } from "lucide-react";

/**
 * A small "?" button that toggles a beginner-friendly explanation popover.
 * Designed for users who are new to data analytics.
 */
export default function HelpTip({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative inline-flex" ref={ref}>
      <button
        type="button"
        aria-label={`${title} 설명 보기`}
        onClick={() => setOpen((v) => !v)}
        className={`flex h-5 w-5 items-center justify-center rounded-full transition ${
          open
            ? "bg-toss text-white"
            : "text-grey-400 hover:bg-grey-100 hover:text-grey-600"
        }`}
      >
        <HelpCircle className="h-4 w-4" strokeWidth={2} />
      </button>

      {open && (
        <div className="absolute right-0 top-7 z-20 w-64 rounded-2xl bg-white p-4 text-left shadow-pop ring-1 ring-grey-100">
          <p className="mb-1.5 text-sm font-bold text-grey-900">{title}</p>
          <p className="text-[13px] leading-relaxed text-grey-600">{children}</p>
        </div>
      )}
    </div>
  );
}
