import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "AGuard AI",
  description: "Privacy-first content filtering settings.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
