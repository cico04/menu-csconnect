import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { getTenantBySlug } from "@/services/tenantService";
import { getAvailableProducts, getCategories } from "@/services/productService";
import { CartProvider } from "@/hooks/useCart";
import { MenuProductCard } from "@/components/menu/MenuProductCard";
import { MenuCart } from "@/components/menu/MenuCart";
import { Search, MapPin, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export default function MenuPage() {
  const { slug } = useParams<{ slug: string }>();

  const {
    data: tenant,
    isLoading: loadingTenant,
    error: tenantError,
  } = useQuery({
    queryKey: ["tenant", slug],
    queryFn: () => getTenantBySlug(slug!),
    enabled: !!slug,
  });

  if (loadingTenant) return <MenuSkeleton />;
  if (tenantError || !tenant) return <MenuNotFound />;

  return (
    <CartProvider tenantSlug={slug!}>
      <MenuContent tenant={tenant} />
    </CartProvider>
  );
}

function MenuContent({ tenant }: { tenant: any }) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const { data: products = [] } = useQuery({
    queryKey: ["products", tenant.id],
    queryFn: () => getAvailableProducts(tenant.id),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", tenant.id],
    queryFn: () => getCategories(tenant.id),
  });

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      !selectedCategory || p.category_id === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const groupedProducts = categories
    .filter((c) => filteredProducts.some((p) => p.category_id === c.id))
    .map((c) => ({
      category: c,
      products: filteredProducts.filter((p) => p.category_id === c.id),
    }));

  const uncategorized = filteredProducts.filter((p) => !p.category_id);

  if (uncategorized.length > 0) {
    groupedProducts.push({
      category: {
        id: "none",
        name: "Outros",
        sort_order: 999,
        tenant_id: tenant.id,
        created_at: "",
      },
      products: uncategorized,
    });
  }

  return (
    <div
      className="min-h-screen bg-background pb-32"
      style={
        {
          "--tenant-color": tenant.theme_color || "#f97316",
        } as React.CSSProperties
      }
    >
      {/* Header */}
      <div
        className="px-4 pt-8 pb-6"
        style={{ background: "var(--tenant-color)" }} // <-- Alterado de backgroundColor para background
      >
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-4 mb-4">
            {tenant.logo_url ? (
              <img
                src={tenant.logo_url}
                alt={tenant.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-white/20"
              />
            ) : (
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold border-2 border-white/20 text-white"
                style={{ backgroundColor: "var(--tenant-color)" }}
              >
                {tenant.name[0]}
              </div>
            )}

            <div className="text-white">
              <h1 className="text-2xl font-bold">{tenant.name}</h1>
              {tenant.description && (
                <p className="text-sm opacity-80">{tenant.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-white/80 text-xs">
            {tenant.address && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {tenant.address}
              </span>
            )}

            <Badge
              variant={tenant.is_open ? "default" : "secondary"}
              className={tenant.is_open ? "bg-green-600 text-white" : ""}
            >
              <Clock className="w-3 h-3 mr-1" />
              {tenant.is_open ? "Aberto" : "Fechado"}
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 -mt-4">
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar produtos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-card shadow-lg border-0 rounded-xl h-12"
          />
        </div>

        {/* Category filters */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-hide">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                !selectedCategory
                  ? "text-white"
                  : "bg-card text-foreground shadow-sm"
              }`}
              style={{
                backgroundColor: !selectedCategory
                  ? "var(--tenant-color)"
                  : undefined,
              }}
            >
              Todos
            </button>

            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() =>
                  setSelectedCategory(
                    c.id === selectedCategory ? null : c.id
                  )
                }
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  c.id !== selectedCategory
                    ? "bg-card text-foreground shadow-sm"
                    : ""
                }`}
                style={{
                  backgroundColor:
                    c.id === selectedCategory
                      ? "var(--tenant-color)"
                      : undefined,
                  color: c.id === selectedCategory ? "white" : undefined,
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {/* Closed */}
        {!tenant.is_open && (
          <div className="bg-destructive/10 text-destructive rounded-xl p-4 text-center mb-4 font-medium">
            Este restaurante está fechado no momento.
          </div>
        )}

        {/* Products */}
        {groupedProducts.map((group) => (
          <div key={group.category.id} className="mb-6">
            <h2 className="text-lg font-bold mb-3">{group.category.name}</h2>
            <div className="space-y-3">
              {group.products.map((product) => (
                <MenuProductCard
                  key={product.id}
                  product={product}
                  disabled={!tenant.is_open}
                />
              ))}
            </div>
          </div>
        ))}

        {filteredProducts.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>Nenhum produto encontrado</p>
          </div>
        )}
      </div>

      <MenuCart tenant={tenant} />
    </div>
  );
}

function MenuSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-40 bg-orange-500" />
      <div className="max-w-lg mx-auto px-4 -mt-4 space-y-4">
        <div className="h-12 bg-card rounded-xl animate-pulse" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-card rounded-xl animate-pulse" />
        ))}
      </div>
    </div>
  );
}

function MenuNotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2">😕</h1>
        <h2 className="text-xl font-bold mb-2">
          Restaurante não encontrado
        </h2>
        <p className="text-muted-foreground mb-4">
          Verifique o link e tente novamente.
        </p>
        <Link to="/" className="text-primary font-medium hover:underline">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}