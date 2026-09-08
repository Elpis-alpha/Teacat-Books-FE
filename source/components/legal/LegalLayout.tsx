import { format } from "date-fns";
import { ReactNode } from "react";
import { NormalPage } from "../reusable/SimplePages";

const LegalLayout = ({
  title,
  updated,
  children,
}: {
  title: string;
  updated: Date;
  children: ReactNode;
}) => {
  return (
    <NormalPage usePhysicalNavBar includePadding useStart>
      <div className="max-w-[820px] mx-auto w-full py-6">
        <h1 className="font-proxima font-bold text-3xl sm:text-4xl">{title}</h1>
        <p className="pt-2 opacity-60 text-sm">
          Last updated {format(updated, "PPP")}
        </p>
        {/* <div className="pt-4 opacity-80 text-sm bg-white/5 rounded-xl p-4">
          This is a plain-language template provided as a starting point. Have it
          reviewed by a qualified professional before relying on it.
        </div> */}
        <div className="pt-2">{children}</div>
      </div>
    </NormalPage>
  );
};
export default LegalLayout;

export const LegalHeading = ({ children }: { children: ReactNode }) => (
  <h2 className="font-proxima font-bold text-xl sm:text-2xl mt-10 mb-3">
    {children}
  </h2>
);

export const LegalText = ({ children }: { children: ReactNode }) => (
  <p className="mt-3 opacity-90 leading-relaxed">{children}</p>
);

export const LegalList = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc pl-6 mt-3 space-y-1.5 opacity-90">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);
