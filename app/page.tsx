import Link from "next/link";
import { DisclaimerBanner } from "@/components/layout/DisclaimerBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Sparkles, 
  Scale, 
  FileText, 
  ArrowRight, 
  AlertTriangle, 
  Flame 
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="space-y-16 py-4 animate-in fade-in duration-500">
      
      {/* Hero Section */}
      <section className="text-center max-w-3xl mx-auto space-y-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider mb-2">
          <Flame className="w-3.5 h-3.5 animate-pulse" /> Introducing Phase 5
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl bg-linear-to-r from-primary to-primary/70 bg-clip-text text-transparent">
          Tailor your resume to any job—truthfully
        </h1>
        <p className="text-xl text-muted-foreground leading-relaxed">
          Resume Shapeshifter aligns your experience bullets with target job listings, highlights gaps, and outputs a side-by-side comparison proof PDF. No hallucinations. No inflated credentials. Just honest matching.
        </p>
        <div className="flex flex-wrap gap-4 justify-center pt-4">
          <Link href="/build">
            <Button size="lg" className="h-12 px-6 text-base font-semibold group transition-all">
              Tailor Your Resume 
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <Link href="/build?demo=true">
            <Button size="lg" variant="outline" className="h-12 px-6 text-base font-semibold">
              Try Live Demo
            </Button>
          </Link>
        </div>
      </section>

      <DisclaimerBanner />

      {/* Side-by-Side Proof Mockup */}
      <section className="space-y-6 max-w-4xl mx-auto">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">Interactive Verification Interface</h2>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            Our claims guardrail engine actively flags hallucinations, metric inflation, and unevidenced tool declarations before you export.
          </p>
        </div>

        <Card className="border border-border/80 shadow-lg overflow-hidden bg-card/50 backdrop-blur-xs">
          <div className="bg-muted/40 px-4 py-3 border-b flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-xs font-semibold text-muted-foreground ml-2">side-by-side-comparison-proof.pdf</span>
            </div>
            <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px]">
              Demo Simulation
            </Badge>
          </div>
          <CardContent className="p-6 space-y-6">
            
            {/* Mock Header Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="bg-muted/20 border-dashed">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Original Match Score</p>
                    <p className="text-3xl font-extrabold mt-1">52 <span className="text-sm text-muted-foreground font-normal">/ 100</span></p>
                  </div>
                  <Badge variant="secondary">Weak Alignment</Badge>
                </CardContent>
              </Card>
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-primary font-semibold uppercase tracking-wider">Tailored Match Score</p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <p className="text-3xl font-extrabold text-primary">85 <span className="text-sm text-primary/70 font-normal">/ 100</span></p>
                      <span className="text-xs font-bold text-green-600">+33 improvement</span>
                    </div>
                  </div>
                  <Badge className="bg-primary text-primary-foreground">Excellent Fit</Badge>
                </CardContent>
              </Card>
            </div>

            {/* Mock Warning Box */}
            <div className="flex gap-3 p-4 rounded-lg border border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-200 text-xs">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <p className="font-semibold text-amber-800 dark:text-amber-300">Truthfulness Guardrails Triggered</p>
                <p className="text-amber-700 dark:text-amber-400 mt-0.5">The claim verification engine flagged a new technology (Webpack) added to bullet point 2. Please confirm it matches your actual experience to unlock the PDF download.</p>
              </div>
            </div>

            {/* Mock Diff Row */}
            <div className="space-y-2 border-t pt-4">
              <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground uppercase tracking-wider pb-1">
                <span>Original Bullet</span>
                <span>Tailored Bullet (Self-Checked)</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-3 bg-muted/40 rounded border border-muted text-xs leading-relaxed text-muted-foreground">
                  - Built React dashboards used by 500+ daily internal users.
                </div>
                <div className="p-3 bg-amber-500/5 rounded border border-amber-500/30 text-xs leading-relaxed space-y-2">
                  <p className="text-foreground font-medium">
                    - Built responsive React dashboards and configured webpack pipelines, streamlining workflows for 500+ daily internal users.
                  </p>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="destructive" className="bg-amber-600 text-white hover:bg-amber-700 text-[9px] px-1.5 py-0">
                      NEW_TOOL: Webpack
                    </Badge>
                    <span className="text-[10px] text-amber-700 dark:text-amber-300 italic font-medium">No prior evidence of Webpack in your resume</span>
                  </div>
                </div>
              </div>
            </div>

          </CardContent>
        </Card>
      </section>

      {/* Feature Grid */}
      <section className="grid gap-8 sm:grid-cols-3 max-w-5xl mx-auto">
        <Card className="border-none shadow-none bg-transparent">
          <CardHeader className="px-0 pt-0">
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
              <Sparkles className="w-5 h-5" />
            </div>
            <CardTitle className="text-lg">Semantic Matching</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Analyzes job description requirements, responsibilities, and seniority signals to map out missing skills, keywords, and structural elements.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card className="border-none shadow-none bg-transparent">
          <CardHeader className="px-0 pt-0">
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
              <Scale className="w-5 h-5" />
            </div>
            <CardTitle className="text-lg">Fabrication Prevention</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              We intercept metrics inflation, leadership title upgrades, and technology claims that are not supported by the original resume.
            </CardDescription>
          </CardHeader>
        </Card>
        <Card className="border-none shadow-none bg-transparent">
          <CardHeader className="px-0 pt-0">
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-3">
              <FileText className="w-5 h-5" />
            </div>
            <CardTitle className="text-lg">Side-by-Side PDF Export</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              Download your tailored ATS-friendly resume alongside a side-by-side matching report complete with scores, gaps, and truth disclaimers.
            </CardDescription>
          </CardHeader>
        </Card>
      </section>

      {/* Disclaimer and Note */}
      <div className="text-center text-xs text-muted-foreground max-w-md mx-auto border-t pt-8">
        <p>This is a portfolio-ready demonstration application powered by Groq Llama 3.3. Scores are estimates for job description alignment, not guarantees for passing applicant tracking systems.</p>
      </div>

    </div>
  );
}
