/** Opt-in component test surface only; this is not an ADES website starter or design template. */
import "./playground.css";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Asterisk, AudioLines, Blocks, MoveUpRight,
} from "lucide-react";
import { Accordion, MediaFrame, Reveal, SiteHeader } from "./components";

const disciplines = ["Digital direction", "Identity systems", "Web experiences", "Motion & interaction"];
const questions = [
  {
    question: "Is this a finished website template?",
    answer: "No. This is a working component and tooling showcase. Replace the demonstration copy, visual language and sample sections with the approved project direction.",
  },
  {
    question: "Can I bring components from another GitHub repository?",
    answer: "Yes, when the source is inspected, its license permits the intended use, and its framework and dependencies are compatible. Integrate only the reviewed components you need.",
  },
  {
    question: "Should every ADES project use React and Vite?",
    answer: "No. Use the simplest project stack that meets the approved requirements. React and Vite are useful when the work benefits from reusable interactive components or a compatible UI ecosystem.",
  },
];

function KitPlayground() {
  return (
    <>
      <a className="skip-link" href="#top">Skip to content</a>
      <div className="demo-ribbon">
        <span>ADES IMPLEMENTATION KIT</span>
        <span>DEMO CONTENT · REPLACE BEFORE CLIENT DELIVERY</span>
      </div>
      <SiteHeader />
      <main id="top">
        <section className="hero section-shell">
          <div className="hero-copy">
            <Reveal>
              <p className="eyebrow"><span className="eyebrow-dot" /> A small studio for ambitious ideas</p>
              <h1>Digital work<em>with a point of view.</em></h1>
              <p className="hero-description">Strategy, design and technology working as one clear experience. No borrowed identity. No filler. Just a sharper way forward.</p>
              <div className="hero-actions">
                <a className="button button-dark" href="#work">Explore the system <ArrowDownRight size={17} aria-hidden="true" /></a>
                <span className="hero-note">A living UI playground<br />for ADES projects</span>
              </div>
            </Reveal>
          </div>
          <Reveal className="hero-art-wrap" delay={0.12}>
            <div className="hero-art" role="img" aria-label="Abstract geometric composition study with overlapping orbits and a typographic card">
              <div className="art-topline"><span>FIELD STUDY / 001</span><span>2026—∞</span></div>
              <div className="art-orbit art-orbit-one" />
              <div className="art-orbit art-orbit-two" />
              <div className="art-sun" />
              <div className="art-vertical">FORM FOLLOWS FEELING</div>
              <div className="art-card">
                <span>DESIGN SYSTEM / 01</span>
                <strong>Make it<br /><i>matter.</i></strong>
                <small>Intent over intensity.</small>
              </div>
              <span className="art-coordinate">06° 12' S / 106° 49' E</span>
            </div>
            <p className="art-caption">A synthetic composition, not a client asset.</p>
          </Reveal>
        </section>

        <section className="signal-strip" aria-label="Kit capabilities">
          <div className="signal-track">
            <span>Clear thinking</span><Asterisk size={14} aria-hidden="true" />
            <span>Distinct systems</span><Asterisk size={14} aria-hidden="true" />
            <span>Useful motion</span><Asterisk size={14} aria-hidden="true" />
            <span>Responsive by design</span><Asterisk size={14} aria-hidden="true" />
            <span>Clear thinking</span><Asterisk size={14} aria-hidden="true" />
            <span>Distinct systems</span><Asterisk size={14} aria-hidden="true" />
          </div>
        </section>

        <section className="approach section-shell" id="approach">
          <Reveal className="section-intro">
            <p className="eyebrow">01 / The approach</p>
            <h2>Make every element <em>earn its place.</em></h2>
            <p>A useful interface is more than a collection of components. It gives people the right context, a visible next step and room to understand what matters.</p>
          </Reveal>
          <div className="discipline-list">
            {disciplines.map((discipline, index) => (
              <Reveal className="discipline-row" key={discipline} delay={index * 0.06}>
                <span className="discipline-number">0{index + 1}</span>
                <h3>{discipline}</h3>
                <span className="discipline-symbol" aria-hidden="true">
                  {index === 0 ? <AudioLines /> : index === 1 ? <Asterisk /> : index === 2 ? <Blocks /> : <MoveUpRight />}
                </span>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="work-section" id="work">
          <div className="section-shell">
            <Reveal className="work-heading">
              <div><p className="eyebrow">02 / Component compositions</p><h2>One toolkit.<br /><em>Many possible worlds.</em></h2></div>
              <p>These are composition studies, not ready-made templates. Rebuild each one around the project's actual business, assets and visitor task.</p>
            </Reveal>
            <div className="composition-grid">
              <Reveal className="composition-card composition-card-wide">
                <div className="composition-visual visual-editorial">
                  <span className="visual-label">LAYOUT / 01</span>
                  <span className="visual-edition">STUDY<br />NO. 01</span>
                  <div className="visual-slab"><span>STORY</span><strong>Less,<br /><i>but better.</i></strong></div>
                  <span className="visual-footer">EDITORIAL / CONTENT-LED</span>
                </div>
                <div className="composition-meta"><span>01 — Editorial hierarchy</span><span>Type / rhythm / whitespace</span></div>
              </Reveal>
              <Reveal className="composition-card" delay={0.08}>
                <MediaFrame
                  src="/media-object-study.svg"
                  srcSet="/media-object-study.svg 1200w"
                  sources={[
                    {
                      srcSet: "/media-object-study-mobile.svg",
                      media: "(max-width: 600px)",
                    },
                  ]}
                  alt="Original illustration of a sculptural walnut side table with a curved base and a pale stone top"
                  aspectRatio="3 / 2"
                  objectPosition="center"
                  sizes="(min-width: 1100px) 34vw, (min-width: 761px) 42vw, 88vw"
                  loading="lazy"
                  className="composition-media"
                />
                <div className="composition-meta"><span>02 — Object focus</span><span>Media / detail / inquiry</span></div>
              </Reveal>
              <Reveal className="composition-card" delay={0.14}>
                <div className="composition-visual visual-system">
                  <span className="visual-label">LAYOUT / 03</span>
                  <div className="system-tile system-tile-one">A</div>
                  <div className="system-tile system-tile-two">B</div>
                  <div className="system-tile system-tile-three">C</div>
                  <span className="visual-footer">SYSTEM / SERVICE-LED</span>
                </div>
                <div className="composition-meta"><span>03 — Structured proof</span><span>Clarity / trust / conversion</span></div>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="principles section-shell">
          <Reveal className="principles-head">
            <p className="eyebrow">03 / Quality principles</p>
            <h2>Technology should<br />make the <em>idea stronger.</em></h2>
          </Reveal>
          <div className="principles-body">
            <Reveal>
              <p className="principles-lede">The right stack is the one that helps the approved direction reach the browser intact.</p>
              <p className="principles-copy">Use the existing project framework when it works. Bring in a focused component library when it solves a real problem. Keep the visual system authored for the business, not inherited from the demo.</p>
              <a className="text-link" href="#questions">Read the principles <ArrowRight size={16} aria-hidden="true" /></a>
            </Reveal>
            <Reveal className="principle-stamp" delay={0.1}>
              <span>DESIGN</span><span>×</span><span>ENGINEERING</span><span className="stamp-orbit" aria-hidden="true" />
            </Reveal>
          </div>
        </section>

        <section className="questions-section" id="questions">
          <div className="section-shell questions-layout">
            <Reveal><p className="eyebrow">04 / Frequently asked</p><h2>Good tools.<br /><em>Clear choices.</em></h2></Reveal>
            <Reveal delay={0.1}><Accordion items={questions} /></Reveal>
          </div>
        </section>

        <section className="contact-section section-shell" id="contact">
          <Reveal className="contact-panel">
            <div>
              <p className="eyebrow">05 / Next step</p>
              <h2>Start with the<br /><em>right question.</em></h2>
              <p>This panel is a layout example. Replace it with the real approved contact destination in each project.</p>
            </div>
            <a className="button button-light" href="#top">Back to the beginning <ArrowUpRight size={17} aria-hidden="true" /></a>
            <span className="contact-orbit" aria-hidden="true" />
          </Reveal>
        </section>
      </main>
      <footer className="site-footer section-shell">
        <a className="brand" href="#top"><span className="brand-mark">F.</span><span className="brand-name">fieldnotes<span>®</span></span></a>
        <span>ADES / REACT + VITE KIT</span>
        <span>© 2026 · DEMONSTRATION ONLY</span>
        <a href="#top" aria-label="Back to top">Back to top <MoveUpRight size={14} aria-hidden="true" /></a>
      </footer>
    </>
  );
}

export default KitPlayground;
