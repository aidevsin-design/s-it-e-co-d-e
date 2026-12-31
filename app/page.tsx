import { SiteHeader } from "@/components/header/SiteHeader";
import { HomePage } from "@/components/home/HomePage";
import { SiteFooter } from "@/components/footer/SiteFooter";

export default function Page() {
  return (
    <div className="page-blur-bg vibrant-bg">
      <SiteHeader />
      <div className="colorful-content">
        <HomePage />
      </div>
      <SiteFooter />
    </div>
  );
}
