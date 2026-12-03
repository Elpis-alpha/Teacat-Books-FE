"use client";
import { WarningIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Button,
  Callout,
  Dialog,
  Field,
  FileDrop,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/source/components/ui";
import { requestChange, type Change, type Viewer } from "./changes";
import { TagInput, type TagValue } from "./TagInput";
import type { DeskBook } from "./types";

const MB = 1024 * 1024;
const IMAGE_TYPES = "image/jpeg,image/png,image/webp";

type Outcome = { tone: "leaf" | "stamp"; text: string; ticket?: number } | null;

/** Runs one or more changes, tracks progress, and keeps the outcome message. */
function useRunner(viewer: Viewer, book: DeskBook, onApplied: () => void, formSig: string) {
  const [busy, setBusy] = useState(false);
  // After a successful submit the button stays off until the form changes again.
  const [locked, setLocked] = useState(false);
  useEffect(() => setLocked(false), [formSig]);
  const [progress, setProgress] = useState<number | null>(null);
  const [stage, setStage] = useState<"creating" | "approving">("creating");
  const [outcome, setOutcome] = useState<Outcome>(null);

  const run = async (changes: Change[], note: string): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setOutcome(null);
    let last: number | undefined;
    for (const change of changes) {
      setProgress(null);
      const res = await requestChange(viewer, book._id, change, note, { onProgress: setProgress, onStage: setStage });
      if (!res.ok) {
        setOutcome({ tone: "stamp", text: res.message });
        setBusy(false);
        setProgress(null);
        return false;
      }
      last = res.ticketNumber;
    }
    setBusy(false);
    setProgress(null);
    setOutcome(
      viewer === "admin"
        ? { tone: "leaf", text: `Saved. Ticket #${last} was approved and the change is live.`, ticket: last }
        : { tone: "leaf", text: `Change requested. Ticket #${last}.`, ticket: last },
    );
    setLocked(true);
    onApplied();
    return true;
  };

  const label = (idle: string) =>
    viewer === "admin"
      ? stage === "approving"
        ? "Approving…"
        : progress !== null
          ? `Uploading… ${Math.round(progress * 100)}%`
          : "Saving…"
      : progress !== null
        ? `Uploading… ${Math.round(progress * 100)}%`
        : idle;
  return { busy, locked, run, outcome, clear: () => setOutcome(null), label };
}

function Result({ outcome, viewer }: { outcome: Outcome; viewer: Viewer }) {
  if (!outcome) return null;
  return (
    <Callout
      tone={outcome.tone}
      role={outcome.tone === "stamp" ? "alert" : "status"}
      action={
        outcome.tone === "leaf" && outcome.ticket ? (
          <Button asChild size="sm" variant="secondary">
            <Link href={viewer === "admin" ? "/admin/book-tickets" : "/author/tickets"}>View ticket</Link>
          </Button>
        ) : undefined
      }
    >
      {outcome.text}
    </Callout>
  );
}

function Note({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Field label="Note for the reviewer" error={error} count={{ value: value.length, max: 2000 }} hint="Every change is checked by a reviewer before it goes live.">
      <Textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Explain the change to the reviewer" />
    </Field>
  );
}

type PanelProps = { book: DeskBook; viewer: Viewer; onApplied: () => void };

function DetailsPanel({ book, viewer, onApplied }: PanelProps) {
  const [title, setTitle] = useState(book.title);
  const [description, setDescription] = useState(book.description ?? "");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<{ title?: string; description?: string; note?: string }>({});
  const r = useRunner(viewer, book, onApplied, `${title}\u0000${description}`);
  const titleChanged = title.trim() !== book.title && title.trim() !== "";
  const descChanged = description.trim() !== (book.description ?? "").trim() && description.trim() !== "";
  const changed = titleChanged || descChanged;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof err = {};
    if (!title.trim()) next.title = "A book needs a title.";
    if (!description.trim()) next.description = "A book needs a description.";
    if (viewer === "author" && !note.trim()) next.note = "Tell the reviewer why you are making this change.";
    setErr(next);
    if (Object.keys(next).length || !changed) return;
    const changes: Change[] = [];
    if (titleChanged) changes.push({ kind: "text", field: "title", text: title });
    if (descChanged) changes.push({ kind: "text", field: "description", text: description });
    if (await r.run(changes, note)) setNote("");
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field label="Title" error={err.title} count={{ value: title.length, max: 200 }}>
        <Input value={title} maxLength={220} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Description" error={err.description} count={{ value: description.length, max: 5000 }}>
        <Textarea rows={5} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      {viewer === "author" && <Note value={note} onChange={setNote} error={err.note} />}
      <Result outcome={r.outcome} viewer={viewer} />
      <div className="flex items-center gap-3">
        <Button type="submit" loading={r.busy} loadingText={r.label("Requesting…")} disabled={!changed || r.locked}>
          {viewer === "admin" ? "Save change" : "Request change"}
        </Button>
        {r.locked && <span className="text-sm text-ink-3">Request sent. Change something to send another.</span>}
        {!changed && !r.locked && <span className="text-sm text-ink-3">Edit the title or description to enable this.</span>}
      </div>
    </form>
  );
}

