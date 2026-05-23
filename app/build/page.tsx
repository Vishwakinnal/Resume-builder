import { BuildForm } from "@/components/build/BuildForm";
import { Suspense } from "react";

export default function BuildPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Build your tailored resume</h1>
        <p className="text-muted-foreground">
          Paste your resume and a job description to see match score, gaps, and tailored bullets.
        </p>
      </div>
      <Suspense fallback={
        <div className="space-y-6 rounded-lg border p-6 bg-card">
          <div className="space-y-2">
            <div className="h-4 w-1/4 rounded bg-muted animate-pulse" />
            <div className="h-3 w-1/2 rounded bg-muted animate-pulse" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="h-60 rounded border border-muted bg-muted/20 animate-pulse" />
            <div className="h-60 rounded border border-muted bg-muted/20 animate-pulse" />
          </div>
        </div>
      }>
        <BuildForm />
      </Suspense>
    </div>
  );
}
