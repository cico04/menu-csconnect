import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCategories, createCategory, updateCategory, deleteCategory } from "@/services/productService";
import type { Tenant } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, FolderOpen } from "lucide-react";
import type { Category } from "@/types";

export default function CategoriesPage() {
  const { tenant } = useOutletContext<{ tenant: Tenant }>();
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories", tenant.id],
    queryFn: () => getCategories(tenant.id),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCategory,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["categories"] }); toast.success("Categoria excluída"); },
  });

  const openNew = () => { setEditing(null); setName(""); setDialogOpen(true); };
  const openEdit = (c: Category) => { setEditing(c); setName(c.name); setDialogOpen(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await updateCategory(editing.id, { name });
        toast.success("Categoria atualizada");
      } else {
        await createCategory({ tenant_id: tenant.id, name, sort_order: categories.length });
        toast.success("Categoria criada");
      }
      qc.invalidateQueries({ queryKey: ["categories"] });
      setDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Categorias</h1>
        <Button onClick={openNew} className="gradient-primary text-primary-foreground border-0 rounded-xl">
          <Plus className="w-4 h-4 mr-2" /> Nova Categoria
        </Button>
      </div>

      {categories.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Nenhuma categoria cadastrada</p>
        </div>
      ) : (
        <div className="space-y-2">
          {categories.map(c => (
            <div key={c.id} className="bg-card rounded-xl p-4 flex items-center justify-between shadow-sm">
              <span className="font-medium">{c.name}</span>
              <div className="flex gap-2">
                <button onClick={() => openEdit(c)} className="p-2 rounded-lg hover:bg-muted"><Pencil className="w-4 h-4" /></button>
                <button onClick={() => { if (confirm("Excluir categoria?")) deleteMutation.mutate(c.id); }} className="p-2 rounded-lg hover:bg-destructive/10 text-destructive"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editing ? "Editar Categoria" : "Nova Categoria"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <Input placeholder="Nome da categoria" value={name} onChange={e => setName(e.target.value)} required className="h-11 rounded-xl" />
            <Button type="submit" disabled={saving} className="w-full h-11 rounded-xl gradient-primary text-primary-foreground border-0">
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
