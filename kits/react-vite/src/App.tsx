import { lazy, Suspense } from "react";

const KitPlayground = lazy(() => import("./KitPlayground"));

/**
 * The default route is intentionally neutral.
 * ADES must author the project UI from its approved PRD and R2 direction,
 * not inherit a visual identity from this implementation kit.
 */
function App() {
  if (window.location.pathname === "/__kit-playground") {
    return (
      <Suspense fallback={<main className="neutral-shell"><p>Loading component playground…</p></main>}>
        <KitPlayground />
      </Suspense>
    );
  }

  return (
    <>
      <a className="neutral-skip-link" href="#main">Skip to content</a>
      <main id="main" className="neutral-shell" data-ades-neutral-shell>
        <p className="neutral-kicker">ADES / IMPLEMENTATION CANVAS</p>
        <h1>Project implementation starts here.</h1>
        <p>
          This route intentionally contains no visual theme, layout recipe, brand palette or hero pattern.
          Build the experience from the approved PRD, Research Pack and selected R2 direction.
          Replace this scaffold before delivery.
        </p>
      </main>
    </>
  );
}

export default App;
