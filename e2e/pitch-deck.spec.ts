import { test, expect } from "@playwright/test";

test.describe("Pitch Deck Slides (/slides.html) E2E Walkthrough", () => {
  test("Walk through all 6 pitch deck slides with stepper and interactive router simulator", async ({ page }) => {
    // 1. Open Slides page
    await page.goto("/slides.html");
    await expect(page).toHaveTitle(/ShieldPrompt — #BuildHybridAI 2026 Pitch Deck/i);

    // Verify Slide 1
    await expect(page.locator("h1")).toContainText(/Use Cloud AI on private files/i);
    await expect(page.locator("#slideCounter")).toHaveText("01 / 06");
    await page.screenshot({ path: "e2e/screenshots/20_slides_slide1_vision.png", fullPage: true });

    // Click Stepper Dot 2
    await page.locator('.step-dot[data-slide="2"]').click();
    await expect(page.locator("#slideCounter")).toHaveText("02 / 06");
    await expect(page.locator(".slide.active h2")).toContainText(/Why Single-Mode AI Fails/i);
    await page.screenshot({ path: "e2e/screenshots/21_slides_slide2_problem.png", fullPage: true });

    // Click Stepper Dot 3
    await page.locator('.step-dot[data-slide="3"]').click();
    await expect(page.locator("#slideCounter")).toHaveText("03 / 06");
    await expect(page.locator(".slide.active h2")).toContainText(/3-Stage Privacy-Preserving Hybrid Pipeline/i);
    await page.screenshot({ path: "e2e/screenshots/22_slides_slide3_solution.png", fullPage: true });

    // Click Stepper Dot 4 (Interactive Simulator)
    await page.locator('.step-dot[data-slide="4"]').click();
    await expect(page.locator("#slideCounter")).toHaveText("04 / 06");
    await expect(page.locator(".slide.active h2")).toContainText(/Watch Hybrid Routing Decide/i);

    // Test Scenario 1 in simulator
    await page.locator("#btn-pii").click();
    await expect(page.locator("#simBox")).toContainText(/InferenceMode.ONLY_ON_DEVICE/i);

    // Test Scenario 2 (Offline)
    await page.locator("#btn-offline").click();
    await expect(page.locator("#simBox")).toContainText(/InferenceMode.PREFER_ON_DEVICE/i);
    await page.screenshot({ path: "e2e/screenshots/23_slides_slide4_simulator_offline.png", fullPage: true });

    // Test Scenario 3 (Cloud Audit)
    await page.locator("#btn-cloud").click();
    await expect(page.locator("#simBox")).toContainText(/InferenceMode.PREFER_IN_CLOUD/i);

    // Test Scenario 4 (Prompt Injection Defense)
    await page.locator("#btn-guard").click();
    await expect(page.locator("#simBox")).toContainText(/Prompt-Injection Exfiltration Guard/i);
    await page.screenshot({ path: "e2e/screenshots/24_slides_slide4_simulator_defense.png", fullPage: true });

    // Test Keyboard navigation (press ArrowRight to go to Slide 5)
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#slideCounter")).toHaveText("05 / 06");
    await expect(page.locator(".slide.active h2")).toContainText(/Official Firebase AI Ecosystem/i);
    await page.screenshot({ path: "e2e/screenshots/25_slides_slide5_techstack.png", fullPage: true });

    // Press ArrowRight to go to Slide 6 (Impact & CTA)
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#slideCounter")).toHaveText("06 / 06");
    await expect(page.locator(".slide.active h2")).toContainText(/Ready to Test with Real Documents/i);
    await page.screenshot({ path: "e2e/screenshots/26_slides_slide6_impact_cta.png", fullPage: true });

    // Verify "Launch Document Analyzer" link opens /app
    const launchBtn = page.getByRole("link", { name: /Launch Document Analyzer/i });
    await expect(launchBtn).toHaveAttribute("href", "/app");
  });
});
