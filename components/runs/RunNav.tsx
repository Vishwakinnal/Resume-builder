import Link from "next/link";
import { cn } from "@/lib/utils";

type Props = {
  runId: string;
  active: "analysis" | "review" | "export";
};

const steps = [
  { key: "analysis" as const, label: "Analysis", href: (id: string) => `/runs/${id}` },
  { key: "review" as const, label: "Review", href: (id: string) => `/runs/${id}/review` },
  { key: "export" as const, label: "Export", href: (id: string) => `/runs/${id}/export` },
];

export function RunNav({ runId, active }: Props) {
  return (
    <nav className="flex flex-wrap gap-2 border-b pb-4">
      {steps.map((step) => (
        <Link
          key={step.key}
          href={step.href(runId)}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            active === step.key
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {step.label}
        </Link>
      ))}
    </nav>
  );
}
