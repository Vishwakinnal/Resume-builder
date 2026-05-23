"use client";

import { Textarea } from "@/components/ui/textarea";

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function ResumeInput({ value, onChange, disabled }: Props) {
  return (
    <div className="space-y-2">
      <label htmlFor="resume" className="text-sm font-medium">
        Resume
      </label>
      <Textarea
        id="resume"
        placeholder="Paste your resume text here..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="min-h-[220px] font-mono text-sm"
      />
    </div>
  );
}
