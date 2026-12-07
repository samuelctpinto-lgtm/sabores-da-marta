# Sabores da Marta — Vitrine Digital & Painel Administrativo

Aplicação web full-stack para gestão de catálogo de doces e salgados artesanais, controle diário de estoque, registro de pré-encomendas com integração WhatsApp e painel administrativo protegido com banco de dados SQL.

## Estrutura do Projeto

- `database/`
  - `schema.sql`: Script SQL com a definição das tabelas (`produtos`, `admins`, `pedidos`, `pedido_itens`).
  - `db.ts`: Conexão SQLite com `better-sqlite3`, execução idempotente do schema e carga inicial de produtos.
- `server/`
  - `auth.ts`: Hash de senhas (`crypto.scryptSync` + `timingSafeEqual`) e autenticação Bearer via tokens assinados HMAC-SHA256.
  - `validation.ts`: Validação de entrada no servidor (impede preço negativo, campos obrigatórios vazios e URLs inseguras).
  - `routes/auth.ts`: Login e configuração inicial segura do primeiro acesso administrativo.
  - `routes/produtos.ts`: API REST CRUD com consultas parametrizadas (Prepared Statements) e filtro por status (`todos`, `disponiveis`, `esgotados`).
  - `routes/pedidos.ts`: Registro transacional de pré-encomendas com abatimento automático do estoque diário.
  - `routes/upload.ts`: Upload seguro de fotos de produtos (JPG, PNG, WEBP até 3 MB).
- `src/`
  - `components/`: Interface da Vitrine Pública (`StorefrontView`, `Header`, `CartDrawer`, `ProductImage`) e do Painel Administrativo (`AdminLoginView`, `AdminDashboardView`, `ProductFormModal`, `DeleteConfirmModal`).
  - `services/api.ts`: Cliente HTTP tipado.
  - `utils/format.ts`: Funções puras de formatação e cálculo de sacola.

## Como Executar Localmente

1. **Instalar dependências**:
   ```bash
   npm install
   ```

2. **Configurar variáveis de ambiente** (opcional para ambiente local):
   Copie `.env.example` para `.env` caso queira definir `ADMIN_EMAIL`, `ADMIN_PASSWORD` ou `WHATSAPP_NUMBER` personalizados.
   > Sem `ADMIN_PASSWORD` definido, ao acessar `/admin` pela primeira vez o sistema exibe o formulário de **Configurar Acesso da Marta** para criar o usuário e senha iniciais diretamente no banco.

3. **Iniciar o servidor de desenvolvimento** (porta `3000`):
   ```bash
   npm run dev
   ```
   - Vitrine pública: `http://localhost:3000/`
   - Painel administrativo: `http://localhost:3000/admin`

4. **Executar os testes unitários**:
   ```bash
   npx tsx --test server/validation.test.ts src/utils/format.test.ts
   ```
