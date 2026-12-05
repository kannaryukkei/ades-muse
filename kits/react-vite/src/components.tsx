import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const navLinks = [
  { label: "Approach", href: "#approach" },
  { label: "Selected work", href: "#work" },
  { label: "Questions", href: "#questions" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="site-header">
      <a className="brand" href="#top" onClick={close}>
        <span className="brand-mark" aria-hidden="true">F.</span>
        <span className="brand-name">fieldnotes<span>®</span></span>
      </a>
      <button
        ref={toggleRef}
        className="menu-toggle"
        type="button"
        aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open}
        aria-controls="primary-navigation"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
      </button>
      <nav id="primary-navigation" className={open ? "site-nav is-open" : "site-nav"} aria-label="Primary navigation">
        {navLinks.map((link) => (
          <a key={link.href} href={link.href} onClick={close}>{link.label}</a>
        ))}
        <a className="nav-contact" href="#contact" onClick={close}>
          Start a conversation <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </nav>
    </header>
  );
}

type RevealProps = { children: ReactNode; className?: string; delay?: number };

export function Reveal({ children, className = "", delay = 0 }: RevealProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

type AccordionItem = { question: string; answer: string };

export function Accordion({ items }: { items: AccordionItem[] }) {
  return (
    <div className="accordion-list">
      {items.map((item, index) => (
        <details className="accordion-item" key={item.question} name="fieldnotes-faq">
          <summary>
            <span className="accordion-index">0{index + 1}</span>
            <span>{item.question}</span>
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <div className="accordion-answer"><p>{item.answer}</p></div>
        </details>
      ))}
    </div>
  );
}

type MediaSource = {
  srcSet: string;
  media?: string;
  type?: string;
  sizes?: string;
};

type MediaFrameProps = {
  src: string;
  alt: string;
  aspectRatio?: string;
  objectPosition?: string;
  className?: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  srcSet?: string;
  sizes?: string;
  sources?: MediaSource[];
  width?: number;
  height?: number;
};

export function MediaFrame({
  src,
  alt,
  aspectRatio = "4 / 3",
  objectPosition = "center",
  className = "",
  loading = "lazy",
  fetchPriority = "auto",
  srcSet,
  sizes,
  sources = [],
  width,
  height,
}: MediaFrameProps) {
  const style = { aspectRatio, "--media-object-position": objectPosition } as CSSProperties;
  return (
    <figure className={`media-frame ${className}`} style={style}>
      <picture>
        {sources.map((source) => (
          <source
            key={`${source.media ?? ""}|${source.type ?? ""}|${source.srcSet}`}
            srcSet={source.srcSet}
            media={source.media}
            type={source.type}
            sizes={source.sizes}
          />
        ))}
        <img
          src={src}
          srcSet={srcSet}
          alt={alt}
          loading={loading}
          fetchPriority={fetchPriority}
          sizes={sizes}
          width={width}
          height={height}
          decoding="async"
        />
      </picture>
    </figure>
  );
}
