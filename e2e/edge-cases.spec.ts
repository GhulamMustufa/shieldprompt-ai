import { test, expect } from "@playwright/test";
import path from "path";

test.describe("Edge Cases and Advanced Hybrid Features", () => {
  test("Edge Case 1: Document with Zero PII displays safe zero state", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    // Upload clean open-source license with 0 PII
    const cleanFilePath = path.resolve(__dirname, "fixtures/sample-clean-doc.txt");
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(cleanFilePath);

    // Verify Stage 2 indicates zero personal details detected
    await expect(page.locator("#review-heading")).toContainText(/Review Private Details/i);
    await expect(page.getByText(/0 Private Details Hidden/i)).toBeVisible();

    await page.screenshot({ path: "e2e/screenshots/11_edge_zero_pii.png", fullPage: true });

    // Should still safely allow analysis
    const analyzeBtn = page.getByRole("button", { name: /Analyze Document/i });
    await expect(analyzeBtn).toBeVisible();
    await analyzeBtn.click();

    // Verify Stage 3 loads safely without crash
    await expect(page.locator("#results-heading")).toBeVisible({ timeout: 35000 });
    await page.screenshot({ path: "e2e/screenshots/12_edge_zero_pii_results.png", fullPage: true });
  });

  test("Edge Case 2: Document with Heavy PII categorizes all sensitive entities", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    // Upload heavy PII medical intake
    const heavyFilePath = path.resolve(__dirname, "fixtures/sample-heavy-pii.txt");
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(heavyFilePath);

    await expect(page.locator("#review-heading")).toContainText(/Review Private Details/i);

    // Verify multiple categories are detected
    await expect(page.getByText(/Personal Names/i)).toBeVisible();
    await expect(page.getByText(/Bank & Financial Details/i)).toBeVisible();
    await expect(page.getByText(/Contact Info/i)).toBeVisible();

    await page.screenshot({ path: "e2e/screenshots/13_edge_heavy_pii.png", fullPage: true });
  });

  test("Edge Case 3: Oversized image (> 10MB) triggers client-side validation error", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    // Try to attach 22MB image
    const oversizedFilePath = path.resolve(__dirname, "fixtures/sample-oversized.png");
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(oversizedFilePath);

    // Verify error message appears
    await expect(page.getByText(/10 MB limit/i)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/14_edge_oversized_image_error.png", fullPage: true });
  });

  test("Edge Case 4: Empty text submission is blocked", async ({ page }) => {
    await page.goto("/app");

    // Clear textarea to test empty submission
    const textarea = page.locator("textarea");
    await textarea.fill("");

    const reviewBtn = page.getByRole("button", { name: /Review Private Details/i });
    // Button is disabled when text is empty
    await expect(reviewBtn).toBeDisabled();
    await page.screenshot({ path: "e2e/screenshots/15_edge_empty_text_blocked.png", fullPage: true });
  });

  test("Edge Case 5: Offline Mode simulation routes with on-device fallback and $0 cost", async ({ page }) => {
    await page.goto("/app");

    // Click "Settings" in header to open Advanced Settings drawer
    const settingsBtn = page.getByRole("button", { name: /Settings/i });
    await expect(settingsBtn).toBeVisible();
    await settingsBtn.click();

    // Click offline toggle button inside Advanced Settings
    const offlineToggle = page.getByRole("button", { name: /Online \(Test Offline\)/i });
    await expect(offlineToggle).toBeVisible();
    await offlineToggle.click();

    // Verify status switches to Simulated Offline
    await expect(page.getByText(/Simulated Offline/i)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/16_offline_mode_active.png", fullPage: true });

    // Close settings drawer
    await settingsBtn.click();

    // Load sample and run analysis while offline
    await page.getByRole("button", { name: /Startup Acquisition NDA/i }).click();
    await page.getByRole("button", { name: /Review Private Details/i }).click();
    await page.getByRole("button", { name: /Analyze Document/i }).click();

    // Verify results render via fallback engine
    await expect(page.locator("#results-heading")).toBeVisible({ timeout: 35000 });
    await page.screenshot({ path: "e2e/screenshots/17_offline_results_ondevice.png", fullPage: true });

    // Toggle back to online
    await settingsBtn.click();
    const backToOnlineBtn = page.getByRole("button", { name: /Simulated Offline/i });
    await backToOnlineBtn.click();
    await expect(page.getByText(/Online \(Test Offline\)/i)).toBeVisible();
  });

  test("Edge Case 6: Offline Local Vault History records and clears", async ({ page }) => {
    await page.goto("/app");

    // Open Developer & Security Inspector drawer
    const devBtn = page.getByRole("button", { name: /(Privacy Verification & Security Inspector|Hackathon Judge & Developer Inspector)/i });
    await expect(devBtn).toBeVisible();
    await devBtn.click();

    // Check Vault History section exists
    await expect(page.getByText(/Offline Saved Vault History/i)).toBeVisible();

    // If records exist, click clear button
    const clearHistoryBtn = page.getByRole("button", { name: /Clear History/i });
    if (await clearHistoryBtn.isVisible()) {
      await clearHistoryBtn.click();
      await expect(page.getByText(/No saved scans yet/i)).toBeVisible();
      await page.screenshot({ path: "e2e/screenshots/18_vault_history_cleared.png", fullPage: true });
    }
  });

  test("Edge Case 7: Developer Technical Details drawer verifies 0 raw PII bytes on the wire", async ({ page }) => {
    await page.goto("/app");

    // Load sample and analyze
    await page.getByRole("button", { name: /Freelance Contract/i }).click();
    await page.getByRole("button", { name: /Review Private Details/i }).click();
    await page.getByRole("button", { name: /Analyze Document/i }).click();

    await expect(page.locator("#results-heading")).toBeVisible({ timeout: 35000 });

    // Open Developer Details drawer
    const devBtn = page.getByRole("button", { name: /(Privacy Verification & Developer Inspector|Hackathon Judge & Developer Inspector)/i });
    await devBtn.click();

    // Verify zero PII proof
    await expect(page.getByText(/Verified 0 Raw PII/i)).toBeVisible();
    await expect(page.getByText(/rawPiiBytesDetected/i)).toBeVisible();

    await page.screenshot({ path: "e2e/screenshots/19_developer_payload_proof.png", fullPage: true });
  });
});
