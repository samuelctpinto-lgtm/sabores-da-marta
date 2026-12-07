import { ShoppingBag } from 'lucide-react';

interface HeaderProps {
  cartCount: number;
  activeCategory: string;
  onSelectCategory: (category: 'todos' | 'doce' | 'salgado') => void;
  onOpenCart: () => void;
  onNavigateAdmin: () => void;
  onNavigateHome: () => void;
}

export function Header({
  cartCount,
  activeCategory,
  onSelectCategory,
  onOpenCart,
  onNavigateAdmin,
  onNavigateHome,
}: HeaderProps) {
  const scrollToCatalog = (cat: 'todos' | 'doce' | 'salgado') => {
    onSelectCategory(cat);
    const el = document.getElementById('cardapio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-zinc-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zona 1: Marca em linha única */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B1F2B] rounded-sm"
        >
          Sabores da Marta
        </a>

        {/* Zona 2: Links de navegação concisos */}
        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
          <button
            type="button"
            onClick={() => scrollToCatalog('todos')}
            className={`hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
              activeCategory === 'todos' ? 'border-[#3B1F2B] text-zinc-900' : 'border-transparent'
            }`}
          >
            Cardápio
          </button>
          <button
            type="button"
            onClick={() => scrollToCatalog('doce')}
            className={`hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
              activeCategory === 'doce' ? 'border-[#3B1F2B] text-zinc-900' : 'border-transparent'
            }`}
          >
            Doces
          </button>
          <button
            type="button"
            onClick={() => scrollToCatalog('salgado')}
            className={`hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
              activeCategory === 'salgado' ? 'border-[#3B1F2B] text-zinc-900' : 'border-transparent'
            }`}
          >
            Salgados
          </button>
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              onNavigateAdmin();
            }}
            className="hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-zinc-300"
          >
            Área da Marta
          </a>
        </nav>

        {/* Zona 3: Ação principal */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Abrir sacola de encomenda com ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}`}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#3B1F2B] hover:bg-[#2A151E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B1F2B]"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Encomenda</span>
            <span className="tabular-nums font-mono text-xs bg-white/15 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
