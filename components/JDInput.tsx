"use client";

import { Textarea } from "@/components/ui/textarea";

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function JDInput({ value, onChange, disabled }: Props) {
  return (
    <div className="space-y-2">
      <label htmlFor="jd" className="text-sm font-medium">
        Job description
      </label>
      <Textarea
        id="jd"
        placeholder="Paste the full job listing here..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="min-h-[220px] text-sm"
      />
    </div>
  );
}
