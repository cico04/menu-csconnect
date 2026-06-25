import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { getTenantByOwner, createTenant } from "@/services/tenantService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { slugify } from "@/lib/formatters";

export default function OnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getTenantByOwner(user.id).then(t => {
      if (t) navigate("/admin", { replace: true });
      else setLoading(false);
    });
  }, [user, navigate]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando...</div>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    try {
      // The server-side allowlist (allowed_signup_emails + RLS policy on
      // tenants) is the source of truth — non-allowed users get a 403 here.
      await createTenant({
        owner_id: user.id,
        name,
        slug: slugify(name),
        whatsapp: whatsapp.replace(/\D/g, ""),
        ativo: "N",
      });

      toast.success("Restaurante criado com sucesso!");
      navigate("/admin");
    } catch (err: any) {
      const msg = err?.message || "";
      if (err?.code === "42501" || /row-level security|permission denied/i.test(msg)) {
        const wa = `Olá! Tenho interesse no cardápio digital.%0ANome do restaurante: ${name}%0AWhatsApp: ${whatsapp}%0AEmail: ${user.email || ""}`;
        window.open(`https://wa.me/5581998446497?text=${wa}`, "_blank");
        toast.error("Cadastro disponível apenas para clientes autorizados. Recebemos seu interesse.");
      } else {
        toast.error(msg || "Erro ao criar restaurante");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <Card className="w-full max-w-md shadow-xl border-0">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Configure seu Restaurante</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Nome do Restaurante</label>
              <Input value={name} onChange={e => setName(e.target.value)} required placeholder="Ex: Pizzaria do João" className="h-12 rounded-xl" />
              {name && <p className="text-xs text-muted-foreground mt-1">Link: /loja/{slugify(name)}</p>}
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">WhatsApp (com DDD)</label>
              <Input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} required placeholder="5511999999999" className="h-12 rounded-xl" />
            </div>
            <Button type="submit" disabled={loading} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground border-0">
              {loading ? "Criando..." : "Criar Restaurante"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
