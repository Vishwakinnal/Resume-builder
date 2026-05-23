import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { MatchScore } from "@/lib/types";

type Props = {
  title: string;
  score: MatchScore;
  compareScore?: MatchScore;
};

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function ScoreCard({ title, score, compareScore }: Props) {
  const delta =
    compareScore !== undefined ? score.overallScore - compareScore.overallScore : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>
          Scores estimate alignment with the job description—not ATS guarantees.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-end gap-3">
          <span className="text-4xl font-bold tabular-nums">{score.overallScore}</span>
          <span className="pb-1 text-muted-foreground">/ 100</span>
          {delta !== undefined && (
            <span
              className={`pb-1 text-sm font-medium ${delta >= 0 ? "text-green-700" : "text-amber-700"}`}
            >
              {delta >= 0 ? "+" : ""}
              {delta} vs original
            </span>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <ScoreBar label="Skills" value={score.skillCoverageScore} />
          <ScoreBar label="Responsibilities" value={score.responsibilityAlignmentScore} />
          <ScoreBar label="Keywords" value={score.keywordScore} />
          <ScoreBar label="Seniority" value={score.seniorityScore} />
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{score.explanation}</p>
        {score.criticalMissingRequirements.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">
              Critical gaps
            </p>
            <ul className="list-inside list-disc text-sm">
              {score.criticalMissingRequirements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
