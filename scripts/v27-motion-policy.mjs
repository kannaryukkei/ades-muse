/**
 * Browser-side enforcement for Visual Contract v2.7 motion.mode="none".
 * Unselected effects are not inferred from class names: computed CSS and
 * the Web Animations API are inspected from the rendered page.
 */
export async function auditV27NoneMode(page) {
  const result = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('*')];
    const animations = nodes.filter((el) => {
      const cs = getComputedStyle(el);
      return cs.animationName !== 'none'
        && cs.animationDuration.split(',').some((duration) => Number.parseFloat(duration) > 0);
    });
    const transitions = nodes.filter((el) => {
      const cs = getComputedStyle(el);
      return cs.transitionDuration.split(',').some((duration) => Number.parseFloat(duration) > 0);
    });
    const runningAnimations = document.getAnimations()
      .filter((animation) => animation.playState === 'running').length;
    return {
      cssAnimations: animations.length,
      cssTransitions: transitions.length,
      runningAnimations,
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
      animationExamples: animations.slice(0, 5).map((el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')),
      transitionExamples: transitions.slice(0, 5).map((el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')),
    };
  });
  const reasons = [];
  if (result.cssAnimations > 0) reasons.push('computed CSS animation declarations');
  if (result.cssTransitions > 0) reasons.push('computed CSS transition declarations');
  if (result.runningAnimations > 0) reasons.push('running Web Animations');
  if (result.scrollBehavior === 'smooth') reasons.push('smooth document scrolling');
  return { ...result, pass: reasons.length === 0, reasons };
}
