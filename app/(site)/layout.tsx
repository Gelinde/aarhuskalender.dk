import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { listNewsletterCategories } from "@/lib/public/queries";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const categories = await listNewsletterCategories();

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[60] border-x-[length:var(--page-frame)] border-t-0 border-b-0 border-[#eb4e28] 2xl:border-t-[length:var(--page-frame)]"
      />
      <Header categories={categories} />
      <div className="flex flex-1 flex-col px-[var(--page-frame)]">
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
      <div aria-hidden className="h-[var(--page-frame)] bg-[#eb4e28]" />
    </>
  );
}
