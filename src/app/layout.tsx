import type { ReactNode } from "react";

/**
 * Pass-through root layout. The real <html>/<body> live in
 * app/[locale]/layout.tsx; this file only exists so the root redirect page
 * (app/page.tsx) and the global 404 (app/not-found.tsx) have a layout.
 * Both render their own <html> document.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
