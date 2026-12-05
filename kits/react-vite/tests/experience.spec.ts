import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const evidenceDirectory = fileURLToPath(new URL("../test-results/evidence/", import.meta.url));

test("the default route is a neutral implementation canvas, not a preloaded website design", async ({ page }) => {
  await page.goto("/");
  const shell = page.locator("[data-ades-neutral-shell]");
  await expect(shell).toBeVisible();
  await expect(shell.getByRole("heading", { level: 1 })).toHaveText("Project implementation starts here.");
  await expect(page.locator("main > section")).toHaveCount(0);
  await expect(page.locator("main img, main button, main nav, main form")).toHaveCount(0);
  await expect(page.locator(".hero, .site-header, .composition-grid, .signal-strip")).toHaveCount(0);

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    accessibility.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target),
    })),
  ).toEqual([]);
});

test("capture the opt-in component playground and verify rendered layout integrity across desktop, tablet and mobile", async ({ page, browser }) => {
  await mkdir(evidenceDirectory, { recursive: true });
  await page.emulateMedia({ reducedMotion: "reduce" });

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => {
    failedRequests.push(`${request.url()} — ${request.failure()?.errorText ?? "failed"}`);
  });

  await page.goto("/__kit-playground");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("main")).toBeVisible();

  const viewportEvidence = [];
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images).map(async (image) => {
        image.loading = "eager";
        try {
          await image.decode();
        } catch {
          // Failed natural dimensions are asserted and recorded below.
        }
      }));
    });

    const dimensions = await page.evaluate(() => {
      const viewportWidth = window.innerWidth;
      const sections = Array.from(document.querySelectorAll("main > section")).map((section) => {
        const rect = section.getBoundingClientRect();
        const heading = section.querySelector("h1, h2, h3");
        return {
          label: section.id || section.getAttribute("aria-label") || heading?.textContent?.trim().replace(/\s+/g, " ").slice(0, 80) || section.className,
          x: Math.round(rect.x * 100) / 100,
          right: Math.round(rect.right * 100) / 100,
          width: Math.round(rect.width * 100) / 100,
          height: Math.round(rect.height * 100) / 100,
        };
      });
      const images = Array.from(document.images).map((image) => ({
        alt: image.alt,
        currentSrc: image.currentSrc,
        complete: image.complete,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
      }));
      return {
        viewportWidth,
        documentWidth: document.documentElement.scrollWidth,
        documentHeight: document.documentElement.scrollHeight,
        fontStatus: document.fonts.status,
        headingCount: document.querySelectorAll("main h1, main h2").length,
        sections,
        images,
      };
    });

    expect(
      dimensions.documentWidth,
      `Unexpected horizontal overflow at ${width}px: ${JSON.stringify(dimensions)}`,
    ).toBeLessThanOrEqual(dimensions.viewportWidth);
    expect(dimensions.sections.length, `No main sections found at ${width}px`).toBeGreaterThan(0);
    expect(
      dimensions.sections.filter((section) =>
        section.height <= 0 || section.x < -1 || section.right > dimensions.viewportWidth + 1,
      ),
      `A main section is empty or escapes the viewport at ${width}px: ${JSON.stringify(dimensions.sections)}`,
    ).toEqual([]);
    expect(dimensions.headingCount, `Page headings are missing at ${width}px`).toBeGreaterThan(0);
    expect(
      dimensions.images.filter((image) => !image.complete || image.naturalWidth <= 0 || image.naturalHeight <= 0),
      `An image failed to load at ${width}px: ${JSON.stringify(dimensions.images)}`,
    ).toEqual([]);

    const screenshot = `test-results/evidence/ades-kit-${width}.png`;
    await page.screenshot({
      path: `${evidenceDirectory}/ades-kit-${width}.png`,
      fullPage: true,
      animations: "disabled",
      caret: "hide",
    });
    viewportEvidence.push({ ...dimensions, screenshot });
  }

  let gitCommit: string | null = null;
  try {
    gitCommit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    // Git metadata may be unavailable in exported or sandboxed project copies.
  }

  const evidence = {
    generatedAt: new Date().toISOString(),
    gitCommit,
    browser: { name: browser.browserType().name(), version: browser.version() },
    runtime: { platform: process.platform, node: process.version },
    route: "/__kit-playground",
    viewports: viewportEvidence,
    consoleErrors,
    pageErrors,
    failedRequests,
  };
  await writeFile(
    `${evidenceDirectory}/visual-evidence.json`,
    JSON.stringify(evidence, null, 2),
    "utf8",
  );

  expect(consoleErrors, "Browser console errors were detected").toEqual([]);
  expect(pageErrors, "Uncaught browser errors were detected").toEqual([]);
  expect(failedRequests, "Failed browser requests were detected").toEqual([]);
});

