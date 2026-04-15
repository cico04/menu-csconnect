import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { UtensilsCrossed, Smartphone, BarChart3, Zap, ArrowRight } from "lucide-react";

export default function LandingPage() {
  const FEATURES = [
    { icon: Smartphone, title: "Cardápio Digital", desc: "Link exclusivo para seu restaurante. Mobile first, rápido e bonito." },
    { icon: Zap, title: "Pedidos via WhatsApp", desc: "Seus clientes pedem direto pelo cardápio e o pedido chega formatado no seu WhatsApp." },
    { icon: BarChart3, title: "Dashboard Completo", desc: "Acompanhe vendas, faturamento, ticket médio e produtos mais vendidos em tempo real." },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center">
  <img
    src="/favicon.ico"
    alt="Logo"
    className="w-full h-full object-cover"
  />
</div>
          <span className="font-bold text-lg">Menu CSConnect</span>
        </div>
        <Link to="/login">
          <Button variant="outline" className="rounded-xl">Entrar</Button>
        </Link>
      </nav>

      <section className="px-6 py-20 max-w-4xl mx-auto text-center">
        <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6">
          Seu cardápio online<br />
          <span className="text-gradient">pronto em minutos</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Crie um cardápio digital profissional para seu restaurante. Receba pedidos pelo WhatsApp e acompanhe tudo pelo dashboard.
        </p>
        <Link to="/login">
          <Button size="lg" className="gradient-primary text-primary-foreground border-0 rounded-xl text-lg px-8 h-14">
            Comece Já <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </Link>
      </section>

      {/* Features */}
      <section className="px-6 py-16 max-w-6xl mx-auto">
        <div className="grid md:grid-cols-3 gap-8">
          {FEATURES.map((f, i) => (
            <div key={i} className="bg-card rounded-2xl p-6 shadow-sm border border-border/50">
              <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center mb-4">
                <f.icon className="w-6 h-6 text-accent-foreground" />
              </div>
              <h3 className="font-bold text-lg mb-2">{f.title}</h3>
              <p className="text-muted-foreground text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-16 max-w-4xl mx-auto text-center">
        <div className="gradient-primary rounded-3xl p-12">
          <h2 className="text-3xl font-bold text-primary-foreground mb-4">Pronto para começar?</h2>
          <p className="text-primary-foreground/80 mb-6">Entre em contato, contrate seu plano e tenha seu cardápio online funcionando em minutos.</p>
          <Link to="/login">
            <Button size="lg" variant="secondary" className="rounded-xl text-lg px-8 h-14 font-semibold">
              Criar meu cardápio <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="px-6 py-8 text-center text-sm text-muted-foreground border-t">
        <p>© {new Date().getFullYear()} MenuCsConnect. Todos os direitos reservados.</p>
      </footer>

      <a
  href="https://wa.me/5581998446497?text=Olá! Quero meu cardápio digital."
  target="_blank"
  rel="noopener noreferrer"
  className="fixed bottom-4 right-4 z-[9999] flex items-center gap-2 rounded-full bg-green-500 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:scale-105 transition"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    fill="currentColor"
    viewBox="0 0 24 24"
  >
    <path d="M20.52 3.48A11.79 11.79 0 0 0 12.04 0C5.43 0 .06 5.37.06 11.98c0 2.11.55 4.18 1.6 6L0 24l6.2-1.63a11.9 11.9 0 0 0 5.84 1.49h.01c6.61 0 11.98-5.37 11.98-11.98 0-3.2-1.25-6.21-3.51-8.4Z" />
  </svg>
  Fale agora
</a>
    </div>
  );
}