function ImagesPanel({ book, viewer, onApplied }: PanelProps) {
  const [cover, setCover] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<{ cover?: string; banner?: string; note?: string }>({});
  const r = useRunner(viewer, book, onApplied, `${cover?.name}|${banner?.name}`);
  const changed = !!cover || !!banner;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof err = {};
    if (viewer === "author" && !note.trim()) next.note = "Tell the reviewer why you are making this change.";
    setErr(next);
    if (Object.keys(next).length || !changed) return;
    const changes: Change[] = [];
    if (cover) changes.push({ kind: "image", which: "cover", file: cover });
    if (banner) changes.push({ kind: "image", which: "banner", file: banner });
    if (await r.run(changes, note)) {
      setCover(null);
      setBanner(null);
      setNote("");
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Cover" error={err.cover} hint={cover ? "The new cover replaces the current one." : "Showing the current cover. Choose a file to replace it."}>
          <FileDrop
            preview="image"
            previewAspect="2 / 3"
            accept={IMAGE_TYPES}
            maxSize={10 * MB}
            currentUrl={book.mainImage}
            value={cover}
            onChange={setCover}
            onReject={(m) => setErr((x) => ({ ...x, cover: m }))}
            title="Drop a portrait cover"
            description="2:3, JPEG, PNG or WebP, up to 10 MB"
          />
        </Field>
        <Field label="Banner" error={err.banner} hint={banner ? "The new banner replaces the current one." : "Showing the current banner. Choose a file to replace it."}>
          <FileDrop
            preview="image"
            previewAspect="16 / 9"
            accept={IMAGE_TYPES}
            maxSize={10 * MB}
            currentUrl={book.coverImage}
            value={banner}
            onChange={setBanner}
            onReject={(m) => setErr((x) => ({ ...x, banner: m }))}
            title="Drop a landscape banner"
            description="16:9, JPEG, PNG or WebP, up to 10 MB"
          />
        </Field>
      </div>
      {viewer === "author" && <Note value={note} onChange={setNote} error={err.note} />}
      <Result outcome={r.outcome} viewer={viewer} />
      <div className="flex items-center gap-3">
        <Button type="submit" loading={r.busy} loadingText={r.label("Requesting…")} disabled={!changed || r.locked}>
          {viewer === "admin" ? "Save change" : "Request change"}
        </Button>
        {r.locked && <span className="text-sm text-ink-3">Request sent. Change something to send another.</span>}
        {!changed && !r.locked && <span className="text-sm text-ink-3">Choose a new image to enable this.</span>}
      </div>
    </form>
  );
}

const tagKey = (t: { title: string }) => t.title.trim().toLowerCase();

