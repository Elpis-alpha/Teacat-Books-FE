"use client";
/* The UI library test bench and reference. Every component, variant and state. */
import {
  ArrowRightIcon,
  BookOpenIcon,
  DotsThreeIcon,
  HeartIcon,
  PencilSimpleIcon,
  ShoppingBagIcon,
  TextAaIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import {
  Accordion,
  AccordionItem,
  Avatar,
  Badge,
  BlankSlip,
  Book,
  BookCard,
  BookSkeleton,
  Button,
  Callout,
  Checkbox,
  ClosedBook,
  ConfirmDialog,
  CopyMarks,
  Countdown,
  DataList,
  Dialog,
  Diff,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyShelf,
  EmptyState,
  ErrorState,
  Field,
  FileDrop,
  IconButton,
  Input,
  LoanMeter,
  LoanSlip,
  Mailbox,
  NoResults,
  NumberInput,
  OpenBook,
  OtpInput,
  PageHeader,
  Pagination,
  WordDiff,
  PasswordInput,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Price,
  RadioGroup,
  Rating,
  RatingInput,
  RoleBadge,
  ScrollArea,
  SearchInput,
  Section,
  SegmentedControl,
  Select,
  Sheet,
  Shelf,
  ShelfControls,
  ShelfItem,
  Skeleton,
  Slider,
  Spinner,
  StatusBadge,
  Stepper,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tag,
  Textarea,
  TextSkeleton,
  Ticket,
  Tooltip,
  useConfirm,
  useShelf,
} from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { authorOf } from "@/source/lib/format";
import { fadeRise, listItem, pop } from "@/source/lib/motion";
import { useMounted } from "@/source/lib/hooks/useMounted";
import { notify } from "@/source/lib/notify";
import type { BookInterface } from "@/source/types/states";

const DAY = 86_400_000;

const TOKENS = [
  ["paper", "page background"],
  ["paper-sunk", "wells, footer"],
  ["card", "cards, inputs"],
  ["raised", "popovers, dialogs"],
  ["ink", "primary text"],
  ["ink-2", "secondary text"],
  ["ink-3", "tertiary text"],
  ["line", "hairlines"],
  ["line-strong", "emphasised borders"],
  ["leaf", "borrow, go, available"],
  ["leaf-hover", "primary hover"],
  ["on-leaf", "text on leaf"],
  ["leaf-soft", "selected, soft"],
  ["tea", "buy, price, stars"],
  ["tea-ink", "amber as text"],
  ["on-tea", "text on tea"],
  ["tea-soft", "soft amber"],
  ["stamp", "due, overdue, danger"],
  ["on-stamp", "text on stamp"],
  ["stamp-soft", "soft danger"],
  ["sky", "information"],
  ["sky-soft", "soft info"],
] as const;

const NAV = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["book", "Book"],
  ["copies", "Copy marks"],
  ["slip", "Loan slip"],
  ["shelf", "Shelf"],
  ["cards", "Book cards"],
  ["buttons", "Buttons"],
  ["forms", "Forms"],
  ["overlays", "Overlays"],
  ["nav", "Navigation"],
  ["display", "Display"],
  ["states", "States"],
  ["motion", "Motion"],
] as const;

function Block({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <h3 className="text-sm font-semibold text-ink-3">{title}</h3>
      {children}
    </div>
  );
}

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-card border border-line bg-card p-5 md:p-6", className)}>{children}</div>;
}

const SAMPLE: BookInterface = {
  _id: "sample",
  title: "The Lantern Keeper of Hollow Street",
  author: { _id: "a1", name: "Elena Whitcombe", avatar: "" },
  description:
    "A night-shift librarian finds that every book returned late carries a letter from a reader who has not been born yet. Quiet, strange and warm.",
  tags: [
    { title: "Mystery", slug: "mystery" },
    { title: "Slice of Life", slug: "slice-of-life" },
    { title: "Drama", slug: "drama" },
  ],
  price: 12.99,
  mediaIDLength: 0,
  mainImage: "",
  coverImage: "",
  epubUpdatedAt: new Date(),
  wordCount: 84000,
  isCompleted: true,
  helioPayLinkID: "",
  totalCopies: 12,
  availableCopies: 4,
  numberOfReviews: 128,
  sumOfReviews: 590,
  averageRating: 4.6,
  allowsLLM: false,
  createdAt: "",
  updatedAt: "",
};

export default function Styleguide() {
  // Sample dates come from Date.now(); render client-only so server and client agree.
  const mounted = useMounted();
  return mounted ? <StyleguideBody /> : <main id="main" className="container-page min-h-screen" />;
}

