import type { BookInterface } from "@/source/types/states";

export type DeskBook = BookInterface & { withdrawn?: boolean; deletedAt?: string | null };

export type TicketLite = {
  _id: string;
  ticketNumber: number;
  action: string;
  status: string;
  bookID?: string;
  cachedBookName?: string;
  createdAt: string;
  author?: string | { _id: string; name: string; avatar?: string };
  messageForReviewer?: string;
  reviewerFeedback?: string;
  newBook?: { title?: string };
};

export const TICKET_LABELS: Record<string, string> = {
  "new-book": "New book",
  "update-image": "Image update",
  "update-text": "Manuscript update",
  "update-meta": "Title or description",
  "update-tags": "Shelves",
  "delete-book": "Remove book",
};

export const ticketLabel = (t: Pick<TicketLite, "action">) => TICKET_LABELS[t.action] ?? "Request";
