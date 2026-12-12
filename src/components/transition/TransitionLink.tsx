"use client";
/**
 * next/link with the page-change wipe (src/components/transition/PageWipe.tsx).
 *
 * It keeps every normal link behaviour: it renders the same <Link> (so
 * prefetching is unchanged) and only acts in Link's public onNavigate hook,
 * which Next calls for client-side, same-origin navigations only. So
 * modifier-clicks, new-tab and download links never reach it. It also leaves
 * alone: hash links and links to the current URL, reduced motion, and any
 * navigation another handler already prevented. Otherwise it cancels Link's
 * navigation, lets the wipe cover the page, then runs the same navigation
 * through the router (push or replace, same scroll option).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { requestWipe } from "@/lib/page-wipe";
import { prefersReducedMotion } from "@/lib/reveal";

type LinkProps = ComponentProps<typeof Link>;

function hrefToString(href: LinkProps["href"]): string {
  if (typeof href === "string") return href;
  const url = new URL(href.pathname ?? "", window.location.href);
  if (href.query && typeof href.query === "object") {
    for (const [key, value] of Object.entries(href.query)) {
      if (value != null) url.searchParams.set(key, String(value));
    }
  }
  if (href.hash) url.hash = href.hash;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function TransitionLink({ onNavigate, ...props }: LinkProps) {
  const router = useRouter();

  const handleNavigate: LinkProps["onNavigate"] = (event) => {
    onNavigate?.(event);
    if (prefersReducedMotion()) return;
    const href = hrefToString(props.href);
    const target = new URL(href, window.location.href);
    // Same page (a hash link or the current URL): the normal behaviour.
    if (target.pathname === window.location.pathname) return;
    const scroll = props.scroll ?? true;
    const navigate = () => (props.replace ? router.replace(href, { scroll }) : router.push(href, { scroll }));
    if (requestWipe(navigate)) event.preventDefault();
  };

  return <Link {...props} onNavigate={handleNavigate} />;
}
