export const TYPOGRAPHY_REVIEW_BASELINES_PX = Object.freeze({
  bodyCopyMinimum: 14,
  bodyCopyTarget: 16,
  supporting: 14,
  controls: 13,
  secondaryLabels: 11,
  decorativeMinimum: 10,
});

const VALID_ROLES = new Set([
  "copy",
  "supporting",
  "control",
  "secondary",
  "decorative",
  "heading",
]);

const METADATA_SELECTOR = "small,time,figcaption,caption";

/**
 * Classifies text by semantic evidence, not project-specific CSS class names.
 * Interactive text takes precedence; ambiguous text defaults to body copy.
 * aria-hidden is not a visual-role signal.
 */
export function classifyTypographyRole(element = {}) {
  const tag = String(element.tagName ?? "").toLowerCase();
  const explicitRole = String(element.explicitRole ?? "").toLowerCase();

  if (element.interactive || /^(a|button|input|select|textarea|summary|label)$/.test(tag)) {
    return "control";
  }

  if (VALID_ROLES.has(explicitRole)) return explicitRole;

  if (element.heading || /^h[1-6]$/.test(tag)) return "heading";
  if (element.metadata || /^(small|time|figcaption|caption)$/.test(tag)) return "secondary";
  if (element.decorative) return "decorative";

  return "copy";
}

/**
 * Collects rendered text measurements from a Playwright-like page.
 * Text content and field values are never returned; only selector, length,
 * computed typography and semantic role are retained.
 */
