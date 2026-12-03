import { PageShell } from "@/source/components/ui";
import { BackSoon } from "./BackSoon";
import { CatalogueError } from "./CatalogueError";
import { FeaturedShelf } from "./FeaturedShelf";
import { ForAuthors } from "./ForAuthors";
import { Hero } from "./Hero";
import { JustShelved } from "./JustShelved";
import { LendingSteps } from "./LendingSteps";
import { MineProvider } from "./MineProvider";
import { ShelfTags } from "./ShelfTags";
import type { HomeData } from "./types";
import { YourDesk } from "./YourDesk";

/**
 * The home page. Server-rendered from one cached `/book/home` call; the
 * reader's own data (ownership ribbons, "Your desk") loads after hydration.
 */
export function HomePage({ data }: { data: HomeData }) {
  const prices = [...data.featured, ...data.newArrivals]
    .map((b) => b.price)
    .filter((p): p is number => typeof p === "number" && p > 0);
  const minPrice = prices.length ? Math.min(...prices) : null;
  const failed = data.status === "error";
  // One empty state for an empty library, not one per shelf; a missing
  // featured shelf is simply left out when newer books exist.
  const noBooks = data.featured.length === 0 && data.newArrivals.length === 0;

  return (
    <PageShell width="full" padded={false}>
      <MineProvider>
        <Hero books={data.hero} dates={data.dates} />
        <YourDesk />
        {failed ? (
          <CatalogueError />
        ) : (
          (data.featured.length > 0 || noBooks) && <FeaturedShelf books={data.featured} />
        )}
        <LendingSteps dates={data.dates} minPrice={minPrice} />
        {!failed && (
          <>
            {data.newArrivals.length > 0 && <JustShelved books={data.newArrivals} />}
            <ShelfTags tags={data.tags} />
            <BackSoon books={data.backSoon} />
          </>
        )}
        <ForAuthors />
      </MineProvider>
    </PageShell>
  );
}

export default HomePage;