function StyleguideBody() {
  const [books, setBooks] = useState<BookInterface[]>([]);
  useEffect(() => {
    getApiJson<{ books: BookInterface[] }>(routes.book.list({ limit: 12, skip: 0, sort: "averageRating:desc" })).then(
      (res) => {
        if (!res.error && Array.isArray(res.books)) setBooks(res.books);
      },
    );
  }, []);
  const withCover = books.filter((b) => b.mainImage);
  const b0 = withCover[0];

  return (
    <main id="main" className="container-page flex flex-col pb-24 pt-10">
      <PageHeader
        title="Styleguide"
        description="The Reading Room, component by component. Both themes: use the theme toggle in the top bar."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Styleguide" }]}
      />
      <nav aria-label="Styleguide sections" className="mt-8 flex flex-wrap gap-2">
        {NAV.map(([id, label]) => (
          <Tag key={id} title={label} slug={id} href={`#${id}`} size="sm" />
        ))}
      </nav>

      {/* Colour */}
      <Section id="colour" title="Colour" description="Semantic tokens; utilities like bg-paper, text-ink-2, border-line." spacing="compact">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {TOKENS.map(([name, role]) => (
            <div key={name} className="overflow-hidden rounded-[12px] border border-line bg-card">
              <div className="h-14 border-b border-line" style={{ background: `var(--${name})` }} />
              <div className="px-3 py-2">
                <p className="text-sm font-semibold text-ink">{name}</p>
                <p className="text-xs text-ink-3">{role}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-4">
          {(["rest", "lift", "float"] as const).map((s) => (
            <div key={s} className={cn("flex h-20 w-40 items-center justify-center rounded-card bg-raised text-sm text-ink-2", `shadow-${s}`)}>
              shadow-{s}
            </div>
          ))}
          {(["slip", "control", "card", "sheet"] as const).map((r) => (
            <div key={r} className={cn("flex h-20 w-32 items-center justify-center border border-line-strong bg-card text-sm text-ink-2", `rounded-${r}`)}>
              rounded-{r}
            </div>
          ))}
        </div>
      </Section>

      {/* Type */}
      <Section id="type" title="Type" spacing="compact">
        <div className="flex flex-col gap-5">
          <p className="font-display text-display text-ink">Borrow a copy</p>
          <p className="font-display text-h1 text-ink">text-h1, page titles</p>
          <p className="font-display text-h2 text-ink">text-h2, section titles</p>
          <p className="font-display text-h3 text-ink">text-h3, card and panel titles</p>
          <p className="measure text-lead text-ink-2">text-lead. Every book has a fixed number of numbered copies, one reader holds a copy at a time, and a loan lasts fourteen days.</p>
          <p className="measure text-body text-ink">text-body. Instrument Sans for interface text and short copy.</p>
          <p className="measure-read font-reading text-read text-ink">
            text-read in Literata, for descriptions and reviews. <em>Italic exists only here.</em> The rain had not stopped for three days, and the returns slot was full of letters.
          </p>
          <p className="text-sm text-ink-2">text-sm, secondary</p>
          <p className="text-xs text-ink-3">text-xs, meta and captions</p>
          <p className="stamp-text text-[18px] text-stamp">17 Dec 2026, copy No. 07</p>
        </div>
      </Section>

      {/* Book */}
      <Section id="book" title="Book" description="Spine crease, sheen, cast shadow; the page block shows on hover (md and up)." spacing="compact">
        <Panel className="bg-paper">
          <div className="flex flex-wrap items-end gap-8 md:gap-12">
            {(["xs", "sm", "md", "lg", "xl"] as const).map((s, i) => {
              const b = withCover[i % Math.max(1, withCover.length)];
              return (
                <div key={s} className="flex flex-col items-center gap-3">
                  <Book src={b?.mainImage} title={b?.title ?? SAMPLE.title} author={authorOf(b)?.name} size={s} />
                  <span className="text-xs text-ink-3">{s}</span>
                </div>
              );
            })}
          </div>
        </Panel>
        <Panel className="mt-4 bg-paper">
          <div className="flex flex-wrap items-end gap-8">
            {["The Lantern Keeper of Hollow Street", "Salt", "A Very Long Title About Rain, Letters and the Quiet Business of Returning Things", "Iris on Rainy Days", "Moth", "Seven Bridges North"].map((t, i) => (
              <div key={t} className="flex flex-col items-center gap-3">
                <Book title={t} author={["Elena Whitcombe", "Kenji Aoyama", "Mira Ostrander"][i % 3]} size={i === 0 ? "lg" : "md"} />
              </div>
            ))}
            <div className="flex flex-col items-center gap-3">
              <Book src="https://res.cloudinary.com/demo/image/upload/does-not-exist.jpg" title="Broken image falls back" author="Anyone" size="md" />
            </div>
          </div>
          <p className="mt-4 text-sm text-ink-3">Typeset covers: no image, or the image failed. Colour is hashed from the title.</p>
        </Panel>
        <Panel className="mt-4 bg-paper">
          <div className="flex flex-wrap items-end gap-8">
            <Book src={b0?.mainImage} title={b0?.title ?? "Borrowed"} size="md" ribbon="leaf" />
            <Book src={withCover[1]?.mainImage} title={withCover[1]?.title ?? "Bought"} size="md" ribbon="tea" />
            <Book src={withCover[2]?.mainImage} title={withCover[2]?.title ?? "Link"} size="md" href={withCover[2] ? `/styleguide/morph/${withCover[2]._id}` : undefined} vtName={withCover[2] ? `book-${withCover[2]._id}` : undefined} vtMode="on-navigate" />
          </div>
          <p className="mt-4 text-sm text-ink-3">Ribbons for borrowed (leaf) and bought (tea). The third is a link with the cover morph.</p>
        </Panel>
      </Section>

      {/* Copy marks */}
      <Section id="copies" title="Copy marks" spacing="compact">
        <CopyMarksDemo />
      </Section>

      {/* Loan slip */}
      <Section id="slip" title="Loan slip and meter" spacing="compact">
        <SlipDemo />
      </Section>

      {/* Shelf */}
      <Section id="shelf" title="Shelf" spacing="compact">
        <ShelfDemo books={books} />
      </Section>

      {/* Cards */}
      <Section id="cards" title="Book cards" spacing="compact">
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {/* The last card is unrated with a one-line title: captions still line up. */}
          {[...(books.length ? books.slice(0, 4) : [SAMPLE]), { ...SAMPLE, _id: "unrated", title: "Moss", numberOfReviews: 0, averageRating: 0 }].map((b, i) => (
            <BookCard
              key={b._id}
              book={b}
              mine={i === 0 ? "borrowed" : i === 1 ? "bought" : null}
              dueAt={i === 0 ? new Date(Date.now() + 9 * DAY) : undefined}
              href={`/styleguide/morph/${b._id}`}
            />
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-4">
          <BookCard
            book={books[0] ?? SAMPLE}
            variant="row"
            href={`/styleguide/morph/${(books[0] ?? SAMPLE)._id}`}
            actions={
              <>
                <Button size="sm">Borrow</Button>
                <Button size="sm" variant="buy">Buy for $12.99</Button>
              </>
            }
          />
          <BookCard book={{ ...SAMPLE, availableCopies: 0 }} variant="row" mine="bought" nextDueBack={new Date(Date.now() + 3 * DAY)} />
        </div>
      </Section>

      {/* Buttons */}
      <Section id="buttons" title="Buttons" spacing="compact">
        <ButtonsDemo />
      </Section>

      {/* Forms */}
      <Section id="forms" title="Forms" spacing="compact">
        <FormsDemo />
      </Section>

      {/* Overlays */}
      <Section id="overlays" title="Overlays" spacing="compact">
        <OverlaysDemo />
      </Section>

      {/* Navigation */}
      <Section id="nav" title="Navigation" spacing="compact">
        <NavDemo />
      </Section>

      {/* Display */}
      <Section id="display" title="Display" spacing="compact">
        <DisplayDemo />
      </Section>

      {/* States */}
      <Section id="states" title="States" spacing="compact">
        <StatesDemo />
      </Section>

      {/* Motion */}
      <Section id="motion" title="Motion" spacing="compact">
        <MotionDemo />
      </Section>
    </main>
  );
}

function CopyMarksDemo() {
  const [avail, setAvail] = useState(4);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel>
        <div className="flex flex-col gap-4">
          <CopyMarks total={12} available={avail} size="md" />
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setAvail((a) => Math.max(0, a - 1))}>
              Borrow one
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setAvail((a) => Math.min(12, a + 1))}>
              Return one
            </Button>
          </div>
        </div>
      </Panel>
      <Panel>
        <div className="flex flex-col gap-3">
          <CopyMarks total={12} available={4} />
          <CopyMarks total={3} available={1} />
          <CopyMarks total={2} available={0} nextDueBack={new Date(Date.now() + 3 * DAY)} />
          <CopyMarks total={1} available={1} />
          <CopyMarks total={48} available={13} />
          <CopyMarks total={10} available={7} showLabel={false} />
        </div>
      </Panel>
    </div>
  );
}

function SlipDemo() {
  const [k, setK] = useState(0);
  const now = Date.now();
  return (
    <div className="flex flex-col gap-6">
      <Panel className="bg-paper">
        <div className="grid items-start gap-10 md:grid-cols-2">
          <div className="flex flex-col items-start gap-4">
            <LoanSlip
              key={k}
              stampOnMount={k > 0}
              stampDelay={200}
              copyNumber={7}
              totalCopies={12}
              bookTitle="The Lantern Keeper of Hollow Street"
              borrowedAt={new Date(now - 5 * DAY)}
              dueAt={new Date(now + 9 * DAY)}
              state="active"
            />
            <Button size="sm" variant="secondary" onClick={() => setK((v) => v + 1)}>
              Stamp it again
            </Button>
          </div>
          <LoanSlip copyNumber={2} totalCopies={2} borrowedAt={new Date(now - 11 * DAY)} dueAt={new Date(now + 2.5 * DAY)} state="due-soon" bookTitle="The Guild's Cheat Receptionist" />
          <LoanSlip copyNumber={1} totalCopies={3} borrowedAt={new Date(now - 21 * DAY)} dueAt={new Date(now - 7 * DAY)} state="overdue" bookTitle="Skeleton Knight in Another World" />
          <LoanSlip copyNumber={4} totalCopies={10} borrowedAt={new Date(now - 30 * DAY)} dueAt={new Date(now - 16 * DAY)} returnedAt={new Date(now - 17 * DAY)} state="returned" bookTitle="A Martial Odyssey" />
        </div>
      </Panel>
      <Panel>
        <div className="grid gap-4 sm:grid-cols-2">
          <LoanSlip size="sm" copyNumber={3} totalCopies={12} borrowedAt={new Date(now - 2 * DAY)} dueAt={new Date(now + 12 * DAY)} state="active" />
          <LoanSlip size="sm" copyNumber={9} borrowedAt={new Date(now - 20 * DAY)} dueAt={new Date(now - 6 * DAY)} state="overdue" />
        </div>
      </Panel>
      <Panel>
        <div className="flex flex-col gap-5">
          <LoanMeter borrowedAt={new Date(now - 5 * DAY)} dueAt={new Date(now + 9 * DAY - 3600_000)} />
          <LoanMeter borrowedAt={new Date(now - 11 * DAY)} dueAt={new Date(now + 2 * DAY + 3600_000)} />
          <LoanMeter borrowedAt={new Date(now - 13 * DAY)} dueAt={new Date(now + 1 * DAY + 3600_000)} />
          <LoanMeter borrowedAt={new Date(now - 13.5 * DAY)} dueAt={new Date(now + 0.5 * DAY)} />
          <LoanMeter borrowedAt={new Date(now - 16 * DAY)} dueAt={new Date(now - 2 * DAY)} />
          <LoanMeter labelPosition="top" borrowedAt={new Date(now - 1 * DAY)} dueAt={new Date(now + 13 * DAY)} />
        </div>
      </Panel>
    </div>
  );
}

function ShelfDemo({ books }: { books: BookInterface[] }) {
  const shelf = useShelf();
  const list = books.length ? books : Array.from({ length: 8 }, (_, i) => ({ ...SAMPLE, _id: `s${i}`, title: `${SAMPLE.title} ${i + 1}` }));
  return (
    <div className="flex flex-col gap-12">
      <Block title="Scroll mode with BookCards (controls from useShelf, placed in a header)">
        <div className="flex items-center justify-between">
          <p className="text-sm text-ink-2">Arrow keys scroll when the shelf has focus.</p>
          <ShelfControls controller={shelf} />
        </div>
        <Shelf controller={shelf} label="Demo shelf">
          {list.map((b) => (
            <BookCard key={b._id} book={b} onShelf size="md" href={`/styleguide/morph/${b._id}`} />
          ))}
        </Shelf>
      </Block>
      <Block title="Wrap mode (each row its own shelf edge)">
        <Shelf mode="wrap">
          {list.slice(0, 7).map((b) => (
            <ShelfItem key={b._id} caption={<p className="w-[96px] truncate text-sm text-ink-2">{b.title}</p>}>
              <Book src={b.mainImage} title={b.title} author={authorOf(b)?.name} size="sm" />
            </ShelfItem>
          ))}
        </Shelf>
      </Block>
    </div>
  );
}

function ButtonsDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <div className="flex flex-col gap-8">
      {(["primary", "buy", "secondary", "ghost", "danger", "link"] as const).map((v) => (
        <div key={v} className="flex flex-wrap items-center gap-3">
          <span className="w-20 text-xs text-ink-3">{v}</span>
          <Button variant={v} size="sm">Small</Button>
          <Button variant={v}>Medium</Button>
          <Button variant={v} size="lg">Large</Button>
          <Button variant={v} disabled>Disabled</Button>
          {v !== "link" && (
            <Button variant={v} loading loadingText="Borrowing…">
              Borrow copy No. 7
            </Button>
          )}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <Button leftIcon={<BookOpenIcon />}>Continue reading</Button>
        <Button variant="buy" leftIcon={<ShoppingBagIcon />}>Buy for $12.99</Button>
        <Button variant="secondary" rightIcon={<ArrowRightIcon />}>Next</Button>
        <Button
          loading={loading}
          loadingText="Returning…"
          onClick={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 1600);
          }}
        >
          Return this copy
        </Button>
        <Button asChild variant="secondary">
          <Link href="/books">Browse the catalogue (link)</Link>
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {(["ghost", "secondary", "primary", "buy", "danger"] as const).map((v) => (
          <IconButton key={v} variant={v} label={`${v} icon button`} icon={<HeartIcon />} />
        ))}
        <IconButton variant="secondary" round size="sm" label="Small round" icon={<PencilSimpleIcon />} />
        <IconButton variant="secondary" size="lg" label="Large" icon={<TextAaIcon />} />
        <IconButton label="Loading" icon={<HeartIcon />} loading />
        <IconButton label="Disabled" icon={<HeartIcon />} disabled />
      </div>
    </div>
  );
}

function FormsDemo() {
  const [email, setEmail] = useState("ada@");
  const [bio, setBio] = useState("I read on the night bus.");
  const [sort, setSort] = useState("createdAt:desc");
  const [otp, setOtp] = useState("");
  const [price, setPrice] = useState<number | null>(12.99);
  const [q, setQ] = useState("lantern");
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState(true);
  const [sw, setSw] = useState(false);
  const [radio, setRadio] = useState("approve");
  const [seg, setSeg] = useState<"grid" | "list">("grid");
  const [slider, setSlider] = useState(1.6);
  const [step, setStep] = useState(18);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel>
        <div className="flex flex-col gap-5">
          <Field label="Name" hint="Shown on your reviews.">
            <Input placeholder="Your name" defaultValue="Sam Okafor" />
          </Field>
          <Field label="Email" error={email.includes(".") ? undefined : "Enter an email address like name@example.com."}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" labelAction={<Link className="text-leaf underline underline-offset-4" href="/forgot-password">Forgot password?</Link>}>
            <PasswordInput defaultValue="Teacat#2026" />
          </Field>
          <Field label="Wallet" disabled hint="Set when your author application was approved.">
            <Input defaultValue="7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU" readOnly />
          </Field>
          <Field label="Bio" optional count={{ value: bio.length, max: 160 }}>
            <Textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} />
          </Field>
          <Field label="Your review">
            <Textarea prose rows={3} placeholder="What stayed with you?" />
          </Field>
          <Field label="Sort by">
            <Select
              value={sort}
              onValueChange={setSort}
              options={[
                { value: "createdAt:desc", label: "Newest" },
                { value: "averageRating:desc", label: "Highest rated" },
                { value: "numberOfReviews:desc", label: "Most reviewed" },
                { value: "price:asc", label: "Price, low to high" },
                { value: "title:asc", label: "Title, A to Z", disabled: true },
              ]}
            />
          </Field>
          <Field label="Uncontrolled (label rendered on the server)">
            <Select
              defaultValue="price:asc"
              options={[
                { value: "createdAt:desc", label: "Newest" },
                { value: "price:asc", label: "Price, low to high" },
              ]}
            />
          </Field>
        </div>
      </Panel>
      <Panel>
        <div className="flex flex-col gap-5">
          <Field label="Sign-in code" hint="We sent six digits to sam@example.com.">
            <OtpInput value={otp} onChange={setOtp} />
          </Field>
          <Field label="Price">
            <NumberInput prefix="$" precision={2} min={0} max={200} step={1} value={price} onChange={setPrice} />
          </Field>
          <Field label="Search" hideLabel>
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} onClear={() => setQ("")} placeholder="Search books" />
          </Field>
          <SearchInput aria-label="Empty search" placeholder="Search books" shortcut="/" />
          <Field label="Cover image">
            <FileDrop
              preview="image"
              previewAspect="2 / 3"
              accept="image/jpeg,image/png,image/webp"
              maxSize={10 * 1024 * 1024}
              value={file}
              onChange={setFile}
              title="Drop the cover here or choose a file"
              description="JPEG, PNG or WebP, portrait, up to 10 MB."
            />
          </Field>
          <Checkbox label="Keep my borrowing history private" description="Other readers will not see what you borrowed." checked={check} onCheckedChange={setCheck} />
          <Checkbox label="Disabled option" disabled />
          <Switch label="Featured on the home page" checked={sw} onCheckedChange={setSw} labelFirst />
          <Switch label="Saving…" checked loading labelFirst />
          <RadioGroup
            label="Decision"
            variant="card"
            value={radio}
            onValueChange={setRadio}
            options={[
              { value: "approve", label: "Approve", description: "The change goes live now." },
              { value: "reject", label: "Reject", description: "The author sees your feedback." },
            ]}
          />
          <RadioGroup
            label="Text alignment"
            orientation="horizontal"
            defaultValue="left"
            options={[
              { value: "left", label: "Left" },
              { value: "justify", label: "Justified" },
              { value: "center", label: "Centred", disabled: true },
            ]}
          />
          <SegmentedControl aria-label="View" value={seg} onValueChange={setSeg} options={[{ value: "grid", label: "Covers" }, { value: "list", label: "List" }]} />
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink">Line height {slider.toFixed(1)}</span>
            <Slider aria-label="Line height" min={1.2} max={2.2} step={0.1} value={slider} onValueChange={setSlider} />
          </div>
          <Stepper label="Font size" min={14} max={28} value={step} onChange={setStep} format={(v) => `${v}px`} />
        </div>
      </Panel>
    </div>
  );
}

