import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";

const heading = Bricolage_Grotesque({
    subsets: ["latin"],
    variable: "--font-heading",
    display: "swap"
});

const body = Figtree({
    subsets: ["latin"],
    variable: "--font-body",
    display: "swap"
});

export const metadata = {
    title: "ShopSphere",
    description: "Shop online and know exactly when your order arrives."
};

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={`${heading.variable} ${body.variable}`}>
            <body>{children}</body>
        </html>
    );
}