export async function collectTypographySnapshot(page) {
  if (!page || typeof page.evaluate !== "function") {
    throw new TypeError("collectTypographySnapshot requires a page with evaluate().");
  }

  const rawSnapshot = await page.evaluate(() => {
    const visible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();

      return style.display !== "none" &&
        style.visibility !== "hidden" &&
        style.visibility !== "collapse" &&
        Number(style.opacity) > 0 &&
        rect.width > 0 &&
        rect.height > 0;
    };

    const selectorFor = (element) => {
      if (element.id) return "#" + element.id;
      const className = typeof element.className === "string"
        ? element.className
        : element.getAttribute("class") ?? "";
      const classes = className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".");
      return element.tagName.toLowerCase() + (classes ? "." + classes : "");
    };

    const textRuns = Array.from(document.querySelectorAll("body *"))
      .filter(visible)
      .flatMap((element) => {
        if (element.closest("svg,script,style,noscript")) return [];

        const directText = Array.from(element.childNodes)
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent ?? "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        const textField = element.matches("textarea,select,input:not([type]),input[type=text],input[type=search],input[type=email],input[type=tel],input[type=url],input[type=number],input[type=date],input[type=time],input[type=datetime-local],input[type=submit],input[type=reset],input[type=button]");
        if (!directText && !textField) return [];

        const style = getComputedStyle(element);
        const fontSizePx = Number.parseFloat(style.fontSize);
        if (!Number.isFinite(fontSizePx) || fontSizePx <= 0) return [];

        const explicitRoleElement = element.closest("[data-ades-text-role]");
        const explicitRole = explicitRoleElement
          ? explicitRoleElement.getAttribute("data-ades-text-role")
          : null;
        const interactive = Boolean(element.closest(
          "a[href],button,input:not([type=hidden]),select,textarea,summary,label,[role=button],[role=link],[role=menuitem]"
        ));
        const heading = Boolean(element.closest("h1,h2,h3,h4,h5,h6"));
        const metadata = Boolean(element.closest("small,time,figcaption,caption"));
        const decorative = Boolean(element.closest("[data-ades-decorative]"));
        const parsedLineHeight = Number.parseFloat(style.lineHeight);

        // Never read typed input values; use only visible placeholders or
        // the selected option label when a control has no direct text node.
        const fieldText = textField
          ? String(element.selectedOptions?.[0]?.textContent || element.placeholder || "")
          : "";
        const textLength = (directText || fieldText).length;

        return [{
          descriptor: {
            tagName: element.tagName,
            explicitRole,
            interactive,
            heading,
            metadata,
            decorative,
          },
          selector: selectorFor(element),
          fontSizePx,
          lineHeightPx: Number.isFinite(parsedLineHeight) ? parsedLineHeight : null,
          lineHeightRatio: Number.isFinite(parsedLineHeight) && fontSizePx > 0
            ? parsedLineHeight / fontSizePx
            : null,
          fontFamily: style.fontFamily,
          fontWeight: style.fontWeight,
          textLength,
        }];
      });

    const headingRuns = Array.from(
      document.querySelectorAll("body h1,body h2,body h3,body h4,body h5,body h6")
    )
      .filter(visible)
      .map((element) => {
        const style = getComputedStyle(element);
        const fontSizePx = Number.parseFloat(style.fontSize);
        const parsedLineHeight = Number.parseFloat(style.lineHeight);
        const text = (element.innerText ?? element.textContent ?? "")
          .replace(/\s+/g, " ")
          .trim();

        return {
          level: element.tagName.toLowerCase(),
          selector: selectorFor(element),
          fontSizePx,
          lineHeightPx: Number.isFinite(parsedLineHeight) ? parsedLineHeight : null,
          lineHeightRatio: Number.isFinite(parsedLineHeight) && fontSizePx > 0
            ? parsedLineHeight / fontSizePx
            : null,
          fontFamily: style.fontFamily,
          fontWeight: style.fontWeight,
          letterSpacing: style.letterSpacing,
          textLength: text.length,
        };
      })
      .filter((item) => Number.isFinite(item.fontSizePx) && item.fontSizePx > 0);

    const fontSet = document.fonts;
    const fontFaces = Array.from(fontSet ?? []);

    return {
      textRuns,
      headingRuns,
      fontLoading: {
        supported: Boolean(fontSet),
        status: fontSet?.status ?? null,
        faceCount: fontFaces.length,
        faces: fontFaces.map((face) => ({
          family: face.family,
          style: face.style,
          weight: face.weight,
          status: face.status,
        })),
        failedFaces: fontFaces
          .filter((face) => face.status === "error")
          .map((face) => ({
            family: face.family,
            style: face.style,
            weight: face.weight,
          })),
      },
    };
  });

  return {
    textRuns: (rawSnapshot.textRuns ?? []).map(({ descriptor = {}, ...run }) => ({
      ...run,
      role: classifyTypographyRole(descriptor),
    })),
    headingRuns: rawSnapshot.headingRuns ?? [],
    fontLoading: rawSnapshot.fontLoading ?? {},
  };
}

