/**
 * Pill links (DESIGN.md, Buttons): solid espresso for the main action, outline
 * for the secondary one. The cognac pill is reserved for "Add to bag" (Phase 3).
 */
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import type { ComponentProps } from "react";

import styles from "./PillLink.module.css";

type Variant = "solid" | "outline";

interface PillLinkProps extends ComponentProps<typeof Link> {
  variant?: Variant;
}

export function PillLink({ variant = "solid", className, ...props }: PillLinkProps) {
  return <Link {...props} className={[styles.pill, styles[variant], className].filter(Boolean).join(" ")} />;
}
