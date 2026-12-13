"use client";
/**
 * Bag lines, shared by the cart drawer and the /cart page. Each line: the
 * chosen colour's image, name (a link to the product in that colour), colour
 * and size, a quantity stepper (44 px targets, 1 to 10), remove, and the line
 * price. A sold-out line says so, is left out of the totals and keeps only
 * its remove button.
 *
 * The stepper buttons use aria-disabled at the limits (not disabled), so
 * focus never drops to the page. After a removal, focus moves to the next
 * line's remove button, the previous one, or `emptyFocusRef` when the bag is
 * empty. Every change is announced through `announce`.
 */
import Image from "next/image";
import { useRef, type CSSProperties, type RefObject } from "react";
import { TransitionLink as Link } from "@/components/transition/TransitionLink";
import { fromCents, MAX_QUANTITY, MIN_QUANTITY, type CartItem } from "@/lib/cart";
import { removeLine, setQuantity } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { motionScene } from "@/lib/motion";
import styles from "./CartLines.module.css";

interface CartLinesProps {
  items: readonly CartItem[];
  announce: (message: string) => void;
  /** Gets focus when the last line is removed. */
  emptyFocusRef: RefObject<HTMLElement | null>;
  /** Called before a product link navigates (the drawer closes). */
  onNavigate?: () => void;
  /** "drawer": compact, with the staggered entrance; "page": roomier. */
  variant: "drawer" | "page";
}

function describe(item: CartItem) {
  return `${item.title}, ${item.colourName}, EU ${item.size}`;
}

export function CartLines({ items, announce, emptyFocusRef, onNavigate, variant }: CartLinesProps) {
  const listRef = useRef<HTMLUListElement>(null);

  const change = (item: CartItem, delta: number) => {
    const next = item.line.quantity + delta;
    if (next < MIN_QUANTITY || next > MAX_QUANTITY) {
      announce(
        next > MAX_QUANTITY
          ? `The bag holds up to ${MAX_QUANTITY} of each pair.`
          : `Quantity is ${MIN_QUANTITY}. Use Remove to take ${item.title} out of the bag.`,
      );
      return;
    }
    setQuantity(item.line.variantId, next);
    announce(`Quantity of ${describe(item)} is now ${next}.`);
  };

  const remove = (item: CartItem, index: number) => {
    removeLine(item.line.variantId);
    announce(`Removed ${describe(item)} from the bag.`);
    // After React has rendered the shorter list.
    requestAnimationFrame(() => {
      const buttons = listRef.current?.querySelectorAll<HTMLElement>("[data-remove]");
      const target = buttons?.length ? buttons[Math.min(index, buttons.length - 1)] : emptyFocusRef.current;
      target?.focus();
    });
  };

  return (
    <ul ref={listRef} className={`${styles.list} ${styles[variant]}`} data-cart-lines="">
      {items.map((item, index) => (
        <li
          key={item.line.variantId}
          className={styles.item}
          data-cart-line={item.line.variantId}
          data-available={item.available}
          style={{ "--item-index": Math.min(index, motionScene.cart.maxStaggerSteps) } as CSSProperties}
        >
          <div className={styles.thumb}>
            <Image src={item.image.src} alt="" width={item.image.width} height={item.image.height} sizes="96px" />
          </div>

          <div className={styles.info}>
            <p className={styles.name}>
              <Link href={item.href} className={styles.nameLink} onClick={onNavigate}>
                {item.title}
              </Link>
            </p>
            <p className={styles.meta}>
              {item.colourName}
              <span aria-hidden="true"> · </span>
              EU {item.size}
            </p>

            {item.available ? (
              <div className={styles.stepper} role="group" aria-label={`Quantity of ${describe(item)}`} data-stepper="">
                <button
                  type="button"
                  className={styles.step}
                  aria-label={`Decrease quantity of ${describe(item)}`}
                  aria-disabled={item.line.quantity <= MIN_QUANTITY || undefined}
                  onClick={() => change(item, -1)}
                >
                  <span aria-hidden="true">−</span>
                </button>
                <span className={styles.quantity} data-quantity="">
                  {item.line.quantity}
                </span>
                <button
                  type="button"
                  className={styles.step}
                  aria-label={`Increase quantity of ${describe(item)}`}
                  aria-disabled={item.line.quantity >= MAX_QUANTITY || undefined}
                  onClick={() => change(item, 1)}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
            ) : (
              <p className={styles.unavailable} data-unavailable="">
                Sold out in {item.colourName}, EU {item.size}. It is not counted in the total. Remove it, or choose
                another size on the product page.
              </p>
            )}
          </div>

          <div className={styles.side}>
            <p className={styles.price} data-line-price="">
              {item.available ? formatPrice(fromCents(item.lineCents)) : "Unavailable"}
            </p>
            <button type="button" className={styles.remove} data-remove="" onClick={() => remove(item, index)}>
              Remove<span className="visually-hidden"> {describe(item)}</span>
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
