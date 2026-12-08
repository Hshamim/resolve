import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Inter (variable, latin) from @fontsource-variable/inter, self-hosted by next/font.
const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Resolve · AI support copilot",
    template: "%s · Resolve",
  },
  description: "AI support copilot that looks things up, drafts replies and asks before it spends money.",
  applicationName: "Resolve",
  authors: [{ name: "Shamim Hosen" }],
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="h-full font-sans text-[14px] leading-normal antialiased">{children}</body>
    </html>
  );
}
