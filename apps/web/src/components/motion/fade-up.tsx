import { cn } from "@/lib/utils";

type Delay = "none" | "short" | "long";

const DELAY_CLASS: Record<Delay, string> = {
  none: "animate-fade-up",
  short: "animate-fade-up-delay",
  long: "animate-fade-up-late",
};

export function FadeUp({
  children,
  className,
  delay = "none",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: Delay;
  as?: "div" | "section" | "header" | "p" | "span";
}) {
  return <Tag className={cn(DELAY_CLASS[delay], className)}>{children}</Tag>;
}
