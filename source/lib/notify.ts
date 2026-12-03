/**
 * Toast helpers. Styling lives in one place (`ui/Toaster.tsx`).
 * Toasts are never the only feedback for a form error: show it at the field too.
 *
 *   notify.success("Signed out");
 *   notify.error("We could not reach the library. Check your connection and try again.");
 *   notify.promise(save(), { loading: "Saving…", success: "Saved", error: "Could not save" });
 */
import toast from "react-hot-toast";

type Opts = { id?: string; duration?: number };

export const notify = {
  success: (message: string, opts?: Opts) => toast.success(message, opts),
  error: (message: string, opts?: Opts) =>
    toast.error(message, { duration: 6000, ...opts }),
  info: (message: string, opts?: Opts) =>
    toast(message, opts),
  promise: <T>(
    promise: Promise<T>,
    msgs: { loading: string; success: string; error: string },
    opts?: Opts,
  ) => toast.promise(promise, msgs, opts),
  dismiss: (id?: string) => toast.dismiss(id),
};

export default notify;
