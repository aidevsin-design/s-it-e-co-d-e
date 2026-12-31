import { Icon } from "@/lib/icons";
import type { Product } from "@/lib/products";
import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

type ProductVisualProps = {
  product: Product;
  size?: "sm" | "md" | "lg";
  className?: string;
  image?: string;
};

/**
 * تصویرسازی برداری محصولات (بدون تصاویر استوک): برای هر دسته یک صحنه انتزاعی
 * متفاوت می‌سازد تا کارت‌ها سبک، تیز و هم‌خانواده به‌نظر برسند.
 */
export function ProductVisual({ product, size = "md", className, image }: ProductVisualProps) {
  const iconSize = size === "sm" ? 18 : size === "lg" ? 34 : 24;
  const style = image ? ({ "--pv-img": `url("${image}")` } as CSSProperties) : undefined;
  return (
    <div
      className={cn("s-pvisual", `s-tint-${product.tint}`, `s-pvisual--${size}`, `s-pvisual--${product.category}`, className)}
      style={style}
      aria-hidden="true"
    >
      <span className="s-pvisual-orbit s-pvisual-orbit--one" aria-hidden="true" />
      <span className="s-pvisual-orbit s-pvisual-orbit--two" aria-hidden="true" />
      <span className="s-pvisual-icon" aria-hidden="true">
        <Icon name={product.icon} size={iconSize} strokeWidth={1.9} />
      </span>

      {product.category === "scripts" && (
        <span className="s-pvisual-window" aria-hidden="true">
          <span className="s-pvisual-window-bar">
            <i />
            <i />
            <i />
          </span>
          <span className="s-pvisual-line" style={{ width: "72%" }} />
          <span className="s-pvisual-line" style={{ width: "48%" }} />
          <span className="s-pvisual-line" style={{ width: "60%" }} />
        </span>
      )}

      {product.category === "bots" && (
        <span className="s-pvisual-chat" aria-hidden="true">
          <span className="s-pvisual-bubble s-pvisual-bubble--them">
            <i />
            <i />
          </span>
          <span className="s-pvisual-bubble s-pvisual-bubble--us">
            <i />
            <i />
            <i />
          </span>
        </span>
      )}

      {product.category === "wordpress" && (
        <span className="s-pvisual-blocks" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}

      {product.category === "api" && (
        <span className="s-pvisual-wave" aria-hidden="true">
          {[38, 64, 46, 86, 58, 96, 44, 72, 52, 80, 40, 60].map((height, index) => (
            <i key={index} style={{ height: `${height}%` }} />
          ))}
        </span>
      )}

      {product.category === "automation" && (
        <span className="s-pvisual-flow" aria-hidden="true">
          <i className="s-pvisual-node" />
          <i className="s-pvisual-link" />
          <i className="s-pvisual-node s-pvisual-node--mid" />
          <i className="s-pvisual-link" />
          <i className="s-pvisual-node" />
        </span>
      )}
    </div>
  );
}