function TagsPanel({ book, viewer, onApplied }: PanelProps) {
  const initial: TagValue[] = (book.tags ?? []).map((t) => ({ title: t.title, slug: t.slug }));
  const [tags, setTags] = useState<TagValue[]>(initial);
  const [note, setNote] = useState("");
  const [noteErr, setNoteErr] = useState<string>();
  const r = useRunner(viewer, book, onApplied, tags.map(tagKey).join("|"));
  const changed =
    tags.length !== initial.length || tags.some((t) => !initial.some((i) => tagKey(i) === tagKey(t)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (viewer === "author" && !note.trim()) return setNoteErr("Tell the reviewer why you are making this change.");
    setNoteErr(undefined);
    if (!changed) return;
    if (await r.run([{ kind: "tags", tags: tags.map((t) => ({ title: t.title })) }], note)) setNote("");
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field label="Shelves" hint="Up to 10.">
        <TagInput value={tags} onChange={setTags} disabled={r.busy} />
      </Field>
      {viewer === "author" && <Note value={note} onChange={setNote} error={noteErr} />}
      <Result outcome={r.outcome} viewer={viewer} />
      <div className="flex items-center gap-3">
        <Button type="submit" loading={r.busy} loadingText={r.label("Requesting…")} disabled={!changed || r.locked}>
          {viewer === "admin" ? "Save change" : "Request change"}
        </Button>
        {r.locked && <span className="text-sm text-ink-3">Request sent. Change something to send another.</span>}
        {!changed && !r.locked && <span className="text-sm text-ink-3">Add or remove a shelf to enable this.</span>}
      </div>
    </form>
  );
}

function ManuscriptPanel({ book, viewer, onApplied }: PanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [noteErr, setNoteErr] = useState<string>();
  const r = useRunner(viewer, book, onApplied, file?.name ?? "");

  if (book.isCompleted)
    return (
      <Callout tone="info" title="This book is marked as completed">
        A completed book’s manuscript can no longer be replaced, so readers keep the text they have. Contact a librarian if something needs fixing.
      </Callout>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (viewer === "author" && !note.trim()) return setNoteErr("Tell the reviewer why you are making this change.");
    setNoteErr(undefined);
    if (!file) return;
    if (await r.run([{ kind: "manuscript", file }], note)) {
      setFile(null);
      setNote("");
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field label="New manuscript" hint="Replaces the chapters readers see. Reading progress is kept where chapters still exist.">
        <FileDrop
          preview="file"
          accept=".epub,application/epub+zip"
          maxSize={50 * MB}
          value={file}
          onChange={setFile}
          title="Drop the new .epub here"
          description="EPUB file, up to 50 MB"
          className="max-w-xl"
        />
      </Field>
      {viewer === "author" && <Note value={note} onChange={setNote} error={noteErr} />}
      <Result outcome={r.outcome} viewer={viewer} />
      <div className="flex items-center gap-3">
        <Button type="submit" loading={r.busy} loadingText={r.label("Requesting…")} disabled={!file || r.locked}>
          {viewer === "admin" ? "Save change" : "Request change"}
        </Button>
        {!file && <span className="text-sm text-ink-3">Choose an EPUB to enable this.</span>}
      </div>
    </form>
  );
}

function DangerPanel({ book, viewer, onApplied }: PanelProps) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [noteErr, setNoteErr] = useState<string>();
  const r = useRunner(viewer, book, onApplied, "");
  const matches = typed.trim() === book.title.trim();

  const confirm = async () => {
    if (viewer === "author" && !note.trim()) return setNoteErr("Tell the reviewer why you want this book removed.");
    setNoteErr(undefined);
    if (await r.run([{ kind: "remove" }], note)) {
      setOpen(false);
      setTyped("");
      setNote("");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold text-ink">Remove this book</h3>
        <p className="measure text-sm text-ink-2">
          {viewer === "admin"
            ? "The book is withdrawn at once. It leaves the catalogue, borrowing and buying. Readers who bought it keep it."
            : "A reviewer decides. If approved, the book leaves the catalogue, borrowing and buying. Readers who bought it keep it."}
        </p>
      </div>
      <Result outcome={r.outcome} viewer={viewer} />
      <div>
        <Button variant="danger" leftIcon={<WarningIcon />} onClick={() => setOpen(true)}>
          Remove book…
        </Button>
      </div>
      <Dialog
        open={open}
        onOpenChange={(o) => !r.busy && setOpen(o)}
        dismissible={!r.busy}
        title="Remove this book?"
        description={`Type the title to confirm: ${book.title}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={r.busy}>
              Cancel
            </Button>
            <Button variant="danger" disabled={!matches} loading={r.busy} loadingText={viewer === "admin" ? "Removing…" : "Requesting…"} onClick={confirm}>
              {viewer === "admin" ? "Remove book" : "Request removal"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Book title">
            <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" placeholder={book.title} />
          </Field>
          {viewer === "author" && <Note value={note} onChange={setNote} error={noteErr} />}
          {r.outcome?.tone === "stamp" && <Callout tone="stamp" role="alert">{r.outcome.text}</Callout>}
        </div>
      </Dialog>
    </div>
  );
}

/** The expanded editor under a book row: one tab per kind of change. */
export function BookEditor({ book, viewer, onApplied }: PanelProps) {
  return (
    <Tabs defaultValue="details" className="gap-6">
      <TabsList aria-label={`Edit ${book.title}`}>
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="images">Cover and banner</TabsTrigger>
        <TabsTrigger value="shelves">Shelves</TabsTrigger>
        <TabsTrigger value="manuscript">Manuscript</TabsTrigger>
        <TabsTrigger value="danger">Danger zone</TabsTrigger>
      </TabsList>
      <TabsContent value="details" className="max-w-2xl">
        <DetailsPanel book={book} viewer={viewer} onApplied={onApplied} />
      </TabsContent>
      <TabsContent value="images">
        <ImagesPanel book={book} viewer={viewer} onApplied={onApplied} />
      </TabsContent>
      <TabsContent value="shelves" className="max-w-2xl">
        <TagsPanel book={book} viewer={viewer} onApplied={onApplied} />
      </TabsContent>
      <TabsContent value="manuscript" className="max-w-2xl">
        <ManuscriptPanel book={book} viewer={viewer} onApplied={onApplied} />
      </TabsContent>
      <TabsContent value="danger" className="max-w-2xl">
        <DangerPanel book={book} viewer={viewer} onApplied={onApplied} />
      </TabsContent>
    </Tabs>
  );
}
