"use client";
import { BrowseBooksData } from "@/source/types/misc";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { FaCircleChevronLeft, FaCircleChevronRight } from "react-icons/fa6";
import Swiper2 from "swiper";
import { Swiper, SwiperSlide, useSwiper } from "swiper/react";
import FeaturedBook, { FeaturedBookSkeleton } from "./FeaturedBook";

type BooksCarouselProps = {
  heading: string;
  accent: string;
  data: BrowseBooksData;
  emptyMessage?: string;
};

const BooksCarousel = ({
  heading,
  accent,
  data,
  emptyMessage = "There are no books to show here yet",
}: BooksCarouselProps) => {
  const [swiper, setSwiper] = useState<Swiper2 | null>(null);
  const [swiperConfig, setSwiperConfig] = useState({
    isBeginning: true,
    isEnd: true,
  });

  const hasBooks = data.available && data.books.length >= 1;

  return (
    <div className="w-full">
      <div className="px-6 md:px-10 xl:px-16 max-w-[1920px] mx-auto">
        <h2 className="font-bold font-proxima text-2xl sm:text-3xl lg:text-4xl text-balance text-center">
          {heading} <span className="text-highlight">{accent}</span>
        </h2>
        <div className="mt-8">
          {hasBooks ? (
            <Swiper
              spaceBetween={200}
              slidesPerView={4}
              style={{ zIndex: 20 }}
              breakpoints={{
                0: { slidesPerView: 1, spaceBetween: 20 },
                640: { slidesPerView: 2, spaceBetween: 20 },
                1024: { slidesPerView: 3, spaceBetween: 20 },
                1400: { slidesPerView: 4, spaceBetween: 20 },
              }}
            >
              {data.books.map((book) => (
                <SwiperSlide
                  style={{ height: "auto", display: "flex" }}
                  key={book._id + "ljsdf"}
                >
                  <FeaturedBook book={book} mine={data.mine[book._id] || null} />
                </SwiperSlide>
              ))}
              <SwiperSetup
                setSwiper={setSwiper}
                setSwiperConfig={setSwiperConfig}
              />
            </Swiper>
          ) : data.loading ? (
            <div className="flex w-full flex-1 justify-center gap-5">
              <FeaturedBookSkeleton className="" />
              <FeaturedBookSkeleton className="max-sm:hidden" />
              <FeaturedBookSkeleton className="max-lg:hidden" />
              <FeaturedBookSkeleton className="max-1_5xl:hidden" />
            </div>
          ) : (
            <div className="flex w-full flex-1 items-center justify-center py-16 px-6">
              <p className="text-center text-lg text-balance">
                {data.error || emptyMessage}
              </p>
            </div>
          )}
          {hasBooks && (
            <>
              <button
                onClick={() => swiper?.slidePrev?.()}
                disabled={swiperConfig?.isBeginning}
                className="w-6 pr-0.5 sm:pr-1 text-base sm:text-2xl flex items-center justify-end cursor-pointer absolute top-1/2 -translate-y-1/2 -left-6"
              >
                <FaCircleChevronLeft />
              </button>
              <button
                onClick={() => swiper?.slideNext?.()}
                disabled={swiperConfig?.isEnd}
                className="w-6 pl-0.5 sm:pl-1 text-base sm:text-2xl flex items-center justify-start cursor-pointer absolute top-1/2 -translate-y-1/2 -right-6"
              >
                <FaCircleChevronRight />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
export default BooksCarousel;

const SwiperSetup = ({
  setSwiperConfig,
  setSwiper,
}: {
  setSwiperConfig: Dispatch<
    SetStateAction<{
      isBeginning: boolean;
      isEnd: boolean;
    }>
  >;
  setSwiper: Dispatch<SetStateAction<Swiper2 | null>>;
}) => {
  const swiper = useSwiper();

  useEffect(() => {
    setSwiper(swiper);
    setSwiperConfig({ isBeginning: swiper?.isBeginning, isEnd: swiper?.isEnd });
    swiper.on("slideChange", (swipe) => {
      setSwiperConfig({ isBeginning: swipe.isBeginning, isEnd: swipe.isEnd });
      setSwiper(swiper);
    });
  }, [swiper, setSwiperConfig, setSwiper]);

  return <></>;
};
