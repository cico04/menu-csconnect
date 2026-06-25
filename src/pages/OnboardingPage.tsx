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
      // 1. Tenta criar o registro na tabela tenants
      // Se você estiver usando o 'createTenant' original do Lovable, 
      // ele deve respeitar o owner_id do usuário logado.
      await createTenant({
        name: name,
        whatsapp: whatsapp,
        owner_id: user.id,
        slug: slugify(name),
        ativo: 'N',
      });

      // 2. DISPARO DO WHATSAPP (SÓ ACONTECE SE O INSERT ACIMA DER CERTO)
      // Substitua pelo seu link de API ou o wa.me como você prefere
      const message = `Novo cadastro no CS Connect!%0A%0ALoja: ${name}%0AWhatsApp: ${whatsapp}%0AEmail: ${user.email}`;
      const url = `https://wa.me/5581998446497?text=${message}`;
      
      // Abre o aviso no WhatsApp
      window.open(url, '_blank');

      toast.success("Loja criada com sucesso!");
      navigate("/admin", { replace: true });
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao criar restaurante. Verifique as permissões.");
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