test("media assets load with alternative text and reserved responsive geometry", async ({ page }) => {
  await page.goto("/__kit-playground");
  const images = page.locator("main img");
  await expect(images).toHaveCount(1);

  const image = images.first();
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() =>
    image.evaluate((element) => {
      const media = element as HTMLImageElement;
      return media.complete && media.naturalWidth > 0 && media.naturalHeight > 0;
    }),
  ).toBe(true);

  const result = await image.evaluate((element) => {
    const media = element as HTMLImageElement;
    const frame = media.closest("figure");
    return {
      alt: media.getAttribute("alt"),
      naturalWidth: media.naturalWidth,
      naturalHeight: media.naturalHeight,
      loading: media.loading,
      fetchPriority: media.fetchPriority,
      sizes: media.sizes,
      frameAspectRatio: frame ? getComputedStyle(frame).aspectRatio : "missing",
    };
  });

  expect(result.alt?.trim().length ?? 0).toBeGreaterThan(0);
  expect(result.naturalWidth).toBeGreaterThan(0);
  expect(result.naturalHeight).toBeGreaterThan(0);
  expect(result.loading).toBe("lazy");
  expect(result.fetchPriority).toBe("auto");
  expect(result.sizes).toContain("vw");
  expect(result.frameAspectRatio).not.toBe("auto");
  expect(result.frameAspectRatio).not.toBe("missing");
});

test("picture selects mobile art direction and the desktop fallback at the matching viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/__kit-playground");

  const image = page.locator("main img");
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((media) => media.currentSrc)).toContain(
    "media-object-study-mobile.svg",
  );

  const mobileMarkup = await image.evaluate((media) => ({
    parentTag: media.parentElement?.tagName,
    sourceCount: media.parentElement?.querySelectorAll("source").length ?? 0,
    fallbackSrcSet: media.srcset,
    sizes: media.sizes,
  }));
  expect(mobileMarkup.parentTag).toBe("PICTURE");
  expect(mobileMarkup.sourceCount).toBe(1);
  expect(mobileMarkup.fallbackSrcSet).toContain("1200w");
  expect(mobileMarkup.sizes).toContain("vw");

  await page.setViewportSize({ width: 768, height: 900 });
  await expect.poll(() => image.evaluate((media) => media.currentSrc)).toContain(
    "media-object-study.svg",
  );
});

test("mobile navigation supports touch, keyboard escape and focus return", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/__kit-playground");

  const toggle = page.locator(".menu-toggle");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();

  await toggle.click();
  await page.getByRole("link", { name: "Approach" }).click();
  await expect(page).toHaveURL(/#approach$/);
  await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeHidden();
});

test("FAQ accordion exposes state and keeps only one answer open", async ({ page }) => {
  await page.goto("/__kit-playground");
  const items = page.locator("details.accordion-item");
  await expect(items).toHaveCount(3);

  await items.nth(0).locator("summary").click();
  await expect(items.nth(0)).toHaveAttribute("open", "");

  await items.nth(1).locator("summary").click();
  await expect(items.nth(1)).toHaveAttribute("open", "");
  await expect(items.nth(0)).not.toHaveAttribute("open", "");
});

test("page has no detected WCAG 2.1 A/AA or WCAG 2.2 A/AA violations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/__kit-playground");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    description: violation.description,
    nodes: violation.nodes.map((node) => ({
      target: node.target,
      summary: node.failureSummary,
    })),
  }));
  expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
});

test("browser console and local requests stay free of runtime errors", async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => failedRequests.push(`${request.url()} — ${request.failure()?.errorText ?? "failed"}`));

  await page.goto("/__kit-playground");
  await expect(page.getByRole("main")).toBeVisible();
  await page.waitForLoadState("networkidle");

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(failedRequests).toEqual([]);
});


test("typography preserves a readable hierarchy across desktop, tablet and mobile widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/__kit-playground");

  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const report = await page.evaluate(() => {
      const visible = (element: Element) => {
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" &&
          Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
      };
      const inspect = (selector: string, minimum: number, requireReadingLineHeight = false) =>
        Array.from(document.querySelectorAll(selector))
          .filter((element) => visible(element) && (element.textContent ?? "").trim().length > 0)
          .map((element) => {
            const style = window.getComputedStyle(element);
            const size = Number.parseFloat(style.fontSize);
            const lineHeight = Number.parseFloat(style.lineHeight);
            return {
              selector,
              text: (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 72),
              size,
              lineHeight: Number.isFinite(lineHeight) ? lineHeight : null,
            };
          })
          .filter((item) =>
            item.size < minimum ||
            (requireReadingLineHeight && (item.lineHeight === null || item.lineHeight / item.size < 1.4)),
          );
      return {
        bodyCopy: inspect(
          "main p:not(.eyebrow):not(.hero-note):not(.art-caption), main li",
          14,
          true,
        ),
        controls: inspect(
          ".site-nav > a, .menu-toggle, .button, .text-link, .accordion-item summary, main button, main input, main select, main textarea",
          13,
        ),
        labels: inspect(
          ".demo-ribbon, .brand-name > span, .eyebrow, .art-topline, .art-vertical, .art-card > span, .art-card small, .art-coordinate, .art-caption, .visual-label, .visual-footer, .visual-edition, .visual-slab span, .composition-meta, .principle-stamp, .site-footer",
          11,
        ),
      };
    });

    expect(report.bodyCopy, `Body copy is too small or too tight at ${width}px: ${JSON.stringify(report.bodyCopy)}`).toEqual([]);
    expect(report.controls, `A control is too small at ${width}px: ${JSON.stringify(report.controls)}`).toEqual([]);
    expect(report.labels, `A label is too small at ${width}px: ${JSON.stringify(report.labels)}`).toEqual([]);
  }
});
