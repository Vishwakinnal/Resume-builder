import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <Alert className="border-amber-200 bg-amber-50 text-amber-950">
      <Info className="h-4 w-4 text-amber-700" aria-hidden />
      <AlertTitle>Verify before you apply</AlertTitle>
      <AlertDescription>
        AI suggestions must be reviewed for accuracy. This tool does not guarantee ATS results and
        will not invent experience—always confirm tailored content is truthful.
      </AlertDescription>
    </Alert>
  );
}
