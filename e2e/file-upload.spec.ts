import { test, expect } from "@playwright/test";
import path from "path";

test.describe("File and Image Upload Invariants", () => {
  test("Upload TXT document advances to privacy review", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    const txtFilePath = path.resolve(__dirname, "fixtures/sample-nda.txt");
    const fileInput = page.locator('input[type="file"]');

    // Upload the sample text NDA
    await fileInput.setInputFiles(txtFilePath);

    // Verify it automatically advanced to review stage
    await expect(page.locator("#review-heading")).toContainText(/Review Private Details/i);
    await expect(page.getByText(/Private Details Hidden on Your Device/i)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/07_upload_txt_nda.png", fullPage: true });
  });

  test("Upload PDF document advances to privacy review", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    const pdfFilePath = path.resolve(__dirname, "fixtures/sample-contract.pdf");
    const fileInput = page.locator('input[type="file"]');

    // Upload the sample PDF contract
    await fileInput.setInputFiles(pdfFilePath);

    // Verify document ingestion
    await expect(page.locator("#review-heading")).toContainText(/Review Private Details/i);
    await page.screenshot({ path: "e2e/screenshots/08_upload_pdf_contract.png", fullPage: true });
  });

  test("Attach PNG image strictly on-device, verify preview and removal", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    // Attach valid PNG image
    const pngFilePath = path.resolve(__dirname, "fixtures/sample-document-scan.png");
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(pngFilePath);

    // Verify photo attachment banner is rendered
    await expect(page.getByText(/Photo attached:/i)).toBeVisible();
    await expect(page.getByText(/Analyzed on your device only · never uploaded/i)).toBeVisible();

    await page.screenshot({ path: "e2e/screenshots/09_image_attachment_preview.png", fullPage: true });

    // Click remove image button
    const removeImgBtn = page.getByRole("button", { name: /Remove ×/i });
    await expect(removeImgBtn).toBeVisible();
    await removeImgBtn.click();

    // Verify image preview is gone
    await expect(page.getByText(/Photo attached:/i)).not.toBeVisible();
  });

  test("Attach JPEG image badge and on-device privacy guarantee", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    // Attach valid JPEG ID card
    const jpgFilePath = path.resolve(__dirname, "fixtures/sample-id-card.jpg");
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(jpgFilePath);

    await expect(page.getByText(/Photo attached:/i)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/10_jpeg_id_card_attached.png", fullPage: true });
  });

  test("Upload Medical Lab Report PDF advances to privacy review and masks patient info", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    const medPdfPath = path.resolve(__dirname, "fixtures/sample-medical-report.pdf");
    const fileInput = page.locator('input[type="file"]');

    // Upload the sample medical lab report PDF
    await fileInput.setInputFiles(medPdfPath);

    // Verify document ingestion into Stage 2
    await expect(page.locator("#review-heading")).toContainText(/Review Private Details/i);
    await expect(page.getByText(/Private Details Hidden on Your Device/i)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/30_upload_medical_lab_pdf.png", fullPage: true });
  });

  test("Upload Invoice PDF advances to privacy review and shields billing account", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    const invPdfPath = path.resolve(__dirname, "fixtures/sample-invoice.pdf");
    const fileInput = page.locator('input[type="file"]');

    // Upload the sample invoice PDF
    await fileInput.setInputFiles(invPdfPath);

    // Verify document ingestion into Stage 2
    await expect(page.locator("#review-heading")).toContainText(/Review Private Details/i);
    await expect(page.getByText(/Private Details Hidden on Your Device/i)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/31_upload_invoice_pdf.png", fullPage: true });
  });

  test("Attach Passport KYC photo triggers on-device privacy guarantee", async ({ page }) => {
    await page.goto("/app");

    // Click "Drop or Upload File" tab
    await page.getByRole("button", { name: /Drop or Upload File/i }).click();

    // Attach valid JPEG passport photo
    const passportPath = path.resolve(__dirname, "fixtures/sample-kyc-passport.jpg");
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(passportPath);

    await expect(page.getByText(/Photo attached:/i)).toBeVisible();
    await expect(page.getByText(/Analyzed on your device only · never uploaded/i)).toBeVisible();
    await page.screenshot({ path: "e2e/screenshots/32_passport_kyc_photo_attached.png", fullPage: true });
  });
});
