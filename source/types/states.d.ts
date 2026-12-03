/**
 * Ticket status. `processing`: an admin approval is running (EPUB processing
 * can take a minute); show it like pending, with no cancel or approve actions.
 */
export type TicketStatus = "pending" | "processing" | "approved" | "rejected" | "cancelled";

export interface AuthorTicket {
  action: "become-author" | "remove-author";
  author:
    | string
    | {
        _id: string;
        username: string;
        avatar: string;
      };
  messageForReviewer: string;
  status: TicketStatus;

  reviewer?: string;
  reviewerFeedback?: string;
  dateReviewed?: Date;
  wallet?: string;

  createdAt: string;
  updatedAt: string;
}

export interface OneUser {
  id: string;
  name: string;
  avatar: string;
  bio: string;
  isAuthor: boolean;
  isAdmin: boolean;
  mail: string;
  twitter: {
    active: boolean;
    id?: string;
    username?: string;
  };
  discord: {
    active: boolean;
    id?: string;
    username?: string;
  };
  /** Member since (`GET /user/get-one`). */
  createdAt?: string;
  /** Approved authors only (`GET /user/get-one`). */
  authorStats?: AuthorStats;
  /** `GET /user/search-user`: listed books they authored (0 for non-authors). */
  booksCount?: number;
}

export interface AuthorStats {
  /** Listed (not withdrawn) books. */
  books: number;
  reviews: number;
  averageRating: number;
}

/** `GET /user/get-me` top-level `stats`. */
export interface UserStats {
  /** Loans ever started. */
  borrowed: number;
  bought: number;
  /** Reviews in any status. */
  reviews: number;
}

export interface BookTicketInterface {
  _id: string;
  ticketNumber: number;
  action:
    | "new-book"
    | "update-image"
    | "update-meta"
    | "update-text"
    | "delete-book"
    | "update-tags";

  author: string | { _id: string; name: string; avatar: string };

  bookID?: string;
  cachedBookName?: string;

  messageForReviewer: string;
  reviewerFeedback?: string;
  status: TicketStatus;
  dateReviewed?: string;

  newBook?: TicketNewBook;
  updateImage?: {
    imageType: "main" | "cover";
    oldImageURL: string;
    newImageURL: string;
  };
  updateMeta?: {
    textType: "title" | "description";
    oldText: string;
    newText: string;
  };
  updateText?: {
    oldEpubURL: string;
    newEpubURL: string;
  };
  updateTags?: {
    oldTags: TagType[];
    newTags: TagType[];
  };

  createdAt: string;
  updatedAt: string;
}

export interface AuthorTicketInterface {
  _id: string;
  ticketNumber: number;
  action: "become-author" | "remove-author";
  author: string | { _id: string; name: string; avatar: string };
  messageForReviewer: string;
  status: TicketStatus;

  reviewer?: string;
  reviewerFeedback?: string;
  dateReviewed?: string;
  wallet?: string;

  createdAt: string;
  updatedAt: string;
}

export interface TicketNewBook {
  title: string;
  description: string;
  price: number;
  borrowableCopies: number;
  mainImage: string;
  coverImage: string;
  epubURL?: string;
  allowsLLM: boolean;
  wallet: string;
}

export interface BookInterface {
  _id: string;

  author: string | { _id: string; name: string; avatar: string };
  title: string;
  description: string;
  tags?: TagType[];
  price: number;
  mediaIDLength: number;

  mainImage: string;
  coverImage: string;

  featured?: boolean;

  epubUpdatedAt: Date;
  epubURL?: string;

  wordCount: number;
  isCompleted: boolean;

  helioPayLinkID: string;

  totalCopies: number;
  availableCopies: number;

  numberOfReviews: number;
  sumOfReviews: number;
  averageRating: number;

  allowsLLM: boolean;

  /** `GET /book/one` only. */
  totalChapters?: number;
  /** `GET /book/one` only: withdrawn books are visible to buyers, the author and admins. */
  withdrawn?: boolean;
  /** Lists (`/book/all`, `/book/home`, `/book/mine`): set on the caller's current loan only. */
  myData?: { dueDate?: string };
  /** Earliest due date of a borrowed copy when none is free (`/book/home` backSoon). */
  nextDueBack?: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface BookReviewInterface {
  _id: string;

  /** Admin pending list (`/book/reviews?isAdminRequest=true`) also has `mainImage`. */
  book: string | { _id: string; title: string; mainImage?: string };
  user: string | SimpleUser;

  stars: number;
  reviewText?: string;
  status: "pending" | "approved" | "rejected";

  createdAt: string;
  updatedAt: string;
}

export interface BookReviewNormalInterface {
  _id: string;
  reviewText: string;
  stars: number;
  user: {
    _id: string;
    name: string;
    avatar: string;
    isAdmin: boolean;
    isAuthor: boolean;
  };
}

export interface SimpleBookPageReview {
  "5": number;
  "4": number;
  "3": number;
  "2": number;
  "1": number;
  "has-text": number;
}

export interface SimpleBookPageMyData {
  bought?: {
    _id: string;
    createdAt: string;
  };
  borrowed?: {
    copyNumber: number;
    holdStartDate?: string;
    holdEndDate?: string;
  };
  canReview?: true | string;
  epubURL?: string;
}

export interface SimpleUser {
  _id: string;
  name: string;
  avatar: string;
  bio?: string;
}

export interface BookCopyInterface {
  _id: string;
  book: string;
  copyNumber: number;

  holder?: string | SimpleUser;
  holdStartDate?: string;
  holdEndDate?: string;
  cooldownReleaseDate?: string;

  createdAt: string;
  updatedAt: string;
}

export interface MyBookPageData {
  borrowed: {
    copy: BookCopyInterface;
    book: BookInterface;
  } | null;
  bought: {
    book: BookInterface;
    bought: {
      _id: string;
      createdAt: string;
    };
    epubURL?: string;
  }[];
}

export interface ReadInterface {
  _id: string;
  text: string;
  title: number;
  chapterNumber: number;
}

export interface ChapterInterface {
  _id: string;
  chapterNumber: number;
  title: string;
}

export interface PreChapterInterface {
  _id: string;
  chapterNumber: number;
  title: string;
  text: string;
}

export type ChapterClientInterface =
  | {
      _id: string;
      chapterNumber: number;
      title: string;
      bookmarked: boolean;
      loading: boolean;
    }
  | {
      _id: string;
      chapterNumber: number;
      title: string;
      bookmarked: boolean;
      text: string;
    };

export interface ReadingSessionInterface {
  _id: string;
  book: string;
  user: string;

  currentChapter: number;
  chapterProgressPercent: number;
  lastReadAt: string;

  createdAt: string;
  updatedAt: string;
}

export interface TagType {
  title: string;
  slug: string;
}
