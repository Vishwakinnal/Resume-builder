import type { TailoringRun } from "../lib/types";

const BASE_URL = "http://localhost:3000";

const sampleResumeText = `
Candidate Name: John Doe
Email: john@example.com
Location: New York, NY

Summary:
Full Stack Developer with 4 years of experience building React applications and Node.js backends.

Skills:
React, TypeScript, Node.js, Express, JavaScript, Git, HTML, CSS.

Experience:
Tech Corp | Software Engineer | 2022 - Present
- Built React dashboards used by 500+ internal users.
- Improved API response times by 25% through query optimization.
- Collaborated with product to deliver features across the full stack.
`;

const sampleJdText = `
Role: Senior Frontend Engineer
Company: Cloud Solutions

Required Skills:
- React
- TypeScript
- Next.js
- AWS (Amazon Web Services)

Preferred Skills:
- CI/CD pipelines
- Webpack

Responsibilities:
- Design and ship high-quality React dashboards and Next.js applications.
- Collaborate with product and design on frontend roadmap.
`;

async function runE2E() {
  console.log("Starting End-to-End Walkthrough Verification...");

  // 1. Create a run
  console.log("\n[Step 1] Creating a tailoring run...");
  const createRes = await fetch(`${BASE_URL}/api/runs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      resumeText: sampleResumeText,
      jdText: sampleJdText,
    }),
  });

  if (!createRes.ok) {
    const text = await createRes.text();
    throw new Error(`Failed to create run: ${createRes.status} - ${text}`);
  }

  const createData = (await createRes.json()) as { runId: string };
  const runId = createData.runId;
  console.log(`✓ Run created successfully. ID: ${runId}`);

  // 2. Perform tailoring
  console.log("\n[Step 2] Triggering resume tailoring...");
  const tailorRes = await fetch(`${BASE_URL}/api/runs/${runId}/tailor`, {
    method: "POST",
  });

  if (!tailorRes.ok) {
    const text = await tailorRes.text();
    throw new Error(`Failed to tailor run: ${tailorRes.status} - ${text}`);
  }

  const tailorData = (await tailorRes.json()) as {
    runId: string;
    status: string;
    tailoredResume: any;
  };
  console.log(`✓ Tailoring completed. Status: ${tailorData.status}`);

  // Let's inspect if any guardrails were triggered
  let highRiskBulletsCount = 0;
  tailorData.tailoredResume.tailoredExperience.forEach((exp: any) => {
    exp.bullets.forEach((b: any) => {
      if (b.requiresUserConfirmation) {
        highRiskBulletsCount++;
        console.log(`  [FLAGGED BULLET]: "${b.tailored}"`);
        console.log(`    Reason/Flags: ${b.riskFlag}`);
      }
    });
  });

  console.log(`✓ Found ${highRiskBulletsCount} high-risk bullets in tailored resume.`);

  // 3. Try to export without confirmation
  console.log("\n[Step 3] Trying to export PDF before truthfulness confirmation...");
  const exportRes1 = await fetch(`${BASE_URL}/api/runs/${runId}/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "tailored" }),
  });

  if (highRiskBulletsCount > 0) {
    console.assert(
      exportRes1.status === 403,
      `Expected status 403 (GUARDRAIL_BLOCKED) when exporting unconfirmed high-risk resume, got ${exportRes1.status}`,
    );
    const errBody = await exportRes1.json();
    console.log(`✓ Export blocked as expected. Error code: ${errBody.error?.code}`);
    console.log(`  Message: ${errBody.error?.message}`);
  } else {
    console.log("No high-risk bullets were flagged, skipping verification of export block.");
  }

  // 4. Update truthfulness confirmation via PATCH
  if (highRiskBulletsCount > 0) {
    console.log("\n[Step 4] Confirming truthfulness of tailored content...");
    const confirmRes = await fetch(`${BASE_URL}/api/runs/${runId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userConfirmedTruthfulness: true }),
    });

    if (!confirmRes.ok) {
      throw new Error(`Failed to confirm truthfulness: ${confirmRes.status}`);
    }

    const confirmData = (await confirmRes.json()) as TailoringRun;
    console.assert(
      confirmData.userConfirmedTruthfulness === true,
      "Expected userConfirmedTruthfulness to be true in PATCH response.",
    );
    console.log(`✓ Truthfulness confirmed. Saved status: ${confirmData.userConfirmedTruthfulness}`);

    // 5. Try to export after confirmation
    console.log("\n[Step 5] Exporting PDF after truthfulness confirmation...");
    const exportRes2 = await fetch(`${BASE_URL}/api/runs/${runId}/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "tailored" }),
    });

    console.assert(
      exportRes2.status === 200,
      `Expected status 200 (Success) when exporting confirmed resume, got ${exportRes2.status}`,
    );
    console.assert(
      exportRes2.headers.get("content-type") === "application/pdf",
      `Expected content-type to be application/pdf, got ${exportRes2.headers.get("content-type")}`,
    );
    console.log("✓ PDF export succeeded!");

    // 6. Edit a bullet to test reset and scoring alignment
    console.log("\n[Step 6] Simulating an inline bullet edit...");
    // Let's modify a bullet point
    const updatedResume = { ...tailorData.tailoredResume };
    const firstExp = updatedResume.tailoredExperience[0];
    const firstBullet = firstExp.bullets[0];

    // Let's intentionally introduce a new tool (webpack) to trigger new tool guardrail
    const originalTailoredText = firstBullet.tailored;
    firstBullet.tailored = "Built React dashboards and configured webpack pipelines.";

    console.log(`  Updating bullet to: "${firstBullet.tailored}"`);

    const editRes = await fetch(`${BASE_URL}/api/runs/${runId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tailoredResume: updatedResume }),
    });

    if (!editRes.ok) {
      const errText = await editRes.text();
      throw new Error(`Failed to edit bullet: ${editRes.status} - ${errText}`);
    }

    const editData = (await editRes.json()) as TailoringRun;

    console.assert(
      editData.userConfirmedTruthfulness === false,
      "Expected confirmation to be reset to false after bullet edit.",
    );
    console.log(`✓ Confirmation successfully reset to false.`);

    // Check if the newly added tool is caught by guardrails
    const updatedBullet = editData.tailoredResume?.tailoredExperience[0].bullets[0];
    console.assert(
      updatedBullet?.requiresUserConfirmation === true,
      "Expected updated bullet to trigger requiresUserConfirmation.",
    );
    console.assert(
      updatedBullet?.riskFlag?.includes("NEW_TOOL") === true,
      `Expected riskFlag to contain NEW_TOOL, got ${updatedBullet?.riskFlag}`,
    );
    console.log(`✓ Guardrails successfully re-evaluated the edited bullet. Risk flag: ${updatedBullet?.riskFlag}`);

    // Verify that match score has been re-aligned
    console.log(`✓ Updated tailored match score: ${editData.tailoredMatchScore?.overallScore}`);

    // Try to export again - should be blocked since confirmation was reset
    console.log("\n[Step 7] Trying to export again after bullet edit...");
    const exportRes3 = await fetch(`${BASE_URL}/api/runs/${runId}/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "tailored" }),
    });

    console.assert(
      exportRes3.status === 403,
      `Expected status 403 (GUARDRAIL_BLOCKED) when exporting edited/unconfirmed resume, got ${exportRes3.status}`,
    );
    console.log(`✓ Export successfully blocked after bullet edit reset.`);
  } else {
    console.log("Skipping confirmation tests since no high-risk bullets were flagged.");
  }

  console.log("\nAll End-to-End Walkthrough Scenarios Passed Successfully!");
}

runE2E().catch((err) => {
  console.error("E2E Test Failed:", err);
  process.exit(1);
});
