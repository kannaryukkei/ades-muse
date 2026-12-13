import { chromium } from "playwright";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const root = process.cwd();
const experiment = resolve(root, "experiments/sekar-pagi-full-gpt");
const screenshotDir = join(experiment, "screenshots");
const qaDir = join(experiment, "qa");
await mkdir(screenshotDir, { recursive: true });
await mkdir(qaDir, { recursive: true });

const variants = ["variant-a", "variant-b", "variant-c"];
const products = [
  ["Buket Mawar Merah 12 Tangkai", "Rp185.000"],
  ["Buket Wisuda Pastel", "Rp165.000"],
  ["Buket Bunga Matahari", "Rp150.000"],
  ["Buket Lily Putih", "Rp225.000"],
  ["Buket Campur Musiman", "Rp135.000"],
  ["Buket Duka Cita Putih", "Rp200.000"],
  ["Rangkaian Meja Anggrek", "Rp275.000"],
  ["Standing Flower Pembukaan", "Rp450.000"]
];
const result = {
  generatedAt: new Date().toISOString(),
  viewports: [{ width: 390, height: 844 }, { width: 1440, height: 1000 }],
  variants: []
};
const browser = await chromium.launch({ headless: true });

for (const variant of variants) {
  const file = join(experiment, variant, "index.html");
  const variantResult = { variant, viewports: [] };

  for (const viewport of result.viewports) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    const pageErrors = [];
    const failedRequests = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("requestfailed", request => failedRequests.push({
      url: request.url(),
      error: request.failure()?.errorText ?? "failed"
    }));

    await page.goto(pathToFileURL(file).href, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.evaluate(async () => {
      for (const img of document.images) img.loading = "eager";
      await Promise.race([
        Promise.all([...document.images].map(img => img.decode().catch(() => null))),
        new Promise(resolve => setTimeout(resolve, 15000))
      ]);
      await Promise.race([
        document.fonts.ready,
        new Promise(resolve => setTimeout(resolve, 6000))
      ]);
    });
    await page.addScriptTag({ path: axePath });

    const interactionChecks = await page.evaluate(async () => {
      const checks = {};
      const filterButton = document.querySelector('[data-filter="Ungkapan"]');
      if (filterButton) {
        filterButton.click();
        const visible = [...document.querySelectorAll(".flower-card")].filter(card => !card.hidden);
        checks.catalogueFilter = visible.length > 0 && visible.every(card => card.dataset.group === "Ungkapan");
        document.querySelector('[data-filter="all"]')?.click();
      }

      const momentButton = document.querySelector('[data-moment="wisuda"]');
      if (momentButton) {
        momentButton.click();
        const visible = [...document.querySelectorAll(".dispatch-product")].filter(card => !card.hidden);
        checks.momentFilter = visible.length > 0 && visible.every(card => card.dataset.moments.split(" ").includes("wisuda"));
        document.querySelector('[data-moment="all"]')?.click();
      }

      const photoButton = document.querySelector(".photo-trigger");
      const dialog = document.querySelector("#photo-dialog");
      if (photoButton && dialog) {
        photoButton.click();
        const image = dialog.querySelector("img.dialog-image");
        checks.photoDialogOpens = dialog.open && !!image && !!image.src && !!image.alt;
        document.querySelector("#dialog-close")?.click();
        checks.photoDialogCloses = !dialog.open;
      }

      const shippingFaq = document.querySelector("#faq-shipping");
      if (shippingFaq) {
        location.hash = "#faq-shipping";
        await new Promise(resolve => setTimeout(resolve, 60));
        checks.faqDeepLinkOpens = shippingFaq.open;
        history.replaceState(null, "", location.pathname + location.search);
        shippingFaq.open = false;
      }
      const previousScrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      checks.screenshotStartsAtTop = window.scrollY === 0;
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
      return checks;
    });

    const measured = await page.evaluate(async (expectedProducts) => {
      const text = document.body.innerText.replace(/\s+/g, " ").trim();
      const allText = document.body.textContent.replace(/\s+/g, " ").trim();
      const words = text.split(/\s+/).filter(Boolean);
      const headings = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map(el => Number(el.tagName.slice(1)));
      let skippedHeadingLevel = false;
      for (let i = 1; i < headings.length; i++) {
        if (headings[i] > headings[i - 1] + 1) skippedHeadingLevel = true;
      }

      const images = [...document.images].map(img => ({
        src: img.currentSrc || img.src,
        alt: img.getAttribute("alt"),
        width: img.getAttribute("width"),
        height: img.getAttribute("height"),
        loaded: img.complete && img.naturalWidth > 0,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight
      }));
      const paragraphs = [...document.querySelectorAll("p")]
        .filter(el => el.getClientRects().length && !el.classList.contains("credits") && !el.classList.contains("foot-note"));
      const paragraphFonts = paragraphs.map(el => Number.parseFloat(getComputedStyle(el).fontSize));
      const tapControls = [...document.querySelectorAll("a,button,summary")]
        .filter(el => el.getClientRects().length)
        .map(el => {
          const rect = el.getBoundingClientRect();
          return {
            label: (el.innerText || el.getAttribute("aria-label") || "").trim().slice(0, 72),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            tag: el.tagName.toLowerCase()
          };
        });
      const axe = await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }
      });

      const priceChecks = expectedProducts.map(([name, price]) => ({
        name,
        nameVisible: text.includes(name),
        price,
        priceVisible: text.includes(price)
      }));
      const h1 = document.querySelector("h1");
      return {
        title: document.title,
        words: words.length,
        h1Count: document.querySelectorAll("h1").length,
        h1Text: h1?.innerText ?? null,
        headingLevels: headings,
        skippedHeadingLevel,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        bodyFont: getComputedStyle(document.body).fontSize,
        minParagraphFont: paragraphFonts.length ? Math.min(...paragraphFonts) : null,
        paragraphCount: paragraphs.length,
        images,
        missingImageAlt: images.filter(img => !img.alt || !img.alt.trim()).length,
        missingImageDimensions: images.filter(img => !img.width || !img.height).length,
        imageLoadFailures: images.filter(img => !img.loaded).length,
        tapTargetsBelow44: tapControls.filter(control => control.height < 44),
        prices: priceChecks,
        productsComplete: priceChecks.every(item => item.nameVisible && item.priceVisible),
        fictionalLabel: text.includes("Contoh — ilustrasi, bukan klien nyata"),
        whatsappLinks: [...document.querySelectorAll('a[href*="wa.me/6281234567890"]')].length,
        skipLink: !!document.querySelector('a.skip[href="#main"],a.skip-link[href="#main"]'),
        hoursPresent: text.includes("08.00–20.00") && text.includes("09.00–17.00"),
        addressPresent: text.includes("Jl. Raya Darmo Permai No. 18, Surabaya"),
        instagramPresent: text.includes("@sekarpagi.sby"),
        shippingPresent: allText.includes("Rp15.000") && allText.includes("5 km"),
        sameDayPresent: allText.includes("15.00") && allText.includes("hari yang sama"),
        axeViolations: axe.violations.map(violation => ({
          id: violation.id,
          impact: violation.impact,
          description: violation.description,
          nodes: violation.nodes.map(node => ({ target: node.target, html: node.html, failureSummary: node.failureSummary }))
        }))
      };
    }, products);

    const screenshot = join(screenshotDir, variant + "-" + viewport.width + ".png");
    await page.screenshot({ path: screenshot, fullPage: true, animations: "disabled" });

    const checks = {
      catalogueFilter: interactionChecks.catalogueFilter !== false,
      momentFilter: interactionChecks.momentFilter !== false,
      photoDialogOpens: interactionChecks.photoDialogOpens !== false,
      photoDialogCloses: interactionChecks.photoDialogCloses !== false,
      faqDeepLinkOpens: interactionChecks.faqDeepLinkOpens !== false,
      screenshotStartsAtTop: interactionChecks.screenshotStartsAtTop === true,
      visibleCopyAtMost450Words: measured.words <= 450,
      oneH1: measured.h1Count === 1,
      headingOrder: !measured.skippedHeadingLevel,
      noHorizontalOverflow: !measured.overflow,
      interactiveTargetsAtLeast44px: measured.tapTargetsBelow44.length === 0,
      bodyTextAtLeast16px: Number.parseFloat(measured.bodyFont) >= 16
        && (measured.minParagraphFont === null || measured.minParagraphFont >= 16),
      allImagesHaveAlt: measured.missingImageAlt === 0,
      allImagesHaveDimensions: measured.missingImageDimensions === 0,
      imagesLoaded: measured.imageLoadFailures === 0,
      allEightProductNamesAndPrices: measured.productsComplete,
      visibleFictionLabel: measured.fictionalLabel,
      WhatsAppProductAndGeneralLinks: measured.whatsappLinks >= 9,
      skipLink: measured.skipLink,
      hoursAddressInstagram: measured.hoursPresent && measured.addressPresent && measured.instagramPresent,
      deliveryTermsVisible: measured.shippingPresent && measured.sameDayPresent,
      axeNoViolations: measured.axeViolations.length === 0,
      noPageErrors: pageErrors.length === 0
    };

    variantResult.viewports.push({
      width: viewport.width,
      height: viewport.height,
      screenshot: screenshot.replace(root + "/", ""),
      measured,
      interactions: interactionChecks,
      checks,
      pageErrors,
      failedRequests
    });
    await page.close();
  }
  result.variants.push(variantResult);
}
await browser.close();

