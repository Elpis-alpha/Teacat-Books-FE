import { backendLocation as BE } from "../config";
import { generateLSSB } from "./misc";

/** Encode one query value. */
const q = (value: string | number | boolean) => encodeURIComponent(String(value));
const tt = (val: boolean) => (val ? "true" : "false");

/** `&key=value` for every defined, non-null, non-empty value. */
const params = (record: Record<string, string | number | boolean | null | undefined>) =>
  Object.entries(record)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `&${k}=${q(v as string | number | boolean)}`)
    .join("");

export type BookStatusFilter = null | "new-books" | "completed-books" | "ongoing-books";

/** Options for `routes.book.list()`. All optional except paging. */
export type BookListQuery = {
  limit: number;
  skip: number;
  /** `field:dir`, e.g. `createdAt:desc`. */
  sort?: string;
  status?: BookStatusFilter;
  author?: string | null;
  text?: string | null;
  featured?: boolean | null;
  /** Tag slugs (any-of). */
  slugs?: string[];
  /** Only books with a copy on the shelf now. */
  available?: boolean | null;
  /** 1–5. */
  minRating?: number | null;
  maxPrice?: number | null;
};

const bookList = ({
  limit,
  skip,
  sort = "createdAt:desc",
  status,
  author,
  text,
  featured,
  slugs,
  available,
  minRating,
  maxPrice,
}: BookListQuery) =>
  `${BE}/book/all${generateLSSB(limit, skip, sort)}${params({
    status,
    author,
    text,
    featured: featured ? "true" : null,
    slugs: slugs && slugs.length > 0 ? slugs.join(" -||- ") : null,
    available: available ? "true" : null,
    minRating,
    maxPrice,
  })}`;

