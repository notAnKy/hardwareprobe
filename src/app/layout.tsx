import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// One typeface, monospace, used for everything. The whole interface is
// readouts and labels; a second family would only soften it.
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "HardwareProbe — test your controller, display, GPU, speakers, mic, keyboard and mouse",
    template: "%s — HardwareProbe",
  },
  description:
    "Browser hardware diagnostics. Test controllers, monitors, graphics adapters, speakers, microphones, keyboards and mice with live readouts. Nothing is uploaded — everything runs locally.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-border px-4 py-5 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-faint">
            <span>Everything runs in your browser. No data leaves this machine.</span>
            <span className="ml-auto">Best results in a Chromium browser.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
