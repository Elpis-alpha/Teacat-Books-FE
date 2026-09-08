import {
  FaBookmark,
  FaFeatherAlt,
  FaInfinity,
  FaPalette,
  FaRegClock,
  FaRegStar,
} from "react-icons/fa";
import LazyImage from "../reusable/LazyImage";

const pillars = [
  {
    src: "borrow",
    alt: "Borrow books",
    title: "Borrow Books",
    body: "Save money by borrowing books for a limited time period.",
  },
  {
    src: "buy",
    alt: "Buy books",
    title: "Buy Books",
    body: "Skip the wait for borrowing by purchasing a book.",
  },
  {
    src: "track",
    alt: "Track orders",
    title: "Track Orders",
    body: "Keep track of your purchases and borrowed books in one place.",
  },
];

const benefits = [
  {
    Icon: FaRegClock,
    title: "Fair hold periods",
    body: "Clear, upfront borrowing windows with no surprise charges.",
  },
  {
    Icon: FaInfinity,
    title: "Buy once, keep it",
    body: "Books you purchase stay in your library for good.",
  },
  {
    Icon: FaPalette,
    title: "A reader you can tune",
    body: "Set the font, size, spacing, and colours to suit your eyes.",
  },
  {
    Icon: FaBookmark,
    title: "Bookmarks that travel",
    body: "Pick up on any device, right where you stopped reading.",
  },
  {
    Icon: FaFeatherAlt,
    title: "Back independent authors",
    body: "Your borrows and purchases go straight to the people writing.",
  },
  {
    Icon: FaRegStar,
    title: "Reviews from real readers",
    body: "Honest ratings and write-ups to help you choose your next book.",
  },
];

const WhyChooseUS = () => {
  return (
    <div className="w-full py-16 sm:py-24">
      <div className="px-6 md:px-10 xl:px-16 max-w-[1920px] mx-auto">
        <h2 className="font-bold font-proxima text-2xl sm:text-3xl lg:text-4xl text-balance text-center">
          Why Choose <span className="text-highlight">Teacat Books?</span>
        </h2>

        <div className="pt-12 sm:pt-16 grid gap-6 slg:gap-8 slg:grid-cols-3">
          {pillars.map((pillar) => (
            <div
              key={pillar.src}
              className="bg-sub-bg rounded-3xl p-8 sm:p-10 text-center text-balance shadow-2xl"
            >
              <LazyImage
                highSizeSrc={`/images/${pillar.src}.png`}
                lowSizeSrc={`/images/small/${pillar.src}.png`}
                alt={pillar.alt}
                className="rounded-full w-[130px] mx-auto object-cover"
              />
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-proxima font-bold mt-4">
                {pillar.title}
              </h3>
              <p className="pt-1.5 text-base sm:text-lg lg:text-xl">
                {pillar.body}
              </p>
            </div>
          ))}
        </div>

        <div className="pt-6 slg:pt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ Icon, title, body }) => (
            <div
              key={title}
              className="bg-white/5 rounded-2xl p-6 flex items-start gap-4"
            >
              <Icon className="text-highlight text-2xl mt-1 shrink-0" />
              <div>
                <h4 className="font-proxima font-bold text-lg">{title}</h4>
                <p className="pt-1 opacity-90">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
export default WhyChooseUS;
