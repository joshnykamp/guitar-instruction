import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { Providers } from "@/app/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Guitar Instruction",
  description: "A platform for guitar teachers and students",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // color-scheme: dark prevents browser-native light backgrounds in file inputs
    // and YouTube iframes before CSS loads (D-09).
    // suppressHydrationWarning prevents React mismatch from next-themes class update.
    <html lang="en" suppressHydrationWarning style={{ colorScheme: "dark" }}>
      <body className="font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
        >
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
