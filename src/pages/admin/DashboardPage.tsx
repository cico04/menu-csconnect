import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getOrders } from "@/services/orderService";
import { getProducts } from "@/services/productService";
import { formatCurrency } from "@/lib/formatters";
import type { Tenant, DashboardStats } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, ShoppingCart, XCircle, TrendingUp, BarChart3 } from "lucide-react";
import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { startOfDay, subDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";

type Period = "today" | "7days" | "30days";

export default function DashboardPage() {
  const { tenant } = useOutletContext<{ tenant: Tenant }>();
  const [period, setPeriod] = useState<Period>("7days");

  const startDate = useMemo(() => {
    const now = new Date();
    if (period === "today") return startOfDay(now).toISOString();
    if (period === "7days") return subDays(now, 7).toISOString();
    return subDays(now, 30).toISOString();
  }, [period]);

  const { data: orders = [] } = useQuery({
    queryKey: ["orders", tenant.id, startDate],
    queryFn: () => getOrders(tenant.id, startDate),
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products-admin", tenant.id],
    queryFn: () => getProducts(tenant.id),
  });

  const stats: DashboardStats = useMemo(() => {
    const completed = orders.filter(o => o.status !== "cancelled");
    const cancelled = orders.filter(o => o.status === "cancelled");
    const revenue = completed.reduce((s, o) => s + Number(o.total), 0);
    return {
      totalSales: orders.length,
      completedOrders: completed.length,
      cancelledOrders: cancelled.length,
      revenue,
      avgTicket: completed.length > 0 ? revenue / completed.length : 0,
    };
  }, [orders]);

  const chartData = useMemo(() => {
    const days = period === "today" ? 1 : period === "7days" ? 7 : 30;
    const data: { date: string; vendas: number; receita: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = subDays(new Date(), i);
      const dayStr = format(d, "yyyy-MM-dd");
      const dayOrders = orders.filter(o => o.created_at.startsWith(dayStr) && o.status !== "cancelled");
      data.push({
        date: format(d, "dd/MM", { locale: ptBR }),
        vendas: dayOrders.length,
        receita: dayOrders.reduce((s, o) => s + Number(o.total), 0),
      });
    }
    return data;
  }, [orders, period]);

  // Top products
  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    orders.filter(o => o.status !== "cancelled").forEach(o => {
      (o.order_items as any[])?.forEach((item: any) => {
        const existing = map.get(item.product_id) || { name: item.product_name, qty: 0, revenue: 0 };
        existing.qty += item.quantity;
        existing.revenue += Number(item.subtotal);
        map.set(item.product_id, existing);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [orders]);

  const STAT_CARDS = [
    { title: "Faturamento", value: formatCurrency(stats.revenue), icon: DollarSign, color: "text-green-600" },
    { title: "Pedidos", value: stats.totalSales, icon: ShoppingCart, color: "text-blue-600" },
    { title: "Cancelados", value: stats.cancelledOrders, icon: XCircle, color: "text-red-500" },
    { title: "Ticket Médio", value: formatCurrency(stats.avgTicket), icon: TrendingUp, color: "text-primary" },
  ];

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex gap-2">
          {(["today", "7days", "30days"] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                period === p ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              {p === "today" ? "Hoje" : p === "7days" ? "7 dias" : "30 dias"}
            </button>
          ))}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map(s => (
          <Card key={s.title} className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">{s.title}</span>
                <s.icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <p className="text-2xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chart */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" /> Vendas por dia
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="receita" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Top products */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="border-0 shadow-sm">
          <CardHeader><CardTitle className="text-base">🔥 Mais Vendidos</CardTitle></CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma venda no período</p>
            ) : (
              <div className="space-y-2">
                {topProducts.slice(0, 5).map((p, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-accent text-accent-foreground flex items-center justify-center text-xs font-bold">{i + 1}</span>
                      <span className="text-sm font-medium">{p.name}</span>
                    </div>
                    <span className="text-sm text-muted-foreground">{p.qty}x</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardHeader><CardTitle className="text-base">📉 Menos Vendidos</CardTitle></CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma venda no período</p>
            ) : (
              <div className="space-y-2">
                {topProducts.slice(-5).reverse().map((p, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                    <span className="text-sm font-medium">{p.name}</span>
                    <span className="text-sm text-muted-foreground">{p.qty}x</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
