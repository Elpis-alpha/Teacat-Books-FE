"use client";
import { PencilSimpleLineIcon, StarIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { getApiJson, unwrap } from "@/source/api";
import routes from "@/source/api/routes";
import {
  Button,
  EmptyState,
  ErrorState,
  Pagination,
  Rating,
  Skeleton,
  Tag,
  TextSkeleton,
} from "@/source/components/ui";
import { useRequireSignIn, useUser } from "@/source/lib/auth";
import { cn } from "@/source/lib/cn";
import { formatNumber, pluralize } from "@/source/lib/format";
import { useMounted, usePaginated } from "@/source/lib/hooks";
import { dur, ease, fade, listItem } from "@/source/lib/motion";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setModal } from "@/source/store/slice/UIslice";
import type { SimpleBookPageReview } from "@/source/types/states";
import type { PageBook, PageMyData } from "./book/types";
import ReviewItem, { type ReviewItemData } from "./ReviewItem";

const PAGE_SIZE = 5;
const STARS = [5, 4, 3, 2, 1] as const;

type ReviewsRes = { reviews: ReviewItemData[]; count: number };

function Histogram({
  review,
  total,
  selected,
  onSelect,
}: {
  review: SimpleBookPageReview;
  total: number;
  selected: number | null;
  onSelect: (stars: number | null) => void;
}) {
  return (
    <ul className="flex flex-col gap-1" aria-label="Ratings by stars">
      {STARS.map((n, i) => {
        const count = review[String(n) as keyof SimpleBookPageReview] || 0;
        const ratio = total > 0 ? count / total : 0;
        const on = selected === n;
        return (
          <li key={n}>
            <button
              type="button"
              aria-pressed={on}
              disabled={count === 0 && !on}
              onClick={() => onSelect(on ? null : n)}
              className={cn(
                "group grid min-h-9 w-full grid-cols-[2.5rem_1fr_2.5rem] items-center gap-3 rounded-control px-2 text-sm",
                "transition-colors duration-(--dur-1) ease-out",
                "enabled:hover:bg-paper-sunk disabled:cursor-default",
                on && "bg-tea-soft/70 enabled:hover:bg-tea-soft",
              )}
            >
              <span className="inline-flex items-center gap-1 tabular-nums text-ink-2">
                {n}
                <span className="sr-only">{n === 1 ? " star:" : " stars:"}</span>
                <StarIcon aria-hidden weight="fill" size={12} className="text-tea" />
              </span>
              <span aria-hidden className="relative h-2 overflow-hidden rounded-full bg-paper-sunk">
                <motion.span
                  className="absolute inset-0 origin-left rounded-full bg-tea"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: ratio }}
                  viewport={{ once: true }}
                  transition={{ duration: dur[4], ease: ease.out, delay: i * 0.04 }}
                />
              </span>
              <span className={cn("text-right tabular-nums", on ? "font-semibold text-ink" : "text-ink-3")}>
                {formatNumber(count)}
                <span className="sr-only">{count === 1 ? " rating" : " ratings"}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ReviewSkeletons() {
  return (
    <div aria-busy="true" className="divide-y divide-line">
      <span className="sr-only">Loading reviews</span>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="grid grid-cols-[auto_1fr] gap-x-4 py-6">
          <Skeleton shape="circle" className="size-10" />
          <div className="flex flex-col gap-2.5">
            <Skeleton shape="text" className="h-4 w-40" />
            <Skeleton shape="text" className="h-3 w-24" />
            <TextSkeleton lines={3} className="mt-2 max-w-[60ch]" />
          </div>
        </div>
      ))}
    </div>
  );
}

const ReviewsContainer = ({
  book,
  review,
  myData,
  signedIn,
}: {
  book: PageBook;
  review: SimpleBookPageReview;
  myData: PageMyData;
  signedIn: boolean;
}) => {
  const [stars, setStars] = useState<number | null>(null);
  const { user } = useUser();
  const dispatch = useAppDispatch();
  const requireSignIn = useRequireSignIn();
  const hasReviewed = useAppSelector((s) => s.ui.hasReviewed);
  const listTop = useRef<HTMLDivElement>(null);
  // The signed-in user is known only in the browser.
  const mounted = useMounted();

  const total = STARS.reduce((sum, n) => sum + (review[String(n) as keyof SimpleBookPageReview] || 0), 0);
  const average = total > 0 ? STARS.reduce((s, n) => s + n * (review[String(n) as keyof SimpleBookPageReview] || 0), 0) / total : 0;

  const list = usePaginated<ReviewItemData>({
    pageSize: PAGE_SIZE,
    deps: [book._id, stars, book.numberOfReviews, myData.review?._id ?? null],
    fetcher: async ({ limit, skip }) => {
      const res = unwrap(
        await getApiJson<ReviewsRes>(routes.book.review.all(limit, skip, "stars:desc", null, false, stars, book._id)),
      );
      return { items: res.reviews, total: res.count };
    },
  });

  const own = myData.review ?? null;
  const items = list.items.filter((r) => !(own && user && r.user._id === user._id));
  const canWrite = !own && hasReviewed !== book._id;
  const reason = typeof myData.canReview === "string" ? myData.canReview : null;

  const writeAction = canWrite ? (
    !signedIn || myData.canReview === true ? (
      <Button
        variant="secondary"
        leftIcon={<PencilSimpleLineIcon />}
        onClick={() => {
          if (!requireSignIn()) return;
          dispatch(setModal({ active: true, type: "review-book", data: book._id }));
        }}
      >
        Write a review
      </Button>
    ) : reason ? (
      <p className="max-w-[34ch] text-sm text-ink-3 text-pretty md:text-right">{reason.replace(/\.?$/, ".")}</p>
    ) : null
  ) : null;

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-[calc(var(--topbar-h)+1.5rem)]">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <h2 id="reviews-title" className="font-display text-h3 text-ink md:text-[1.625rem] md:leading-[1.2]">
          Reviews
        </h2>
        {writeAction}
      </div>

      <div className="grid gap-6 rounded-card border border-line bg-card p-5 sm:grid-cols-[11rem_1fr] sm:gap-8 md:p-6">
        <div className="flex items-center gap-4 sm:flex-col sm:items-start sm:justify-center sm:gap-2">
          <p className="font-display text-[3.25rem] leading-none text-ink tabular-nums">
            {total > 0 ? average.toFixed(1) : "–"}
          </p>
          <div className="flex flex-col gap-1">
            <Rating value={average} size="lg" />
            <p className="text-sm text-ink-3">{total > 0 ? pluralize(total, "rating") : "No ratings yet"}</p>
          </div>
        </div>
        <Histogram review={review} total={total} selected={stars} onSelect={setStars} />
      </div>

      {total > 0 && (
        <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Show reviews with">
          <Tag title="All" slug="all" href={null} size="sm" selected={stars === null} onClick={() => setStars(null)} />
          {STARS.map((n) => (
            <Tag
              key={n}
              title={`${n} ${n === 1 ? "star" : "stars"}`}
              slug={String(n)}
              href={null}
              size="sm"
              selected={stars === n}
              onClick={() => setStars(stars === n ? null : n)}
            />
          ))}
        </div>
      )}

      {own && user && mounted && (stars === null || stars === own.stars) && (
        <ReviewItem
          className="mt-6"
          own={{ status: own.status }}
          review={{
            _id: own._id,
            stars: own.stars,
            reviewText: own.reviewText,
            user: { _id: user._id, name: user.name, avatar: user.avatar },
          }}
        />
      )}

      <div ref={listTop} className="mt-2 scroll-mt-[calc(var(--topbar-h)+1.5rem)]">
        <AnimatePresence mode="wait" initial={false}>
          {list.status === "loading" ? (
            <motion.div key="loading" {...fade}>
              <ReviewSkeletons />
            </motion.div>
          ) : list.status === "error" ? (
            <motion.div key="error" {...fade} className="pt-6">
              <ErrorState
                compact
                title="We could not load the reviews."
                description={list.error}
                onRetry={list.refetch}
              />
            </motion.div>
          ) : list.status === "empty" || (items.length === 0 && list.page === 0) ? (
            <motion.div key={`empty-${stars}`} {...fade} className="pt-6">
              <EmptyState
                size="inline"
                as="h3"
                title={stars ? `No ${stars}-star reviews.` : "No written reviews yet."}
                description={
                  stars
                    ? "Try another rating, or show them all."
                    : canWrite && (myData.canReview === true || !signedIn)
                      ? "Be the first to say what you thought."
                      : "Reviews appear here once readers write them."
                }
                action={
                  stars ? (
                    <Button variant="secondary" onClick={() => setStars(null)}>
                      Show all reviews
                    </Button>
                  ) : undefined
                }
              />
            </motion.div>
          ) : (
            <motion.ul
              key={`list-${stars}-${list.page}`}
              className={cn("divide-y divide-line transition-opacity duration-(--dur-2)", list.isRefreshing && "opacity-60")}
            >
              {items.map((r, i) => (
                <motion.li key={r._id} {...listItem(i)}>
                  <ReviewItem review={r} />
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {list.pageCount > 1 && (list.status === "ready" || list.isRefreshing) && (
        <Pagination
          className="mt-6"
          page={list.page}
          pageCount={list.pageCount}
          onPageChange={list.setPage}
          disabled={list.isRefreshing}
          scrollTarget={listTop}
          aria-label="Review pages"
        />
      )}
    </section>
  );
};

export default ReviewsContainer;
