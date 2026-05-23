import * as jdExtraction from "./jd-extraction";
import * as resumeParser from "./resume-parser";
import * as matchScoring from "./match-scoring";
import * as gapAnalysis from "./gap-analysis";
import * as bulletRewriter from "./bullet-rewriter";
import * as finalAssembly from "./final-assembly";

export function getPromptVersions(): Record<string, string> {
  return {
    jdExtraction: jdExtraction.VERSION,
    resumeParser: resumeParser.VERSION,
    matchScoring: matchScoring.VERSION,
    gapAnalysis: gapAnalysis.VERSION,
    bulletRewriter: bulletRewriter.VERSION,
    finalAssembly: finalAssembly.VERSION,
  };
}
