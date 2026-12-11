"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export function SectionReveal({
  children,
  className,
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setReady(true), reduce ? 0 : delayMs);
    return () => window.clearTimeout(id);
  }, [delayMs]);

  return (
    <div
      className={cn(
        "transition-[opacity,transform] duration-500 ease-out",
        ready ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}
