/**
 * Read-only order lines (checkout summary, review step, confirmation): image,
 * name, colour and size, quantity, line price.
 */
import Image from "next/image";
import { fromCents } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import styles from "./OrderLines.module.css";

export interface OrderLine {
  variantId: string;
  title: string;
  colourName: string;
  size: string;
  quantity: number;
  lineCents: number;
  image: { src: string; width: number; height: number };
}

export function OrderLines({ lines }: { lines: readonly OrderLine[] }) {
  return (
    <ul className={styles.list} data-order-lines="">
      {lines.map((line) => (
        <li key={line.variantId} className={styles.item}>
          <div className={styles.thumb}>
            <Image src={line.image.src} alt="" width={line.image.width} height={line.image.height} sizes="64px" />
            <span className={styles.quantity} aria-hidden="true">
              {line.quantity}
            </span>
          </div>
          <div className={styles.info}>
            <p className={styles.name}>{line.title}</p>
            <p className={styles.meta}>
              {line.colourName}
              <span aria-hidden="true"> · </span>
              EU {line.size}
              <span aria-hidden="true"> · </span>
              Qty {line.quantity}
            </p>
          </div>
          <p className={styles.price}>{formatPrice(fromCents(line.lineCents))}</p>
        </li>
      ))}
    </ul>
  );
}