const routes = {
  user: {
    me: `${BE}/user/get-me`,
    edit: `${BE}/user/edit-user`,
    logout: `${BE}/user/logout`,
    /** Revoke every session of the user. */
    logoutAll: `${BE}/user/logout-all`,
    getSigninOtp: `${BE}/user/password-auth`,
    signin: `${BE}/user/otp-auth`,
    getResetOtp: `${BE}/user/forget-password`,
    /** Body `{ email, otp, newPassword }` (see api-additions.md). */
    reset: `${BE}/user/forget-password-otp`,
    changePassword: `${BE}/user/change-password`,

    uploadAvatar: `${BE}/user/upload-image`,
    resetAvatar: `${BE}/user/reset-image`,
    removeAuthorStatus: `${BE}/user/remove-author-status`,
    one: (userID: string) => `${BE}/user/get-one?userID=${q(userID)}`,
    /** Past loans, newest first: `{ history, count }`. */
    borrowHistory: (limit: number, skip: number) =>
      `${BE}/user/borrow-history?limit=${q(limit)}&skip=${q(skip)}`,
    all: (
      limit: number,
      skip: number,
      sort: string,
      authorsOnly: boolean,
      search: string | null,
    ) =>
      `${BE}/user/search-user${generateLSSB(limit, skip, sort)}&authors=${tt(
        authorsOnly,
      )}${params({ search })}`,
  },

  oauth: {
    twitter: `${BE}/oauth/twitter`,
    discord: `${BE}/oauth/discord`,
    google: `${BE}/oauth/google`,
    twitterLogin: `${BE}/oauth/twitter/login`,
    discordLogin: `${BE}/oauth/discord/login`,
    googleLogin: `${BE}/oauth/google/login`,
    twitterDisconnect: `${BE}/oauth/twitter/disconnect`,
    discordDisconnect: `${BE}/oauth/discord/disconnect`,
  },

  ticket: {
    /** Desk overview counts for authors and admins. */
    summary: `${BE}/ticket/summary`,
    author: {
      create: `${BE}/ticket/author/create`,
      cancel: `${BE}/ticket/author/cancel`,
      myTicket: `${BE}/ticket/author/my-ticket`,
      tickets: (
        limit: number,
        skip: number,
        sort: string,
        showReviewed: boolean,
        showAll: boolean,
        ticketNumber?: number,
      ) =>
        `${BE}/ticket/author/tickets${generateLSSB(
          limit,
          skip,
          sort,
        )}&showReviewed=${tt(showReviewed)}&showAll=${tt(showAll)}${params({
          ticketNumber: typeof ticketNumber === "number" ? ticketNumber : null,
        })}`,
    },
    book: {
      newBook: `${BE}/ticket/book/create-new-book-ticket`,
      updateImage: `${BE}/ticket/book/create-update-image-ticket`,
      updateBook: `${BE}/ticket/book/create-update-text-ticket`,
      updateMeta: `${BE}/ticket/book/create-update-meta-ticket`,
      updateTags: `${BE}/ticket/book/create-update-tags-ticket`,
      deleteBook: `${BE}/ticket/book/create-delete-book-ticket`,
      get: (
        limit: number,
        skip: number,
        sort: string,
        showReviewed: boolean,
        showAll: boolean,
        ticketNumber?: number,
      ) =>
        `${BE}/ticket/book/tickets${generateLSSB(
          limit,
          skip,
          sort,
        )}&showReviewed=${tt(showReviewed)}&showAll=${tt(showAll)}${params({
          ticketNumber: typeof ticketNumber === "number" ? ticketNumber : null,
        })}`,
      cancel: `${BE}/ticket/book/cancel`,
    },
    admin: {
      reviewAuthor: `${BE}/ticket/admin/review-author`,
      reviewBook: `${BE}/ticket/admin/review-book`,
      changeFeatured: `${BE}/ticket/admin/change-featured`,
    },
  },

  book: {
    borrow: `${BE}/book/borrow`,
    return: `${BE}/book/return`,
    /** Home page in one round trip: featured, newArrivals, popular, backSoon, tags, mine. */
    home: `${BE}/book/home`,
    /** Catalogue with an options object (preferred for new code). */
    list: bookList,
    /** Catalogue, positional form kept for existing call sites. */
    all: (
      limit: number,
      skip: number,
      sort: string,
      status: BookStatusFilter,
      author: string | null,
      text: string | null,
      featured: "true" | null,
      slugs?: string[],
      extra?: Pick<BookListQuery, "available" | "minRating" | "maxPrice">,
    ) =>
      bookList({
        limit,
        skip,
        sort,
        status,
        author,
        text,
        featured: featured === "true",
        slugs,
        ...extra,
      }),
    meta: (bookID: string) => `${BE}/book/meta?bookID=${q(bookID)}`,
    one: (bookID: string) => `${BE}/book/one?bookID=${q(bookID)}`,
    /** Same author first, then shared tags. Default limit 6. */
    related: (bookID: string, limit = 6) =>
      `${BE}/book/related?bookID=${q(bookID)}&limit=${q(limit)}`,
    /** Table of contents without text. */
    toc: (bookID: string) => `${BE}/book/toc?bookID=${q(bookID)}`,
    /** "Continue reading": sessions for books the user can open now. */
    reading: (limit = 6) => `${BE}/book/reading?limit=${q(limit)}`,
    /** POST `{ bookID, chapterNumber, percent }`. */
    progress: `${BE}/book/progress`,
    chapter: (bookID: string, chapterNumber: number) =>
      `${BE}/book/chapter?bookID=${q(bookID)}&chapterNumber=${q(chapterNumber)}`,
    currentChapter: `${BE}/book/current-chapter`,
    bookmark: `${BE}/book/bookmark`,
    copies: (
      limit: number,
      skip: number,
      sort: string,
      bookID: string,
      taken: boolean,
      userID: string | null,
    ) =>
      `${BE}/book/copies${generateLSSB(limit, skip, sort)}&bookID=${q(
        bookID,
      )}&taken=${tt(taken)}${params({ userID })}`,
    mine: (limit: number, skip: number, sort: string, onlyBought: boolean) =>
      `${BE}/book/mine${generateLSSB(limit, skip, sort)}&onlyBought=${tt(
        onlyBought,
      )}`,

    review: {
      review: `${BE}/book/review`,
      process: `${BE}/book/process-review`,
      all: (
        limit: number,
        skip: number,
        sort: string,
        status: null | "approved" | "pending" | "rejected",
        isAdminRequest: boolean,
        stars: number | null,
        bookID: string | null,
      ) =>
        `${BE}/book/reviews${generateLSSB(limit, skip, sort)}${params({
          status,
        })}&isAdminRequest=${tt(isAdminRequest)}${params({
          stars: stars || null,
          bookID,
        })}`,
    },
  },

  helio: {
    check: `${BE}/helio/check-payment`,
  },

  tag: {
    one: (tag: string) => `${BE}/tag/one?q=${q(tag)}`,
    search: (tag: string) => `${BE}/tag/search?q=${q(tag)}`,
    /** Tags with at least one visible book, by book count. */
    all: (limit = 30) => `${BE}/tag/all?limit=${q(limit)}`,
  },
};

export default routes;
