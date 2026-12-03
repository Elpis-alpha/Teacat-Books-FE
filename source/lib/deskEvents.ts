/**
 * Desk sidebar counts (pending tickets, reviews) refetch when this window event
 * fires. Dispatch it after any decision, cancel or submit that changes a count.
 *
 *   import { notifyDeskChanged } from "@/source/lib/deskEvents";
 *   await approve(); notifyDeskChanged();
 *
 * Same as `window.dispatchEvent(new Event("teacat:desk-changed"))`.
 */
export const DESK_CHANGED_EVENT = "teacat:desk-changed";

export function notifyDeskChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(DESK_CHANGED_EVENT));
}
