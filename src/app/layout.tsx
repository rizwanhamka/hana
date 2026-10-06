import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SwRegister } from "@/components/sw-register";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Hana — Asisten Pribadi",
  description: "Hana, chatbot asisten pribadi yang mengingat hal penting untukmu.",
  appleWebApp: { capable: true, title: "Hana", statusBarStyle: "default" },
  icons: {
    icon: "/icons/icon-32.png",
    apple: "/icons/icon-180.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#ec2d82",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full">
        <SwRegister />
        {children}
      </body>
    </html>
  );
}
