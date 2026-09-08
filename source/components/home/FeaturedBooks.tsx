"use client";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { BrowseBooksData } from "@/source/types/misc";
import { useEffect, useState } from "react";
import BooksCarousel from "./BooksCarousel";

const FeaturedBooks = () => {
  const [data, setData] = useState<BrowseBooksData>({
    available: false,
    loading: true,
    error: "Failed to fetch books",
    books: [],
    mine: {},
  });

  // initial fetch
  useEffect(() => {
    const fetchBooks = async () => {
      setData({
        available: false,
        loading: true,
        error: "Failed to fetch books",
        books: [],
        mine: {},
      });

      try {
        const response = await getApiJson(
          routes.book.all(20, 0, "numberOfReviews:desc", null, null, null, "true")
        );
        if (response.error || !response.books) {
          setData({
            available: false,
            loading: false,
            error: response.errorMessage || "Failed to fetch books",
            books: [],
            mine: {},
          });
        } else {
          const mine: BrowseBooksData["mine"] = {};
          if (
            typeof response.borrowedBook === "object" &&
            response.borrowedBook
          ) {
            mine[response.borrowedBook?.book] = "borrowed";
          }
          if (
            typeof response.boughtBooks === "object" &&
            Array.isArray(response.boughtBooks)
          ) {
            response.boughtBooks?.forEach?.((book) => {
              if (book) mine[book?.book] = "bought";
            });
          }

          setData({
            available: true,
            loading: false,
            error: "",
            books: response.books,
            mine: mine,
          });
        }
      } catch (e) {
        console.error(e);
        setData({
          available: false,
          loading: false,
          error: "Failed to fetch books",
          books: [],
          mine: {},
        });
      }
    };

    fetchBooks();
  }, []);

  return (
    <div className="w-full pt-40 pb-10">
      <BooksCarousel
        heading="Featured"
        accent="Books"
        data={data}
        emptyMessage="There are no featured books at the moment"
      />
    </div>
  );
};
export default FeaturedBooks;
