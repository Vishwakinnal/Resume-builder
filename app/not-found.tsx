import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AlertCircle, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6 px-4 animate-in fade-in duration-300">
      <div className="w-16 h-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center animate-bounce">
        <AlertCircle className="w-8 h-8" />
      </div>
      
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Run Not Found</h1>
        <p className="text-muted-foreground max-w-md mx-auto text-sm">
          The tailoring run you are trying to access does not exist, has expired, or the server has been restarted. Since active sessions are stored in-memory during MVP, you&apos;ll need to start a new analysis.
        </p>
      </div>

      <div className="pt-2">
        <Link href="/build">
          <Button className="font-semibold gap-2">
            <ArrowLeft className="w-4 h-4" /> Start New Session
          </Button>
        </Link>
      </div>
    </div>
  );
}
