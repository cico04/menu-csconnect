import { useState } from "react";
import { ShoppingBag, X, Minus, Plus, Send } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatCurrency, formatCPF, formatPhone } from "@/lib/formatters";
import { createOrder, generateWhatsAppMessage } from "@/services/orderService";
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
  const [form, setForm] = useState<CheckoutData>({ name: "", cpf: "", phone: "", address: "", notes: "" });

  if (itemCount === 0) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.cpf || !form.phone || !form.address) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    setSubmitting(true);
    try {
      await createOrder(tenant.id, form, items, total);
      const msg = generateWhatsAppMessage(form, items, total);
      const phone = tenant.whatsapp.replace(/\D/g, "");
      window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
      clearCart();
      setIsOpen(false);
      setIsCheckout(false);
      setForm({ name: "", cpf: "", phone: "", address: "", notes: "" });
      toast.success("Pedido enviado com sucesso!");
    } catch (err) {
      toast.error("Erro ao enviar pedido. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating cart button */}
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
              <span className="font-semibold">{itemCount} {itemCount === 1 ? "item" : "itens"}</span>
            </div>
            <span className="font-bold text-lg">{formatCurrency(total)}</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Cart panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setIsOpen(false); setIsCheckout(false); }}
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
                  <h2 className="text-lg font-bold">{isCheckout ? "Finalizar Pedido" : "Seu Carrinho"}</h2>
                  <button onClick={() => { setIsOpen(false); setIsCheckout(false); }} className="p-2 rounded-full hover:bg-muted">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {!isCheckout ? (
                  <>
                    <div className="space-y-3 mb-4">
                      {items.map(item => (
                        <div key={item.product.id} className="flex items-center gap-3 bg-muted/50 rounded-xl p-3">
                          {item.product.image_url && (
                            <img src={item.product.image_url} alt="" className="w-12 h-12 rounded-lg object-cover" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{item.product.name}</p>
                            <p className="text-sm text-primary font-semibold">{formatCurrency(Number(item.product.price) * item.quantity)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button onClick={() => item.quantity === 1 ? removeItem(item.product.id) : updateQuantity(item.product.id, item.quantity - 1)} className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-sm font-semibold w-5 text-center">{item.quantity}</span>
                            <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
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
                    <Button onClick={() => setIsCheckout(true)} className="w-full h-12 rounded-xl text-base gradient-primary text-primary-foreground border-0">
                      Continuar
                    </Button>
                  </>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3">
                    <Input placeholder="Nome completo *" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="h-12 rounded-xl" />
                    <Input placeholder="CPF *" value={form.cpf} onChange={e => setForm(f => ({ ...f, cpf: formatCPF(e.target.value) }))} required maxLength={14} className="h-12 rounded-xl" />
                    <Input placeholder="Telefone *" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: formatPhone(e.target.value) }))} required maxLength={15} className="h-12 rounded-xl" />
                    <Input placeholder="Endereço completo *" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} required className="h-12 rounded-xl" />
                    <Textarea placeholder="Observações (opcional)" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="rounded-xl" rows={2} />
                    <div className="border-t pt-3">
                      <div className="flex justify-between text-lg font-bold mb-3">
                        <span>Total</span>
                        <span className="text-primary">{formatCurrency(total)}</span>
                      </div>
                      <Button type="submit" disabled={submitting} className="w-full h-12 rounded-xl text-base gradient-primary text-primary-foreground border-0">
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
