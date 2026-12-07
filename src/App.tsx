import { useCallback, useEffect, useState } from 'react';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { AdminLoginView } from './components/AdminLoginView.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Header } from './components/Header.tsx';
import { StorefrontView } from './components/StorefrontView.tsx';
import { api, setAuthToken } from './services/api.ts';
import type { AdminUser, CartItem, Produto } from './types/index.ts';
import { calculateCartCount } from './utils/format.ts';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export default function App() {
  const [route, setRoute] = useState<'store' | 'admin'>(() =>
    isAdminPath(window.location.pathname) ? 'admin' : 'store',
  );

  // Estado da vitrine
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [loadingProdutos, setLoadingProdutos] = useState(true);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<'todos' | 'doce' | 'salgado'>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  // Estado da sacola de encomenda
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);

  // Estado de autenticação do painel
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);

  useEffect(() => {
    const onPopState = () => {
      setRoute(isAdminPath(window.location.pathname) ? 'admin' : 'store');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((target: 'store' | 'admin') => {
    const nextPath = target === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(target);
  }, []);

  const loadStoreProdutos = useCallback(async () => {
    setLoadingProdutos(true);
    setStoreError(null);
    try {
      const data = await api.fetchPublicProdutos({
        categoria: activeCategory,
        q: searchQuery,
      });
      setProdutos(Array.isArray(data) ? data : []);
    } catch (err) {
      setProdutos([]);
      setStoreError(err instanceof Error ? err.message : 'Erro ao carregar o cardápio.');
    } finally {
      setLoadingProdutos(false);
    }
  }, [activeCategory, searchQuery]);

  useEffect(() => {
    loadStoreProdutos();
  }, [loadStoreProdutos]);

  const checkAdminStatus = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const status = await api.getAuthStatus();
      setNeedsSetup(status.needsSetup);
      if (status.authenticated && status.admin) {
        setAdminUser(status.admin);
      } else {
        setAdminUser(null);
      }
    } catch {
      setAdminUser(null);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    if (route === 'admin') {
      checkAdminStatus();
    }
  }, [route, checkAdminStatus]);

  const handleAddToCart = (produto: Produto) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.produto.id === produto.id);
      if (existing) {
        if (existing.quantidade >= produto.estoque) {
          return prev;
        }
        return prev.map((i) =>
          i.produto.id === produto.id ? { ...i, quantidade: i.quantidade + 1 } : i,
        );
      }
      return [...prev, { produto, quantidade: 1 }];
    });
    setAddedFeedback(`${produto.nome} adicionado à encomenda.`);
    setTimeout(() => {
      setAddedFeedback((current) =>
        current === `${produto.nome} adicionado à encomenda.` ? null : current,
      );
    }, 2500);
  };

  const handleUpdateQty = (produtoId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.produto.id !== produtoId) return item;
          const next = Math.min(item.produto.estoque, item.quantidade + delta);
          return next <= 0 ? null : { ...item, quantidade: next };
        })
        .filter((x): x is CartItem => x !== null),
    );
  };

  const handleRemoveItem = (produtoId: number) => {
    setCart((prev) => prev.filter((item) => item.produto.id !== produtoId));
  };

  const handleLogout = useCallback(() => {
    setAuthToken(null);
    setAdminUser(null);
    checkAdminStatus();
  }, [checkAdminStatus]);

  if (route === 'admin') {
    if (checkingAuth && !adminUser) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm text-zinc-600">
          Verificando acesso...
        </div>
      );
    }

    if (!adminUser) {
      return (
        <AdminLoginView
          needsSetup={needsSetup}
          onAuthenticated={(admin) => {
            setAdminUser(admin);
            setNeedsSetup(false);
          }}
          onBackToStore={() => navigateTo('store')}
        />
      );
    }

    return (
      <AdminDashboardView
        admin={adminUser}
        onLogout={handleLogout}
        onBackToStore={() => navigateTo('store')}
        onCatalogMutated={loadStoreProdutos}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-zinc-900">
      <Header
        cartCount={calculateCartCount(cart)}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        onOpenCart={() => setCartOpen(true)}
        onNavigateAdmin={() => navigateTo('admin')}
        onNavigateHome={() => navigateTo('store')}
      />

      {addedFeedback && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-xl bg-zinc-900 text-white text-xs font-medium shadow-lg flex items-center gap-3"
        >
          <span>{addedFeedback}</span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="underline underline-offset-2 text-amber-200 hover:text-white cursor-pointer"
          >
            Ver sacola
          </button>
        </div>
      )}

      <StorefrontView
        produtos={produtos}
        loading={loadingProdutos}
        error={storeError}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        onCategoryChange={setActiveCategory}
        onSearchChange={setSearchQuery}
        onAddToCart={handleAddToCart}
        onRetry={loadStoreProdutos}
        onNavigateAdmin={() => navigateTo('admin')}
      />

      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderCompleted={loadStoreProdutos}
      />
    </div>
  );
}
