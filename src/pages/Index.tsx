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
  className="fixed bottom-4 right-4 z-[9999] flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-white shadow-lg transition hover:scale-105"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 32 32"
    className="h-5 w-5 fill-current"
  >
    <path d="M19.11 17.2c-.27-.13-1.6-.79-1.85-.88-.25-.09-.43-.13-.61.14-.18.27-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.13-1.15-.42-2.19-1.34-.81-.72-1.36-1.61-1.52-1.88-.16-.27-.02-.41.12-.54.12-.12.27-.32.41-.48.14-.16.18-.27.27-.45.09-.18.04-.34-.02-.48-.07-.13-.61-1.47-.84-2.01-.22-.53-.44-.46-.61-.47h-.52c-.18 0-.47.07-.71.34-.25.27-.95.93-.95 2.26 0 1.33.97 2.62 1.1 2.8.14.18 1.9 2.9 4.6 4.06.64.28 1.14.44 1.53.57.64.2 1.22.17 1.68.1.51-.08 1.6-.65 1.82-1.28.23-.63.23-1.17.16-1.28-.07-.1-.25-.17-.52-.3z" />
    <path d="M16.01 3C8.83 3 3 8.82 3 16c0 2.54.74 5.01 2.14 7.13L3 29l5.99-2.09A12.93 12.93 0 0 0 16.01 29C23.18 29 29 23.18 29 16S23.18 3 16.01 3zm0 23.65c-2.17 0-4.29-.58-6.14-1.67l-.44-.26-3.56 1.24 1.16-3.47-.29-.45A10.63 10.63 0 0 1 5.36 16c0-5.87 4.78-10.65 10.65-10.65 2.84 0 5.51 1.1 7.52 3.12A10.57 10.57 0 0 1 26.66 16c0 5.87-4.78 10.65-10.65 10.65z" />
  </svg>

  Fale agora
</a>
    </div>
  );
}
