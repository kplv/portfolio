import { Suspense } from "react";
import type { Metadata } from "next";
import "./globals.css";
import { Agentation } from "agentation";
import { Providers } from "./providers";
import { abcFavorit, hagrid } from "./fonts";
import { GlobalShaderBackground } from "@/components/global-shader-background";
import { NavigationHeader } from "@/components/navigation-header";
import { YandexMetrica } from "@/components/yandex-metrica/yandex-metrica";

export const metadata: Metadata = {
  title: "Denis Kopylov — Product Designer",
  description: "Senior product designer with over 8 years of experience",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${abcFavorit.variable} ${hagrid.variable}`}>
      <body>
        <Suspense fallback={null}>
          <YandexMetrica />
        </Suspense>
        <Providers>
          <GlobalShaderBackground />
          {/* Lives here, above template.tsx, so it is not remounted (and its
              entrance does not replay) when going in and out of a project. */}
          <NavigationHeader />
          {children}
        </Providers>
        {process.env.NODE_ENV === "development" && (
          <Agentation endpoint="http://localhost:4747" />
        )}
      </body>
    </html>
  );
}
