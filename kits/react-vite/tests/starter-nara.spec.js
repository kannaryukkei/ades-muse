import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
});

test("renders the NARA Starter page and loads its local media without horizontal overflow", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Setiap ruang punya logikanya sendiri.");
  await expect(page.getByRole("main")).toBeVisible();

  const media = await page.evaluate(async () => {
    const images = Array.from(document.images);
    images.forEach((image) => { image.loading = "eager"; });
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    return images.map((image) => ({
      src: image.currentSrc,
      alt: image.alt,
      complete: image.complete,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
    }));
  });

  expect(media.length).toBeGreaterThan(0);
  expect(media.filter((image) =>
    !image.complete || image.naturalWidth <= 0 || image.naturalHeight <= 0 || !image.alt.trim(),
  )).toEqual([]);

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
    }));
    expect(
      dimensions.documentWidth,
      `Horizontal document overflow at ${width}px: ${JSON.stringify(dimensions)}`,
    ).toBeLessThanOrEqual(dimensions.viewportWidth);
    expect(
      dimensions.bodyWidth,
      `Body overflow at ${width}px: ${JSON.stringify(dimensions)}`,
    ).toBeLessThanOrEqual(dimensions.viewportWidth);
  }
});

test("mobile navigation supports open, Escape focus return, and anchor navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const toggle = page.locator("#navbtn");
  const navigation = page.getByRole("navigation", { name: "Navigasi utama" });

  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(navigation).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await expect(navigation).toBeHidden();

  await toggle.click();
  await navigation.getByRole("link", { name: "Pendekatan" }).click();
  await expect(page).toHaveURL(/#approach$/);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("material controls keep selected state, copy, and image synchronized", async ({ page }) => {
  const materialButton = page.locator('[data-material="specification"]');
  await materialButton.click();

  await expect(materialButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#materialTitle")).toHaveText("Material & hardware");
  await expect(page.locator("#materialText")).toContainText("engsel");
  await expect(page.locator("#materialImage")).toHaveAttribute("src", "assets/joinery-detail.webp");
  await expect(page.locator("#materialImage")).toHaveAttribute("alt", /detail sambungan kayu/i);
  await expect(page.locator("#materialLabel")).toContainText("02 / SPESIFIKASI");

  const nextButton = page.locator('[data-material="execution"]');
  await materialButton.focus();
  await page.keyboard.press("ArrowRight");
  await expect(nextButton).toBeFocused();
  await expect(nextButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#materialTitle")).toHaveText("Lokasi & pelaksanaan");
});


test("material selector updates when the current image is pending with reduced motion enabled", async ({ page }) => {
  let abortPending;
  const pendingAsset = "**/assets/pending-material.webp";
  await page.route(pendingAsset, (route) => new Promise((resolve) => {
    abortPending = async () => {
      await route.abort();
      resolve();
    };
  }));

  try {
    const materialImage = page.locator("#materialImage");
    // The material image is intentionally lazy-loaded; bring it into view so
    // the browser starts the request before we hold it pending in this test.
    await materialImage.scrollIntoViewIfNeeded();

    const pendingRequest = page.waitForRequest(
      (request) => request.url().endsWith("/assets/pending-material.webp"),
      { timeout: 5000 },
    );
    await materialImage.evaluate((image) => {
      image.src = new URL("assets/pending-material.webp", window.location.href).href;
    });
    await pendingRequest;
    await expect.poll(() => page.locator("#materialImage").evaluate((image) => image.complete)).toBe(false);

    const materialButton = page.locator('[data-material="specification"]');
    const detail = page.locator(".material-detail");
    await expect(detail).toHaveAttribute("aria-live", "polite");
    await expect(detail).toHaveAttribute("aria-atomic", "true");
    await materialButton.click();

    await expect(page.locator("#materialTitle")).toHaveText("Material & hardware");
    await expect(page.locator("#materialText")).toContainText("engsel");
    await expect(page.locator("#materialImage")).toHaveAttribute("src", "assets/joinery-detail.webp");
    await expect(page.locator("#materialImage")).toHaveAttribute("alt", /detail sambungan kayu/i);
    await expect(page.locator("#materialLabel")).toContainText("02 / SPESIFIKASI");
    await expect(materialButton).toHaveAttribute("aria-pressed", "true");
    await expect(detail).not.toHaveAttribute("aria-busy", "true");
  } finally {
    if (abortPending) await abortPending();
    if (!page.isClosed()) await page.unroute(pendingAsset);
  }
});

test("FAQ disclosure exposes correct expanded state and closes the previous answer", async ({ page }) => {
  const firstTrigger = page.locator("#faq-trigger-1");
  const secondTrigger = page.locator("#faq-trigger-2");
  const firstPanel = page.locator("#faq-panel-1");
  const secondPanel = page.locator("#faq-panel-2");

  await expect(firstTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(firstPanel).toHaveAttribute("aria-hidden", "true");
  await firstTrigger.click();
  await expect(firstTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(firstPanel).toHaveAttribute("aria-hidden", "false");
  await expect(firstPanel).not.toHaveAttribute("inert", "");

  await secondTrigger.click();
  await expect(secondTrigger).toHaveAttribute("aria-expanded", "true");
  await expect(secondPanel).toHaveAttribute("aria-hidden", "false");
  await expect(firstTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(firstPanel).toHaveAttribute("aria-hidden", "true");
  await expect(firstPanel).toHaveAttribute("inert", "");
});

test("brief generation validates input and invalidates stale output after category-card selection", async ({ page }) => {
  const generate = page.locator("#generate");
  const copy = page.locator("#copy");
  const summary = page.locator("#summary");
  const status = page.locator("#status");
  const category = page.locator("#category");

  await expect(copy).toBeDisabled();
  await generate.click();
  await expect(page.locator("#category")).toBeFocused();

  await category.selectOption({ label: "Wardrobe & storage" });
  await page.locator("#city").fill("Surabaya");
  await page.locator("#size").fill("180 × 240 cm");
  await page.locator("#timeline").selectOption({ label: "1–3 bulan" });
  await page.locator("#notes").fill("Penyimpanan pakaian dengan akses harian yang mudah.");
  await generate.click();

  await expect(summary).toBeVisible();
  await expect(summary).toContainText("Kebutuhan: Wardrobe & storage");
  await expect(copy).toBeEnabled();
  await expect(status).toContainText("Tidak ada data yang dikirim atau disimpan");

  await page.locator('[data-cat="Compact workspace"]').click();
  await expect(category).toHaveValue("Compact workspace");
  await expect(summary).toBeHidden();
  await expect(copy).toBeDisabled();
  await expect(status).toContainText("Buat ulang ringkasan sebelum menyalin");

  await generate.click();
  await expect(summary).toBeVisible();
  await expect(summary).toContainText("Kebutuhan: Compact workspace");
  await expect(copy).toBeEnabled();
});

test("brief interactions remain local and never send visitor input to an external endpoint", async ({ page }) => {
  const externalRequests = [];
  page.on("request", (request) => {
    const requestUrl = new URL(request.url());
    if (requestUrl.origin !== new URL(page.url()).origin) externalRequests.push(request.url());
  });

  const initialUrl = page.url();
  await page.locator("#category").selectOption({ label: "Credenza & dining" });
  await page.locator("#city").fill("Surabaya");
  await page.locator("#size").fill("160 × 80 cm");
  await page.locator("#timeline").selectOption({ label: "Masih eksplorasi" });
  await page.locator("#notes").fill("Butuh tempat penyimpanan untuk ruang makan.");
  await page.locator("#generate").click();

  await expect(page.locator("#summary")).toContainText("NARA OBJECTS — BRIEF KONSEP");
  await expect(page.locator(".disclosure")).toContainText("Tidak ada data yang dikirim atau disimpan");
  expect(page.url()).toBe(initialUrl);
  expect(externalRequests).toEqual([]);
});


test("project-fit criteria use a semantic editorial checklist across viewports", async ({ page }) => {
  const fit = page.locator("#fit");
  await expect(fit.getByRole("heading", { level: 2 })).toHaveText("Mulai dari kebutuhan yang bisa dijelaskan.");
  await expect(fit).toHaveCSS("background-color", "rgb(24, 43, 39)");
  await expect(fit.getByRole("heading", { level: 2 })).toHaveCSS("color", "rgb(233, 230, 219)");
  await expect(fit.locator(".fit-intro .lede")).toHaveCSS("color", "rgb(196, 206, 197)");
  await expect(fit.locator(".fit-item h3").first()).toHaveCSS("color", "rgb(233, 230, 219)");
  await expect(fit.locator(".fit-item p").first()).toHaveCSS("color", "rgb(196, 206, 197)");
  await expect(page.locator("#faq")).toHaveCSS("background-color", "rgb(233, 230, 219)");
  const checklist = fit.locator(".fit-checklist");
  const items = checklist.locator(":scope > .fit-item");
  await expect(checklist).toHaveAttribute("aria-label", "Hal yang perlu disiapkan sebelum proyek");
  await expect(items).toHaveCount(3);
  await expect(items.nth(0).getByRole("heading", { level: 3 })).toHaveText("Ruang & akses");
  await expect(items.nth(1).getByRole("heading", { level: 3 })).toHaveText("Fungsi & prioritas");
  await expect(items.nth(2).getByRole("heading", { level: 3 })).toHaveText("Spesifikasi & batas");

  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(checklist).toBeVisible();
    for (const item of await items.all()) await expect(item).toBeVisible();
    const overflow = await fit.evaluate((element) => ({
      viewport: window.innerWidth,
      content: element.scrollWidth,
      rect: element.getBoundingClientRect().width,
    }));
    expect(overflow.content, `Project-fit content overflows at ${width}px: ${JSON.stringify(overflow)}`)
      .toBeLessThanOrEqual(overflow.viewport);
  }
});

test("essential copy, controls and captions meet the UWES computed legibility floors", async ({ page }) => {
  const groups = [
    {
      name: "essential body copy",
      selector: ".principles p, .category p, .category-description, .step p, .fit-item p, .faq-panel-inner p, .briefgrid>div:first-child>p, .summary",
      minimum: 14,
    },
    {
      name: "interactive controls and labels",
      selector: ".links a, .btn, .field label, .material-tab",
      minimum: 13,
    },
    {
      name: "secondary captions and brand descriptor",
      selector: ".caption, .brand small",
      minimum: 11,
    },
  ];

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const findings = await page.evaluate((checks) => {
      const visible = (element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" &&
          Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
      };
      return checks.flatMap((check) =>
        Array.from(document.querySelectorAll(check.selector))
          .filter(visible)
          .map((element) => ({
            group: check.name,
            selector: element.id ? `#${element.id}` : element.tagName.toLowerCase(),
            fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
            minimum: check.minimum,
          }))
          .filter((item) => item.fontSize < check.minimum),
      );
    }, groups);

    expect(
      findings,
      `Computed typography fell below the UWES floor at ${width}px: ${JSON.stringify(findings)}`,
    ).toEqual([]);
  }
});

test("automated accessibility scan has no critical or serious WCAG A/AA violations", async ({ page }, testInfo) => {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const findings = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.map((node) => ({
      target: node.target,
      summary: node.failureSummary,
    })),
  }));
  await testInfo.attach("nara-axe-findings.json", {
    body: Buffer.from(JSON.stringify(findings, null, 2)),
    contentType: "application/json",
  });

  const blocking = results.violations.filter((violation) =>
    violation.impact === "critical" || violation.impact === "serious",
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
});

test("provides truthful search and social metadata for the synthetic concept", async ({ page }) => {
  await expect(page).toHaveTitle("NARA Objects — Furnitur yang dimulai dari ruang");
  const description = "Konsep website sintetis NARA Objects tentang furnitur custom yang berangkat dari fungsi, ukuran, material, dan cara ruang digunakan. Bukan bisnis atau layanan nyata.";

  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", description);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#182b27");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "NARA Objects — Furnitur yang dimulai dari ruang");
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", description);
});

test("prioritizes the hero image and defers all below-the-fold imagery", async ({ page }) => {
  const hero = page.locator(".herofigure img");
  await expect(hero).toHaveAttribute("fetchpriority", "high");
  await expect(hero).toHaveAttribute("decoding", "async");
  await expect(hero).not.toHaveAttribute("loading", "lazy");

  const secondaryImages = page.locator(".category-image, #materialImage");
  await expect(secondaryImages).toHaveCount(5);
  for (const image of await secondaryImages.all()) {
    await expect(image).toHaveAttribute("loading", "lazy");
    await expect(image).toHaveAttribute("decoding", "async");
  }
});
