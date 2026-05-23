import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { GapAnalysis } from "@/components/GapAnalysis";
import { JDRequirements } from "@/components/JDRequirements";
import { ScoreCard } from "@/components/ScoreCard";
import { RunNav } from "@/components/runs/RunNav";
import { TailorButton } from "@/components/runs/TailorButton";
import { getRun, RunNotFoundError } from "@/lib/run-store";

type Props = { params: Promise<{ id: string }> };

export default async function RunAnalysisPage({ params }: Props) {
  const { id } = await params;

  let run;
  try {
    run = getRun(id);
  } catch (error) {
    if (error instanceof RunNotFoundError) {
      notFound();
    }
    throw error;
  }

  if (!run.originalMatchScore || !run.gapAnalysis) {
    notFound();
  }

  const isTailored = run.status === "tailored" || run.status === "exported";

  return (
    <div className="space-y-8">
      <RunNav runId={id} active="analysis" />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Analysis results</h1>
          <p className="text-sm text-muted-foreground">
            Groq-powered analysis · Run {id.slice(0, 8)}…
            {run.metadata.llmModel ? ` · ${run.metadata.llmModel}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <TailorButton runId={id} alreadyTailored={isTailored} />
          {isTailored && (
            <Link
              href={`/runs/${id}/review`}
              className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              Review changes
            </Link>
          )}
        </div>
      </div>

      {run.metadata.errors && run.metadata.errors.length > 0 && (
        <Alert>
          <AlertTitle>Processing notes</AlertTitle>
          <AlertDescription>
            <ul className="list-inside list-disc text-sm">
              {run.metadata.errors.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <JDRequirements jd={run.jobDescription} />
        <ScoreCard title="Original match score" score={run.originalMatchScore} />
      </div>

      <GapAnalysis analysis={run.gapAnalysis} />
    </div>
  );
}
