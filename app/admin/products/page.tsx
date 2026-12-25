import type { Metadata } from "next";
import { AdminProductsManager } from "@/components/admin/AdminProductsManager";
import {
  listAdminProducts,
  listPublishedCategories,
  listSellerOptions,
} from "@/lib/repositories/catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "مدیریت محصولات",
  description: "افزودن، ویرایش و حذف محصولات فروشگاه کدرا",
};

export default async function AdminProductsPage() {
  const [products, categories, sellers] = await Promise.all([
    listAdminProducts(),
    listPublishedCategories(),
    listSellerOptions(),
  ]);

  return (
    <AdminProductsManager
      initialProducts={products}
      categories={categories}
      sellers={sellers}
    />
  );
}
