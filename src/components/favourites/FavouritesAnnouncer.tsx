"use client";
/** The one polite live region for every favourite heart on the page (rendered once, in the root layout). */
import { useFavouritesMessage } from "@/lib/favourites-store";

export function FavouritesAnnouncer() {
  const message = useFavouritesMessage();
  return (
    <p className="visually-hidden" role="status" data-favourites-status="">
      {message}
    </p>
  );
}
