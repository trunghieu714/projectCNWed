import type { Metadata } from "next";
import "./globals.css";
import { AppFrame } from "../components/common/AppFrame";
import { Footer } from "../components/common/Footer";
import { AuthProvider } from "../context/AuthContext";

export const metadata: Metadata = {
  title: "MotionAI Coach",
  description:
    "Chia sẻ buổi tập, trao đổi với học viên và huấn luyện viên, và nộp video để AI chấm điểm.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="flex min-h-screen flex-col antialiased selection:bg-ui-accent selection:text-white">
        <AuthProvider>
          <AppFrame footer={<Footer />}>{children}</AppFrame>
        </AuthProvider>
      </body>
    </html>
  );
}
