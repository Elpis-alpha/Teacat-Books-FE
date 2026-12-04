"use client";
import { CheckCircleIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { TagInput, type TagValue } from "@/source/components/desk/a/TagInput";
import type { TicketLite } from "@/source/components/desk/a/types";
import { uploadWithProgress } from "@/source/components/desk/a/uploadWithProgress";
import { useImageNote, useObjectUrl } from "@/source/components/desk/a/useObjectUrl";
import { UploadPreview } from "@/source/components/desk/a/UploadPreview";
import {
  Button,
  Callout,
  Checkbox,
  ConfirmDialog,
  Field,
  FileDrop,
  Input,
  NumberInput,
  PageHeader,
  Textarea,
} from "@/source/components/ui";
import { useUser } from "@/source/lib/auth";
import { cn } from "@/source/lib/cn";
import { fadeRise } from "@/source/lib/motion";

const MB = 1024 * 1024;
const IMAGE_TYPES = "image/jpeg,image/png,image/webp";
const LIMITS = { title: 200, description: 5000, note: 2000, price: 10000, copies: 1000 };
const COVER_SPEC = { ratio: 2 / 3, minW: 800, minH: 1200, kind: "cover" as const };
const BANNER_SPEC = { ratio: 16 / 9, minW: 1600, minH: 900, kind: "banner" as const };

type Errors = Partial<Record<"title" | "description" | "epub" | "cover" | "banner" | "copies" | "price" | "note", string>>;
type Phase =
  | { name: "editing" }
  | { name: "uploading"; progress: number; sent: boolean }
  | { name: "done"; ticketNumber: number | null };

const FIELD_ORDER: (keyof Errors)[] = ["title", "description", "epub", "cover", "banner", "copies", "price", "note"];
const fieldId = (k: string) => `upload-${k}`;

function Group({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-5 border-t border-line pt-6 first:border-t-0 first:pt-0">
      <div>
        <h2 className="font-display text-h3 text-ink">{title}</h2>
        {description && <p className="text-sm text-ink-2">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function SoftNote({ children }: { children?: string | null }) {
  return (
    <AnimatePresence initial={false}>
      {children && (
        <motion.p
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden text-sm text-tea-ink"
        >
          {children}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export default function UploadHome() {
  const router = useRouter();
  const { user } = useUser();
  const formRef = useRef<HTMLFormElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<TagValue[]>([]);
  const [epub, setEpub] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [copies, setCopies] = useState<number | null>(null);
  const [price, setPrice] = useState<number | null>(null);
  const [allowAI, setAllowAI] = useState(false);
  const [note, setNote] = useState("");

  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof Errors, boolean>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>({ name: "editing" });
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const coverUrl = useObjectUrl(cover);
  const bannerUrl = useObjectUrl(banner);
  const coverNote = useImageNote(cover, COVER_SPEC);
  const bannerNote = useImageNote(banner, BANNER_SPEC);
  const uploading = phase.name === "uploading";

  const validate = useCallback(
    (): Errors => {
      const e: Errors = {};
      if (!title.trim()) e.title = "Enter a title.";
      else if (title.length > LIMITS.title) e.title = `Titles can be up to ${LIMITS.title} characters.`;
      if (!description.trim()) e.description = "Write a short description for the book page.";
      else if (description.length > LIMITS.description) e.description = `Descriptions can be up to ${LIMITS.description} characters.`;
      if (!epub) e.epub = "Add the manuscript as an EPUB file.";
      if (!cover) e.cover = "Add a cover image.";
      if (!banner) e.banner = "Add a banner image.";
      if (copies === null || !Number.isInteger(copies) || copies < 1) e.copies = "Enter a whole number of copies, at least 1.";
      else if (copies > LIMITS.copies) e.copies = `You can offer up to ${LIMITS.copies} copies.`;
      if (price === null || !(price > 0)) e.price = "Enter a price above $0.00.";
      else if (price > LIMITS.price) e.price = `Prices can be up to $${LIMITS.price}.`;
      // The API requires a message on every book ticket.
      if (!note.trim()) e.note = "Tell the reviewer a little about this book.";
      else if (note.length > LIMITS.note) e.note = `The note can be up to ${LIMITS.note} characters.`;
      return e;
    },
    [title, description, epub, cover, banner, copies, price, note],
  );

  // Show an error live once its field has been visited (blur) or submit was tried.
  useEffect(() => {
    const all = validate();
    setErrors((prev) => {
      const next: Errors = {};
      (Object.keys(all) as (keyof Errors)[]).forEach((k) => {
        if (touched[k]) next[k] = all[k];
      });
      return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
    });
  }, [validate, touched]);

  const touch = (k: keyof Errors) => setTouched((t) => (t[k] ? t : { ...t, [k]: true }));

  // Leaving mid-upload: browser prompt for tab close, in-app confirm for links.
  useEffect(() => {
    if (!uploading) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaveTo(url.pathname + url.search);
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [uploading]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const focusFirstError = (all: Errors) => {
    const first = FIELD_ORDER.find((k) => all[k]);
    if (!first) return;
    const el = document.getElementById(fieldId(first));
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    el?.focus({ preventScroll: true });
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (uploading) return;
    setFormError(null);
    const all = validate();
    setTouched(Object.fromEntries(FIELD_ORDER.map((k) => [k, true])));
    setErrors(all);
    if (Object.keys(all).length > 0) return focusFirstError(all);

    const controller = new AbortController();
    abortRef.current = controller;
    setPhase({ name: "uploading", progress: 0, sent: false });
    const res = await uploadWithProgress<{ message: string; ticket?: { _id: string; ticketNumber: number } }>(
      routes.ticket.book.newBook,
      {
        title: title.trim(),
        description: description.trim(),
        messageForReviewer: note.trim(),
        price: price!.toFixed(2),
        borrowableCopies: String(copies),
        allowsLLM: allowAI ? "true" : "false",
        tags: JSON.stringify(tags.map((t) => ({ title: t.title }))),
        mainImage: cover!,
        coverImage: banner!,
        bookEpub: epub!,
      },
      {
        signal: controller.signal,
        onProgress: (f) => setPhase((p) => (p.name === "uploading" ? { ...p, progress: f } : p)),
        onSent: () => setPhase((p) => (p.name === "uploading" ? { ...p, progress: 1, sent: true } : p)),
      },
    );
    abortRef.current = null;
    if (res.error || !res.message) {
      if (res.error === "aborted") return setPhase({ name: "editing" });
      setFormError(res.errorMessage || "We could not submit the book. Check your connection and try again.");
      setPhase({ name: "editing" });
      requestAnimationFrame(() => document.getElementById("upload-form-error")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    // The create call returns the ticket; older back ends do not, so fall back to a lookup.
    let ticketNumber: number | null = res.ticket?.ticketNumber ?? null;
    if (ticketNumber === null) {
      const latest = await getApiJson<{ tickets: TicketLite[] }>(routes.ticket.book.get(3, 0, "createdAt:desc", false, false));
      const mine = latest.tickets?.find((t) => t.action === "new-book" && t.newBook?.title === title.trim());
      if (mine) ticketNumber = mine.ticketNumber;
    }
    setPhase({ name: "done", ticketNumber });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reset = () => {
    setTitle("");
    setDescription("");
    setTags([]);
    setEpub(null);
    setCover(null);
    setBanner(null);
    setCopies(null);
    setPrice(null);
    setAllowAI(false);
    setNote("");
    setErrors({});
    setTouched({});
    setFormError(null);
    setPhase({ name: "editing" });
  };

  const previewData = useMemo(
    () => ({
      title,
      author: user?.name || "You",
      coverUrl,
      bannerUrl,
      copies,
      price,
      tags: tags.map((t) => t.title),
    }),
    [title, user?.name, coverUrl, bannerUrl, copies, price, tags],
  );

  if (phase.name === "done") {
    return (
      <div className="flex flex-col gap-8 pb-16">
        <PageHeader size="desk" title="Upload a book" />
        <motion.div {...fadeRise} role="status" className="flex max-w-xl flex-col gap-5 rounded-card border border-leaf/25 bg-leaf-soft/40 p-6 md:p-8">
          <CheckCircleIcon aria-hidden weight="fill" className="size-9 text-leaf" />
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-h3 text-ink">
              {phase.ticketNumber ? `Submitted. Ticket #${phase.ticketNumber} is with our reviewers.` : "Submitted. Your ticket is with our reviewers."}
            </h2>
            <p className="text-body text-ink-2">
              “{title.trim()}” goes live once a reviewer approves it. You can follow the decision under Tickets.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/author/tickets">View ticket</Link>
            </Button>
            <Button variant="secondary" onClick={reset}>
              Upload another
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  const pct = uploading ? Math.round(phase.progress * 100) : 0;

  return (
    <div className="flex flex-col gap-8 pb-16">
      <PageHeader
        size="desk"
        title="Upload a book"
        description="Send a manuscript for review. Nothing goes live until a reviewer approves it."
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-12">
        {/* Preview: collapsed disclosure on small screens, sticky column on lg+ */}
        <aside aria-label="Preview" className="lg:order-2 lg:sticky lg:top-[calc(var(--topbar-h)+24px)]">
          <button
            type="button"
            aria-expanded={previewOpen}
            onClick={() => setPreviewOpen((o) => !o)}
            className="flex min-h-11 w-full items-center justify-between rounded-control border border-line bg-card px-4 text-sm font-semibold text-ink lg:hidden"
          >
            Preview
            <span className="text-ink-3">{previewOpen ? "Hide" : "Show"}</span>
          </button>
          <p className="mb-2 hidden font-display text-h3 text-ink lg:block">Preview</p>
          <div className={cn("mt-3 lg:mt-0 lg:block", previewOpen ? "block" : "hidden")}>
            <UploadPreview data={previewData} />
          </div>
        </aside>

        <form ref={formRef} onSubmit={submit} noValidate aria-busy={uploading} className="flex min-w-0 flex-col gap-8 lg:order-1">
          {formError && (
            <div id="upload-form-error">
              <Callout tone="stamp" role="alert" title="The book was not submitted">
                {formError} Your form is as you left it.
              </Callout>
            </div>
          )}

          <fieldset disabled={uploading} className="m-0 flex min-w-0 flex-col gap-8 border-0 p-0">
            <Group title="The details">
              <Field id={fieldId("title")} label="Title" error={errors.title} count={{ value: title.length, max: LIMITS.title }}>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() => touch("title")}
                  placeholder="The Greatest Book Ever"
                  autoComplete="off"
                />
              </Field>
              <Field id={fieldId("description")} label="Description" error={errors.description} count={{ value: description.length, max: LIMITS.description }} hint="Shown on the book page. Readers decide from this.">
                <Textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  onBlur={() => touch("description")}
                />
              </Field>
              <Field label="Shelves" optional>
                <TagInput value={tags} onChange={setTags} disabled={uploading} />
              </Field>
            </Group>

            <Group title="The files" description="You can replace any of these later by requesting a change.">
              <Field id={fieldId("epub")} label="Manuscript" error={errors.epub}>
                <FileDrop
                  preview="file"
                  accept=".epub,application/epub+zip"
                  maxSize={10 * MB}
                  value={epub}
                  onChange={(f) => {
                    setEpub(f);
                    touch("epub");
                  }}
                  onReject={(r) => setErrors((x) => ({ ...x, epub: r }))}
                  error={errors.epub}
                  title="Drop your .epub here"
                  description="EPUB file, up to 10 MB"
                />
              </Field>
              <Field id={fieldId("cover")} label="Cover" error={errors.cover} hint="The book as readers see it in the library.">
                <FileDrop
                  preview="image"
                  previewAspect="2 / 3"
                  accept={IMAGE_TYPES}
                  maxSize={10 * MB}
                  value={cover}
                  onChange={(f) => {
                    setCover(f);
                    touch("cover");
                  }}
                  onReject={(r) => setErrors((x) => ({ ...x, cover: r }))}
                  error={errors.cover}
                  title="Drop a portrait cover here"
                  description="Portrait, 2:3, at least 800 by 1200. JPEG, PNG or WebP, up to 10 MB"
                />
                <SoftNote>{coverNote}</SoftNote>
              </Field>
              <Field id={fieldId("banner")} label="Banner" error={errors.banner} hint="Wide image across the top of the book page.">
                <FileDrop
                  preview="image"
                  previewAspect="16 / 9"
                  accept={IMAGE_TYPES}
                  maxSize={10 * MB}
                  value={banner}
                  onChange={(f) => {
                    setBanner(f);
                    touch("banner");
                  }}
                  onReject={(r) => setErrors((x) => ({ ...x, banner: r }))}
                  error={errors.banner}
                  title="Drop a landscape banner here"
                  description="Landscape, 16:9, at least 1600 by 900. JPEG, PNG or WebP, up to 10 MB"
                />
                <SoftNote>{bannerNote}</SoftNote>
              </Field>
            </Group>

            <Group title="Lending and price">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id={fieldId("copies")} label="Copies readers can borrow" error={errors.copies} hint="Each copy can be held by one reader at a time.">
                  <NumberInput
                    value={copies}
                    onChange={setCopies}
                    onBlur={() => touch("copies")}
                    min={1}
                    max={LIMITS.copies}
                    placeholder="12"
                  />
                </Field>
                <Field id={fieldId("price")} label="Price to buy (USD)" error={errors.price} hint="Readers pay this to keep the book.">
                  <NumberInput
                    value={price}
                    onChange={setPrice}
                    onBlur={() => touch("price")}
                    prefix="$"
                    precision={2}
                    step={0.5}
                    min={0}
                    max={LIMITS.price}
                    steppers={false}
                    placeholder="4.99"
                  />
                </Field>
              </div>
            </Group>

            <Group title="Permissions">
              <Checkbox
                checked={allowAI}
                onCheckedChange={setAllowAI}
                label="Allow this work to be used for training AI models"
                description="Off by default. You can only change this by requesting an edit."
              />
            </Group>

            <Group title="Note for the reviewer">
              <Field id={fieldId("note")} label="Note" error={errors.note} count={{ value: note.length, max: LIMITS.note }} hint="Anything the reviewer should know about this book.">
                <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => touch("note")} />
              </Field>
            </Group>
          </fieldset>

          <div className="flex flex-col gap-3 border-t border-line pt-6">
            {uploading ? (
              <div className="flex flex-col gap-2" role="status" aria-live="polite">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-semibold text-ink">
                    {phase.sent ? "Saving to the library…" : `Uploading… ${pct}%`}
                  </span>
                  <span className="text-ink-3">{phase.sent ? "This can take a few seconds." : "Keep this page open."}</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={phase.sent ? undefined : pct}
                  className="relative h-2.5 w-full overflow-hidden rounded-full bg-paper-sunk"
                >
                  <motion.div
                    className={cn("absolute inset-y-0 left-0 rounded-full bg-leaf", phase.sent && "animate-pulse")}
                    initial={false}
                    animate={{ width: `${phase.sent ? 100 : pct}%` }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                  />
                </div>
                <div>
                  <Button type="button" variant="ghost" size="sm" disabled={phase.sent} onClick={() => abortRef.current?.abort()}>
                    Cancel upload
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <p className="measure text-sm text-ink-3">A reviewer reads every submission. You will see the decision under Tickets.</p>
                <Button type="submit" size="lg" leftIcon={<UploadSimpleIcon />}>
                  Submit for review
                </Button>
              </div>
            )}
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={leaveTo !== null}
        onOpenChange={(o) => !o && setLeaveTo(null)}
        title="Leave while uploading?"
        description="Your book is still being uploaded. If you leave now, the upload is cancelled and you will need to start again."
        confirmLabel="Leave and cancel upload"
        cancelLabel="Keep uploading"
        onConfirm={() => {
          abortRef.current?.abort();
          const to = leaveTo;
          setLeaveTo(null);
          if (to) router.push(to);
        }}
      />
    </div>
  );
}
