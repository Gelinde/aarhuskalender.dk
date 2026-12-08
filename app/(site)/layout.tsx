import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { listNewsletterCategories } from "@/lib/public/queries";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const categories = await listNewsletterCategories();

  return (
    <>
      <Header categories={categories} />
      <div className="flex flex-1 flex-col">
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
    </>
  );
}
