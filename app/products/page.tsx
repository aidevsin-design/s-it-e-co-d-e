import type { Metadata } from "next";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { CatalogPage } from "@/components/catalog/CatalogPage";
import { listPublishedCategories, listPublishedProducts } from "@/lib/repositories/catalog";
import { parseCatalogQuery, type SearchParamsRecord } from "@/lib/catalog-query";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "فروشگاه محصولات",
  description: "جستجو، فیلتر و خرید اسکریپت، ربات، قالب وردپرس و API از فروشگاه کدرا.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const params = await searchParams;
  const { query, filters } = parseCatalogQuery(params);
  const [result, categories] = await Promise.all([
    listPublishedProducts(filters),
    listPublishedCategories(),
  ]);

  return (
    <>
      <SiteHeader />
      <CatalogPage
        products={result.items}
        categories={categories}
        total={result.total}
        page={result.page}
        totalPages={result.totalPages}
        query={query}
      />
      <SiteFooter />
    </>
  );
}
