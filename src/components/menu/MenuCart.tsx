import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShoppingBag, X, Minus, Plus, Send } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatCurrency, formatCPF, formatPhone } from "@/lib/formatters";
import { createOrder, generateWhatsAppMessage } from "@/services/orderService";
import { getDeliveryZonesByTenant } from "@/services/deliveryService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import type { Tenant, CheckoutData } from "@/types";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  tenant: Tenant;
}

export function MenuCart({ tenant }: Props) {
  const { items, total, itemCount, updateQuantity, removeItem, clearCart } = useCart();

  const [isOpen, setIsOpen] = useState(false);
  const [isCheckout, setIsCheckout] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<CheckoutData>({
    name: "",
    cpf: "",
    phone: "",
    address: "",
    number: "",
    complement: "",
    notes: "",
  });

  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">(
    tenant.delivery_enabled === false && tenant.pickup_enabled ? "pickup" : "delivery"
  );

  const [selectedZoneId, setSelectedZoneId] = useState("");

  const { data: zones = [] } = useQuery({
    queryKey: ["delivery-zones", tenant.id],
    queryFn: () => getDeliveryZonesByTenant(tenant.id),
    enabled: isCheckout && deliveryType === "delivery" && tenant.delivery_mode === "zone_based",
  });

  if (itemCount === 0) return null;

  const selectedZone = zones.find((zone: any) => zone.id === selectedZoneId);

  const deliveryFee =
    deliveryType === "pickup"
      ? 0
      : tenant.delivery_mode === "zone_based"
      ? Number(selectedZone?.fee || 0)
      : Number(tenant.flat_delivery_fee || 0);

  const finalTotal = total + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name || !form.cpf || !form.phone) {
      toast.error("Preencha os campos obrigatórios");
      return;
    }

    if (deliveryType === "delivery" && !form.address) {
      toast.error("Informe o endereço para entrega");
      return;
    }

    if (deliveryType === "delivery" && !form.number) {
      toast.error("Informe o número do endereço");
      return;
    }

    if (
      deliveryType === "delivery" &&
      tenant.delivery_mode === "zone_based" &&
      !selectedZoneId
    ) {
      toast.error("Selecione sua região de entrega");
      return;
    }

    setSubmitting(true);

    try {
      const fullAddress =
        deliveryType === "pickup"
          ? "RETIRADA NO LOCAL"
          : `${form.address}, ${form.number}${
              form.complement ? ` - ${form.complement}` : ""
            }`;

      const checkoutPayload = {
        ...form,
        address: fullAddress,
      };

      const notesWithDelivery = `${form.notes || ""}${form.notes ? "\n" : ""}Tipo: ${
        deliveryType === "pickup" ? "Retirada" : "Entrega"
      }${
        deliveryType === "delivery" && tenant.delivery_mode === "zone_based"
          ? `\nRegião: ${selectedZone?.name || ""}`
          : ""
      }${
        deliveryType === "delivery"
          ? `\nTaxa de entrega: ${formatCurrency(deliveryFee)}`
          : ""
      }`;

      const payloadWithNotes = {
        ...checkoutPayload,
        notes: notesWithDelivery,
      };

      await createOrder(tenant.id, payloadWithNotes, items, finalTotal);

      const msg = generateWhatsAppMessage(payloadWithNotes, items, finalTotal);
      const phone = tenant.whatsapp.replace(/\D/g, "");

      window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");

      clearCart();
      setIsOpen(false);
      setIsCheckout(false);
      setForm({
        name: "",
        cpf: "",
        phone: "",
        address: "",
        number: "",
        complement: "",
        notes: "",
      });
      setSelectedZoneId("");
      setDeliveryType(
        tenant.delivery_enabled === false && tenant.pickup_enabled
          ? "pickup"
          : "delivery"
      );

      toast.success("Pedido enviado com sucesso!");
    } catch (err) {
      toast.error("Erro ao enviar pedido. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 left-4 right-4 max-w-lg mx-auto gradient-primary text-primary-foreground rounded-2xl p-4 flex items-center justify-between shadow-xl z-50"
          >
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-5 h-5" />
              <span className="font-semibold">
                {itemCount} {itemCount === 1 ? "item" : "itens"}
              </span>
            </div>
            <span className="font-bold text-lg">{formatCurrency(total)}</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsOpen(false);
                setIsCheckout(false);
              }}
              className="fixed inset-0 bg-foreground/50 z-50"
            />

            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25 }}
              className="fixed bottom-0 left-0 right-0 bg-card rounded-t-3xl z-50 max-h-[90vh] overflow-y-auto"
            >
              <div className="max-w-lg mx-auto p-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold">
                    {isCheckout ? "Finalizar Pedido" : "Seu Carrinho"}
                  </h2>
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      setIsCheckout(false);
                    }}
                    className="p-2 rounded-full hover:bg-muted"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {!isCheckout ? (
                  <>
                    <div className="space-y-3 mb-4">
                      {items.map((item) => (
                        <div
                          key={item.product.id}
                          className="flex items-center gap-3 bg-muted/50 rounded-xl p-3"
                        >
                          {item.product.image_url && (
                            <img
                              src={item.product.image_url}
                              alt=""
                              className="w-12 h-12 rounded-lg object-cover"
                            />
                          )}

                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {item.product.name}
                            </p>
                            <p className="text-sm text-primary font-semibold">
                              {formatCurrency(Number(item.product.price) * item.quantity)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() =>
                                item.quantity === 1
                                  ? removeItem(item.product.id)
                                  : updateQuantity(item.product.id, item.quantity - 1)
                              }
                              className="w-7 h-7 rounded-full bg-muted flex items-center justify-center"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>

                            <span className="text-sm font-semibold w-5 text-center">
                              {item.quantity}
                            </span>

                            <button
                              onClick={() =>
                                updateQuantity(item.product.id, item.quantity + 1)
                              }
                              className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t pt-4 mb-4">
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total</span>
                        <span className="text-primary">{formatCurrency(total)}</span>
                      </div>
                    </div>

                    <Button
                      onClick={() => setIsCheckout(true)}
                      className="w-full h-12 rounded-xl text-base gradient-primary text-primary-foreground border-0"
                    >
                      Continuar
                    </Button>
                  </>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3">
                    {tenant.pickup_enabled && tenant.delivery_enabled && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDeliveryType("pickup");
                            setSelectedZoneId("");
                          }}
                          className={`flex-1 h-11 rounded-xl font-medium ${
                            deliveryType === "pickup"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground"
                          }`}
                        >
                          Retirada
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDeliveryType("delivery");
                          }}
                          className={`flex-1 h-11 rounded-xl font-medium ${
                            deliveryType === "delivery"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground"
                          }`}
                        >
                          Entrega
                        </button>
                      </div>
                    )}

                    {!tenant.delivery_enabled && tenant.pickup_enabled && (
                      <div className="bg-muted rounded-xl p-3 text-sm font-medium text-center">
                        Pedido somente para retirada
                      </div>
                    )}

                    {!tenant.pickup_enabled && tenant.delivery_enabled && (
                      <div className="bg-muted rounded-xl p-3 text-sm font-medium text-center">
                        Pedido somente para entrega
                      </div>
                    )}

                    <Input
                      placeholder="Nome completo *"
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, name: e.target.value }))
                      }
                      required
                      className="h-12 rounded-xl"
                    />

                    <Input
                      placeholder="CPF *"
                      value={form.cpf}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, cpf: formatCPF(e.target.value) }))
                      }
                      required
                      maxLength={14}
                      className="h-12 rounded-xl"
                    />

                    <Input
                      placeholder="Telefone *"
                      value={form.phone}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, phone: formatPhone(e.target.value) }))
                      }
                      required
                      maxLength={15}
                      className="h-12 rounded-xl"
                    />

                    {deliveryType === "delivery" && (
                      <>
                        <Input
                          placeholder="Endereço *"
                          value={form.address}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, address: e.target.value }))
                          }
                          className="h-12 rounded-xl"
                        />

                        <div className="grid grid-cols-2 gap-3">
                          <Input
                            placeholder="Número *"
                            value={form.number}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, number: e.target.value }))
                            }
                            className="h-12 rounded-xl"
                          />

                          <Input
                            placeholder="Complemento"
                            value={form.complement}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, complement: e.target.value }))
                            }
                            className="h-12 rounded-xl"
                          />
                        </div>
                      </>
                    )}

                    {deliveryType === "delivery" &&
                      tenant.delivery_mode === "zone_based" && (
                        <select
                          value={selectedZoneId}
                          onChange={(e) => setSelectedZoneId(e.target.value)}
                          className="w-full h-12 rounded-xl border bg-background px-3"
                        >
                          <option value="">Selecione sua região</option>
                          {zones.map((zone: any) => (
                            <option key={zone.id} value={zone.id}>
                              {zone.name} - {formatCurrency(Number(zone.fee))}
                            </option>
                          ))}
                        </select>
                      )}

                    <Textarea
                      placeholder="Observações (opcional)"
                      value={form.notes}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, notes: e.target.value }))
                      }
                      className="rounded-xl"
                      rows={2}
                    />

                    <div className="border-t pt-3 space-y-2">
                      {deliveryType === "delivery" && (
                        <div className="flex justify-between text-sm text-muted-foreground">
                          <span>Entrega</span>
                          <span>{formatCurrency(deliveryFee)}</span>
                        </div>
                      )}

                      <div className="flex justify-between text-lg font-bold mb-3">
                        <span>Total</span>
                        <span className="text-primary">
                          {formatCurrency(finalTotal)}
                        </span>
                      </div>

                      <Button
                        type="submit"
                        disabled={submitting}
                        className="w-full h-12 rounded-xl text-base gradient-primary text-primary-foreground border-0"
                      >
                        <Send className="w-4 h-4 mr-2" />
                        {submitting ? "Enviando..." : "Enviar Pedido via WhatsApp"}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}