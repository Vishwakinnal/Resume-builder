import { randomUUID } from "crypto";
import {
  tailoringRunSchema,
  VALID_STATUS_TRANSITIONS,
  type tailoringRunStatusSchema,
} from "./schemas";
import type { TailoringRun, TailoringRunStatus } from "./types";
import type { z } from "zod";

// Persist the runs Map on the global object in development to prevent Next.js hot module reloads from wiping the store
const globalForRuns = global as unknown as {
  runs?: Map<string, TailoringRun>;
};

const runs = globalForRuns.runs ?? new Map<string, TailoringRun>();

if (process.env.NODE_ENV !== "production") {
  globalForRuns.runs = runs;
}

export class RunNotFoundError extends Error {
  constructor(id: string) {
    super(`Tailoring run not found: ${id}`);
    this.name = "RunNotFoundError";
  }
}

export class InvalidStatusTransitionError extends Error {
  constructor(from: TailoringRunStatus, to: TailoringRunStatus) {
    super(`Invalid status transition: ${from} → ${to}`);
    this.name = "InvalidStatusTransitionError";
  }
}

function parseRun(run: TailoringRun): TailoringRun {
  return tailoringRunSchema.parse(run);
}

export function createRunId(): string {
  let id = randomUUID();
  while (runs.has(id)) {
    id = randomUUID();
  }
  return id;
}

export function createRun(
  partial: Omit<TailoringRun, "id" | "createdAt" | "userConfirmedTruthfulness"> & {
    id?: string;
    createdAt?: string;
    userConfirmedTruthfulness?: boolean;
  },
): TailoringRun {
  const { id: partialId, createdAt: partialCreatedAt, userConfirmedTruthfulness, ...rest } = partial;
  const run: TailoringRun = parseRun({
    ...rest,
    id: partialId ?? createRunId(),
    createdAt: partialCreatedAt ?? new Date().toISOString(),
    userConfirmedTruthfulness: userConfirmedTruthfulness ?? false,
  });
  runs.set(run.id, run);
  return run;
}

export function getRun(id: string): TailoringRun {
  const run = runs.get(id);
  if (!run) {
    throw new RunNotFoundError(id);
  }
  return parseRun(run);
}

export function hasRun(id: string): boolean {
  return runs.has(id);
}

export function updateRun(
  id: string,
  patch: Partial<TailoringRun> & { status?: TailoringRunStatus },
): TailoringRun {
  const existing = getRun(id);

  if (patch.status && patch.status !== existing.status) {
    const allowed = VALID_STATUS_TRANSITIONS[existing.status];
    if (!allowed.includes(patch.status)) {
      throw new InvalidStatusTransitionError(existing.status, patch.status);
    }
  }

  const updated = parseRun({ ...existing, ...patch, id: existing.id });
  runs.set(id, updated);
  return updated;
}

export function deleteRun(id: string): boolean {
  return runs.delete(id);
}

/** Test helper */
export function clearAllRuns(): void {
  runs.clear();
}

export function listRunIds(): string[] {
  return Array.from(runs.keys());
}

export function isValidTransition(
  from: z.infer<typeof tailoringRunStatusSchema>,
  to: z.infer<typeof tailoringRunStatusSchema>,
): boolean {
  return VALID_STATUS_TRANSITIONS[from].includes(to);
}
