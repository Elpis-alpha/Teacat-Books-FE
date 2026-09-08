import Link from "next/link";

const steps = [
  {
    n: "1",
    title: "Find your next read",
    body: "Search the catalogue or filter by genre, rating, price, and what's on the shelf right now.",
  },
  {
    n: "2",
    title: "Borrow or buy",
    body: "Borrow a copy free for a set period, or buy it once and keep it in your library for good.",
  },
  {
    n: "3",
    title: "Read anywhere",
    body: "Open the built-in reader on any device, set it up how you like, and pick up where you left off.",
  },
];

const HowItWorks = () => {
  return (
    <div className="w-full py-16 sm:py-24">
      <div className="px-6 md:px-10 xl:px-16 max-w-[1920px] mx-auto">
        <h2 className="font-bold font-proxima text-2xl sm:text-3xl lg:text-4xl text-balance text-center">
          How It <span className="text-highlight">Works</span>
        </h2>
        <div className="pt-12 sm:pt-16 grid gap-12 slg:gap-8 slg:grid-cols-3">
          {steps.map((step) => (
            <div
              key={step.n}
              className="pt-14 sm:pt-16 text-center slg:text-left"
            >
              <span
                aria-hidden
                className="pointer-events-none select-none absolute -top-2 left-1/2 -translate-x-1/2 slg:left-0 slg:translate-x-0 font-miller font-bold leading-none text-highlight/25 text-[120px] sm:text-[150px]"
              >
                {step.n}
              </span>
              <h3 className="relative z-10 font-proxima font-bold text-xl sm:text-2xl">
                {step.title}
              </h3>
              <p className="relative z-10 pt-2 text-base sm:text-lg opacity-90 max-w-[420px] mx-auto slg:mx-0">
                {step.body}
              </p>
            </div>
          ))}
        </div>
        <div className="pt-10 text-center">
          <Link
            href="/books"
            className="inline-block bg-highlight hover:bg-highlight-dark px-10 py-2.5 rounded-xl"
          >
            Browse Books
          </Link>
        </div>
      </div>
    </div>
  );
};
export default HowItWorks;
