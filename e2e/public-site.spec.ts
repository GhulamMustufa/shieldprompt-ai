import { test, expect } from "@playwright/test";

test.describe("Public Website Pages & Navigation", () => {
  test("Landing page (/), hero, workflow, and FAQ interaction", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/ShieldPrompt/i);

    // Verify Hero
    await expect(page.locator("h1")).toContainText(/Your documents. Your privacy./i);
    await page.screenshot({ path: "e2e/screenshots/27_public_landing_hero.png", fullPage: true });

    // Verify first FAQ is expanded by default
    await expect(page.getByText(/ShieldPrompt is a private document assistant/i)).toBeVisible();

    // Click second FAQ to verify accordion expansion
    const secondFaqBtn = page.getByRole("button", { name: /How does it protect my private details\?/i });
    await expect(secondFaqBtn).toBeVisible();
    await secondFaqBtn.click();
    await expect(page.getByText(/Before your document is analyzed/i)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/28_public_faq_expanded.png", fullPage: true });

    // Click CTA to /workspace or /app
    const ctaBtn = page.getByRole("link", { name: /Analyze a document/i }).first();
    await ctaBtn.click();
    await expect(page).toHaveURL(/\/(workspace|app)/);
  });

  test("Privacy Architecture page (/privacy)", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.locator("h1")).toContainText(/Privacy First. Always./i);

    // Verify 4 Trust Pillars
    await expect(page.getByText(/1. Private details stay on your device/i)).toBeVisible();
    await expect(page.getByText(/2. Automatic safety lock before cloud calls/i)).toBeVisible();
    await expect(page.getByText(/3. Photos never upload to the cloud/i)).toBeVisible();
    await expect(page.getByText(/4. Safe replies that don't leak secrets/i)).toBeVisible();

    await page.screenshot({ path: "e2e/screenshots/29_public_privacy_page.png", fullPage: true });
  });

  test("How It Works page (/how-it-works)", async ({ page }) => {
    await page.goto("/how-it-works");
    await expect(page.locator("h1")).toContainText(/How ShieldPrompt Works/i);

    // Verify 3 Simple Steps
    await expect(page.getByText(/Add your document/i)).toBeVisible();
    await expect(page.getByText(/Private details are hidden/i)).toBeVisible();
    await expect(page.getByText(/Understand your document/i)).toBeVisible();

    await page.screenshot({ path: "e2e/screenshots/30_public_how_it_works.png", fullPage: true });
  });

  test("About page (/about)", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("h1")).toContainText(/About ShieldPrompt/i);

    // Verify Mission and Audiences
    await expect(page.getByText(/Our Mission/i)).toBeVisible();
    await expect(page.getByText(/Who ShieldPrompt Is For/i)).toBeVisible();

    await page.screenshot({ path: "e2e/screenshots/31_public_about_page.png", fullPage: true });
  });
});
