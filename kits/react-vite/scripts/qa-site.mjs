import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { collectTypographySnapshot, summarizeTypographySnapshot } from "./typography-audit.mjs";

export { summarizeTypographySnapshot };

export function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) throw new Error(`Unexpected argument: ${token}`);
    const key = token.slice(2);
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for --${key}`);
    values[key] = value;
    index += 1;
  }
  if (!values.url) throw new Error("Usage: npm run qa:site -- --url <site-url> [--routes /,/about/] [--viewports 1440x900,390x844] [--output report.json]");
  const routes = (values.routes ?? "/").split(",").map((route) => route.trim()).filter(Boolean);
  if (!routes.length) throw new Error("At least one route is required.");
  const viewports = (values.viewports ?? "1440x900,768x1024,390x844,320x740").split(",").map((value) => {
    const match = /^(\d+)x(\d+)$/.exec(value.trim());
    if (!match || Number(match[1]) < 1 || Number(match[2]) < 1) {
      throw new Error(`Invalid viewport "${value}". Use positive WIDTHxHEIGHT dimensions.`);
    }
    return { width: Number(match[1]), height: Number(match[2]) };
  });
  return {
    url: values.url,
    routes,
    viewports,
    output: resolve(values.output ?? "test-results/site-qa/report.json"),
  };
}

export function normalizeRoute(route) {
  if (!route.startsWith("/")) return `/${route}`;
  return route;
}

export function slugify(value) {
  return value.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "route";
}


export function summarizePerformanceSnapshot(snapshot) {
  const elapsed = (end, start) => Number.isFinite(end) && Number.isFinite(start) && end >= start
    ? Math.round(end - start)
    : null;
  const navigation = snapshot.navigation ?? {};
  const resources = Array.isArray(snapshot.resources) ? snapshot.resources : [];
  const paints = Array.isArray(snapshot.paints) ? snapshot.paints : [];
  const observers = snapshot.observers ?? {};
  const paintTime = name => {
    const entry = paints.find(item => item.name === name);
    return Number.isFinite(entry?.startTime) ? Math.round(entry.startTime) : null;
  };
  const bytes = resources
    .map(item => item.transferSize)
    .filter(value => Number.isFinite(value) && value >= 0);
  const imageResources = resources.filter(item => item.initiatorType === "img" || /\.(?:avif|webp|png|jpe?g|gif|svg)(?:[?#]|$)/i.test(item.name ?? ""));
  const imageBytes = imageResources
    .map(item => item.transferSize)
    .filter(value => Number.isFinite(value) && value >= 0);

  return {
    dnsLookupMs: elapsed(navigation.domainLookupEnd, navigation.domainLookupStart),
    connectionMs: elapsed(navigation.connectEnd, navigation.connectStart),
    responseMs: elapsed(navigation.responseEnd, navigation.responseStart),
    domContentLoadedMs: Number.isFinite(navigation.domContentLoadedEventEnd)
      ? Math.round(navigation.domContentLoadedEventEnd)
      : null,
    loadEventMs: Number.isFinite(navigation.loadEventEnd) && navigation.loadEventEnd > 0
      ? Math.round(navigation.loadEventEnd)
      : null,
    firstPaintMs: paintTime("first-paint"),
    firstContentfulPaintMs: paintTime("first-contentful-paint"),
    largestContentfulPaintMs: Number.isFinite(observers.lcp) && observers.lcp > 0
      ? Math.round(observers.lcp)
      : null,
    cumulativeLayoutShift: Number.isFinite(observers.cls)
      ? Number(observers.cls.toFixed(4))
      : null,
    longTaskMs: Number.isFinite(observers.longTaskMs)
      ? Math.round(observers.longTaskMs)
      : null,
    resourceCount: resources.length,
    transferredBytes: bytes.length ? bytes.reduce((sum, value) => sum + value, 0) : null,
    imageResourceCount: imageResources.length,
    imageTransferredBytes: imageBytes.length ? imageBytes.reduce((sum, value) => sum + value, 0) : null,
  };
}


export const DEFAULT_PERFORMANCE_BUDGETS = Object.freeze({
  largestContentfulPaintMs: 4000,
  cumulativeLayoutShift: 0.1,
  longTaskMs: 500,
  transferredBytes: 3_000_000,
});

export function evaluatePerformanceBudgets(snapshot, budgets = DEFAULT_PERFORMANCE_BUDGETS) {
  const metrics = {
    largestContentfulPaintMs: snapshot?.largestContentfulPaintMs,
    cumulativeLayoutShift: snapshot?.cumulativeLayoutShift,
    longTaskMs: snapshot?.longTaskMs,
    transferredBytes: snapshot?.transferredBytes,
  };
  const unavailable = Object.entries(metrics)
    .filter(([, value]) => !Number.isFinite(value))
    .map(([metric]) => metric);
  const violations = Object.entries(budgets)
    .filter(([metric, limit]) => Number.isFinite(metrics[metric]) && metrics[metric] > limit)
    .map(([metric, limit]) => ({ metric, observed: metrics[metric], limit }));
  return {
    status: violations.length ? "BUDGET_EXCEEDED" : unavailable.length ? "NOT_VERIFIED" : "WITHIN_BUDGET",
    metrics,
    budgets: { ...budgets },
    unavailable,
    violations,
  };
}

async function inspectPerformance(page) {
  const snapshot = await page.evaluate(() => {
    const navigation = performance.getEntriesByType("navigation")[0];
    return {
      navigation: navigation ? {
        domainLookupStart: navigation.domainLookupStart,
        domainLookupEnd: navigation.domainLookupEnd,
        connectStart: navigation.connectStart,
        connectEnd: navigation.connectEnd,
        responseStart: navigation.responseStart,
        responseEnd: navigation.responseEnd,
        domContentLoadedEventEnd: navigation.domContentLoadedEventEnd,
        loadEventEnd: navigation.loadEventEnd,
      } : null,
      paints: performance.getEntriesByType("paint").map(item => ({
        name: item.name,
        startTime: item.startTime,
      })),
      observers: window.__adesPerformance ?? {},
      resources: performance.getEntriesByType("resource").map(item => ({
        name: item.name,
        initiatorType: item.initiatorType,
        transferSize: item.transferSize,
      })),
    };
  });
  return summarizePerformanceSnapshot(snapshot);
}

async function inspectPage(page, route, viewport) {
  await page.setViewportSize(viewport);
  // Viewport changes can trigger CSS transitions (including visibility changes
  // in responsive navigation). Wait for the browser to finish those transitions
  // before collecting layout and axe results, otherwise axe may sample transient
  // colors that are not the rendered end state.
  await page.evaluate(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const finiteAnimations = document.getAnimations({ subtree: true }).filter((animation) => {
      const endTime = animation.effect?.getComputedTiming().endTime;
      return animation.playState === "running" && Number.isFinite(endTime);
    });
    await Promise.all(finiteAnimations.map((animation) => animation.finished.catch(() => undefined)));
  });
  await page.evaluate(async () => {
    const images = Array.from(document.images);
    images.forEach((image) => { image.loading = "eager"; });
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    await Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
  });

  const layout = await page.evaluate(() => {
    const visible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0;
    };
    const headings = Array.from(document.querySelectorAll("h1")).filter(visible);
    const images = Array.from(document.images).map((image) => ({
      src: image.currentSrc || image.src,
      alt: image.getAttribute("alt"),
      complete: image.complete,
      naturalWidth: image.naturalWidth,
      naturalHeight: image.naturalHeight,
      loading: image.loading,
    }));
    const unnamedControls = Array.from(document.querySelectorAll("a[href],button,input,select,textarea,[role=button]"))
      .filter(visible)
      .filter((element) => {
        const labelledBy = element.getAttribute("aria-labelledby");
        const labelledByText = labelledBy
          ? labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ")
          : "";
        const associatedLabels = element.labels
          ? Array.from(element.labels).map((label) => label.textContent ?? "").join(" ")
          : "";
        const label = element.getAttribute("aria-label") || labelledByText || associatedLabels ||
          element.getAttribute("title") || element.innerText || element.value || "";
        return !String(label).trim();
      })
      .map((element) => ({ tag: element.tagName.toLowerCase(), type: element.getAttribute("type"), id: element.id || null }));
    return {
      viewportWidth: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      documentHeight: document.documentElement.scrollHeight,
      overflowElements: Array.from(document.querySelectorAll("body *"))
        .filter(visible)
        .map((element) => {
          const rect = element.getBoundingClientRect();
          const classes = typeof element.className === "string"
            ? element.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join(".")
            : "";
          return {
            selector: element.id ? `#${element.id}` : `${element.tagName.toLowerCase()}${classes ? `.${classes}` : ""}`,
            left: Math.round(rect.left * 10) / 10,
            right: Math.round(rect.right * 10) / 10,
            width: Math.round(rect.width * 10) / 10,
            scrollWidth: element.scrollWidth,
            position: getComputedStyle(element).position,
            overflowX: getComputedStyle(element).overflowX,
          };
        })
        .filter((element) => element.left < -1 || element.right > innerWidth + 1)
        .sort((a, b) => Math.max(Math.abs(a.left), a.right - innerWidth) - Math.max(Math.abs(b.left), b.right - innerWidth))
        .reverse()
        .slice(0, 20),
      h1Count: headings.length,
      hasMain: Boolean(document.querySelector("main,[role=main]")),
      images,
      unnamedControls,
      formCount: document.forms.length,
      linkCount: document.querySelectorAll("a[href]").length,
    };
  });

  const typography = await collectTypographySnapshot(page);
  layout.typography = summarizeTypographySnapshot(typography.textRuns, typography.fontLoading, typography.headingRuns);

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const violations = accessibility.violations.map((item) => ({
    id: item.id,
    impact: item.impact,
    description: item.description,
    nodes: item.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
  }));

  const brokenImages = layout.images.filter((image) =>
    image.alt === null || !image.complete || image.naturalWidth <= 0 || image.naturalHeight <= 0,
  );

  return {
    route,
    viewport,
    layout,
    brokenImages,
    accessibilityViolations: violations,
    screenshot: null,
  };
}

