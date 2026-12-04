import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cửa hàng áo bóng đá và thời trang thể thao",
  description:
    "Chuyên cung cấp áo bóng đá và đồ thể thao. Khám phá áo câu lạc bộ, áo đội tuyển, áo thiết kế và đồng phục thể thao.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
 