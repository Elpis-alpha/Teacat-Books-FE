import { postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { uploadWithProgress } from "./uploadWithProgress";

export type Viewer = "author" | "admin";

export type Change =
  | { kind: "text"; field: "title" | "description"; text: string }
  | { kind: "image"; which: "cover" | "banner"; file: File }
  | { kind: "tags"; tags: { title: string }[] }
  | { kind: "manuscript"; file: File }
  | { kind: "remove" };

export type ChangeResult = { ok: true; ticketNumber?: number; applied: boolean } | { ok: false; message: string };

type TicketRes = { ticket?: { _id: string; ticketNumber: number } };

/**
 * One change to a book. Authors create a ticket for a reviewer. Admins create
 * it with `automaticMode` and approve it straight away (two calls; `onStage`
 * reports which one is running).
 */
export async function requestChange(
  viewer: Viewer,
  bookID: string,
  change: Change,
  note: string,
  hooks: { onProgress?: (f: number) => void; onStage?: (s: "creating" | "approving") => void } = {},
): Promise<ChangeResult> {
  const admin = viewer === "admin";
  const messageForReviewer = admin ? "Admin Update" : note.trim();
  const base = { messageForReviewer, bookID, automaticMode: admin ? "true" : "" };
  hooks.onStage?.("creating");

  let res: { error?: string; errorMessage?: string; ticket?: TicketRes["ticket"] };
  switch (change.kind) {
    case "text":
      res = await postApiJson<TicketRes>(routes.ticket.book.updateMeta, {
        ...base,
        textType: change.field,
        newText: change.text.trim(),
      });
      break;
    case "tags":
      res = await postApiJson<TicketRes>(routes.ticket.book.updateTags, { ...base, newTags: change.tags });
      break;
    case "remove":
      res = await postApiJson<TicketRes>(routes.ticket.book.deleteBook, base);
      break;
    case "image":
      res = await uploadWithProgress<TicketRes>(
        routes.ticket.book.updateImage,
        { ...base, imageType: change.which === "cover" ? "main" : "cover", image: change.file },
        { onProgress: hooks.onProgress },
      );
      break;
    case "manuscript":
      res = await uploadWithProgress<TicketRes>(
        routes.ticket.book.updateBook,
        { ...base, bookEpub: change.file },
        { onProgress: hooks.onProgress },
      );
      break;
  }
  if (res.error || !res.ticket?._id) return { ok: false, message: res.errorMessage || "We could not create the request. Try again." };
  const ticketNumber = res.ticket.ticketNumber;
  if (!admin) return { ok: true, ticketNumber, applied: false };

  hooks.onStage?.("approving");
  const approved = await postApiJson(routes.ticket.admin.reviewBook, {
    ticketID: res.ticket._id,
    reviewerFeedback: "Admin Update",
    approveTicket: true,
  });
  if (approved.error)
    return {
      ok: false,
      message: `Ticket #${ticketNumber} was created but approving it failed: ${approved.errorMessage ?? "unknown error"} Approve it from Book tickets.`,
    };
  return { ok: true, ticketNumber, applied: true };
}
