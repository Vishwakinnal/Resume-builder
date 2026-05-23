import { Badge } from "@/components/ui/badge";
import type { BulletChange } from "@/lib/types";

const confidenceStyles = {
  high: "default" as const,
  medium: "secondary" as const,
  low: "outline" as const,
};

type Props = {
  change: BulletChange;
  index: number;
};

export function BulletChangeCard({ change, index }: Props) {
  const changed = change.original.trim() !== change.tailored.trim();

  return (
    <div
      className={`rounded-lg border p-4 space-y-3 ${changed ? "border-primary/30 bg-primary/5" : "bg-muted/30"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Bullet {index + 1}</span>
        <Badge variant={confidenceStyles[change.confidence]}>{change.confidence} confidence</Badge>
        {changed ? (
          <Badge variant="default">Changed</Badge>
        ) : (
          <Badge variant="outline">Unchanged</Badge>
        )}
        {change.riskFlag && <Badge variant="destructive">{change.riskFlag}</Badge>}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">Original</p>
          <p className="text-sm leading-relaxed">{change.original}</p>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">Tailored</p>
          <p className="text-sm leading-relaxed">{change.tailored}</p>
        </div>
      </div>

      {change.changeReason && (
        <p className="text-sm">
          <span className="font-medium">Why: </span>
          {change.changeReason}
        </p>
      )}

      {change.keywordsAddressed.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {change.keywordsAddressed.map((kw) => (
            <Badge key={kw} variant="outline">
              {kw}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
