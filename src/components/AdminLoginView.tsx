import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import type { AdminUser } from '../types/index.ts';
import { api } from '../services/api.ts';

interface AdminLoginViewProps {
  needsSetup: boolean;
  onAuthenticated: (admin: AdminUser) => void;
  onBackToStore: () => void;
}

export function AdminLoginView({
  needsSetup,
  onAuthenticated,
  onBackToStore,
}: AdminLoginViewProps) {
  const [nome, setNome] = useState('Marta');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (email.trim().length < 3) {
      setError('Informe um e-mail ou usuário válido.');
      return;
    }
    if (password.length < (needsSetup ? 6 : 1)) {
      setError(needsSetup ? 'A senha deve ter pelo menos 6 caracteres.' : 'Informe sua senha.');
      return;
    }

    setLoading(true);
    try {
      const res = needsSetup
        ? await api.setupAdmin({ nome: nome.trim() || 'Marta', email: email.trim(), password })
        : await api.loginAdmin({ email: email.trim(), password });
      onAuthenticated(res.admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível autenticar.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Voltar para a vitrine</span>
        </button>

        <div className="bg-white border border-zinc-200 rounded-2xl p-8 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-[#3B1F2B]/10 text-[#3B1F2B] flex items-center justify-center mb-5">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>

          <h1 className="font-display text-2xl font-semibold text-zinc-900">
            {needsSetup ? 'Configurar Acesso da Marta' : 'Painel Administrativo'}
          </h1>
          <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">
            {needsSetup
              ? 'Primeiro acesso detectado. Defina o e-mail e a senha que protegerão o catálogo e as encomendas.'
              : 'Entre com suas credenciais para gerenciar produtos, preços, estoque e encomendas.'}
          </p>

          {error && (
            <div role="alert" className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {needsSetup && (
              <div>
                <label htmlFor="admin-nome" className="block text-xs font-medium text-zinc-700 mb-1">
                  Nome da responsável
                </label>
                <input
                  id="admin-nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Marta"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-zinc-700 mb-1">
                E-mail ou usuário
              </label>
              <input
                id="admin-email"
                type="text"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="marta@saboresdamarta.com.br"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-zinc-700 mb-1">
                Senha {needsSetup && '(mínimo 6 caracteres)'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3B1F2B]/30 focus:border-[#3B1F2B]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#3B1F2B] hover:bg-[#2A151E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {loading
                ? 'Verificando...'
                : needsSetup
                  ? 'Salvar Acesso e Entrar'
                  : 'Entrar no Painel'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