await writeFile(join(qaDir, "render-check.json"), JSON.stringify(result, null, 2));
const lines = [
  "# Render and accessibility QA",
  "",
  "Generated: " + result.generatedAt,
  "",
  "Automated screenshots and checks; human visual review is separate.",
  ""
];
for (const variant of result.variants) {
  lines.push("## " + variant.variant);
  for (const viewport of variant.viewports) {
    lines.push("### " + viewport.width + "px");
    for (const [name, pass] of Object.entries(viewport.checks)) {
      lines.push("- " + (pass ? "PASS" : "FAIL") + " — " + name);
    }
    lines.push("- Interaction results: " + JSON.stringify(viewport.interactions));
    lines.push("- Screenshot: " + viewport.screenshot);
    lines.push("- Visible words: " + viewport.measured.words);
    lines.push("- Images loaded: " + (viewport.measured.images.length - viewport.measured.imageLoadFailures) + "/" + viewport.measured.images.length);
    lines.push("- axe violations: " + viewport.measured.axeViolations.length);
    if (viewport.measured.tapTargetsBelow44.length) {
      lines.push("- Tap targets below 44px: " + JSON.stringify(viewport.measured.tapTargetsBelow44));
    }
    if (viewport.pageErrors.length) lines.push("- Page errors: " + viewport.pageErrors.join("; "));
    if (viewport.failedRequests.length) lines.push("- Failed requests: " + JSON.stringify(viewport.failedRequests));
    lines.push("");
  }
}
await writeFile(join(qaDir, "RENDER-CHECK.md"), lines.join("\n"));

const failures = result.variants.flatMap(variant =>
  variant.viewports.flatMap(viewport =>
    Object.entries(viewport.checks)
      .filter(([, pass]) => !pass)
      .map(([name]) => variant.variant + " " + viewport.width + "px: " + name)
  )
);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log("All three variants passed render/accessibility checks at 390px and 1440px.");
}
