"use client";
import { useCallback, useEffect, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";

export type Summary = {
  role?: "author" | "admin";
  books?: number;
  pendingTickets?: number;
  approvedTickets?: number;
  rejectedTickets?: number;
  totalCopies?: number;
  copiesOut?: number;
  sales?: number;
  averageRating?: number | null;
  reviews?: number;
  pendingBookTickets?: number;
  pendingAuthorTickets?: number;
  pendingReviews?: number;
  authors?: number;
  readers?: number;
  author?: Summary;
  admin?: Summary;
};

/** Desk counts from `GET /ticket/summary`. `which` picks the block for dual-role users. */
export function useSummary(which: "author" | "admin") {
  const [data, setData] = useState<Summary | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setStatus("loading");
    const res = await getApiJson<Summary>(routes.ticket.summary);
    if (res.error) {
      setError(res.errorMessage ?? "We could not load the summary.");
      setStatus("error");
      return;
    }
    const s = res as Summary;
    setData(s[which] ?? s);
    setStatus("ready");
  }, [which]);

  useEffect(() => {
    load();
  }, [load]);

  return { summary: data, status, error, reload: load };
}
