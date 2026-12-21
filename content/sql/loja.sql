CREATE TABLE clientes (
  id        INTEGER PRIMARY KEY,
  nome      TEXT NOT NULL,
  cidade    TEXT NOT NULL,
  criado_em DATE NOT NULL
);
CREATE TABLE produtos (
  id        INTEGER PRIMARY KEY,
  nome      TEXT NOT NULL,
  categoria TEXT NOT NULL,
  preco     NUMERIC(10,2) NOT NULL CHECK (preco >= 0)
);
CREATE TABLE pedidos (
  id         INTEGER PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id),
  criado_em  DATE NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('pendente', 'pago', 'cancelado'))
);
CREATE TABLE itens (
  pedido_id  INTEGER NOT NULL REFERENCES pedidos(id),
  produto_id INTEGER NOT NULL REFERENCES produtos(id),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  preco_unit NUMERIC(10,2) NOT NULL,
  PRIMARY KEY (pedido_id, produto_id)
);

INSERT INTO clientes VALUES
  (1, 'Ana',  'Fortaleza', '2025-01-10'),
  (2, 'Bia',  'Recife',    '2025-02-03'),
  (3, 'Caio', 'Fortaleza', '2025-02-20'),
  (4, 'Duda', 'São Paulo', '2025-03-15'),
  (5, 'Edu',  'Recife',    '2025-04-01');
INSERT INTO produtos VALUES
  (1, 'Caderno', 'papelaria',   20.00),
  (2, 'Caneta',  'papelaria',    5.00),
  (3, 'Mochila', 'acessorios', 120.00),
  (4, 'Fone',    'eletronicos', 80.00),
  (5, 'Mouse',   'eletronicos', 60.00),
  (6, 'Teclado', 'eletronicos',150.00);
INSERT INTO pedidos VALUES
  (10, 1, '2025-05-01', 'pago'),
  (11, 1, '2025-05-20', 'pago'),
  (12, 2, '2025-05-21', 'cancelado'),
  (13, 3, '2025-06-02', 'pago'),
  (14, 4, '2025-06-10', 'pendente'),
  (15, 2, '2025-06-15', 'pago');
INSERT INTO itens VALUES
  (10, 1,  2,  20.00),
  (10, 2,  3,   5.00),
  (11, 3,  1, 120.00),
  (12, 4,  1,  80.00),
  (13, 1,  1,  20.00),
  (13, 4,  1,  80.00),
  (14, 5,  1,  60.00),
  (15, 2, 10,   5.00),
  (15, 1,  1,  20.00);