async function inspectInternalLinks(page, baseUrl) {
  const links = await page.locator("a[href]").evaluateAll((anchors) =>
    anchors.map((anchor) => ({ href: anchor.href, text: (anchor.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100) })),
  );
  const base = new URL(baseUrl);
  const checked = [];
  for (const link of links) {
    let target;
    try { target = new URL(link.href, base); } catch { continue; }
    if (target.origin !== base.origin || ["mailto:", "tel:", "javascript:"].includes(target.protocol)) continue;
    if (target.hash && target.pathname === new URL(page.url()).pathname) {
      const id = decodeURIComponent(target.hash.slice(1));
      const exists = await page.evaluate((fragmentId) => Boolean(document.getElementById(fragmentId)), id);
      checked.push({ ...link, status: exists ? 200 : 404, kind: "fragment" });
      continue;
    }
    try {
      const response = await page.request.get(target.href, { timeout: 10000, maxRedirects: 5 });
      checked.push({ ...link, status: response.status(), kind: "internal-route" });
    } catch (error) {
      checked.push({ ...link, status: null, error: error.message, kind: "internal-route" });
    }
  }
  return checked;
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
    return;
  }

  const baseUrl = new URL(options.url);
  if (!["http:", "https:"].includes(baseUrl.protocol)) throw new Error("--url must use http or https");
  const browser = await chromium.launch({ headless: true });
  const report = {
    generatedAt: new Date().toISOString(),
    baseUrl: baseUrl.href,
    routes: [],
    summary: { checks: 0, failures: 0, formsNotSubmitted: 0 },
  };
  const outputDirectory = resolve(options.output, "..");
  const screenshotDirectory = resolve(outputDirectory, "screenshots");
  await mkdir(screenshotDirectory, { recursive: true });

  try {
    for (const rawRoute of options.routes) {
      const route = normalizeRoute(rawRoute);
      const target = new URL(route, baseUrl);
      if (target.origin !== baseUrl.origin) {
        throw new Error(`Route "${rawRoute}" must stay on the supplied site origin.`);
      }
      // Capture the complete rendered page, including scroll-reveal content.
      // With normal motion preference, IntersectionObserver leaves off-screen
      // [data-reveal] nodes transparent until a user scrolls them into view;
      // a fullPage screenshot alone does not trigger those intersections.
      // The site audit uses reduced motion so pages can expose their complete
      // static state consistently, and motion behaviour can be tested separately.
      const context = await browser.newContext({
        viewport: options.viewports[0],
        reducedMotion: "reduce",
      });
      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];
      await page.addInitScript(() => {
        window.__adesPerformance = { lcp: 0, cls: 0, longTaskMs: 0 };
        try {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length) window.__adesPerformance.lcp = entries[entries.length - 1].startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.__adesPerformance.cls += entry.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
        } catch {}
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) window.__adesPerformance.longTaskMs += entry.duration;
          }).observe({ type: "longtask", buffered: true });
        } catch {}
      });
      page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
      page.on("pageerror", (error) => pageErrors.push(error.message));
      page.on("requestfailed", (request) => failedRequests.push({ url: request.url(), error: request.failure()?.errorText ?? "failed" }));

      let navigationStatus = null;
      let navigationError = null;
      try {
        const response = await page.goto(target.href, { waitUntil: "domcontentloaded", timeout: 30000 });
        navigationStatus = response?.status() ?? null;
      } catch (error) {
        navigationError = error.message;
      }

      const routeResult = {
        route,
        url: target.href,
        navigationStatus,
        navigationError,
        viewports: [],
        internalLinks: [],
        consoleErrors,
        pageErrors,
        failedRequests,
        formsNotSubmitted: 0,
        performance: null,
        performanceBudget: null,
      };

      if (!navigationError && navigationStatus !== null && navigationStatus < 400) {
        routeResult.internalLinks = await inspectInternalLinks(page, baseUrl.href);
        routeResult.formsNotSubmitted = await page.locator("form").count();
        for (const viewport of options.viewports) {
          const result = await inspectPage(page, route, viewport);
          if (routeResult.performance === null) {
            routeResult.performance = await inspectPerformance(page);
            routeResult.performanceBudget = evaluatePerformanceBudgets(routeResult.performance);
          }
          const screenshotName = `${slugify(route)}-${viewport.width}x${viewport.height}.png`;
          result.screenshot = resolve(screenshotDirectory, screenshotName);
          await page.screenshot({ path: result.screenshot, fullPage: true, animations: "disabled" });
          routeResult.viewports.push(result);
        }
      }
      report.routes.push(routeResult);
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const failures = [];
  for (const route of report.routes) {
    if (route.navigationError || route.navigationStatus === null || route.navigationStatus >= 400) failures.push(`${route.route}: navigation failed`);
    if (route.consoleErrors.length) failures.push(`${route.route}: browser console errors (${route.consoleErrors.length})`);
    if (route.pageErrors.length) failures.push(`${route.route}: uncaught page errors (${route.pageErrors.length})`);
    if (route.failedRequests.length) failures.push(`${route.route}: failed network requests (${route.failedRequests.length})`);
    if (route.performanceBudget?.violations.length) {
      failures.push(`${route.route}: performance budget exceeded (${route.performanceBudget.violations.map(item => item.metric).join(", ")})`);
    }
    if (route.internalLinks.some((link) => link.status === null || link.status >= 400)) failures.push(`${route.route}: broken internal links`);
    for (const view of route.viewports) {
      if (view.layout.documentWidth > view.layout.viewportWidth) failures.push(`${route.route} at ${view.viewport.width}px: horizontal overflow`);
      if (view.layout.unnamedControls?.length) failures.push(`${route.route} at ${view.viewport.width}px: unnamed visible controls (${view.layout.unnamedControls.length})`);
      if (view.brokenImages.length) failures.push(`${route.route} at ${view.viewport.width}px: image missing alt or failed to load`);
      if (view.accessibilityViolations.some((violation) => ["critical", "serious"].includes(violation.impact))) failures.push(`${route.route} at ${view.viewport.width}px: serious/critical accessibility violations`);
      if (!view.layout.hasMain) failures.push(`${route.route} at ${view.viewport.width}px: missing main landmark`);
    }
    if (route.formsNotSubmitted) report.summary.formsNotSubmitted += route.formsNotSubmitted;
  }

  report.summary.checks = report.routes.reduce((total, route) =>
    total + 1 + route.viewports.length * 4 + route.internalLinks.length, 0);
  report.summary.failures = failures.length;
  report.summary.disposition = failures.length ? "CORRECTION_REQUIRED" : "READY_FOR_OPERATOR_REVIEW";
  report.summary.note = "This is a technical browser baseline, not a creative-quality score or release approval. Form submissions are intentionally not triggered; inspect them separately in an authorized test environment.";
  await writeFile(options.output, JSON.stringify(report, null, 2), "utf8");
  console.log(JSON.stringify({ output: options.output, summary: report.summary, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
