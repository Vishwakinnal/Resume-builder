"use client";

import { useState } from "react";
import Link from "next/link";
import { DisclaimerBanner } from "@/components/layout/DisclaimerBanner";
import { ScoreCard } from "@/components/ScoreCard";
import { RunNav } from "@/components/runs/RunNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { TailoringRun } from "@/lib/types";
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Check,
  X,
  Loader2,
  ChevronRight,
} from "lucide-react";

type Props = {
  initialRun: TailoringRun;
};

const confidenceStyles = {
  high: "default" as const,
  medium: "secondary" as const,
  low: "outline" as const,
};

const VIOLATION_DESCRIPTIONS: Record<string, string> = {
  NEW_ENTITY: "A proper noun or entity was added that was not found in your original resume (potential hallucination).",
  NEW_TOOL: "A new tool or technology from the job description was added to this bullet without evidence in your original resume.",
  NEW_METRIC: "A metric was added to this bullet, but your original resume bullet did not contain any metrics.",
  METRIC_INFLATION: "The metric in this tailored bullet is higher than the corresponding metric in your original bullet.",
  SENIORITY_INFLATION: "A seniority or leadership keyword was added where your original bullet had none.",
};

function getRiskExplanations(riskFlag?: string): string[] {
  if (!riskFlag) return [];
  return riskFlag
    .split(",")
    .map((code) => code.trim())
    .map((code) => VIOLATION_DESCRIPTIONS[code] || `Guardrail warning: ${code}`)
    .filter(Boolean);
}

