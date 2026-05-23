import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PDFExportButton } from "@/components/PDFExportButton";
import { RunNav } from "@/components/runs/RunNav";
import { DisclaimerBanner } from "@/components/layout/DisclaimerBanner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getRun, RunNotFoundError } from "@/lib/run-store";
import { AlertTriangle, ArrowLeft } from "lucide-react";

type Props = { params: Promise<{ id: string }> };

export default async function RunExportPage({ params }: Props) {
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

  if (run.status !== "tailored" && run.status !== "exported") {
    redirect(`/runs/${id}`);
  }

  // Determine if there are high-risk bullets that have not been confirmed
  const hasHighRisk = run.tailoredResume?.tailoredExperience.some((exp) =>
    exp.bullets.some((b) => b.requiresUserConfirmation),
  ) ?? false;

  const isUnconfirmed = hasHighRisk && !run.userConfirmedTruthfulness;

  return (
    <div className="space-y-8">
      <RunNav runId={id} active="export" />

      <div>
        <h1 className="text-2xl font-bold">Export</h1>
        <p className="text-muted-foreground">
          Download your tailored resume and side-by-side comparison proof PDF.
        </p>
      </div>

      <DisclaimerBanner />

      {isUnconfirmed && (
        <Alert variant="destructive" className="border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          <AlertTitle className="font-semibold text-amber-800 dark:text-amber-300">Export Temporarily Locked</AlertTitle>
          <AlertDescription className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            This tailored resume contains high-risk claims flagged by our guardrails (e.g. new entities, tools, or metrics). PDF downloads are disabled until you review the flagged changes and check the truthfulness confirmation on the review page.
            <div className="mt-3">
              <Link
                href={`/runs/${id}/review`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900 dark:text-amber-200 underline hover:no-underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Review & Confirm
              </Link>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">PDF Downloads</CardTitle>
          <CardDescription>
            Generate and download high-quality PDF files for your tailored resume and comparison report.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <PDFExportButton runId={id} disabled={isUnconfirmed} />
          <Link
            href={`/runs/${id}/review`}
            className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            Back to review
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
