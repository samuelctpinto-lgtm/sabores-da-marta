-- ============================================================================
-- Sabores da Marta — Script de Modelagem do Banco de Dados (SQL)
-- Compatível com SQLite (execução padrão integrada) e referência MySQL/MariaDB.
-- ============================================================================

-- Tabela principal de produtos (doces e salgados)
-- Nota MySQL equivalente:
--   id INT AUTO_INCREMENT PRIMARY KEY,
--   categoria ENUM('doce', 'salgado') NOT NULL
CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome VARCHAR(120) NOT NULL,
    categoria TEXT NOT NULL CHECK (categoria IN ('doce', 'salgado')),
    descricao TEXT DEFAULT '',
    preco DECIMAL(10, 2) NOT NULL CHECK (preco > 0),
    unidade VARCHAR(30) NOT NULL DEFAULT 'unidade',
    imagem_url VARCHAR(255) DEFAULT '',
    estoque INTEGER NOT NULL DEFAULT 10 CHECK (estoque >= 0),
    disponivel INTEGER NOT NULL DEFAULT 1 CHECK (disponivel IN (0, 1)),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de administradores do painel
CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email VARCHAR(160) NOT NULL UNIQUE,
    nome VARCHAR(120) NOT NULL,
    password_hash TEXT NOT NULL,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de pré-encomendas registradas pela vitrine
CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_nome VARCHAR(120) NOT NULL,
    cliente_telefone VARCHAR(30) NOT NULL,
    observacoes TEXT DEFAULT '',
    total_estimado DECIMAL(10, 2) NOT NULL CHECK (total_estimado >= 0),
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'confirmado', 'concluido', 'cancelado')),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Itens vinculados a cada pré-encomenda
CREATE TABLE IF NOT EXISTS pedido_itens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pedido_id INTEGER NOT NULL,
    produto_id INTEGER,
    produto_nome VARCHAR(120) NOT NULL,
    unidade VARCHAR(30) NOT NULL,
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    preco_unitario DECIMAL(10, 2) NOT NULL CHECK (preco_unitario > 0),
    subtotal DECIMAL(10, 2) NOT NULL CHECK (subtotal > 0),
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
    FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE SET NULL
);
