import Link from "next/link";
import { FileText } from "lucide-react";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
          <FileText className="h-5 w-5 text-primary" aria-hidden />
          <span>Resume Shapeshifter</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/build" className="text-muted-foreground transition-colors hover:text-foreground">
            Build
          </Link>
        </nav>
      </div>
    </header>
  );
}
