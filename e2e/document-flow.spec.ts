import { test, expect } from "@playwright/test";

test.describe("Stage-by-Stage Document Analysis Flow", () => {
  test("Complete document lifecycle with sample contract, depth selection, and reply", async ({ page }) => {
    // 1. Load the App page
    await page.goto("/app");
    await expect(page).toHaveTitle(/ShieldPrompt/i);

    // Verify Stage 1 Heading
    await expect(page.locator("#upload-heading")).toContainText(/Understand your document/i);

    // Capture Stage 1 Initial State
    await page.screenshot({ path: "e2e/screenshots/01_stage1_initial.png", fullPage: true });

    // Select the Freelance Contract sample
    const freelanceSampleBtn = page.getByRole("button", { name: /Freelance Contract/i });
    await expect(freelanceSampleBtn).toBeVisible();
    await freelanceSampleBtn.click();

    // Verify sample text populated in textarea
    const textarea = page.locator("textarea");
    await expect(textarea).toHaveValue(/INDEPENDENT SOFTWARE CONTRACTOR AGREEMENT/i);
    await page.screenshot({ path: "e2e/screenshots/02_stage1_sample_loaded.png", fullPage: true });

    // Click "Review Private Details"
    const reviewBtn = page.getByRole("button", { name: /Review Private Details/i });
    await reviewBtn.click();

    // Verify Stage 2 is active
    await expect(page.locator("#review-heading")).toContainText(/Review Private Details/i);
    await expect(page.getByText(/Private Details Hidden on Your Device/i)).toBeVisible();

    // Verify detection badges
    await expect(page.getByText(/Personal Names/i)).toBeVisible();
    await expect(page.getByText(/Bank & Financial Details/i)).toBeVisible();

    // Capture Stage 2 Review State
    await page.screenshot({ path: "e2e/screenshots/03_stage2_privacy_review.png", fullPage: true });

    // Toggle document comparison tab (Cloaked Version vs Original Document)
    const originalTabBtn = page.getByRole("button", { name: /Original Document/i });
    await expect(originalTabBtn).toBeVisible();
    await originalTabBtn.click();
    await page.screenshot({ path: "e2e/screenshots/04_stage2_comparison_original.png", fullPage: true });

    const cloakedTabBtn = page.getByRole("button", { name: /Cloaked Version/i });
    await cloakedTabBtn.click();

    // Toggle Depth Selector to Quick Summary then back to Deep Review
    const quickSummaryBtn = page.getByRole("button", { name: /Quick Summary/i });
    await quickSummaryBtn.click();
    await expect(quickSummaryBtn).toHaveClass(/bg-slate-800/);

    const deepReviewBtn = page.getByRole("button", { name: /Deep Review/i });
    await deepReviewBtn.click();
    await expect(deepReviewBtn).toHaveClass(/bg-sky-500/);

    // Click Primary Action "Analyze Document →"
    const analyzeBtn = page.getByRole("button", { name: /Analyze Document/i });
    await expect(analyzeBtn).toBeVisible();
    await analyzeBtn.click();

    // Wait for Stage 3 Results to appear
    await expect(page.locator("#results-heading")).toBeVisible({ timeout: 35000 });

    // Capture Stage 3 Results State
    await page.screenshot({ path: "e2e/screenshots/05_stage3_results_overview.png", fullPage: true });

    // Verify Findings section
    await expect(page.getByText(/Things to Check/i)).toBeVisible();

    // Verify Suggested Reply section
    await expect(page.getByText(/Suggested Reply/i)).toBeVisible();
    const copyReplyBtn = page.getByRole("button", { name: /Copy Reply/i });
    await expect(copyReplyBtn).toBeVisible();
    await copyReplyBtn.click();
    await expect(page.getByText(/Copied!/i)).toBeVisible();

    // Open Developer Technical Details drawer
    const devDrawer = page.locator("summary").filter({ hasText: /Developer Details/i });
    if (await devDrawer.isVisible()) {
      await devDrawer.click();
      await expect(page.getByText(/Exact Firebase Network Payload Proof/i)).toBeVisible();
      await page.screenshot({ path: "e2e/screenshots/06_stage3_developer_proof.png", fullPage: true });
    }

    // Click "Analyze Another Document" to verify clean reset to Stage 1
    const resetBtn = page.getByRole("button", { name: /Analyze Another Document/i });
    await resetBtn.click();
    await expect(page.locator("#upload-heading")).toContainText(/Understand your document/i);
    await expect(textarea).toBeVisible();
    await textarea.fill("");
    await expect(textarea).toHaveValue("");
  });
});