function OverlaysDemo() {
  const [dlg, setDlg] = useState(false);
  const [big, setBig] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sheet, setSheet] = useState<null | "left" | "right" | "bottom">(null);
  const [plain, setPlain] = useState(false);
  const confirm = useConfirm();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => setDlg(true)} data-testid="open-dialog">Open dialog</Button>
      <Dialog
        open={dlg}
        onOpenChange={setDlg}
        title="Borrow copy No. 07?"
        description="You can keep it for 14 days. It returns itself at the end of its last day (UTC)."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDlg(false)}>Not now</Button>
            <Button onClick={() => setDlg(false)}>Borrow copy No. 7</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <CopyMarks total={12} available={4} size="md" />
          <Callout tone="tea" title="One loan at a time">
            Borrowing this returns nothing else; you have no other loan.
          </Callout>
        </div>
      </Dialog>
      <Button variant="secondary" onClick={() => setBig(true)}>Large dialog</Button>
      <Dialog open={big} onOpenChange={setBig} size="lg" title="Ticket #204: update the cover" footer={<Button onClick={() => setBig(false)}>Done</Button>}>
        <Diff kind="text" before="The Lantern Keeper" after="The Lantern Keeper of Hollow Street" />
        <div className="mt-4">
          <TextSkeleton lines={12} />
        </div>
      </Dialog>
      <Button variant="danger" onClick={() => setConfirmOpen(true)}>Confirm dialog</Button>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Remove this author?"
        description="They lose access to the Author desk. Their books stay in the catalogue."
        confirmLabel="Remove author"
        loadingLabel="Removing…"
        onConfirm={() => new Promise((r) => setTimeout(r, 1200))}
      />
      <Button
        variant="secondary"
        onClick={async () => {
          const ok = await confirm({ title: "Withdraw this book?", description: "Readers who bought it keep it. Nobody new can borrow or buy it.", confirmLabel: "Withdraw book" });
          notify.info(ok ? "You chose to withdraw." : "Nothing changed.");
        }}
      >
        useConfirm()
      </Button>
      <Button variant="secondary" onClick={() => setSheet("left")}>Sheet left</Button>
      <Button variant="secondary" onClick={() => setSheet("right")}>Sheet right</Button>
      <Button variant="secondary" onClick={() => setSheet("bottom")}>Sheet bottom</Button>
      <Sheet
        open={!!sheet}
        onOpenChange={(v) => !v && setSheet(null)}
        side={sheet ?? "right"}
        title="Filters"
        description="Narrow the catalogue."
        footer={<Button block onClick={() => setSheet(null)}>Show 24 books</Button>}
      >
        <div className="flex flex-col gap-4">
          <Checkbox label="On the shelf now" defaultChecked />
          <Checkbox label="Completed books" />
          <div className="flex flex-wrap gap-2">
            {["Fantasy", "Mystery", "Romance", "Sci-Fi"].map((t, i) => (
              <Tag key={t} title={t} slug={t} href={null} selected={i === 1} onClick={() => {}} />
            ))}
          </div>
        </div>
      </Sheet>
      <Button variant="secondary" onClick={() => setPlain((v) => !v)} data-testid="open-plain-sheet">
        Sheet, non-modal
      </Button>
      <Sheet
        open={plain}
        onOpenChange={setPlain}
        modal={false}
        side="right"
        width="min(88vw, 340px)"
        title="Reading settings"
        description="Non-modal, no scrim: the page stays usable behind it."
      >
        <p className="text-sm text-ink-2">
          Use <code>modal=&#123;false&#125;</code> for live previews, <code>scrim=&#123;false&#125;</code> for a modal sheet
          without dimming, and <code>container</code> to portal into a themed root.
        </p>
      </Sheet>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton variant="secondary" label="More actions" icon={<DotsThreeIcon weight="bold" />} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem icon={<PencilSimpleIcon />}>Edit details</DropdownMenuItem>
          <DropdownMenuItem icon={<BookOpenIcon />} hint="R">Read</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem icon={<TrashIcon />} tone="danger">Withdraw book</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary">Popover</Button>
        </PopoverTrigger>
        <PopoverContent>
          <p className="text-sm font-semibold text-ink">Price</p>
          <p className="mt-1 text-sm text-ink-2">Only books up to this price.</p>
          <div className="mt-4">
            <Slider aria-label="Maximum price" min={0} max={50} value={20} onValueChange={() => {}} />
          </div>
        </PopoverContent>
      </Popover>
      <Tooltip content="Tooltips name icon buttons on desktop">
        <Button variant="ghost">Hover for tooltip</Button>
      </Tooltip>
    </div>
  );
}

