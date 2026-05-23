import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { GapAnalysis as GapAnalysisType } from "@/lib/types";

const importanceVariant = {
  high: "destructive" as const,
  medium: "secondary" as const,
  low: "outline" as const,
};

type Props = {
  analysis: GapAnalysisType;
};

export function GapAnalysis({ analysis }: Props) {
  if (analysis.gaps.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Gap analysis</CardTitle>
          <CardDescription>No significant gaps detected for this mock run.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Gap analysis</CardTitle>
        <CardDescription>
          Requirements weak or missing in your resume. Do not add experience unless it is true.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {analysis.gaps.map((gap) => (
          <div key={gap.name} className="rounded-lg border p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{gap.name}</span>
              <Badge variant={importanceVariant[gap.importance]}>{gap.importance}</Badge>
              {gap.canSafelyAdd ? (
                <Badge variant="outline">Can add if true</Badge>
              ) : (
                <Badge variant="outline">Do not invent</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">JD: </span>
              {gap.jdEvidence}
            </p>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Resume: </span>
              {gap.resumeEvidence || "Not mentioned"}
            </p>
            <p className="text-sm">
              <span className="font-medium">Suggested action: </span>
              {gap.suggestedAction}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
