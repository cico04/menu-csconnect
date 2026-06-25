import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { updateTenant } from "@/services/tenantService";
import { supabase } from "@/integrations/supabase/client";
import type { Tenant } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  getDeliveryZonesByTenant,
  createDeliveryZone,
  deleteDeliveryZone,
} from "@/services/deliveryService";

export default function SettingsPage() {
  const { tenant, setTenant } = useOutletContext<{
    tenant: Tenant;
    setTenant: (t: Tenant) => void;
  }>();

  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    name: tenant.name,
    description: tenant.description || "",
    whatsapp: tenant.whatsapp,
    address: tenant.address || "",
    is_open: tenant.is_open,
    theme_color: tenant.theme_color || "#f97316",
    pickup_enabled: tenant.pickup_enabled ?? true,
    delivery_enabled: tenant.delivery_enabled ?? true,
    delivery_mode: tenant.delivery_mode || "flat_rate",
    flat_delivery_fee: tenant.flat_delivery_fee ?? 0,
  });

  const [saving, setSaving] = useState(false);
  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneFee, setNewZoneFee] = useState("");

  const { data: zones = [] } = useQuery({
    queryKey: ["delivery-zones", tenant.id],
    queryFn: () => getDeliveryZonesByTenant(tenant.id),
    enabled: !!tenant?.id,
  });

 const themeOptions = [
    "linear-gradient(135deg, #f97616, #201f1e)", // O gradiente com as cores da sua marca
    "linear-gradient(to right, #f12711, #f5af19)", // Laranja Fogo
    "linear-gradient(to right, #ff416c, #ff4b2b)", // Rosa/Vermelho
    "linear-gradient(to right, #00c6ff, #0072ff)", // Azul Profundo
    "linear-gradient(to right, #11998e, #38ef7d)", // Verde Natureza
    "linear-gradient(to right, #8A2387, #E94057)", // Pôr do sol (Roxo/Rosa)
    "linear-gradient(to right, #0f2027, #2c5364)", // Dark Elegante
  ];

  const handleLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const fileExt = file.name.split(".").pop();
      // Storage RLS requires the first path segment to equal the tenant id
      const fileName = `${tenant.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("logo")
        .upload(fileName, file, {
          upsert: true,
        });

      if (uploadError) {
        toast.error(uploadError.message || "Erro ao enviar logo");
        return;
      }

      const { data } = supabase.storage
        .from("logo")
        .getPublicUrl(fileName);

      const updated = await updateTenant(tenant.id, {
        logo_url: data.publicUrl,
      });

      setTenant(updated);
      await queryClient.invalidateQueries({
        queryKey: ["tenant", tenant.slug],
      });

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
        pickup_enabled: form.pickup_enabled,
        delivery_enabled: form.delivery_enabled,
        delivery_mode: form.delivery_mode,
        flat_delivery_fee: Number(form.flat_delivery_fee),
      });

      setTenant(updated);

      await queryClient.invalidateQueries({
        queryKey: ["tenant", tenant.slug],
      });

      toast.success("Configurações salvas");
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const handleAddZone = async () => {
    if (!newZoneName || !newZoneFee) {
      toast.error("Preencha nome e valor da região");
      return;
    }

    try {
      await createDeliveryZone({
        tenant_id: tenant.id,
        name: newZoneName,
        fee: Number(newZoneFee),
        active: true,
      });

      setNewZoneName("");
      setNewZoneFee("");

      await queryClient.invalidateQueries({
        queryKey: ["delivery-zones", tenant.id],
      });

      toast.success("Região adicionada");
    } catch (err: any) {
      toast.error(err.message || "Erro ao adicionar região");
    }
  };

  const handleDeleteZone = async (zoneId: string) => {
    try {
      await deleteDeliveryZone(zoneId);

      await queryClient.invalidateQueries({
        queryKey: ["delivery-zones", tenant.id],
      });

      toast.success("Região removida");
    } catch (err: any) {
      toast.error(err.message || "Erro ao remover região");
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

        <div className="bg-card rounded-xl p-4 space-y-4">
          <h2 className="font-semibold">Entrega e Retirada</h2>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Aceitar retirada</p>
              <p className="text-sm text-muted-foreground">
                Cliente pode retirar no local
              </p>
            </div>
            <Switch
              checked={form.pickup_enabled}
              onCheckedChange={(v) =>
                setForm((f) => ({ ...f, pickup_enabled: v }))
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Aceitar entrega</p>
              <p className="text-sm text-muted-foreground">
                Cliente pode pedir com entrega
              </p>
            </div>
            <Switch
              checked={form.delivery_enabled}
              onCheckedChange={(v) =>
                setForm((f) => ({ ...f, delivery_enabled: v }))
              }
            />
          </div>

          {form.delivery_enabled && (
            <>
              <div>
                <label className="text-sm font-medium mb-1 block">
                  Tipo de frete
                </label>
                <select
                  value={form.delivery_mode}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      delivery_mode: e.target.value,
                    }))
                  }
                  className="w-full h-11 rounded-xl border bg-background px-3"
                >
                  <option value="flat_rate">Frete único</option>
                  <option value="zone_based">Por região</option>
                </select>
              </div>

              {form.delivery_mode === "flat_rate" && (
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Valor do frete
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.flat_delivery_fee}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        flat_delivery_fee: Number(e.target.value),
                      }))
                    }
                    className="h-11 rounded-xl"
                  />
                </div>
              )}
            </>
          )}
        </div>

        {form.delivery_enabled && form.delivery_mode === "zone_based" && (
          <div className="bg-card rounded-xl p-4 space-y-4">
            <h2 className="font-semibold">Regiões de entrega</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input
                placeholder="Nome da região"
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
                className="h-11 rounded-xl"
              />
              <Input
                type="number"
                step="0.01"
                placeholder="Valor do frete"
                value={newZoneFee}
                onChange={(e) => setNewZoneFee(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>

            <Button
              type="button"
              onClick={handleAddZone}
              className="rounded-xl"
            >
              Adicionar região
            </Button>

            <div className="space-y-2">
              {zones.map((zone: any) => (
                <div
                  key={zone.id}
                  className="flex items-center justify-between rounded-xl border p-3"
                >
                  <div>
                    <p className="font-medium">{zone.name}</p>
                    <p className="text-sm text-muted-foreground">
                      R$ {Number(zone.fee).toFixed(2)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => handleDeleteZone(zone.id)}
                  >
                    Excluir
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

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
                style={{ background: color }} // <-- O segredo do gradiente está aqui
              />
            ))}
          </div>
        </div>

        <div className="bg-muted rounded-xl p-4">
          <p className="text-sm font-medium mb-1">Link do cardápio</p>
          <p className="text-sm text-primary font-mono">
            {window.location.origin}/loja/{tenant.slug}
          </p>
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