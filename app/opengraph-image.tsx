import { ImageResponse } from "next/og";
import { ogCat, ogFonts } from "./_og/assets";
import SiteCard from "./_og/SiteCard";
import { OG_HEADERS, OG_SIZE } from "./_og/theme";

export const alt = "Teacat Books: every copy has a number. A lending library for independent fiction.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(<SiteCard cat={ogCat} />, { ...size, fonts: ogFonts(), headers: OG_HEADERS });
}
