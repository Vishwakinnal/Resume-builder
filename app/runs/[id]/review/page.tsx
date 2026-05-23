import { notFound, redirect } from "next/navigation";
import { ReviewLayout } from "@/components/runs/ReviewLayout";
import { getRun, RunNotFoundError } from "@/lib/run-store";

type Props = { params: Promise<{ id: string }> };

export default async function RunReviewPage({ params }: Props) {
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

  if (!run.tailoredResume || !run.tailoredMatchScore || !run.originalMatchScore) {
    notFound();
  }

  return <ReviewLayout initialRun={run} />;
}
