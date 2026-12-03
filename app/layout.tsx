import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"Community Sudoku",description:"One puzzle, solved together."};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
