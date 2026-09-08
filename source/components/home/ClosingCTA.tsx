import Link from "next/link";

const ClosingCTA = () => {
  return (
    <div className="w-full py-20 sm:py-28">
      <div className="px-6 md:px-10 xl:px-16 max-w-[1920px] mx-auto text-center">
        <h2 className="font-bold font-proxima text-2xl sm:text-3xl lg:text-4xl text-balance">
          Your next favourite book is <span className="text-highlight">waiting</span>.
        </h2>
        <Link
          href="/books"
          className="inline-block mt-8 bg-highlight hover:bg-highlight-dark px-12 py-3 rounded-xl"
        >
          Browse Books
        </Link>
      </div>
    </div>
  );
};
export default ClosingCTA;
