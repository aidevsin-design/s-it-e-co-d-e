import { SiteHeader } from "@/components/header/SiteHeader";
import { HomePage } from "@/components/home/HomePage";
import { SiteFooter } from "@/components/footer/SiteFooter";

export default function Page() {
  return (
    <>
      <SiteHeader />
      <HomePage />
      <SiteFooter />
    </>
  );
}
