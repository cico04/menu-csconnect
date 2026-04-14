import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProducts, getCategories, createProduct, updateProduct, deleteProduct, uploadProductImage } from "@/services/productService";
import { formatCurrency } from "@/lib/formatters";
import type { Tenant, Product } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, ImageIcon } from "lucide-react";

export default function ProductsPage() {
  const { tenant } = useOutletContext<{ tenant: Tenant }>();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({ name: "", description: "", price: "", category_id: "", is_available: true });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: products = [] } = useQuery({
    queryKey: ["products-admin", tenant.id],
    queryFn: () => getProducts(tenant.id),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", tenant.id],
    queryFn: () => getCategories(tenant.id),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["products-admin"] }); toast.success("Produto excluído"); },
  });

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", description: "", price: "", category_id: "", is_available: true });
    setImageFile(null);
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      category_id: p.category_id || "",
      is_available: p.is_available,
    });
    setImageFile(null);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let image_url = editing?.image_url || undefined;
      if (imageFile) {
        image_url = await uploadProductImage(imageFile, tenant.id);
      }
      const data = {
        tenant_id: tenant.id,
        name: form.name,
        description: form.description || null,
        price: parseFloat(form.price),
        category_id: form.category_id || null,
        is_available: form.is_available,
        image_url: image_url || null,
      };
      if (editing) {
        await updateProduct(editing.id, data);
        toast.success("Produto atualizado");
      } else {
        await createProduct(data);
        toast.success("Produto criado");
      }
      qc.invalidateQueries({ queryKey: ["products-admin"] });
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Produtos</h1>
        <Button onClick={openNew} className="gradient-primary text-primary-foreground border-0 rounded-xl">
          <Plus className="w-4 h-4 mr-2" /> Novo Produto
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Nenhum produto cadastrado</p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map(p => (
            <div key={p.id} className="bg-card rounded-xl p-4 flex items-center gap-4 shadow-sm">
              {p.image_url ? (
                <img src={p.image_url} alt="" className="w-16 h-16 rounded-xl object-cover" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-muted flex items-center justify-center">
                  <ImageIcon className="w-6 h-6 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold truncate">{p.name}</h3>
                  {!p.is_available && (
                    <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">Indisponível</span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground truncate">{(p as any).categories?.name || "Sem categoria"}</p>
                <p className="text-sm font-bold text-primary">{formatCurrency(Number(p.price))}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEdit(p)} className="p-2 rounded-lg hover:bg-muted"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => { if (confirm("Excluir produto?")) deleteMutation.mutate(p.id); }} className="p-2 rounded-lg hover:bg-destructive/10 text-destructive"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Produto" : "Novo Produto"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <Input placeholder="Nome do produto" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required className="h-11 rounded-xl" />
            <Textarea placeholder="Descrição (opcional)" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} className="rounded-xl" />
            <Input type="number" step="0.01" min="0" placeholder="Preço" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} required className="h-11 rounded-xl" />
            <Select value={form.category_id} onValueChange={v => setForm(f => ({ ...f, category_id: v }))}>
              <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="Categoria (opcional)" /></SelectTrigger>
              <SelectContent>
                {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <div>
              <label className="text-sm font-medium mb-1 block">Imagem</label>
              <Input type="file" accept="image/*" onChange={e => setImageFile(e.target.files?.[0] || null)} className="rounded-xl" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Disponível</span>
              <Switch checked={form.is_available} onCheckedChange={v => setForm(f => ({ ...f, is_available: v }))} />
            </div>
            <Button type="submit" disabled={saving} className="w-full h-11 rounded-xl gradient-primary text-primary-foreground border-0">
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Need to import Package for the empty state icon
import { Package } from "lucide-react";
