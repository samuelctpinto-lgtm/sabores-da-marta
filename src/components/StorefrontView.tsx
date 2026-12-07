import { Plus, Search } from 'lucide-react';
import type { Produto } from '../types/index.ts';
import { formatBRL, formatCategoriaLabel } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

interface StorefrontViewProps {
  produtos: Produto[];
  loading: boolean;
  error: string | null;
  activeCategory: 'todos' | 'doce' | 'salgado';
  searchQuery: string;
  onCategoryChange: (cat: 'todos' | 'doce' | 'salgado') => void;
  onSearchChange: (q: string) => void;
  onAddToCart: (produto: Produto) => void;
  onRetry: () => void;
  onNavigateAdmin: () => void;
}

export function StorefrontView({
  produtos,
  loading,
  error,
  activeCategory,
  searchQuery,
  onCategoryChange,
  onSearchChange,
  onAddToCart,
  onRetry,
  onNavigateAdmin,
}: StorefrontViewProps) {
  return (
    <main>
      {/* Seção 1: Hero Editorial */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-widest uppercase text-[#9A6B2F] mb-3">
              Produção diária sob encomenda
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-900 leading-[1.1] text-wrap-balance">
              Doces e salgados feitos à mão com sabor de festa.
            </h1>
            <p className="mt-4 text-base text-zinc-600 leading-relaxed max-w-md">
              Cardápio atualizado em tempo real direto da cozinha da Dona Marta. Escolha seus sabores favoritos, confira a disponibilidade do dia e envie sua pré-encomenda.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a
                href="#cardapio"
                className="inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-white bg-[#3B1F2B] hover:bg-[#2A151E] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Ver Cardápio do Dia
              </a>
              <button
                type="button"
                onClick={onNavigateAdmin}
                className="inline-flex items-center justify-center py-2 text-sm font-medium text-zinc-700 hover:text-zinc-900 underline underline-offset-4 decoration-zinc-300 hover:decoration-zinc-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Acesso Administrativo
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="aspect-video lg:h-full rounded-2xl overflow-hidden border border-zinc-200/80 bg-[#F3EFEA]">
              <img
                src="/src/assets/images/hero_sabores_marta_1796664199676.jpg"
                alt="Mesa artesanal Sabores da Marta com coxinhas douradas, brigadeiros gourmet e empadas assadas"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Seção 2: Cardápio Dinâmico */}
      <section id="cardapio" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 border-t border-zinc-200/80">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-900">
              Cardápio Disponível
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              Apenas itens disponíveis hoje com estoque confirmado aparecem nesta vitrine.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Controle segmentado de categoria */}
            <div
              role="group"
              aria-label="Filtrar por categoria"
              className="inline-flex items-center p-1 bg-zinc-100 border border-zinc-200/80 rounded-lg self-start sm:self-auto"
            >
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'doce', label: 'Doces' },
                  { id: 'salgado', label: 'Salgados' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onCategoryChange(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === tab.id
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Busca */}
            <div className="relative min-w-[240px]">
              <Search
                className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="busca-cardapio" className="sr-only">
                Buscar no cardápio
              </label>
              <input
                id="busca-cardapio"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar no cardápio..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/25 focus:border-[#3B1F2B]"
              />
            </div>
          </div>
        </div>

        {/* Grade de Produtos */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white border border-zinc-200/80 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-zinc-200/70" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-zinc-200 rounded" />
                  <div className="h-5 w-3/4 bg-zinc-200 rounded" />
                  <div className="h-4 w-full bg-zinc-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 bg-white border border-red-200 rounded-xl text-center">
            <p className="text-sm font-medium text-red-800">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#3B1F2B] rounded-lg hover:bg-[#2A151E] cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        ) : produtos.length === 0 ? (
          <div className="p-12 bg-white border border-zinc-200/80 rounded-xl text-center">
            <p className="font-display text-lg font-semibold text-zinc-900">
              Nenhum produto disponível com esse filtro
            </p>
            <p className="text-sm text-zinc-500 mt-1">
              Tente limpar a busca ou escolher outra categoria do cardápio.
            </p>
            {(activeCategory !== 'todos' || searchQuery.trim() !== '') && (
              <button
                type="button"
                onClick={() => {
                  onCategoryChange('todos');
                  onSearchChange('');
                }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#3B1F2B] rounded-lg hover:bg-[#2A151E] cursor-pointer"
              >
                Mostrar todo o cardápio
              </button>
            )}
          </div>
        ) : (
          <div
            data-testid="vitrine-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
          >
            {produtos.map((produto) => (
              <article
                key={produto.id}
                className="group bg-white border border-zinc-200/80 rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3EFEA] border-b border-zinc-100">
                  <ProductImage
                    src={produto.imagem_url}
                    alt={produto.nome}
                    categoria={produto.categoria}
                    className="w-full h-full transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  {/* Metadados sem pílulas */}
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <span className="font-medium text-[#9A6B2F]">
                      {formatCategoriaLabel(produto.categoria)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{produto.unidade}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {produto.estoque} {produto.estoque === 1 ? 'disponível' : 'disponíveis'}
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-base font-semibold text-zinc-900 leading-snug">
                    {produto.nome}
                  </h3>

                  <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed line-clamp-2 flex-1">
                    {produto.descricao || 'Preparado artesanalmente com ingredientes selecionados.'}
                  </p>

                  <div className="mt-5 pt-4 border-t border-zinc-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-lg font-bold tabular-nums text-zinc-900">
                        {formatBRL(produto.preco)}
                      </span>
                      <span className="text-xs text-zinc-500 ml-1">/ {produto.unidade}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddToCart(produto)}
                      aria-label={`Adicionar ${produto.nome} à encomenda`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#3B1F2B] hover:bg-[#2A151E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Seção 3: Como funciona a encomenda */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-zinc-200/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="text-xs font-mono text-[#9A6B2F]">01. Estoque do dia</p>
            <h3 className="mt-1.5 text-base font-semibold text-zinc-900">Cardápio sempre atualizado</h3>
            <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
              Preços, sabores e quantidades disponíveis vêm direto do painel da cozinha, evitando pedidos de itens esgotados.
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#9A6B2F]">02. Pré-encomenda rápida</p>
            <h3 className="mt-1.5 text-base font-semibold text-zinc-900">Reserva automática</h3>
            <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
              Ao confirmar sua sacola, o pedido fica registrado com número de protocolo e o resumo segue pronto para o WhatsApp.
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#9A6B2F]">03. Retirada combinada</p>
            <h3 className="mt-1.5 text-base font-semibold text-zinc-900">Fresco na hora certa</h3>
            <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
              Combine o melhor horário de retirada ou entrega diretamente no atendimento após registrar sua pré-encomenda.
            </p>
          </div>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="border-t border-zinc-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} Sabores da Marta · Confeitaria e Salgados Artesanais.</p>
          <div className="flex items-center gap-6">
            <span>Atendimento de segunda a sábado, 08h às 19h</span>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigateAdmin();
              }}
              className="font-medium text-zinc-700 hover:text-zinc-900 underline underline-offset-4"
            >
              Painel da Marta
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
