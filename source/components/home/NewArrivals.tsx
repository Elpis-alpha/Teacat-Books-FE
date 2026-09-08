"use client";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { BrowseBooksData } from "@/source/types/misc";
import { useEffect, useState } from "react";
import BooksCarousel from "./BooksCarousel";

const NewArrivals = () => {
  const [data, setData] = useState<BrowseBooksData>({
    available: false,
    loading: true,
    error: "Failed to fetch books",
    books: [],
    mine: {},
  });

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
          routes.book.all(12, 0, "createdAt:desc", null, null, null, null)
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
    <div className="w-full py-16 sm:py-24">
      <BooksCarousel
        heading="New"
        accent="Arrivals"
        data={data}
        emptyMessage="No new books have landed just yet"
      />
    </div>
  );
};
export default NewArrivals;