export function ReviewLayout({ initialRun }: Props) {
  const [run, setRun] = useState<TailoringRun>(initialRun);
  const [isSaving, setIsSaving] = useState<Record<string, boolean>>({});
  const [isUpdatingConfirmation, setIsUpdatingConfirmation] = useState(false);
  const [editingBullet, setEditingBullet] = useState<{
    expIdx: number;
    bulletIdx: number;
    text: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const tailoredResume = run.tailoredResume;
  const originalMatchScore = run.originalMatchScore;
  const tailoredMatchScore = run.tailoredMatchScore;

  if (!tailoredResume || !tailoredMatchScore || !originalMatchScore) {
    return (
      <div className="flex h-40 items-center justify-center">
        <p className="text-muted-foreground">Run data is incomplete.</p>
      </div>
    );
  }

  // Check if any bullet has requiresUserConfirmation = true
  const hasHighRiskBullets = tailoredResume.tailoredExperience.some((exp) =>
    exp.bullets.some((b) => b.requiresUserConfirmation),
  );

  const canProceed = !hasHighRiskBullets || run.userConfirmedTruthfulness;

  const handleConfirmationChange = async (checked: boolean) => {
    setIsUpdatingConfirmation(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/runs/${run.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userConfirmedTruthfulness: checked }),
      });
      if (!res.ok) {
        throw new Error("Failed to update confirmation status.");
      }
      const updatedRun = await res.json();
      setRun(updatedRun);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setErrorMessage(msg);
    } finally {
      setIsUpdatingConfirmation(false);
    }
  };

  const handleSaveBullet = async (expIdx: number, bulletIdx: number, newText: string) => {
    setErrorMessage(null);
    const key = `${expIdx}-${bulletIdx}`;
    setIsSaving((prev) => ({ ...prev, [key]: true }));

    try {
      const updatedResume = { ...tailoredResume };
      updatedResume.tailoredExperience = updatedResume.tailoredExperience.map((exp, eIdx) => {
        if (eIdx !== expIdx) return exp;
        return {
          ...exp,
          bullets: exp.bullets.map((b, bIdx) => {
            if (bIdx !== bulletIdx) return b;
            return { ...b, tailored: newText };
          }),
        };
      });

      const res = await fetch(`/api/runs/${run.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tailoredResume: updatedResume }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || "Failed to save edited bullet.");
      }

      const updatedRun = await res.json();
      setRun(updatedRun);
      setEditingBullet(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update bullet point.";
      setErrorMessage(msg);
    } finally {
      setIsSaving((prev) => ({ ...prev, [key]: false }));
    }
  };

  return (
    <div className="space-y-8">
      <RunNav runId={run.id} active="review" />

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Review tailored resume</h1>
          <p className="text-muted-foreground">
            Compare original and tailored bullets, resolve any flagged inaccuracies, and confirm to export.
          </p>
        </div>
        <div>
          {canProceed ? (
            <Link
              href={`/runs/${run.id}/export`}
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors gap-2"
            >
              Continue to export <ChevronRight className="w-4 h-4" />
            </Link>
          ) : (
            <button
              disabled
              className="inline-flex h-10 items-center justify-center rounded-md bg-muted text-muted-foreground px-4 py-2 text-sm font-medium opacity-60 cursor-not-allowed gap-2"
              title="Please confirm truthfulness to unlock export."
            >
              Continue to export <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <DisclaimerBanner />

      {errorMessage && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {/* Match Scores */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ScoreCard title="Original match score" score={originalMatchScore} />
        <ScoreCard
          title="Tailored match score"
          score={tailoredMatchScore}
          compareScore={originalMatchScore}
        />
      </div>

      {/* Tailored Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Tailored summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed">{tailoredResume.tailoredSummary}</p>
          {tailoredResume.tailoredSkills.length > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Skills emphasis: </span>
              {tailoredResume.tailoredSkills.join(", ")}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Flagged Alert Box */}
      {hasHighRiskBullets && (
        <Alert className="border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          <AlertTitle className="font-semibold text-amber-800 dark:text-amber-300">
            Truthfulness Guardrails Triggered
          </AlertTitle>
          <AlertDescription className="text-sm text-amber-700 dark:text-amber-400 mt-1">
            Our claims validation engine flagged potential hallucinations, unevidenced skill claims, or metric inflation in the highlighted bullets below. Please review each flagged bullet. You can edit them inline to ensure correctness, or check the confirmation checkbox at the bottom to unlock the PDF export.
          </AlertDescription>
        </Alert>
      )}

      {!hasHighRiskBullets && (
        <Alert className="border-emerald-500/30 bg-emerald-500/5 text-emerald-950 dark:text-emerald-100">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          <AlertTitle className="font-semibold text-emerald-800 dark:text-emerald-300">
            Validation Passed
          </AlertTitle>
          <AlertDescription className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">
            All clear! No hallucinations, metric inflation, or unevidenced claims were detected. Your tailored resume is ready for immediate export.
          </AlertDescription>
        </Alert>
      )}

      {/* Experience list and inline edits */}
      <div className="space-y-8">
        {tailoredResume.tailoredExperience.map((entry, expIdx) => (
          <section key={`${entry.company}-${entry.title}`} className="space-y-4">
            <div className="border-b pb-2">
              <h3 className="font-semibold text-lg">{entry.title}</h3>
              <p className="text-sm text-muted-foreground">{entry.company}</p>
            </div>
            <div className="space-y-4">
              {entry.bullets.map((bullet, bulletIdx) => {
                const isBulletEditing =
                  editingBullet?.expIdx === expIdx && editingBullet?.bulletIdx === bulletIdx;
                const isBulletSaving = isSaving[`${expIdx}-${bulletIdx}`];
                const changed = bullet.original.trim() !== bullet.tailored.trim();

                const riskExplanations = getRiskExplanations(bullet.riskFlag);

                return (
                  <div
                    key={`${entry.company}-bullet-${bulletIdx}`}
                    className={`rounded-lg border p-5 space-y-4 transition-all duration-200 ${
                      bullet.requiresUserConfirmation
                        ? "border-amber-500 bg-amber-500/5 dark:bg-amber-950/10"
                        : changed
                        ? "border-primary/30 bg-primary/5"
                        : "bg-muted/30"
                    }`}
                  >
                    {/* Bullet Meta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2 border-dashed border-muted">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          Bullet {bulletIdx + 1}
                        </span>
                        <Badge variant={confidenceStyles[bullet.confidence]}>
                          {bullet.confidence} confidence
                        </Badge>
                        {changed ? (
                          <Badge variant="default">Changed</Badge>
                        ) : (
                          <Badge variant="outline">Unchanged</Badge>
                        )}
                        {bullet.requiresUserConfirmation && (
                          <Badge variant="destructive" className="bg-amber-600 hover:bg-amber-700 animate-pulse text-white">
                            High Risk Change
                          </Badge>
                        )}
                      </div>

                      {!isBulletEditing && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setEditingBullet({
                              expIdx,
                              bulletIdx,
                              text: bullet.tailored,
                            })
                          }
                          className="h-8 text-xs gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit Bullet
                        </Button>
                      )}
                    </div>

                    {/* Explanations block */}
                    {bullet.requiresUserConfirmation && riskExplanations.length > 0 && (
                      <div className="bg-amber-500/10 border border-amber-500/20 rounded-md p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                        <p className="font-semibold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Why this was flagged:
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {riskExplanations.map((exp, idx) => (
                            <li key={idx}>{exp}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Side-by-side content */}
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Original
                        </p>
                        <p className="text-sm leading-relaxed text-muted-foreground bg-muted/20 p-2.5 rounded border border-muted/30">
                          {bullet.original}
                        </p>
                      </div>
                      <div>
                        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Tailored
                        </p>
                        {isBulletEditing ? (
                          <div className="space-y-2">
                            <Textarea
                              value={editingBullet.text}
                              onChange={(e) =>
                                setEditingBullet((prev) =>
                                  prev ? { ...prev, text: e.target.value } : null,
                                )
                              }
                              className="text-sm leading-relaxed w-full focus-visible:ring-amber-500"
                              disabled={isBulletSaving}
                            />
                            <div className="flex gap-2 justify-end">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setEditingBullet(null)}
                                disabled={isBulletSaving}
                                className="h-8 text-xs"
                              >
                                <X className="w-3 h-3 mr-1" /> Cancel
                              </Button>
                              <Button
                                size="sm"
                                onClick={() =>
                                  handleSaveBullet(expIdx, bulletIdx, editingBullet.text)
                                }
                                disabled={isBulletSaving}
                                className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white gap-1"
                              >
                                {isBulletSaving ? (
                                  <>
                                    <Loader2 className="w-3 h-3 animate-spin" /> Saving...
                                  </>
                                ) : (
                                  <>
                                    <Check className="w-3 h-3" /> Save & Re-evaluate
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm leading-relaxed bg-background p-2.5 rounded border border-border">
                            {bullet.tailored}
                          </p>
                        )}
                      </div>
                    </div>

                    {bullet.changeReason && (
                      <p className="text-xs text-muted-foreground mt-2">
                        <span className="font-semibold text-foreground">Reasoning: </span>
                        {bullet.changeReason}
                      </p>
                    )}

                    {bullet.keywordsAddressed.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {bullet.keywordsAddressed.map((kw) => (
                          <Badge key={kw} variant="outline" className="text-[10px]">
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Confirmation & Final CTA */}
      <Card className={`border-2 transition-all ${
        hasHighRiskBullets
          ? run.userConfirmedTruthfulness
            ? "border-emerald-500 bg-emerald-500/5"
            : "border-amber-500 bg-amber-500/5"
          : "border-border"
      }`}>
        <CardContent className="p-6">
          {hasHighRiskBullets ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="pt-0.5">
                  <input
                    id="confirm-truthfulness"
                    type="checkbox"
                    checked={run.userConfirmedTruthfulness}
                    onChange={(e) => handleConfirmationChange(e.target.checked)}
                    disabled={isUpdatingConfirmation}
                    className="h-5 w-5 rounded border-amber-500 text-amber-600 focus:ring-amber-500 cursor-pointer disabled:opacity-50"
                  />
                </div>
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="confirm-truthfulness"
                    className="text-sm font-semibold text-foreground cursor-pointer select-none"
                  >
                    I confirm that all tailored content in this resume is truthful and accurate to my actual experience.
                  </label>
                  <p className="text-xs text-muted-foreground">
                    This confirmation is required because the claims validation engine flagged potential discrepancies. You take full responsibility for the claims in this resume.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-dashed border-amber-500/30">
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  {isUpdatingConfirmation && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {run.userConfirmedTruthfulness ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Confirmation saved. Export is unlocked!
                    </span>
                  ) : (
                    <span className="text-amber-700 dark:text-amber-300 font-medium">
                      Check the box to proceed to download.
                    </span>
                  )}
                </span>
                {canProceed ? (
                  <Link
                    href={`/runs/${run.id}/export`}
                    className="inline-flex h-10 items-center justify-center rounded-md bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-sm font-medium transition-colors"
                  >
                    Proceed to Export
                  </Link>
                ) : (
                  <button
                    disabled
                    className="inline-flex h-10 items-center justify-center rounded-md bg-muted text-muted-foreground px-4 py-2 text-sm font-medium opacity-65 cursor-not-allowed"
                  >
                    Proceed to Export (Locked)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="font-semibold text-sm">Ready to export</h4>
                <p className="text-xs text-muted-foreground">
                  No warnings flagged. You can download your tailored resume right away.
                </p>
              </div>
              <Link
                href={`/runs/${run.id}/export`}
                className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Proceed to Export
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
