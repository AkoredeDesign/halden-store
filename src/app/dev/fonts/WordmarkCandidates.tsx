"use client";
/**
 * /dev/fonts, "Wordmark candidates" (Phase 7b step 5, development only).
 *
 * For each candidate: (a) HALDEN at hero size, 92% of a replica of the hero
 * panel's content width, with the real floating shoe over the lower 40% of
 * its capitals; (b) the header logo, "Halden" and caps HALDEN with wider
 * tracking, at the real header size; (c) the footer wordmark at its real size
 * on the espresso footer.
 *
 * Measured live in the browser once each font has loaded: the width of HALDEN
 * in em (at 0 tracking and at the tracking shown), the cap height and the
 * baseline position (both used to place the shoe), and the font file size
 * (the latin woff2 file(s) its @font-face rules point at, fetched once).
 * The hero replica is sized from the measured width, as the site's hero is
 * sized from its own measured 3.787 em.
 */
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ResolvedImage } from "@/lib/images";
import type { WordmarkCandidate } from "./wordmark-fonts";
import styles from "./page.module.css";

const WORD = "HALDEN";
const PROBE_PX = 100;

interface Measure {
  em0: number;
  emShown: number;
  cap: number;
  below: number;
  kb: number | null;
  files: number;
}

/** The first family in a computed font-family list, unquoted. */
function firstFamily(list: string): string {
  return list.split(",")[0].trim().replace(/^["']|["']$/g, "");
}

/** Whether a @font-face weight ("500" or "200 800") covers a weight. */
function coversWeight(range: string, weight: number): boolean {
  const [low, high = low] = range.trim().split(/\s+/).map(Number);
  return weight >= low && weight <= high;
}

/** Total KB of the font files behind one family and weight (normal style). */
async function fontKb(family: string, weight: number): Promise<{ kb: number | null; files: number }> {
  const urls = new Set<string>();
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const style = rule.style;
      if (firstFamily(style.getPropertyValue("font-family")) !== family) continue;
      if ((style.getPropertyValue("font-style") || "normal") !== "normal") continue;
      if (!coversWeight(style.getPropertyValue("font-weight") || "400", weight)) continue;
      const match = /url\(["']?([^"')]+)["']?\)/.exec(style.getPropertyValue("src"));
      if (match) urls.add(new URL(match[1], sheet.href ?? location.href).href);
    }
  }
  // Only the files the browser actually fetched (another rule may share the family name).
  const fetched = new Set(performance.getEntriesByType("resource").map((entry) => entry.name));
  const loaded = [...urls].filter((url) => fetched.has(url));
  if (loaded.length === 0) return { kb: null, files: 0 };
  const sizes = await Promise.all(loaded.map((url) => fetch(url).then((r) => r.arrayBuffer()).then((b) => b.byteLength)));
  return { kb: sizes.reduce((sum, size) => sum + size, 0) / 1024, files: loaded.length };
}

async function measure(probe: HTMLElement, candidate: WordmarkCandidate): Promise<Measure> {
  const familyList = getComputedStyle(probe).fontFamily;
  const weight = candidate.weights.hero;
  await document.fonts.load(`${weight} ${PROBE_PX}px ${familyList}`, WORD);

  const word = probe.querySelector<HTMLElement>("[data-probe-word]")!;
  const marker = probe.querySelector<HTMLElement>("[data-probe-baseline]")!;
  word.style.letterSpacing = "0em";
  const em0 = word.getBoundingClientRect().width / PROBE_PX;
  word.style.letterSpacing = `${candidate.heroTracking}em`;
  const emShown = word.getBoundingClientRect().width / PROBE_PX;
  const box = probe.getBoundingClientRect();
  const below = (box.bottom - marker.getBoundingClientRect().top) / PROBE_PX;

  const context = document.createElement("canvas").getContext("2d")!;
  context.font = `${weight} ${PROBE_PX}px ${familyList}`;
  const cap = context.measureText("H").actualBoundingBoxAscent / PROBE_PX;

  const { kb, files } = await fontKb(firstFamily(familyList), weight);
  return { em0, emShown, cap, below, kb, files };
}

