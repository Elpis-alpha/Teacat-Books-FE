import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Literata, Young_Serif } from "next/font/google";
import LocalFont from "next/font/local";
import AppProvider from "@/source/components/providers/AppProvider";
import { host } from "@/source/config";
import { THEME_COLORS, themeScript } from "@/source/lib/theme";
import "./styles/globals.css";

const display = Young_Serif({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--ff-display",
});

const sans = Instrument_Sans({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--ff-sans",
});

const reading = Literata({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--ff-reading",
});

// Kept as reader font options only.
const proxima = LocalFont({
  src: [
    { path: "../public/fonts/proxima.400.woff2", weight: "400" },
    { path: "../public/fonts/proxima.700.woff2", weight: "700" },
  ],
  display: "swap",
  variable: "--ff-proxima",
  preload: false,
});

const miller = LocalFont({
  src: [
    { path: "../public/fonts/miller.400.woff2", weight: "400" },
    { path: "../public/fonts/miller.700.woff2", weight: "700" },
  ],
  display: "swap",
  variable: "--ff-miller",
  preload: false,
});

const fonts = [display.variable, sans.variable, reading.variable, proxima.variable, miller.variable].join(" ");

function safeBase() {
  try {
    return new URL(host);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: safeBase(),
  title: {
    default: "Teacat Books: a lending library for independent fiction",
    template: "%s | Teacat Books",
  },
  description:
    "Borrow numbered copies of independent fiction for 14 days, or buy a book to keep. A small lending library run by readers and authors.",
  applicationName: "Teacat Books",
  // Each route's canonical is its own path (resolved against metadataBase).
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    siteName: "Teacat Books",
    locale: "en_US",
    title: "Teacat Books",
    description: "A lending library for independent fiction. Borrow a numbered copy for 14 days, or buy it to keep.",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  appleWebApp: { title: "Teacat Books" },
  icons: {
    icon: [
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  manifest: "/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Ink texture for stamps (`filter: url(#ink-rough)`), mounted once. */
function InkFilter() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: "absolute", width: 0, height: 0 }} focusable="false">
      <defs>
        <filter id="ink-rough" x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="3" result="coarse" />
          <feColorMatrix in="coarse" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 0.05" result="patchy" />
          <feTurbulence type="fractalNoise" baseFrequency="1.7" numOctaves="1" seed="11" result="fine" />
          <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -7 0 0 0 4.9" result="speckle" />
          <feComposite in="patchy" in2="speckle" operator="in" result="mask" />
          <feComposite in="rough" in2="mask" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-scroll-behavior: globals.css sets smooth scrolling for in-page anchors;
    // this keeps Next resetting it to instant for route changes (Next 16 only does
    // so when asked; Next 15 always did).
    <html lang="en" className={fonts} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-[90] rounded-control bg-leaf px-4 py-2.5 text-sm font-semibold text-on-leaf focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          Skip to content
        </a>
        <InkFilter />
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
