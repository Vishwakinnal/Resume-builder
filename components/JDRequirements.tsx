import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { JobDescriptionProfile } from "@/lib/types";

type Props = {
  jd: JobDescriptionProfile;
};

function TagList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <Badge key={item} variant="secondary">
            {item}
          </Badge>
        ))}
      </div>
    </div>
  );
}

export function JDRequirements({ jd }: Props) {
  const heading = [jd.jobTitle, jd.company].filter(Boolean).join(" at ") || "Job listing";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{heading}</CardTitle>
        <CardDescription>
          Extracted requirements. Seniority: {jd.seniorityLevel || "—"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <TagList title="Required skills" items={jd.requiredSkills} />
        <TagList title="Preferred skills" items={jd.preferredSkills} />
        <TagList title="Tools" items={jd.tools} />
        <TagList title="Keywords" items={jd.keywords} />
        {jd.responsibilities.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-medium uppercase text-muted-foreground">
              Responsibilities
            </p>
            <ul className="list-inside list-disc space-y-1 text-sm">
              {jd.responsibilities.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
