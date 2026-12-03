"use client";
import { useCallback, useMemo } from "react";

export type Mine = "borrowed" | "bought" | null;

/** The ownership fields every `book.all` response carries. */
export type MineSource = {
  borrowedBook?: { _id?: string; book?: string } | null;
  boughtBooks?: ({ _id?: string; book?: string } | null)[] | null;
} | null | undefined;

/** Build a `bookId → "borrowed" | "bought"` record from a `book.all` response. */
export function parseMine(source: MineSource): Record<string, "borrowed" | "bought"> {
  const mine: Record<string, "borrowed" | "bought"> = {};
  if (!source) return mine;
  if (Array.isArray(source.boughtBooks)) {
    for (const b of source.boughtBooks) if (b?.book) mine[String(b.book)] = "bought";
  }
  const borrowed = source.borrowedBook;
  if (borrowed && typeof borrowed === "object" && borrowed.book) {
    // Bought wins: a bought book is in "your library" even if also borrowed.
    if (!mine[String(borrowed.book)]) mine[String(borrowed.book)] = "borrowed";
  }
  return mine;
}

/**
 * `const mineOf = useMineMap(response); mineOf(book._id) // "borrowed" | "bought" | null`
 */
export function useMineMap(source: MineSource) {
  const map = useMemo(() => parseMine(source), [source]);
  return useCallback((bookId: string): Mine => map[bookId] ?? null, [map]);
}

export default useMineMap;
