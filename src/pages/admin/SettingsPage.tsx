import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { updateTenant } from "@/services/tenantService";
import type { Tenant } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export default function SettingsPage() {
  const { tenant, setTenant } = useOutletContext<{ tenant: Tenant; setTenant: (t: Tenant) => void }>();
  const [form, setForm] = useState({
    name: tenant.name,
    description: tenant.description || "",
    whatsapp: tenant.whatsapp,
    address: tenant.address || "",
    is_open: tenant.is_open,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateTenant(tenant.id, {
        name: form.name,
        description: form.description || null,
        whatsapp: form.whatsapp,
        address: form.address || null,
        is_open: form.is_open,
      });
      setTenant(updated);
      toast.success("Configurações salvas");
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">Configurações</h1>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="text-sm font-medium mb-1 block">Nome do Restaurante</label>
          <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="h-11 rounded-xl" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Descrição</label>
          <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} className="rounded-xl" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">WhatsApp (com código do país)</label>
          <Input value={form.whatsapp} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} required className="h-11 rounded-xl" />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">Endereço</label>
          <Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className="h-11 rounded-xl" />
        </div>
        <div className="flex items-center justify-between bg-card rounded-xl p-4">
          <div>
            <p className="font-medium">Restaurante Aberto</p>
            <p className="text-sm text-muted-foreground">Quando fechado, clientes não podem fazer pedidos</p>
          </div>
          <Switch checked={form.is_open} onCheckedChange={v => setForm(f => ({ ...f, is_open: v }))} />
        </div>
        <div className="bg-muted rounded-xl p-4">
          <p className="text-sm font-medium mb-1">Link do cardápio</p>
          <p className="text-sm text-primary font-mono">{window.location.origin}/loja/{tenant.slug}</p>
        </div>
        <Button type="submit" disabled={saving} className="w-full h-11 rounded-xl gradient-primary text-primary-foreground border-0">
          {saving ? "Salvando..." : "Salvar Configurações"}
        </Button>
      </form>
    </div>
  );
}
