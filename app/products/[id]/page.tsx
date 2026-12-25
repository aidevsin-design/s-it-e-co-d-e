import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/header/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { ProductDetail } from "@/components/catalog/ProductDetail";
import {
  getPublishedCategoryByKey,
  getPublishedProductById,
  listPublishedProducts,
} from "@/lib/repositories/catalog";

export const dynamic = "force-dynamic";

function decodeSegment(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const decoded = decodeSegment(id);
  if (!decoded) return { title: "محصول پیدا نشد" };
  const product = await getPublishedProductById(decoded);
  if (!product) return { title: "محصول پیدا نشد" };
  return {
    title: product.name.fa,
    description: product.tagline.fa || product.description.fa.slice(0, 160),
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const decoded = decodeSegment(id);
  if (!decoded) notFound();

  const product = await getPublishedProductById(decoded);
  if (!product) notFound();

  const [category, sameCategory] = await Promise.all([
    getPublishedCategoryByKey(product.category),
    listPublishedProducts({ cat: product.category, sort: "featured", pageSize: 12 }),
  ]);
  const related = sameCategory.items.filter((item) => item.id !== product.id).slice(0, 4);

  return (
    <>
      <SiteHeader />
      <ProductDetail product={product} category={category} related={related} />
      <SiteFooter />
    </>
  );
}
