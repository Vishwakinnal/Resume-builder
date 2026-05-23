import { BulletChangeCard } from "@/components/BulletChangeCard";
import type { TailoredResume } from "@/lib/types";

type Props = {
  tailored: TailoredResume;
};

export function SideBySideDiff({ tailored }: Props) {
  return (
    <div className="space-y-8">
      {tailored.tailoredExperience.map((entry) => (
        <section key={`${entry.company}-${entry.title}`} className="space-y-4">
          <div>
            <h3 className="font-semibold">{entry.title}</h3>
            <p className="text-sm text-muted-foreground">{entry.company}</p>
          </div>
          <div className="space-y-4">
            {entry.bullets.map((bullet, i) => (
              <BulletChangeCard key={`${entry.company}-bullet-${i}`} change={bullet} index={i} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
