import { Plus, Minus } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/formatters";
import type { Product } from "@/types";

interface Props {
  product: Product;
  disabled?: boolean;
}

export function MenuProductCard({ product, disabled }: Props) {
  const { items, addItem, updateQuantity, removeItem } = useCart();
  const cartItem = items.find(i => i.product.id === product.id);
  const quantity = cartItem?.quantity || 0;

  return (
    <div className="bg-card rounded-xl shadow-sm overflow-hidden flex">
      {product.image_url && (
        <img src={product.image_url} alt={product.name} className="w-24 h-24 object-cover flex-shrink-0" />
      )}
      <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
        <div>
          <h3 className="font-semibold text-sm truncate">{product.name}</h3>
          {product.description && (
            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{product.description}</p>
          )}
        </div>
        <div className="flex items-center justify-between mt-2">
          <span className="font-bold text-primary text-sm">{formatCurrency(Number(product.price))}</span>
          {!disabled && (
            <div className="flex items-center gap-2">
              {quantity > 0 && (
                <>
                  <button
                    onClick={() => quantity === 1 ? removeItem(product.id) : updateQuantity(product.id, quantity - 1)}
                    className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-foreground"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-sm font-semibold w-5 text-center">{quantity}</span>
                </>
              )}
              <button
                onClick={() => addItem(product)}
                className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
