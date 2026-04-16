import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { updateTenant } from "@/services/tenantService";
import { supabase } from "@/integrations/supabase/client";
import type { Tenant } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export default function SettingsPage() {
  const { tenant, setTenant } = useOutletContext<{
    tenant: Tenant;
    setTenant: (t: Tenant) => void;
  }>();

  const [form, setForm] = useState({
    name: tenant.name,
    description: tenant.description || "",
    whatsapp: tenant.whatsapp,
    address: tenant.address || "",
    is_open: tenant.is_open,
    theme_color: tenant.theme_color || "#f97316",
  });

  const [saving, setSaving] = useState(false);

  const themeOptions = [
  "#f97316",
  "#ef4444",
  "#22c55e",
  "#3b82f6",
  "#eab308",
  "#a855f7",
  "#111827",
];

  const handleLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${tenant.id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("logo")
        .upload(fileName, file, {
          upsert: true,
        });

      if (uploadError) {
        toast.error("Erro ao enviar logo");
        return;
      }

      const { data } = supabase.storage
        .from("logo")
        .getPublicUrl(fileName);

      const updated = await updateTenant(tenant.id, {
        logo_url: data.publicUrl,
      });

      setTenant(updated);
      toast.success("Logo atualizada com sucesso!");
    } catch (err: any) {
      toast.error(err.message || "Erro ao enviar logo");
    }
  };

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
        theme_color: form.theme_color,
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
          <label className="text-sm font-medium mb-1 block">
            Nome do Restaurante
          </label>
          <Input
            value={form.name}
            onChange={(e) =>
              setForm((f) => ({ ...f, name: e.target.value }))
            }
            required
            className="h-11 rounded-xl"
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block">
            Descrição
          </label>
          <Textarea
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                description: e.target.value,
              }))
            }
            rows={3}
            className="rounded-xl"
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block">
            WhatsApp (com código do país)
          </label>
          <Input
            value={form.whatsapp}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                whatsapp: e.target.value,
              }))
            }
            required
            className="h-11 rounded-xl"
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block">
            Endereço
          </label>
          <Input
            value={form.address}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                address: e.target.value,
              }))
            }
            className="h-11 rounded-xl"
          />
        </div>

        <div className="flex items-center justify-between bg-card rounded-xl p-4">
          <div>
            <p className="font-medium">Restaurante Aberto</p>
            <p className="text-sm text-muted-foreground">
              Quando fechado, clientes não podem fazer pedidos
            </p>
          </div>
          <Switch
            checked={form.is_open}
            onCheckedChange={(v) =>
              setForm((f) => ({ ...f, is_open: v }))
            }
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block">
            Logo da Loja
          </label>
          <Input
            type="file"
            accept="image/*"
            onChange={handleLogoUpload}
            className="h-12 rounded-xl"
          />
        </div>

        <div className="bg-muted rounded-xl p-4">
          <p className="text-sm font-medium mb-1">Link do cardápio</p>
          <p className="text-sm text-primary font-mono">
            {window.location.origin}/loja/{tenant.slug}
          </p>
        </div>
        <div>
  <label className="text-sm font-medium mb-3 block">
    Cor do Banner
  </label>

  <div className="flex gap-3 flex-wrap">
    {themeOptions.map((color) => (
      <button
        key={color}
        type="button"
        onClick={() =>
          setForm((f) => ({
            ...f,
            theme_color: color,
          }))
        }
        className={`w-10 h-10 rounded-full border-4 ${
          form.theme_color === color
            ? "border-foreground"
            : "border-transparent"
        }`}
        style={{ backgroundColor: color }}
      />
    ))}
  </div>
</div>

        <Button
          type="submit"
          disabled={saving}
          className="w-full h-11 rounded-xl gradient-primary text-primary-foreground border-0"
        >
          {saving ? "Salvando..." : "Salvar Configurações"}
        </Button>
      </form>
    </div>
  );
}