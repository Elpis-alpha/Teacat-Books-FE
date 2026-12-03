"use client";
import { ArrowRightIcon, FileTextIcon, PenNibIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getApiJson, postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Button, Callout, Field, Input, StatusBadge, Textarea, useConfirm } from "@/source/components/ui";
import { dur, ease } from "@/source/lib/motion";
import { notify } from "@/source/lib/notify";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setModal } from "@/source/store/slice/UIslice";
import { setUserAuthor } from "@/source/store/slice/userSlice";
import type { AuthorTicket } from "@/source/types/states";
import { ProfileSection } from "./ProfileSection";

// Solana addresses are base58, 32 to 44 characters. The server does the real check.
const WALLET_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

type Mode = "apply" | "remove" | null;

const AuthorStatus = () => {
  const dispatch = useAppDispatch();
  const confirm = useConfirm();
  const { status, ticketID } = useAppSelector((s) => s.user.data)!.author;

  const [mode, setMode] = useState<Mode>(null);
  const [wallet, setWallet] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<{ wallet?: string; message?: string; form?: string }>({});
  const [busy, setBusy] = useState<"" | "create" | "cancel">("");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Reviewer feedback for a rejected application.
  useEffect(() => {
    if (status !== "rejected" || !ticketID) return;
    let live = true;
    getApiJson<{ ticket: AuthorTicket }>(routes.ticket.author.myTicket).then((res) => {
      if (live && !res.error && res.ticket?.reviewerFeedback) setFeedback(res.ticket.reviewerFeedback);
    });
    return () => {
      live = false;
    };
  }, [status, ticketID]);

  const openTicket = () => dispatch(setModal({ active: true, type: "author-ticket" }));

  function close() {
    setMode(null);
    setErrors({});
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v: typeof errors = {};
    if (mode === "apply") {
      if (!wallet.trim()) v.wallet = "Enter your wallet address.";
      else if (!WALLET_RE.test(wallet.trim())) v.wallet = "That does not look like a Solana wallet address. Check it and try again.";
    }
    if (!message.trim()) v.message = mode === "apply" ? "Tell the reviewers a little about your books." : "Tell the reviewers why you are stepping back.";
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy("create");
    const res = await postApiJson<{ author: userDataType["author"] }>(routes.ticket.author.create, {
      wallet: mode === "apply" ? wallet.trim() : "",
      messageForReviewer: message.trim(),
    });
    setBusy("");
    if (res.error || !res.author) return setErrors({ form: res.errorMessage || "We could not send your request. Try again." });
    dispatch(setUserAuthor(res.author));
    notify.success(mode === "apply" ? "Application sent" : "Request sent");
    setWallet("");
    setMessage("");
    close();
  }

  async function cancel(kind: "application" | "request") {
    const ok = await confirm({
      title: kind === "application" ? "Withdraw your application?" : "Cancel your request?",
      description:
        kind === "application"
          ? "The reviewers will not see it any more. You can apply again later."
          : "You stay an author and can keep publishing.",
      confirmLabel: kind === "application" ? "Withdraw application" : "Cancel request",
      tone: "primary",
    });
    if (!ok) return;
    setBusy("cancel");
    const res = await postApiJson<{ author: userDataType["author"] }>(routes.ticket.author.cancel);
    setBusy("");
    if (res.error || !res.author) return notify.error(res.errorMessage || "We could not cancel that. Try again.");
    dispatch(setUserAuthor(res.author));
    notify.success(kind === "application" ? "Application withdrawn" : "Request cancelled");
  }

  const viewTicket = ticketID ? (
    <Button variant="ghost" leftIcon={<FileTextIcon />} onClick={openTicket}>
      View application
    </Button>
  ) : null;

  return (
    <ProfileSection id="author" title="Publishing" description="Authors can list books for readers to borrow and buy.">
      <div className="flex max-w-3xl flex-col gap-5">
        {status === "in-active" && mode !== "apply" && (
          <div className="flex flex-col items-start gap-4">
            <p className="text-ink-2">
              You are a reader. Apply to publish and a librarian will review your application. Approved authors get an author desk for uploading books, managing copies and tracking reviews. Payouts go to a Solana USDC wallet.
            </p>
            <Button leftIcon={<PenNibIcon />} onClick={() => setMode("apply")}>
              Apply to publish
            </Button>
          </div>
        )}

        {status === "pending-approval" && (
          <div className="flex flex-col items-start gap-4">
            <StatusBadge status="pending" />
            <p className="text-ink">Your application is with our reviewers.</p>
            <div className="flex flex-wrap items-center gap-2">
              {viewTicket}
              <Button variant="secondary" loading={busy === "cancel"} loadingText="Withdrawing…" onClick={() => cancel("application")}>
                Withdraw application
              </Button>
            </div>
          </div>
        )}

        {status === "approved" && mode !== "remove" && (
          <div className="flex flex-col items-start gap-4">
            <StatusBadge status="approved" />
            <p className="text-ink">You are an author.</p>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild rightIcon={<ArrowRightIcon />}>
                <Link href="/author">Go to the author desk</Link>
              </Button>
              <Button variant="ghost" onClick={() => setMode("remove")}>
                Stop publishing…
              </Button>
            </div>
          </div>
        )}

        {status === "pending-removal" && (
          <div className="flex flex-col items-start gap-4">
            <StatusBadge status="pending" />
            <p className="text-ink">Your request to stop publishing is with our reviewers. You can keep using the author desk until it is approved.</p>
            <div className="flex flex-wrap items-center gap-2">
              {viewTicket}
              <Button variant="secondary" loading={busy === "cancel"} loadingText="Cancelling…" onClick={() => cancel("request")}>
                Cancel request
              </Button>
            </div>
          </div>
        )}

        {status === "rejected" && (
          <div className="flex flex-col items-start gap-4">
            <Callout tone="stamp" title="Your application was not approved" className="w-full">
              {feedback ? <>Reviewer feedback: {feedback}</> : "You cannot apply to publish again."}
            </Callout>
            {viewTicket}
          </div>
        )}

        <AnimatePresence initial={false}>
          {mode && (status === "in-active" || status === "approved") && (
            <motion.form
              key={mode}
              onSubmit={submit}
              noValidate
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: dur[3], ease: ease.out }}
              className="flex flex-col gap-5 rounded-control border border-line bg-paper p-5"
            >
              <h3 className="font-display text-h3 text-ink">{mode === "apply" ? "Apply to publish" : "Stop publishing"}</h3>
              {errors.form && (
                <Callout tone="stamp" role="alert">
                  {errors.form}
                </Callout>
              )}
              {mode === "apply" && (
                <Field label="Solana wallet address" error={errors.wallet} hint="A Solana wallet that can receive USDC.">
                  <Input value={wallet} onChange={(e) => setWallet(e.target.value)} disabled={busy === "create"} autoComplete="off" spellCheck={false} />
                </Field>
              )}
              <Field
                label={mode === "apply" ? "Message for the reviewers" : "Why are you stepping back?"}
                error={errors.message}
                hint={mode === "apply" ? "Tell us about finished or in-progress books you would like to host." : "Your books stay in the catalogue until a librarian handles your request."}
              >
                <Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} disabled={busy === "create"} />
              </Field>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" loading={busy === "create"} loadingText="Sending…">
                  {mode === "apply" ? "Send application" : "Send request"}
                </Button>
                <Button type="button" variant="ghost" onClick={close} disabled={busy === "create"}>
                  Cancel
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </ProfileSection>
  );
};

export default AuthorStatus;
