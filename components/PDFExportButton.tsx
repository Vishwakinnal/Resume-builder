"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FileDown, Loader2 } from "lucide-react";

type Props = {
  runId: string;
  disabled?: boolean;
};

export function PDFExportButton({ runId, disabled }: Props) {
  const [generatingType, setGeneratingType] = useState<"tailored" | "comparison" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport(type: "tailored" | "comparison") {
    setGeneratingType(type);
    setError(null);

    try {
      const response = await fetch(`/api/runs/${runId}/export`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error?.message || `Failed to export ${type} PDF.`);
      }

      const blob = await response.blob();
      
      // Reconstruct filename from headers or fall back
      let filename = type === "tailored" ? "Tailored_Resume.pdf" : "Comparison_Proof.pdf";
      const disposition = response.headers.get("content-disposition");
      if (disposition) {
        const filenameMatch = disposition.match(/filename="?([^"]+)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = decodeURIComponent(filenameMatch[1]);
        }
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unexpected error occurred during PDF generation.");
    } finally {
      setGeneratingType(null);
    }
  }

  const isGenerating = generatingType !== null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={disabled || isGenerating}
          onClick={() => handleExport("tailored")}
          className="min-w-[200px]"
        >
          {generatingType === "tailored" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" aria-hidden />
              Generating tailored PDF...
            </>
          ) : (
            <>
              <FileDown className="h-4 w-4 mr-2" aria-hidden />
              Download tailored PDF
            </>
          )}
        </Button>
        <Button
          type="button"
          disabled={disabled || isGenerating}
          onClick={() => handleExport("comparison")}
          className="min-w-[200px]"
        >
          {generatingType === "comparison" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" aria-hidden />
              Generating comparison PDF...
            </>
          ) : (
            <>
              <FileDown className="h-4 w-4 mr-2" aria-hidden />
              Download comparison PDF
            </>
          )}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Export failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
