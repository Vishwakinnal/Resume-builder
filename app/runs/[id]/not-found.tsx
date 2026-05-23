import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function RunNotFound() {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle>Run not found</CardTitle>
        <CardDescription>
          This analysis session may have expired (server restart) or the link is invalid.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          href="/build"
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Start a new analysis
        </Link>
      </CardContent>
    </Card>
  );
}
