import { createCanvas } from "@napi-rs/canvas";
import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) =>
    console.error("BROWSER ERROR", error.message),
  );
});
test("demo household, search, detail, Pro and service workflow", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Explore the demo vault" }).click();
  await expect(page.locator("[data-ready=true]")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Welcome home/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Living Room Split AC", exact: true }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Search appliances" }).fill("LG-WM");
  await expect(
    page.getByRole("heading", {
      name: "Front-Load Washing Machine",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Living Room Split AC", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("textbox", { name: "Search appliances" }).fill("");
  await page
    .getByRole("heading", { name: "Living Room Split AC", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Every layer of protection" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Log a visit" }).click();
  await page
    .getByLabel("Technician / vendor")
    .fill("Playwright service inspection");
  await page
    .getByLabel("Notes", { exact: true })
    .fill("Routine inspection completed during automated verification.");
  await page.getByRole("button", { name: "Save service visit" }).click();
  await expect(
    page
      .getByRole("heading", { name: "Playwright service inspection" })
      .first(),
  ).toBeVisible();
  await page.goto("/settings");
  const enable = page.getByRole("button", { name: "Toggle Demo Pro Plan" });
  if (await enable.count()) await enable.click();
  await expect(
    page.getByRole("button", { name: "Switch demo to Free" }),
  ).toBeVisible();
  await page.goto("/appliances");
  await page
    .getByRole("heading", { name: "Living Room Split AC", exact: true })
    .click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Claim packet", exact: true }).click();
  expect((await download).suggestedFilename()).toContain("claim-packet.pdf");
  await page.goto("/settings");
  await page.getByRole("button", { name: "Switch demo to Free" }).click();
  await expect(
    page.getByRole("button", { name: "Toggle Demo Pro Plan" }),
  ).toBeVisible();
});
test("mobile layout has no horizontal overflow and capture form is usable", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Explore the demo vault" }).click();
  await expect(page.locator("[data-ready=true]")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Welcome home/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Add appliance", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.screenshot({
    path: `data/capture-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page.getByLabel("Appliance name", { exact: true }).fill("Test kettle");
  await expect(page.getByLabel("Appliance name", { exact: true })).toHaveValue(
    "Test kettle",
  );
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.screenshot({
    path: `data/dashboard-${test.info().project.name}.png`,
    fullPage: true,
  });
});

test("capture, offline verification, save, edit and remove an appliance", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Explore the demo vault" }).click();
  await expect(page.locator("[data-ready=true]")).toBeVisible();
  await page
    .getByRole("button", { name: "Add appliance", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/icon-192.png");
  await expect(
    dialog.getByRole("button", { name: "Extract details" }),
  ).toBeEnabled();
  await dialog.getByRole("button", { name: "Extract details" }).click();
  await expect(dialog.getByText(/Manual review needed/)).toBeVisible();
  await dialog
    .getByLabel("Appliance name", { exact: true })
    .fill("Browser test kettle");
  await expect(dialog.getByLabel("Purchase date", { exact: true })).toHaveValue(
    "",
  );
  await dialog.getByLabel("Brand", { exact: true }).fill("Bosch");
  await dialog.getByLabel(/Serial number/).fill("QA-KETTLE-001");
  await dialog.getByLabel("Purchase price", { exact: true }).fill("2499");
  await dialog
    .getByLabel(
      "I reviewed the available details; missing information remains unverified.",
    )
    .check();
  await dialog.getByRole("button", { name: "Save to my vault" }).click();
  await expect(
    page.getByRole("heading", { name: "Browser test kettle", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Edit details" }).click();
  await page
    .getByRole("dialog")
    .getByLabel("Room", { exact: true })
    .fill("Bedroom");
  await page
    .getByRole("dialog")
    .getByLabel(
      "I reviewed the available details; missing information remains unverified.",
    )
    .check();
  await page.getByRole("button", { name: "Save verified details" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.locator(".metadata-grid").getByText("Bedroom", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Remove appliance", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Remove appliance" })
    .click();
  await expect(
    page.getByRole("heading", { name: /Welcome home/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Browser test kettle", exact: true }),
  ).toHaveCount(0);
});

test("uploaded bill populates purchase fields through local OCR", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Explore the demo vault" }).click();
  await expect(page.locator("[data-ready=true]")).toBeVisible();
  await page
    .getByRole("button", { name: "Add appliance", exact: true })
    .click();
  const canvas = createCanvas(1500, 650),
    ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1500, 650);
  ctx.fillStyle = "black";
  ctx.font = "36px Arial";
  [
    "TAX INVOICE",
    "Brand: LG",
    "Model Number: FHM1408BDL",
    "Serial Number: LG123456",
    "Invoice Date: 20/11/2026",
    "Grand Total: INR 36,990.00",
    "Sold By: Croma",
  ].forEach((line, i) => ctx.fillText(line, 70, 75 + i * 70));
  const dialog = page.getByRole("dialog");
  await dialog
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "test-invoice.png",
      mimeType: "image/png",
      buffer: canvas.toBuffer("image/png"),
    });
  await expect(
    dialog.getByRole("button", { name: "Extract details" }),
  ).toBeEnabled();
  await dialog.getByRole("button", { name: "Extract details" }).click();
  await expect(dialog.getByLabel("Brand", { exact: true })).toHaveValue("LG");
  await expect(
    dialog.getByLabel("Purchase price", { exact: true }),
  ).toHaveValue("36990");
  await expect(dialog.getByLabel(/Serial number/)).toHaveValue("LG123456");
  await expect(
    dialog.getByLabel("Appliance name", { exact: true }),
  ).toHaveValue("LG Appliance - FHM1408BDL");
  await dialog
    .getByLabel("Appliance name", { exact: true })
    .fill("My laundry appliance");
  await dialog.getByRole("button", { name: "Extract details" }).click();
  await expect(
    dialog.getByRole("button", { name: "Extract details" }),
  ).toBeEnabled();
  await expect(
    dialog.getByLabel("Appliance name", { exact: true }),
  ).toHaveValue("My laundry appliance");
  await dialog.getByText("Text read from bill", { exact: true }).click();
  await expect(dialog.locator("pre")).toContainText("LG123456");
});

test("review evidence, verify sequential coverage, and save claim preparation", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Explore the demo vault" }).click();
  await expect(page.locator("[data-ready=true]")).toBeVisible();
  await page
    .getByRole("button", { name: "Add appliance", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Purchase date", { exact: true })).toHaveValue(
    "",
  );
  await expect(
    dialog.getByText("Estimate - terms not verified", { exact: true }),
  ).toBeVisible();
  const canvas = createCanvas(1400, 450),
    ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1400, 450);
  ctx.fillStyle = "black";
  ctx.font = "32px Arial";
  [
    "LG refrigerator",
    "Invoice Date: 04-11-2024",
    "Extended warranty: 12 months after 24 months standard",
    "Model: GL-S292SPZY",
  ].forEach((line, i) => ctx.fillText(line, 40, 60 + i * 80));
  await dialog
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "evidence-fixture.png",
      mimeType: "image/png",
      buffer: canvas.toBuffer("image/png"),
    });
  await page.route("**/api/extract", async (route) => {
    const request = route.request().postDataJSON();
    await route.fulfill({
      json: {
        mode: "vision",
        brand: "LG",
        category: "REFRIGERATOR",
        modelNumber: "GL-S292SPZY",
        serialNumber: request.urls.length > 1 ? "TEST-SERIAL-001" : "",
        purchaseDate: "2024-11-04",
        purchasePrice: 26000,
        currency: "INR",
        retailerName: "Test retailer",
        coverages: [
          {
            componentName: "Extended warranty",
            durationMonths: 12,
            startBasis: "AFTER_STANDARD",
            standardMonths: 24,
          },
        ],
        confidence: 0.8,
        warnings: ["Review the original document."],
        sourceUrls: request.urls,
        evidence: [
          {
            field: "purchaseDate",
            quote: "Invoice Date: 04-11-2024",
            documentIndex: 1,
            page: null,
          },
          {
            field: "coverages",
            quote: "Extended warranty: 12 months after 24 months standard",
            documentIndex: 1,
            page: null,
          },
        ],
      },
    });
  });
  await expect(
    dialog.getByRole("button", { name: "Extract details" }),
  ).toBeEnabled();
  await dialog.getByRole("button", { name: "Extract details" }).click();
  await expect(
    dialog.getByLabel("Appliance name", { exact: true }),
  ).toHaveValue("LG Refrigerator - GL-S292SPZY");
  await expect(dialog.getByLabel("Coverage starts")).toHaveValue(
    "AFTER_STANDARD",
  );
  await expect(dialog.getByLabel("Starts on")).toHaveValue("2026-11-04");
  await expect(
    dialog.getByLabel("I verified this warranty duration and start rule."),
  ).toBeDisabled();
  await dialog.getByText("Extraction evidence", { exact: true }).click();
  await expect(
    dialog.getByText("Invoice Date: 04-11-2024", { exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "Open source document 1" }).first(),
  ).toHaveAttribute("href", /^\/api\/files\//);
  await dialog
    .getByLabel("I checked this purchase date against my document.")
    .check();
  await dialog
    .getByLabel("I verified this warranty duration and start rule.")
    .check();
  await dialog
    .getByLabel(
      "I reviewed the available details; missing information remains unverified.",
    )
    .check();
  await dialog.getByRole("button", { name: "Save to my vault" }).click();
  await expect(
    page.getByRole("heading", {
      name: "LG Refrigerator - GL-S292SPZY",
      exact: true,
    }),
  ).toBeVisible();
  const readiness = page.getByRole("region", { name: "Claim readiness" });
  await expect(
    readiness.getByText("Missing: Serial number recorded", { exact: true }),
  ).toBeVisible();
  await expect(
    readiness.getByText("Complete: Warranty terms verified", { exact: true }),
  ).toBeVisible();
  await readiness.getByRole("button", { name: "Upload sticker" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const review = page.getByRole("dialog");
  const sticker = createCanvas(1000, 240),
    stickerContext = sticker.getContext("2d");
  stickerContext.fillStyle = "white";
  stickerContext.fillRect(0, 0, 1000, 240);
  stickerContext.fillStyle = "black";
  stickerContext.font = "38px Arial";
  stickerContext.fillText("Serial Number: TEST-SERIAL-001", 35, 100);
  await review
    .locator(".upload-slot")
    .filter({ hasText: "Serial-number sticker" })
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "synthetic-sticker.png",
      mimeType: "image/png",
      buffer: sticker.toBuffer("image/png"),
    });
  await expect(
    review.getByRole("button", { name: "Extract details" }),
  ).toBeEnabled();
  await expect(
    review
      .locator(".upload-slot")
      .filter({ hasText: "Serial-number sticker" })
      .getByText(/Document attached/),
  ).toBeAttached();
  await review.getByRole("button", { name: "Extract details" }).click();
  await expect(review.getByLabel(/Serial number/)).toHaveValue(
    "TEST-SERIAL-001",
  );
  await review
    .getByLabel("I verified this warranty duration and start rule.")
    .check();
  await review
    .getByLabel(
      "I reviewed the available details; missing information remains unverified.",
    )
    .check();
  await review.getByRole("button", { name: "Save verified details" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    readiness.getByText(/6 of 6 preparation checks complete/),
  ).toBeVisible();
  const itemUrl = page.url();
  await page.goto("/settings");
  await page.getByRole("button", { name: "Toggle Demo Pro Plan" }).click();
  await expect(
    page.getByRole("button", { name: "Switch demo to Free" }),
  ).toBeVisible();
  await page.goto(itemUrl);
  const packet = page.waitForEvent("download");
  await page.getByRole("button", { name: "Claim packet", exact: true }).click();
  expect((await packet).suggestedFilename()).toContain("claim-packet.pdf");
  await page.goto("/settings");
  await page.getByRole("button", { name: "Switch demo to Free" }).click();
  await expect(
    page.getByRole("button", { name: "Toggle Demo Pro Plan" }),
  ).toBeVisible();
  await page.goto(itemUrl);
  await page.screenshot({
    path: `data/accuracy-${test.info().project.name}.png`,
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Remove appliance", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Remove appliance" })
    .click();
  await expect(
    page.getByRole("heading", { name: /Welcome home/ }),
  ).toBeVisible();
});
