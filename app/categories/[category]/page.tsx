import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { CatalogPage } from "@/components/catalog/CatalogPage";
import {
  getPublishedCategoryByKey,
  listPublishedCategories,
  listPublishedProducts,
} from "@/lib/repositories/catalog";
import { parseCatalogQuery, type SearchParamsRecord } from "@/lib/catalog-query";

export const dynamic = "force-dynamic";

function decodeSegment(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

type Props = {
  params: Promise<{ category: string }>;
  searchParams: Promise<SearchParamsRecord>;
};

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { category } = await params;
  const key = decodeSegment(category);
  if (!key) return { title: "دسته‌بندی پیدا نشد" };
  const info = await getPublishedCategoryByKey(key);
  if (!info) return { title: "دسته‌بندی پیدا نشد" };
  return {
    title: info.label.fa,
    description: info.description.fa,
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category: categoryParam } = await params;
  const key = decodeSegment(categoryParam);
  if (!key) notFound();

  const category = await getPublishedCategoryByKey(key);
  if (!category) notFound();

  const sp = await searchParams;
  const { query, filters } = parseCatalogQuery(sp);
  const [result, categories] = await Promise.all([
    listPublishedProducts({ ...filters, cat: category.key, pageSize: 12 }),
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
        lockedCategory={category}
        basePath={`/categories/${encodeURIComponent(category.key)}`}
      />
      <SiteFooter />
    </>
  );
}
