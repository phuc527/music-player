import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import "@/components/tracks.css";
import "@/components/player.css";

const font = Be_Vietnam_Pro({ subsets: ["vietnamese", "latin"], weight: ["400", "500", "700"] });

export const metadata: Metadata = {
  title: "Nghe nhạc",
  description: "Tìm bài hát hoặc dán link YouTube để nghe.",
};

export const viewport: Viewport = { themeColor: "#0d1615", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className={font.className}>{children}</body>
    </html>
  );
}
