import { ImageResponse } from "next/og";
import { ogCat, ogFonts, ogImageUrl, remoteImage } from "@/app/_og/assets";
import { getOgUser } from "@/app/_og/data";
import ProfileCard from "@/app/_og/ProfileCard";
import SiteCard from "@/app/_og/SiteCard";
import { OG_HEADERS, OG_HEADERS_DEGRADED, OG_SIZE } from "@/app/_og/theme";

export const alt = "Author portrait, name and books on Teacat Books";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ userID: string }> }) {
  const { userID } = await params;
  const res = await getOgUser(userID);
  if (!res) {
    return new ImageResponse(<SiteCard cat={ogCat} />, { ...size, fonts: ogFonts(), headers: OG_HEADERS_DEGRADED });
  }

  const { user, books, count } = res;
  const shelfBooks = books.slice(0, 3);
  const [avatar, ...covers] = await Promise.all([
    remoteImage(ogImageUrl(user.avatar, 340, "1:1")),
    ...shelfBooks.map((b) => remoteImage(ogImageUrl(b.mainImage, 280, "2:3"))),
  ]);

  return new ImageResponse(
    <ProfileCard
      cat={ogCat}
      person={{
        name: user.name,
        avatar,
        isAuthor: !!user.isAuthor,
        bookCount: count || user.authorStats?.books || 0,
        reviews: user.authorStats?.reviews ?? 0,
        averageRating: user.authorStats?.averageRating ?? 0,
        shelf: shelfBooks.map((b, i) => ({ title: b.title, cover: covers[i] })),
      }}
    />,
    { ...size, fonts: ogFonts(), headers: OG_HEADERS },
  );
}
