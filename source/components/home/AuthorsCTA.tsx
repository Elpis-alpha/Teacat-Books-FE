"use client";
import { useAppSelector } from "@/source/store/hooks";
import Link from "next/link";
import ClientRender from "../reusable/ClientRender";

const AuthorsCTA = () => {
  const { available, loading, data: userData } = useAppSelector(
    (state) => state.user
  );

  let href = "/signin";
  let label = "Sign in to publish";
  if (available && userData) {
    if (userData.author?.status === "approved") {
      href = "/author";
      label = "Go to author tools";
    } else {
      href = "/profile";
      label = "Start publishing";
    }
  }

  return (
    <div className="w-full bg-sub-bg">
      <div className="px-6 md:px-10 xl:px-16 max-w-[1920px] mx-auto py-16 sm:py-24 flex flex-col slg:flex-row slg:items-center slg:justify-between gap-8 text-center slg:text-left">
        <div className="max-w-[640px] mx-auto slg:mx-0">
          <h2 className="font-bold font-proxima text-2xl sm:text-3xl lg:text-4xl text-balance">
            Written something? <span className="text-highlight">Publish it.</span>
          </h2>
          <p className="pt-3 text-base sm:text-lg opacity-90">
            Apply to become an author, submit your book for review, and reach
            readers who borrow and buy directly from you.
          </p>
        </div>
        <ClientRender initial={null}>
          {!loading && (
            <Link
              href={href}
              className="self-center slg:self-auto shrink-0 bg-highlight hover:bg-highlight-dark px-10 py-2.5 rounded-xl"
            >
              {label}
            </Link>
          )}
        </ClientRender>
      </div>
    </div>
  );
};
export default AuthorsCTA;
