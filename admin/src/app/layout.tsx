import type { Metadata } from "next";
import { Noto_Sans } from "next/font/google";
import "./globals.css";
import { ScrollbarAutoHide } from "@/shared/components/ui/scrollbar-auto-hide";
import { ToastProvider } from "@/shared/providers/toast-provider";

const notoSans = Noto_Sans({
  subsets: ["latin"],
  variable: "--font-noto-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Billerpay Attendance",
    template: "%s | Billerpay Attendance",
  },
  description: "Billerpay Attendance Management System",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={notoSans.variable}>
      <body className="min-h-dvh overflow-hidden bg-white font-sans antialiased text-slate-800">
        <ScrollbarAutoHide />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
