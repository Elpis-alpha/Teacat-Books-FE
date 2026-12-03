"use client";
import { ArrowSquareOutIcon, BookOpenTextIcon, CaretDownIcon, CheckIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import type { PageBook } from "@/source/components/books/book/types";
import { bookCache, helioPayUrl, loadBook } from "@/source/components/books/book/utils";
import {
  Book,
  Button,
  Callout,
  Field,
  Input,
  ModalShell,
  Price,
  Skeleton,
  Spinner,
  useModalSlot,
} from "@/source/components/ui";
import { openWithGet } from "@/source/helpers";
import { useUser } from "@/source/lib/auth";
import { cn } from "@/source/lib/cn";
import { authorOf } from "@/source/lib/format";
import { dur, ease, fade } from "@/source/lib/motion";
import { useAppDispatch } from "@/source/store/hooks";
import { updateMyBooks } from "@/source/store/slice/UIslice";

/** ask → waiting (window open) → verifying → success | slow | failed. Restore runs beside it. */
type Stage = "ask" | "waiting" | "verifying" | "slow" | "success" | "failed";

const POLL_EVERY_MS = 5000;
const POLL_FOR_MS = 120_000;
/** Answers that mean "not there yet": keep polling. */
const NOT_YET = /no transactions found|internal server error|failed-to-connect|network/i;
const ALREADY_OWNED = /already bought/i;

type CheckBody = {
  helioPayLinkID: string;
  transactionID?: string;
  transactionSignature?: string;
  senderPublickey?: string;
};

async function checkPayment(body: CheckBody) {
  const res = await postApiJson<{ status: string }>(routes.helio.check, body);
  if (!res.error && res.status) return { ok: true as const };
  const message = res.errorMessage || res.error || "We could not confirm the payment.";
  if (ALREADY_OWNED.test(message)) return { ok: true as const };
  return { ok: false as const, message, retry: NOT_YET.test(`${res.error} ${message}`) };
}

function Steps({ stage }: { stage: Stage }) {
  const at = stage === "ask" || stage === "waiting" ? 0 : stage === "success" ? 3 : 1;
  const steps = ["Pay with Helio", "Confirm on Solana", "Added to your library"];
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Purchase steps">
      {steps.map((label, i) => {
        const done = i < at;
        const active = i === at;
        const failed = stage === "failed" && i === 1;
        const spinning = stage === "verifying" && i === 1;
        return (
          <li key={label} className="flex flex-col items-start gap-2" aria-current={active ? "step" : undefined}>
            <div className="flex w-full items-center gap-2">
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums",
                  "transition-colors duration-(--dur-2)",
                  failed
                    ? "border-stamp bg-stamp-soft text-stamp"
                    : done
                      ? "border-leaf bg-leaf text-on-leaf"
                      : active
                        ? "border-tea bg-tea-soft text-tea-ink"
                        : "border-line bg-card text-ink-3",
                )}
              >
                {failed ? (
                  <XIcon size={13} weight="bold" />
                ) : spinning ? (
                  <Spinner size={14} />
                ) : done ? (
                  <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                    <motion.path
                      d="M3 8.5 6.5 12 13 4.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: dur[3], ease: ease.out, delay: i === 2 ? 0.1 : 0 }}
                    />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              {i < 2 && <span className={cn("h-px flex-1", done ? "bg-leaf" : "bg-line")} aria-hidden />}
            </div>
            <span className={cn("text-xs", active || done ? "text-ink" : "text-ink-3")}>
              {label}
              <span className="sr-only">{failed ? " (failed)" : done ? " (done)" : active ? " (current)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Restore({
  open,
  onToggle,
  payLinkID,
  onRestored,
}: {
  open: boolean;
  onToggle: () => void;
  payLinkID: string;
  onRestored: () => void;
}) {
  const id = useId();
  const [txId, setTxId] = useState("");
  const [sig, setSig] = useState("");
  const [wallet, setWallet] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await checkPayment({
      helioPayLinkID: payLinkID,
      transactionID: txId.trim() || undefined,
      transactionSignature: sig.trim() || undefined,
      senderPublickey: wallet.trim() || undefined,
    });
    if (!alive.current) return;
    setBusy(false);
    if (res.ok) return onRestored();
    setError(
      /no transactions found/i.test(res.message)
        ? "We could not find a payment for this book yet. Check the details, or try again in a minute."
        : res.message,
    );
  };

  return (
    <div className="border-t border-line pt-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-semibold text-ink-2 hover:text-ink"
      >
        Already paid? Restore a purchase
        <CaretDownIcon size={14} weight="bold" className={cn("transition-transform duration-(--dur-2)", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: dur[3], ease: ease.inOut }}
            className="overflow-hidden"
          >
            <form onSubmit={submit} noValidate className="flex flex-col gap-4 pb-1 pt-3">
              <p className="text-sm text-ink-2">
                Fill in whatever you have from the Helio receipt. We match the payment to your account by its email.
              </p>
              <Field label="Transaction ID" optional hint="In the email receipt from Helio.">
                <Input value={txId} onChange={(e) => setTxId(e.target.value)} autoComplete="off" spellCheck={false} />
              </Field>
              <Field label="Transaction signature" optional>
                <Input value={sig} onChange={(e) => setSig(e.target.value)} autoComplete="off" spellCheck={false} />
              </Field>
              <Field label="Sender wallet" optional hint="The address you paid from.">
                <Input value={wallet} onChange={(e) => setWallet(e.target.value)} autoComplete="off" spellCheck={false} />
              </Field>
              {error && (
                <Callout tone="stamp" role="alert">
                  {error}
                </Callout>
              )}
              <Button type="submit" variant="secondary" loading={busy} loadingText="Checking…" className="self-start">
                Check payment
              </Button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function BuyBookModal() {
  const { data = "", close } = useModalSlot();
  const sep = data.indexOf(":");
  const bookId = sep === -1 ? data : data.slice(0, sep);
  const payLinkID = sep === -1 ? "" : data.slice(sep + 1);

  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useUser();
  const [book, setBook] = useState<PageBook | null>(() => bookCache.get(bookId) ?? null);
  const [stage, setStage] = useState<Stage>("ask");
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const popup = useRef<Window | null>(null);
  const pollRun = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      // Closing the dialog stops every check (logic finding H3).
      alive.current = false;
      pollRun.current += 1;
    };
  }, []);

  useEffect(() => {
    if (book || !bookId) return;
    loadBook(bookId).then((b) => alive.current && setBook(b));
  }, [book, bookId]);

  const succeed = useCallback(() => {
    if (!alive.current) return;
    pollRun.current += 1;
    setStage("success");
    setRestoreOpen(false);
    dispatch(updateMyBooks());
    router.refresh();
  }, [dispatch, router]);

  const startPolling = useCallback(async () => {
    const run = ++pollRun.current;
    setStage("verifying");
    setFailure(null);
    const started = Date.now();
    while (alive.current && run === pollRun.current) {
      const res = await checkPayment({ helioPayLinkID: payLinkID });
      if (!alive.current || run !== pollRun.current) return;
      if (res.ok) return succeed();
      if (!res.retry) {
        setFailure(res.message);
        setStage("failed");
        setRestoreOpen(true);
        return;
      }
      if (Date.now() - started >= POLL_FOR_MS) {
        setStage("slow");
        setRestoreOpen(true);
        return;
      }
      await new Promise((r) => setTimeout(r, POLL_EVERY_MS));
    }
  }, [payLinkID, succeed]);

  // When the payment window closes by itself, start checking.
  useEffect(() => {
    if (stage !== "waiting") return;
    const t = setInterval(() => {
      if (popup.current && popup.current.closed) {
        popup.current = null;
        startPolling();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [stage, startPolling]);

  const openPayment = () => {
    setNotice(null);
    const email = user?.mail?.email;
    if (!user?._id || !email) {
      setNotice("Sign in again to buy this book.");
      return;
    }
    if (!payLinkID) {
      setNotice("This book cannot be bought right now. Try again later.");
      return;
    }
    const handle = openWithGet(helioPayUrl(payLinkID, user._id, email), { width: 480, height: 720 });
    if (!handle) {
      setNotice("Your browser blocked the payment window. Allow pop-ups for this site, then try again.");
      return;
    }
    popup.current = handle;
    setStage("waiting");
  };

  const author = book ? authorOf(book) : null;

  const header = book ? (
    <div className="flex items-center gap-4">
      <Book src={book.mainImage} title={book.title} author={author?.name} size="xs" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="font-semibold leading-snug text-ink text-balance">{book.title}</p>
          <Price amount={book.price} size="lg" accent className="shrink-0" />
        </div>
        {author && <p className="mt-0.5 text-sm text-ink-2">by {author.name}</p>}
        <p className="mt-1.5 text-sm text-ink-3">Yours to keep. Read here any time and download the EPUB.</p>
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-4">
      <Skeleton className="h-[84px] w-14 rounded-cover" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton shape="text" className="h-4 w-3/4" />
        <Skeleton shape="text" className="h-3 w-1/2" />
      </div>
    </div>
  );

  let body: React.ReactNode;
  if (stage === "ask") {
    body = (
      <div className="flex flex-col gap-3">
        {notice && (
          <Callout tone="tea" role="alert">
            {notice}
          </Callout>
        )}
        <p className="text-sm text-ink-2">
          Payments are handled by Helio in a new window, paid from your Solana wallet.
        </p>
      </div>
    );
  } else if (stage === "waiting") {
    body = (
      <div className="flex flex-col gap-3 rounded-card bg-paper-sunk p-4" role="status">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <Spinner size={16} /> Waiting for payment…
        </p>
        <p className="text-sm text-ink-2">
          Finish paying in the Helio window. When it closes we check for your payment; you can also check now.
        </p>
        <div>
          <Button variant="ghost" size="sm" leftIcon={<ArrowSquareOutIcon />} onClick={openPayment} className="-ml-2">
            Reopen payment window
          </Button>
        </div>
      </div>
    );
  } else if (stage === "verifying") {
    body = (
      <div className="flex flex-col gap-1 rounded-card bg-paper-sunk p-4" role="status">
        <p className="font-semibold text-ink">Checking for your payment…</p>
        <p className="text-sm text-ink-2">Solana payments can take a minute to confirm. You can keep this open.</p>
      </div>
    );
  } else if (stage === "slow") {
    body = (
      <Callout tone="tea" title="We have not seen your payment yet.">
        Solana payments can take a minute to confirm. Check again shortly, or restore the purchase with the details from
        your receipt.
      </Callout>
    );
  } else if (stage === "failed") {
    body = (
      <Callout tone="stamp" role="alert" title="We could not confirm the payment.">
        {failure} If you paid, restore the purchase with the details from your receipt, or try again.
      </Callout>
    );
  } else {
    body = (
      <div className="flex flex-col items-center gap-2 py-2 text-center" role="status">
        <p className="font-display text-h3 text-ink">It’s in your library.</p>
        <p className="text-sm text-ink-2">Read it here any time, or download the EPUB from the book page.</p>
      </div>
    );
  }

  const footer =
    stage === "success" ? (
      <>
        <Button variant="secondary" onClick={close}>
          Done
        </Button>
        <Button asChild leftIcon={<BookOpenTextIcon />}>
          <Link href={`/read/${bookId}`} onClick={close}>
            Start reading
          </Link>
        </Button>
      </>
    ) : stage === "ask" ? (
      <>
        <Button variant="secondary" onClick={close}>
          Cancel
        </Button>
        <Button variant="buy" rightIcon={<ArrowSquareOutIcon />} onClick={openPayment} disabled={!book}>
          Continue to payment
        </Button>
      </>
    ) : stage === "waiting" ? (
      <>
        <Button variant="secondary" onClick={close}>
          Cancel
        </Button>
        <Button onClick={startPolling} leftIcon={<CheckIcon />}>
          I have paid, check now
        </Button>
      </>
    ) : stage === "verifying" ? (
      <>
        <Button variant="secondary" onClick={close}>
          Close
        </Button>
        <Button loading loadingText="Checking…">
          Check again
        </Button>
      </>
    ) : stage === "slow" ? (
      <>
        <Button variant="secondary" onClick={close}>
          Close
        </Button>
        <Button onClick={startPolling}>Check again</Button>
      </>
    ) : (
      <>
        <Button variant="secondary" onClick={close}>
          Close
        </Button>
        <Button
          variant="buy"
          onClick={() => {
            setFailure(null);
            setStage("ask");
          }}
        >
          Try again
        </Button>
      </>
    );

  return (
    <ModalShell title={stage === "success" ? "Added to your library" : "Buy this book"} footer={footer}>
      <div className="flex flex-col gap-6">
        {header}
        <Steps stage={stage} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={stage} {...fade}>
            {body}
          </motion.div>
        </AnimatePresence>
        {stage !== "success" && stage !== "verifying" && stage !== "waiting" && (
          <Restore
            open={restoreOpen}
            onToggle={() => setRestoreOpen((v) => !v)}
            payLinkID={payLinkID}
            onRestored={succeed}
          />
        )}
      </div>
    </ModalShell>
  );
}