export function summarizeTypographySnapshot(textRuns, fontLoading = {}, headingRuns = []) {
  const measured = (Array.isArray(textRuns) ? textRuns : [])
    .filter((item) => Number.isFinite(item.fontSizePx) && item.fontSizePx > 0);

  const byRole = (role) => measured.filter((item) => item.role === role);
  const below = (items, threshold) => items.filter((item) => item.fontSizePx < threshold);
  const bodyCopyBelowMinimum = below(byRole("copy"), TYPOGRAPHY_REVIEW_BASELINES_PX.bodyCopyMinimum);
  const bodyCopyBelowTarget = below(byRole("copy"), TYPOGRAPHY_REVIEW_BASELINES_PX.bodyCopyTarget);
  const supporting = below(byRole("supporting"), TYPOGRAPHY_REVIEW_BASELINES_PX.supporting);
  const controls = below(byRole("control"), TYPOGRAPHY_REVIEW_BASELINES_PX.controls);
  const secondary = below(byRole("secondary"), TYPOGRAPHY_REVIEW_BASELINES_PX.secondaryLabels);
  const decorative = below(byRole("decorative"), TYPOGRAPHY_REVIEW_BASELINES_PX.decorativeMinimum);
  const decorativeAtOrBelowMinimum = measured.filter((item) => item.role === "decorative" && item.fontSizePx <= TYPOGRAPHY_REVIEW_BASELINES_PX.decorativeMinimum);

  const sample = (items, role, threshold) => items.slice(0, 40).map((item) => ({
    role,
    selector: item.selector ?? null,
    fontSizePx: Math.round(item.fontSizePx * 10) / 10,
    targetMinimumPx: threshold,
    lineHeightPx: Number.isFinite(item.lineHeightPx) ? Math.round(item.lineHeightPx * 10) / 10 : null,
    lineHeightRatio: Number.isFinite(item.lineHeightRatio) ? Number(item.lineHeightRatio.toFixed(2)) : null,
    fontFamily: item.fontFamily ?? null,
    fontWeight: item.fontWeight ?? null,
    textLength: Number.isFinite(item.textLength) ? item.textLength : null,
  }));

  const fontFaces = Array.isArray(fontLoading.faces) ? fontLoading.faces : [];
  const faceCount = Number.isFinite(fontLoading.faceCount)
    ? fontLoading.faceCount
    : Array.isArray(fontLoading.faces) ? fontFaces.length : null;
  const failedFaces = Array.isArray(fontLoading.failedFaces)
    ? fontLoading.failedFaces
    : fontFaces.filter((face) => face.status === "error");
  const statuses = ["unloaded", "loading", "loaded", "error"];
  const faceStatusCounts = Object.fromEntries(statuses.map((status) => [
    status,
    fontFaces.filter((face) => face.status === status).length,
  ]));

  let registrationStatus = "unknown";
  if (fontLoading.supported === false) registrationStatus = "font-face-set-unavailable";
  else if (faceCount === null) registrationStatus = "unknown";
  else if (faceCount === 0) registrationStatus = "no-registered-faces";
  else if (failedFaces.length) registrationStatus = "load-failed";
  else if (faceStatusCounts.loading) registrationStatus = "loading";
  else if (faceStatusCounts.unloaded) registrationStatus = "registered-faces-not-yet-loaded";
  else if (faceStatusCounts.loaded === faceCount) registrationStatus = "all-registered-faces-loaded";

  const computedFontFamilyStacks = [
    ...new Set(measured.map((item) => item.fontFamily?.trim()).filter(Boolean)),
  ].sort();

  const headings = (Array.isArray(headingRuns) ? headingRuns : [])
    .filter((item) =>
      /^h[1-6]$/i.test(String(item.level ?? "")) &&
      Number.isFinite(item.fontSizePx) &&
      item.fontSizePx > 0
    )
    .map((item) => ({
      level: String(item.level).toLowerCase(),
      selector: item.selector ?? null,
      fontSizePx: Math.round(item.fontSizePx * 10) / 10,
      lineHeightPx: Number.isFinite(item.lineHeightPx) ? Math.round(item.lineHeightPx * 10) / 10 : null,
      lineHeightRatio: Number.isFinite(item.lineHeightRatio) ? Number(item.lineHeightRatio.toFixed(2)) : null,
      fontFamily: item.fontFamily ?? null,
      fontWeight: item.fontWeight ?? null,
      letterSpacing: item.letterSpacing ?? null,
      textLength: Number.isFinite(item.textLength) ? item.textLength : null,
    }));

  const byLevel = Object.fromEntries(Array.from({ length: 6 }, (_, index) => {
    const level = "h" + (index + 1);
    const items = headings.filter((item) => item.level === level);
    return [level, { count: items.length, samples: items.slice(0, 40) }];
  }));

  const potentialSkippedLevelTransitions = headings.flatMap((item, index) => {
    if (index === 0) return [];
    const previous = headings[index - 1];
    return Number(item.level.slice(1)) > Number(previous.level.slice(1)) + 1
      ? [{ from: previous.level, to: item.level, selector: item.selector }]
      : [];
  });

  return {
    inspectedTextRuns: measured.length,
    minimumFontSizePx: measured.length
      ? Math.round(Math.min(...measured.map((item) => item.fontSizePx)) * 10) / 10
      : null,
    reviewBaselinesPx: {
      bodyCopy: TYPOGRAPHY_REVIEW_BASELINES_PX.bodyCopyMinimum,
      bodyCopyTarget: TYPOGRAPHY_REVIEW_BASELINES_PX.bodyCopyTarget,
      supporting: TYPOGRAPHY_REVIEW_BASELINES_PX.supporting,
      controls: TYPOGRAPHY_REVIEW_BASELINES_PX.controls,
      secondaryLabels: TYPOGRAPHY_REVIEW_BASELINES_PX.secondaryLabels,
      decorativeMinimum: TYPOGRAPHY_REVIEW_BASELINES_PX.decorativeMinimum,
    },
    roleCounts: {
      bodyCopy: byRole("copy").length,
      supporting: byRole("supporting").length,
      controls: byRole("control").length,
      secondary: byRole("secondary").length,
      decorative: byRole("decorative").length,
      headings: headings.length || byRole("heading").length,
    },
    belowBodyCopyGuideline: {
      count: bodyCopyBelowMinimum.length,
      samples: sample(bodyCopyBelowMinimum, "copy", TYPOGRAPHY_REVIEW_BASELINES_PX.bodyCopyMinimum),
    },
    belowBodyCopyTarget: {
      count: bodyCopyBelowTarget.length,
      samples: sample(bodyCopyBelowTarget, "copy", TYPOGRAPHY_REVIEW_BASELINES_PX.bodyCopyTarget),
      note: "Target-only diagnostic; text between 14px and 16px is not automatically a failure.",
    },
    belowSupportingGuideline: {
      count: supporting.length,
      samples: sample(supporting, "supporting", TYPOGRAPHY_REVIEW_BASELINES_PX.supporting),
    },
    belowControlGuideline: {
      count: controls.length,
      samples: sample(controls, "control", TYPOGRAPHY_REVIEW_BASELINES_PX.controls),
    },
    belowSecondaryLabelGuideline: {
      count: secondary.length,
      samples: sample(secondary, "secondary", TYPOGRAPHY_REVIEW_BASELINES_PX.secondaryLabels),
    },
    belowDecorativeMinimum: {
      count: decorative.length,
      samples: sample(decorative, "decorative", TYPOGRAPHY_REVIEW_BASELINES_PX.decorativeMinimum),
    },
    decorativeAtOrBelowMinimum: {
      count: decorativeAtOrBelowMinimum.length,
      samples: sample(decorativeAtOrBelowMinimum, "decorative", TYPOGRAPHY_REVIEW_BASELINES_PX.decorativeMinimum),
      note: "Decorative text at 10px or below needs a documented project-specific reason in the active Brief.",
    },
    headingDiagnostics: {
      count: headings.length,
      sequence: headings.map((item) => item.level),
      byLevel,
      potentialSkippedLevelTransitions,
      note: "Heading structure is a review signal, not an automatic accessibility failure.",
    },
    computedFontFamilyStacks,
    fontLoading: {
      supported: typeof fontLoading.supported === "boolean" ? fontLoading.supported : null,
      status: typeof fontLoading.status === "string" ? fontLoading.status : null,
      registrationStatus,
      faceCount,
      faceStatusCounts,
      faces: fontFaces.map((face) => ({
        family: face.family ?? null,
        style: face.style ?? null,
        weight: face.weight ?? null,
        status: face.status ?? null,
      })),
      failedFaces: failedFaces.map((face) => ({
        family: face.family ?? null,
        style: face.style ?? null,
        weight: face.weight ?? null,
      })),
      note: "FontFaceSet entries represent registered font faces, not system fonts. Computed font-family stacks are CSS declarations and do not prove which fallback face rendered.",
    },
    note: "Review findings only, not a visual-quality score or an automatic accessibility pass/fail. Unknown text defaults to body copy; inspect role and context before disposition.",
  };
}

