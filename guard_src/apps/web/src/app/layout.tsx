import type { Metadata } from "next";
import "./styles.css";
import "./theme.css";

export const metadata: Metadata = {
  title: "AGuard AI",
  description: "Privacy-first content filtering settings.",
  icons: { icon: "/icon.svg" },
  robots: {
    follow: false,
    index: false,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
