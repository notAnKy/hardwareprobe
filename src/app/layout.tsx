import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "HardwareTester — test your gamepad, GPU, mic, keyboard and mouse",
    template: "%s — HardwareTester",
  },
  description:
    "Browser hardware diagnostics. Test controllers, graphics adapters, microphones, keyboards and mice with live readouts. Nothing is uploaded — everything runs locally.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border px-4 py-6 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 text-xs text-faint">
            <span>Everything runs in your browser. No data leaves this machine.</span>
            <span className="ml-auto">Best results in a Chromium browser.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
