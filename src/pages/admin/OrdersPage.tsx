import { useOutletContext } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getOrders, updateOrderStatus } from "@/services/orderService";
import { formatCurrency, formatDate, ORDER_STATUS_MAP } from "@/lib/formatters";
import type { Tenant, OrderStatus } from "@/types";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ClipboardList, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

export default function OrdersPage() {
  const { tenant } = useOutletContext<{ tenant: Tenant }>();
  const qc = useQueryClient();
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const { data: orders = [] } = useQuery({
    queryKey: ["orders", tenant.id],
    queryFn: () => getOrders(tenant.id),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => updateOrderStatus(id, status),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["orders"] }); toast.success("Status atualizado"); },
  });

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold">Pedidos</h1>

      {orders.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Nenhum pedido recebido</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order: any) => {
            const status = ORDER_STATUS_MAP[order.status] || ORDER_STATUS_MAP.pending;
            const isExpanded = expandedOrder === order.id;
            return (
              <div key={order.id} className="bg-card rounded-xl shadow-sm overflow-hidden">
                <button
                  onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                  className="w-full p-4 flex items-center justify-between text-left"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">#{order.id.slice(0, 8)}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.color}`}>{status.label}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{order.customers?.name} • {formatDate(order.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-primary">{formatCurrency(Number(order.total))}</span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 border-t space-y-3">
                    <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">Cliente</p>
                        <p className="font-medium">{order.customers?.name}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">CPF</p>
                        <p className="font-medium">{order.customers?.cpf}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Telefone</p>
                        <p className="font-medium">{order.customers?.phone}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Endereço</p>
                        <p className="font-medium">{order.customers?.address}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Itens</p>
                      {(order.order_items as any[])?.map((item: any) => (
                        <div key={item.id} className="flex justify-between text-sm py-1 border-b last:border-0">
                          <span>{item.quantity}x {item.product_name}</span>
                          <span className="font-medium">{formatCurrency(Number(item.subtotal))}</span>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <div>
                        <p className="text-sm text-muted-foreground">Observações</p>
                        <p className="text-sm">{order.notes}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">Status:</span>
                      <Select
                        value={order.status}
                        onValueChange={v => statusMutation.mutate({ id: order.id, status: v as OrderStatus })}
                      >
                        <SelectTrigger className="w-40 h-9 rounded-lg"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(ORDER_STATUS_MAP).map(([key, val]) => (
                            <SelectItem key={key} value={key}>{val.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
