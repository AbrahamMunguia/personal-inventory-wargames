import { Geist, Geist_Mono } from "next/font/google";

/**
 * The app's typefaces. `src/app/globals.css` points the Tailwind font tokens
 * at these variable names; `fonts.test.ts` fails if the two drift apart.
 */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Put on every `<html>` element: it is what defines the font variables. */
export const fontVariables = `${geistSans.variable} ${geistMono.variable}`;