function Candidate({ candidate, image, imageAlt }: { candidate: WordmarkCandidate; image: ResolvedImage; imageAlt: string }) {
  const probeRef = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<Measure | null>(null);

  useEffect(() => {
    let live = true;
    const probe = probeRef.current;
    if (probe) measure(probe, candidate).then((m) => live && setResult(m));
    return () => {
      live = false;
    };
  }, [candidate]);

  const vars = {
    "--wm-family": `var(${candidate.cssVar})`,
    "--wm-hero-weight": candidate.weights.hero,
    "--wm-header-weight": candidate.weights.header,
    "--wm-footer-weight": candidate.weights.footer,
    "--wm-hero-track": `${candidate.heroTracking}em`,
    "--wm-header-track": `${candidate.headerTracking}em`,
    "--wm-header-caps-track": `${candidate.headerCapsTracking}em`,
    "--wm-footer-track": `${candidate.footerTracking}em`,
    // Until measured, a rough default (the replica re-sizes once).
    "--wm-em": result?.emShown ?? 4,
    "--wm-cap": result?.cap ?? 0.7,
    "--wm-below": result?.below ?? 0.25,
  } as CSSProperties;

  const tracking = (value: number) => `${value > 0 ? "+" : value < 0 ? "\u2212" : ""}${Math.abs(value)}em`;

  return (
    <article
      className={`${styles.wm} ${candidate.className}`}
      style={vars}
      aria-labelledby={`wm-${candidate.id}`}
      data-wordmark-candidate={candidate.id}
      data-measured={result ? "" : undefined}
    >
      <div className={styles.wmHead}>
        <h3 id={`wm-${candidate.id}`} className={styles.wmName}>
          {candidate.name}
        </h3>
        <p className={styles.wmNote}>
          {candidate.note} SIL Open Font License, Google Fonts.
        </p>
        <p className={styles.wmStats} data-wm-stats="">
          {result ? (
            <>
              HALDEN <strong>{result.em0.toFixed(3)} em</strong> at 0 tracking, <strong>{result.emShown.toFixed(3)} em</strong> at{" "}
              {tracking(candidate.heroTracking)} (shown) · cap height {result.cap.toFixed(3)} em · font file{" "}
              <strong>{result.kb === null ? "not found" : `${result.kb.toFixed(1)} KB`}</strong>
              {result.files > 1 ? ` (${result.files} files)` : ""}, latin woff2
              {candidate.id === "reference" ? ", variable (all weights)" : `, weight ${candidate.weights.hero}`}
            </>
          ) : (
            "Measuring\u2026"
          )}
        </p>
      </div>

      {/* (a) Hero replica: the panel, HALDEN at 92% of its content width, the real shoe in front. */}
      <div className={styles.wmReplica}>
        <p className={styles.wmHeroWord} aria-hidden="true">
          {WORD}
        </p>
        <div className={styles.wmStage}>
          <div className={styles.wmShadow} aria-hidden="true" />
          <Image
            className={styles.wmShoe}
            src={image.src}
            alt={imageAlt}
            width={image.width}
            height={image.height}
            sizes="(min-width: 1024px) 700px, 100vw"
          />
        </div>
      </div>

      <div className={styles.wmRow}>
        {/* (b) Header logo, real header size: as typed and in caps with wider tracking. */}
        <div className={styles.wmHeaders}>
          <div className={styles.wmHeaderBar}>
            <span className={styles.wmLogo}>Halden</span>
            <span className={styles.wmNav} aria-hidden="true">
              Shop all · Court · Loafer · Cork
            </span>
          </div>
          <div className={styles.wmHeaderBar}>
            <span className={`${styles.wmLogo} ${styles.wmLogoCaps}`}>HALDEN</span>
            <span className={styles.wmNav} aria-hidden="true">
              Shop all · Court · Loafer · Cork
            </span>
          </div>
          <p className={styles.wmCaption}>
            Header, 24 px: {tracking(candidate.headerTracking)}, and caps at {tracking(candidate.headerCapsTracking)}; weight{" "}
            {candidate.weights.header}
          </p>
        </div>
      </div>

      {/* (c) Footer wordmark at its real size on the espresso footer (full width, as in the footer). */}
      <div className={styles.wmFooter}>
        <p className={styles.wmFooterWord} aria-hidden="true">
          {WORD}
        </p>
      </div>
      <p className={styles.wmCaption}>
        Footer wordmark, real size (clamp(5rem, 21vw, 20rem)) at {tracking(candidate.footerTracking)}, weight {candidate.weights.footer}; cut at the
        bottom as in the footer. A family wider than the reference overflows at this size and would need its own.
      </p>

      {/* Hidden measuring probe (100 px, line height 1). */}
      <div ref={probeRef} className={styles.wmProbe} style={{ fontSize: `${PROBE_PX}px` }} aria-hidden="true">
        <span data-probe-word="">{WORD}</span>
        <span className={styles.wmBaseline} data-probe-baseline="" />
      </div>
    </article>
  );
}

export function WordmarkCandidates({
  candidates,
  image,
  imageAlt,
}: {
  candidates: readonly WordmarkCandidate[];
  image: ResolvedImage;
  imageAlt: string;
}) {
  const [measured, setMeasured] = useState(0);
  const rootRef = useRef<HTMLElement>(null);

  // Counts candidates measured, so a screenshot can wait for all of them.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new MutationObserver(() => setMeasured(root.querySelectorAll("[data-measured]").length));
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-measured"] });
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={rootRef}
      className={styles.wmSection}
      aria-labelledby="wordmark-candidates"
      data-wordmark-candidates={measured === candidates.length ? "measured" : "pending"}
    >
      <div className={styles.optionHead}>
        <h2 id="wordmark-candidates" className={styles.wmTitle}>
          Wordmark candidates
        </h2>
        <p className={styles.optionNote}>
          The site font does not change here. Each candidate is shown three ways: (a) HALDEN at hero size, 92% of a replica of the hero
          panel&rsquo;s content width, with the real floating shoe over the lower 40% of its capitals; (b) the header logo at its real size,
          as typed and in caps with wider tracking; (c) the footer wordmark at its real size. Widths, cap heights and file sizes are measured
          live in this browser once each font has loaded.
        </p>
      </div>
      {candidates.map((candidate) => (
        <Candidate key={candidate.id} candidate={candidate} image={image} imageAlt={imageAlt} />
      ))}
    </section>
  );
}