function NavDemo() {
  const [page, setPage] = useState(3);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel>
        <Tabs defaultValue="loan">
          <TabsList aria-label="My books">
            <TabsTrigger value="loan">On loan</TabsTrigger>
            <TabsTrigger value="library" count={12}>Your library</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="loan"><p className="text-ink-2">Your current loan.</p></TabsContent>
          <TabsContent value="library"><p className="text-ink-2">Books you bought.</p></TabsContent>
          <TabsContent value="history"><p className="text-ink-2">Past loans.</p></TabsContent>
        </Tabs>
      </Panel>
      <Panel>
        <Accordion type="single" collapsible defaultValue="a">
          <AccordionItem value="a" title="How long is a loan?">Fourteen days. The copy returns itself at the end of its last day (UTC).</AccordionItem>
          <AccordionItem value="b" title="Can I borrow two books?">One loan at a time, so every copy keeps moving.</AccordionItem>
        </Accordion>
      </Panel>
      <Panel>
        <div className="flex flex-col gap-4">
          <Pagination page={page} pageCount={12} onPageChange={setPage} />
          <Pagination page={0} pageCount={3} onPageChange={() => {}} />
          <p className="text-xs text-ink-3">Synced to ?sg-page with history entries (syncMode=&quot;push&quot;): Back steps through pages.</p>
          <Pagination page={page} pageCount={12} onPageChange={setPage} syncParam="sg-page" syncMode="push" aria-label="Synced pagination" />
        </div>
      </Panel>
      <Panel>
        <ScrollArea className="h-40 rounded-[12px] border border-line">
          <ul className="flex flex-col divide-y divide-line">
            {Array.from({ length: 14 }, (_, i) => (
              <li key={i} className="px-4 py-2.5 text-sm text-ink-2">Chapter {i + 1}</li>
            ))}
          </ul>
        </ScrollArea>
      </Panel>
    </div>
  );
}

