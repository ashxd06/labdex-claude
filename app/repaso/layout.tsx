import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function RepasoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</main>
      <Footer />
    </div>
  );
}
