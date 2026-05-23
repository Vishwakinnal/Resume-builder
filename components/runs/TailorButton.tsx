"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

const TAILOR_STEPS = ["Rewriting experience bullets", "Assembling summary & skills", "Scoring tailored resume"];

type Props = {
  runId: string;
  alreadyTailored: boolean;
};

export function TailorButton({ runId, alreadyTailored }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [retryable, setRetryable] = useState(false);

  async function handleTailor() {
    if (alreadyTailored) {
      router.push(`/runs/${runId}/review`);
      return;
    }

    setLoading(true);
    setError(null);
    setRetryable(false);
    setLoadingStep(0);

    const stepTimer = window.setInterval(() => {
      setLoadingStep((s) => Math.min(s + 1, TAILOR_STEPS.length - 1));
    }, 8000);

    try {
      const res = await fetch(`/api/runs/${runId}/tailor`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setRetryable(Boolean(data.error?.retryable));
        throw new Error(data.error?.message ?? "Tailoring failed");
      }
      router.push(`/runs/${runId}/review`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tailoring failed");
      setLoading(false);
    } finally {
      window.clearInterval(stepTimer);
    }
  }

  return (
    <div className="space-y-3">
      <Button type="button" onClick={handleTailor} disabled={loading}>
        {loading
          ? "Generating tailored resume…"
          : alreadyTailored
            ? "View tailored resume"
            : "Generate tailored resume"}
      </Button>
      {loading && (
        <div className="space-y-2 rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">{TAILOR_STEPS[loadingStep]}…</p>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{error}</p>
            {retryable && (
              <Button type="button" size="sm" variant="secondary" onClick={handleTailor}>
                Retry
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
