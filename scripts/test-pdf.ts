import { writeFileSync } from "fs";
import { join } from "path";
import { generatePdf } from "../lib/pdf";
import { buildMockAnalyzedRun, applyMockTailoring } from "../lib/mocks/tailoring-run.mock";
import { tailoringRunSchema } from "../lib/schemas";

const root = join(__dirname, "..");

async function run() {
  console.log("Generating PDFs from mock run data...");

  // Build the mock run in tailored status
  const baseRun = {
    id: "550e8400-e29b-41d4-a716-446655440001",
    createdAt: new Date().toISOString(),
    ...buildMockAnalyzedRun("Resume plain text", "Job description plain text")
  };
  
  const runData = applyMockTailoring(tailoringRunSchema.parse(baseRun));

  try {
    console.log("Rendering Tailored Resume PDF...");
    const tailoredBuffer = await generatePdf(runData, "tailored");
    const tailoredPath = join(root, "public", "test_tailored_resume.pdf");
    writeFileSync(tailoredPath, tailoredBuffer);
    console.log(`Saved tailored resume PDF to: ${tailoredPath}`);

    console.log("Rendering Comparison Proof PDF...");
    const comparisonBuffer = await generatePdf(runData, "comparison");
    const comparisonPath = join(root, "public", "test_comparison_proof.pdf");
    writeFileSync(comparisonPath, comparisonBuffer);
    console.log(`Saved comparison proof PDF to: ${comparisonPath}`);

    console.log("Success! Both PDF files generated successfully.");
  } catch (error) {
    console.error("Failed to generate PDFs:", error);
    process.exit(1);
  }
}

run();
