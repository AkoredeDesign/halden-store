/**
 * /about: the brand idea, how a suede shoe like these is made, the materials,
 * the three collections and what "concept store" means (Phase 6a). Halden is
 * invented: no history, people, places or claims about real production.
 * Server component; the timeline, image drift and reveals are small client
 * parts. noindex comes from the root layout and the X-Robots-Tag header.
 */
import type { Metadata } from "next";
import { Fragment, type CSSProperties } from "react";
import { CraftTimeline } from "@/components/about/CraftTimeline";
import { PageIntro } from "@/components/page/PageIntro";
import { ParallaxImage } from "@/components/page/ParallaxImage";
import { RevealScope } from "@/components/page/RevealScope";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { conceptPoints, craftSteps, materialFacts } from "@/data/about";
import { collections } from "@/data/collections";
import { socialLinks } from "@/data/social";
import { CONCEPT_NOTICE } from "@/data/store";
import { getMaterialsImage } from "@/lib/images";
import aboutStyles from "@/components/about/About.module.css";
import styles from "@/components/page/Page.module.css";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description:
    "Halden is an invented brand of quiet men's suede shoes, and a concept store by Ecom Elevate. How a suede shoe is made, the materials and the collections.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={aboutStyles.introGrid}>
        <PageIntro title="Quiet shoes in soft suede" crumb="About" eyebrow="About Halden">
          <p>
            Halden is an invented brand of men&rsquo;s casual shoes: court shoes, loafers and cork-footbed sandals and clogs,
            all in suede, all in warm neutral colours.
          </p>
          <p>
            The idea is a mature, quiet pair for every day. Plain shapes, soft materials and clear fit notes, so the shoes are
            easy to choose and easy to wear.
          </p>
        </PageIntro>
        <ParallaxImage
          slot="about-intro"
          className={aboutStyles.introImage}
          image={getMaterialsImage("suede")}
          alt="Close-up of brushed suede in a warm sand colour"
          sizes="(min-width: 1024px) 40vw, 100vw"
          eager
        />
      </div>

      <section className={styles.section} aria-labelledby="craft-title">
        <div className={styles.sectionHead}>
          <h2 id="craft-title" className={styles.sectionTitle}>
            How a suede shoe is made
          </h2>
          <p className={styles.sectionText}>
            A general outline of how a shoe like these is usually made. It describes the craft and the design intent, not a
            real Halden workshop.
          </p>
        </div>
        <div className={aboutStyles.craftGrid}>
          <ParallaxImage
            slot="about-craft"
            className={aboutStyles.craftImage}
            image={getMaterialsImage("stitching")}
            alt="Close-up of tonal stitching along a suede seam"
            sizes="(min-width: 1024px) 36vw, 100vw"
          />
          <CraftTimeline steps={craftSteps} />
        </div>
      </section>

      <section className={styles.section} aria-labelledby="materials-title">
        <div className={styles.sectionHead}>
          <h2 id="materials-title" className={styles.sectionTitle}>
            Materials
          </h2>
          <p className={styles.sectionText}>Four main materials, plus the brass buckles on Marlo. Plain facts, and what each needs.</p>
        </div>
        <ParallaxImage
          slot="about-materials"
          className={aboutStyles.materialsImage}
          image={getMaterialsImage("sole")}
          alt="Side view of a gum rubber sole with stitching along the welt, under sand suede"
          sizes="(min-width: 1280px) 1240px, 100vw"
        />
        {/* A two-column definition list between hairline rules (Phase 7b, was four tinted cards). */}
        <RevealScope as="dl" group className={aboutStyles.materials}>
          {materialFacts.map((material, index) => (
            <div
              key={material.name}
              className={aboutStyles.material}
              data-reveal=""
              data-material-card=""
              style={{ "--reveal-index": index } as CSSProperties}
            >
              <dt className={aboutStyles.materialName}>{material.name}</dt>
              <dd className={aboutStyles.materialText}>
                <p>{material.text}</p>
                <p className={aboutStyles.materialUse}>{material.usedIn}</p>
              </dd>
            </div>
          ))}
        </RevealScope>
      </section>

      <section className={styles.section} aria-labelledby="collections-title">
        <div className={styles.sectionHead}>
          <h2 id="collections-title" className={styles.sectionTitle}>
            Three collections
          </h2>
        </div>
        {/* Plain text blocks with generous spacing (Phase 7b, was three tinted panels). */}
        <RevealScope as="ul" group className={aboutStyles.collections}>
          {collections.map((collection, index) => (
            <li
              key={collection.handle}
              className={aboutStyles.collection}
              data-reveal=""
              data-about-collection=""
              style={{ "--reveal-index": index } as CSSProperties}
            >
              <h3 className={aboutStyles.collectionName}>{collection.title}</h3>
              <p>{collection.description}</p>
              <Link href={`/collections/${collection.handle}`} className={aboutStyles.collectionLink}>
                Shop {collection.title}
              </Link>
            </li>
          ))}
        </RevealScope>
      </section>

      <section className={styles.section} aria-labelledby="concept-title">
        <div className={styles.note}>
          <h2 id="concept-title" className={styles.sectionTitle}>
            A concept project
          </h2>
          <p>
            Halden is a concept store by Ecom Elevate. It shows how a small footwear store can look, move and work. What that
            means:
          </p>
          <ul className={aboutStyles.conceptList}>
            {conceptPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <p>
            Follow Ecom Elevate, the studio behind this concept, on{" "}
            {socialLinks.map((item, index) => (
              <Fragment key={item.network}>
                {index > 0 ? (index === socialLinks.length - 1 ? " and " : ", ") : null}
                <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label}>
                  {item.name}
                </a>
              </Fragment>
            ))}
            .
          </p>
          <p className={styles.small}>{CONCEPT_NOTICE}</p>
        </div>
      </section>
    </div>
  );
}
