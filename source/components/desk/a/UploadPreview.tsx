import { ImageIcon } from "@phosphor-icons/react/dist/ssr";
import { Book, CopyMarks, Price } from "@/source/components/ui";

export type PreviewData = {
  title: string;
  author: string;
  coverUrl: string | null;
  bannerUrl: string | null;
  copies: number | null;
  price: number | null;
  tags: string[];
};

/** What the book will look like in the library, updated as the form changes. */
export function UploadPreview({ data }: { data: PreviewData }) {
  const title = data.title.trim() || "Your title";
  return (
    <div className="@container flex flex-col gap-5 rounded-card border border-line bg-card p-5 md:p-6">
      <div className="flex flex-col gap-5 @md:flex-row @md:gap-6">
        <Book src={data.coverUrl} title={title} author={data.author} size="md" tilt={false} className="shrink-0 self-start" />
        <div className="flex min-w-0 flex-1 flex-col gap-3 @md:pt-1">
          <p className={`line-clamp-3 font-display text-h3 ${data.title.trim() ? "text-ink" : "text-ink-3"}`}>{title}</p>
          <p className="text-sm text-ink-2">by {data.author}</p>
          {data.copies ? (
            <CopyMarks total={data.copies} available={data.copies} size="sm" />
          ) : (
            <p className="text-sm text-ink-3">Copies to borrow</p>
          )}
          {data.price ? <Price amount={data.price} /> : <p className="text-sm text-ink-3">Price to buy</p>}
        </div>
      </div>
      {data.tags.length > 0 && (
        <ul aria-label="Shelves" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {data.tags.map((t) => (
            <li key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-2">
              {t}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-1.5">
        <div className="relative aspect-video w-full overflow-hidden rounded-control border border-line bg-paper-sunk">
          {data.bannerUrl ? (
            <img src={data.bannerUrl} alt="Banner preview" className="absolute inset-0 size-full object-cover" />
          ) : (
            <ImageIcon aria-hidden className="absolute inset-0 m-auto size-6 text-ink-3" />
          )}
        </div>
        <p className="text-xs text-ink-3">Banner, shown across the top of the book page.</p>
      </div>
    </div>
  );
}
