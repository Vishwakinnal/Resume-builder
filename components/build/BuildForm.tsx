"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ResumeInput } from "@/components/ResumeInput";
import { JDInput } from "@/components/JDInput";
import { DisclaimerBanner } from "@/components/layout/DisclaimerBanner";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Check, AlertCircle } from "lucide-react";

const LOADING_STEPS = [
  "Parsing resume structure and metadata",
  "Extracting job requirements and skill keywords",
  "Computing semantic match alignment score",
  "Performing delta gap analysis",
];

export function BuildForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [loadingSample, setLoadingSample] = useState(false);
  
  const [error, setError] = useState<string | null>(null);
  const [retryable, setRetryable] = useState(false);
  
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [jdError, setJdError] = useState<string | null>(null);

  // Check if demo query param is set to true and load samples automatically
  useEffect(() => {
    if (searchParams.get("demo") === "true") {
      loadSample();
    }
  }, [searchParams]);

  const canSubmit = resumeText.trim().length > 0 && jdText.trim().length > 0 && !loading;

  async function loadSample() {
    setLoadingSample(true);
    setError(null);
    setResumeError(null);
    setJdError(null);
    try {
      const [resumeRes, jdRes] = await Promise.all([
        fetch("/samples/resume-sample.txt"),
        fetch("/samples/jd-sample.txt"),
      ]);
      if (!resumeRes.ok || !jdRes.ok) {
        throw new Error("Sample files not available");
      }
      setResumeText(await resumeRes.text());
      setJdText(await jdRes.text());
    } catch {
      setError("Could not load sample files.");
      setRetryable(false);
    } finally {
      setLoadingSample(false);
    }
  }

  async function handleAnalyze() {
    let valid = true;
    setResumeError(null);
    setJdError(null);
    setError(null);
    setRetryable(false);

    const trimResume = resumeText.trim();
    const trimJd = jdText.trim();

    if (trimResume.length < 50) {
      setResumeError("Resume content is too short (minimum 50 characters). Please provide a complete resume.");
      valid = false;
    }
    
    if (trimJd.length < 50) {
      setJdError("Job description content is too short (minimum 50 characters). Please paste a valid job listing.");
    }

    if (!canSubmit || !valid) return;

    setLoading(true);
    setLoadingStep(0);

    const stepTimer = window.setInterval(() => {
      setLoadingStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1));
    }, 4500);

    try {
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText: trimResume, jdText: trimJd }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRetryable(Boolean(data.error?.retryable));
        throw new Error(data.error?.message ?? "Analysis failed");
      }
      router.push(`/runs/${data.runId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Analysis failed");
      setLoading(false);
    } finally {
      window.clearInterval(stepTimer);
    }
  }

  return (
    <div className="space-y-6">
      <DisclaimerBanner />

      <Card className="border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl">Resume & Job Description Inputs</CardTitle>
          <CardDescription>
            Paste your resume and a real job listing below. We use the Groq Llama 3.3 model to perform honest matching analysis.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2">
              <ResumeInput value={resumeText} onChange={(val) => {
                setResumeText(val);
                if (val.trim().length >= 50) setResumeError(null);
              }} disabled={loading} />
              {resumeError && (
                <div className="flex items-center gap-1.5 text-xs text-destructive font-medium mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{resumeError}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <JDInput value={jdText} onChange={(val) => {
                setJdText(val);
                if (val.trim().length >= 50) setJdError(null);
              }} disabled={loading} />
              {jdError && (
                <div className="flex items-center gap-1.5 text-xs text-destructive font-medium mt-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{jdError}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button 
              type="button" 
              onClick={handleAnalyze} 
              disabled={!canSubmit}
              className="px-5 font-medium transition-transform active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing Match...
                </>
              ) : (
                "Analyze Match"
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={loadSample}
              disabled={loading || loadingSample}
              className="px-4 transition-colors"
            >
              {loadingSample ? "Loading Sample…" : "Load Sample"}
            </Button>
            {error && retryable && (
              <Button type="button" variant="secondary" onClick={handleAnalyze} disabled={loading}>
                Retry Analysis
              </Button>
            )}
          </div>

          {loading && (
            <div className="space-y-4 rounded-lg border border-primary/20 bg-primary/5 p-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" /> Processing Matching Pipeline
              </h4>
              <div className="space-y-3 pl-1">
                {LOADING_STEPS.map((step, idx) => {
                  const isCompleted = loadingStep > idx;
                  const isActive = loadingStep === idx;
                  return (
                    <div
                      key={step}
                      className={`flex items-center gap-3 text-sm transition-all duration-300 ${
                        isCompleted
                          ? "text-emerald-700 dark:text-emerald-400 font-medium"
                          : isActive
                          ? "text-primary font-semibold"
                          : "text-muted-foreground opacity-60"
                      }`}
                    >
                      <div className="flex items-center justify-center">
                        {isCompleted ? (
                          <div className="flex items-center justify-center w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/50">
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 stroke-[3]" />
                          </div>
                        ) : isActive ? (
                          <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2 border-muted" />
                        )}
                      </div>
                      <span>{step}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground pt-3 border-t border-border border-dashed">
                Note: Analyzing semantic structures and executing multiple sub-agent evaluation steps typically takes 15–25 seconds. Please do not close this window.
              </p>
            </div>
          )}

          {error && (
            <Alert variant="destructive" className="animate-in fade-in duration-200">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Analysis Failed</AlertTitle>
              <AlertDescription className="text-sm mt-1">{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