function DisplayDemo() {
  const [stars, setStars] = useState(4);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel>
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            {(["neutral", "leaf", "tea", "stamp", "sky", "outline", "solid"] as const).map((t) => (
              <Badge key={t} tone={t}>{t}</Badge>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {(["pending", "processing", "approved", "rejected", "cancelled"] as const).map((s) => (
              <StatusBadge key={s} status={s} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <RoleBadge role="admin" />
            <RoleBadge role="author" />
            <RoleBadge role="reader" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Tag title="Fantasy" slug="fantasy" />
            <Tag title="Mystery" slug="mystery" count={12} />
            <Tag title="Selected" slug="x" href={null} selected onClick={() => {}} />
            <Tag title="Small" slug="small" size="sm" />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            {[24, 32, 40, 56, 80].map((s) => (
              <Avatar key={s} name="Elena Whitcombe" size={s} />
            ))}
            <Avatar src="https://res.cloudinary.com/demo/image/upload/sample.jpg" name="Sample" size={56} />
          </div>
          <div className="flex flex-col gap-2">
            <Rating value={4.6} count={128} />
            <Rating value={3.5} size="lg" />
            <Rating value={0} count={0} size="sm" />
          </div>
          <RatingInput value={stars} onChange={setStars} />
          <div className="flex flex-wrap items-baseline gap-6">
            <Price amount={12.99} />
            <Price amount={4} freeToBorrow />
            <Price amount={24.5} size="lg" accent />
          </div>
        </div>
      </Panel>
      <div className="flex flex-col gap-4">
        <Callout tone="info">Loans return themselves at the end of their last day (UTC).</Callout>
        <Callout tone="tea" title="Borrowing paused" action={<Button size="sm" variant="secondary">Why?</Button>}>
          You returned a book late, so you can borrow again on 17 Dec 2026.
        </Callout>
        <Callout tone="stamp" title="This copy is overdue">It goes back on the shelf at the end of the day (UTC).</Callout>
        <Callout tone="leaf">Your review was sent. It appears once a librarian has read it.</Callout>
        <Panel>
          <DataList
            items={[
              { label: "Copies", value: "12" },
              { label: "Words", value: "84,000" },
              { label: "Status", value: <Badge tone="leaf" size="sm">Completed</Badge> },
              { label: "Added", value: "3 Dec 2026" },
            ]}
          />
        </Panel>
        <Panel>
          <DataList layout="grid" items={[{ label: "Books", value: "5" }, { label: "Copies out", value: "11" }, { label: "Average rating", value: "4.4" }]} />
        </Panel>
        <Diff kind="tags" before={[{ title: "Fantasy", slug: "fantasy" }, { title: "Drama", slug: "drama" }]} after={[{ title: "Fantasy", slug: "fantasy" }, { title: "Mystery", slug: "mystery" }]} />
        <Diff
          kind="text"
          words
          prose
          before="A lamplighter keeps the last lantern on Hollow Street burning through the long winter."
          after="A young lamplighter keeps the last lantern on Hollow Street burning through one long winter."
        />
        <Panel>
          <WordDiff
            layout="columns"
            before="The Lantern Keeper"
            after="The Lantern Keeper of Hollow Street"
          />
        </Panel>
        <p className="text-sm text-ink-2">
          Countdown: <Countdown to={new Date(Date.now() + 3 * DAY + 3 * 3600_000)} format={({ distance }) => `You can borrow again in ${distance}`} />
        </p>
      </div>
    </div>
  );
}

function StatesDemo() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <div className="flex gap-5">
          <BookSkeleton size="md" withCaption />
          <BookSkeleton size="sm" />
        </div>
        <Panel>
          <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-1/2" />
            <TextSkeleton lines={4} />
            <div className="flex items-center gap-3">
              <Skeleton shape="circle" className="size-10" />
              <Skeleton shape="control" className="w-40" />
              <Spinner />
              <Spinner size={24} className="text-leaf" />
            </div>
          </div>
        </Panel>
      </div>
      <EmptyState
        illustration={<EmptyShelf />}
        title="Your shelf is empty."
        description="Books you buy live here."
        action={<Button asChild><Link href="/books">Browse the catalogue</Link></Button>}
      />
      <ErrorState title="We could not load your books." onRetry={() => notify.info("Retrying")} />
      <ErrorState compact title="This list did not load." description="Server said: timeout." onRetry={() => {}} />
      <div className="grid grid-cols-2 gap-6 text-ink-3 sm:grid-cols-4 lg:grid-cols-7">
        {[
          ["EmptyShelf", <EmptyShelf key="1" />],
          ["BlankSlip", <BlankSlip key="2" />],
          ["ClosedBook", <ClosedBook key="3" />],
          ["OpenBook", <OpenBook key="4" />],
          ["NoResults", <NoResults key="5" />],
          ["Mailbox", <Mailbox key="6" />],
          ["Ticket", <Ticket key="7" />],
        ].map(([name, el]) => (
          <div key={name as string} className="flex flex-col items-center gap-2 rounded-card border border-line p-3 [&_svg]:h-auto [&_svg]:w-full">
            {el}
            <span className="text-xs">{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MotionDemo() {
  const [k, setK] = useState(0);
  const [show, setShow] = useState(true);
  const [list, setList] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Panel>
        <div className="flex flex-col gap-4" ref={ref}>
          <Button size="sm" variant="secondary" className="self-start" onClick={() => setK((v) => v + 1)}>Replay fadeRise</Button>
          <motion.div key={k} {...fadeRise} className="rounded-[12px] bg-leaf-soft p-4 text-sm text-ink">fadeRise</motion.div>
        </div>
      </Panel>
      <Panel>
        <div className="flex flex-col gap-4">
          <Button size="sm" variant="secondary" className="self-start" onClick={() => setShow((v) => !v)}>Toggle pop</Button>
          <div className="h-14">
            <AnimatePresence>
              {show && (
                <motion.div {...pop} className="origin-top-left rounded-[12px] bg-tea-soft p-4 text-sm text-ink">pop</motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Panel>
      <Panel>
        <div className="flex flex-col gap-4">
          <Button size="sm" variant="secondary" className="self-start" onClick={() => setList((v) => v + 1)}>Replay listStagger</Button>
          <ul key={list} className="flex flex-col gap-1.5">
            {Array.from({ length: 10 }, (_, i) => (
              <motion.li key={i} {...listItem(i)} className="rounded-[6px] bg-paper-sunk px-3 py-1 text-xs text-ink-2">Item {i + 1}</motion.li>
            ))}
          </ul>
        </div>
      </Panel>
      <Panel className="lg:col-span-3">
        <div className="flex flex-wrap gap-3">
          <Button size="sm" variant="secondary" onClick={() => notify.success("Borrowed copy No. 7. Due back 17 Dec 2026.")}>Toast success</Button>
          <Button size="sm" variant="secondary" onClick={() => notify.error("We could not reach the library. Check your connection and try again.")}>Toast error</Button>
          <Button size="sm" variant="secondary" onClick={() => notify.info("Your review is waiting for a librarian.")}>Toast info</Button>
          <Button size="sm" variant="secondary" onClick={() => notify.promise(new Promise((r) => setTimeout(r, 1500)), { loading: "Saving…", success: "Saved", error: "Could not save" })}>Toast promise</Button>
        </div>
        <p className="mt-4 text-sm text-ink-3">The stamp replays from the loan slip section. The dialog preset is in Overlays.</p>
      </Panel>
    </div>
  );
}
