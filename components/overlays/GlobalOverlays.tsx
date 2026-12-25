"use client";

import { useStore } from "@/components/providers/StoreContext";
import { AuthModal } from "./AuthModal";
import { CartDrawer } from "./CartDrawer";
import { LogoutDialog } from "./LogoutDialog";
import { ProductModal } from "./ProductModal";
import { Toasts } from "./Toasts";
import { WishlistDrawer } from "./WishlistDrawer";

/** همه لایه‌های سراسری فروشگاه در یک نقطه؛ هدر فقط وضعیت را در استور تغییر می‌دهد. */
export function GlobalOverlays() {
  const { authMode, cartOpen, wishlistOpen, productId, logoutOpen } = useStore();

  return (
    <>
      {authMode && <AuthModal />}
      {cartOpen && <CartDrawer />}
      {wishlistOpen && <WishlistDrawer />}
      {productId && <ProductModal />}
      {logoutOpen && <LogoutDialog />}
      <Toasts />
    </>
  );
}
