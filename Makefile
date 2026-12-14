# planta — atalhos do dia a dia. Rode `make` para ver a lista.
.DEFAULT_GOAL := help
PORT ?= 5173
BIN := node_modules/.bin

.PHONY: help install dev build preview check test typecheck nuvem nuvem-parar nuvem-status localstack drawio clean

help: ## Mostra esta ajuda
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36mmake %-14s\033[0m %s\n", $$1, $$2}'

install: ## Instala as dependências (npm)
	npm install

dev: node_modules ## Abre o app em http://localhost:5173 (mude com PORT=...)
	@PORT=$(PORT) scripts/dev.sh

build: node_modules ## Gera a versão final em dist/
	npm run build

preview: build ## Serve a versão final gerada
	$(BIN)/vite preview

check: typecheck test ## Typecheck + todos os testes

test: node_modules ## Só os testes
	$(BIN)/vitest run

typecheck: node_modules ## Só o typecheck
	$(BIN)/vue-tsc --noEmit

nuvem: ## Liga draw.io (8081), moto/AWS (5000) e Azurite/Azure (10000-10002) no Docker
	docker compose up -d drawio moto azurite

nuvem-parar: ## Desliga os contêineres
	docker compose down

nuvem-status: ## Mostra o que está ligado
	docker compose ps

localstack: ## Liga o LocalStack (precisa de LOCALSTACK_AUTH_TOKEN no .env; veja o laboratório 06)
	@test -f .env && grep -q LOCALSTACK_AUTH_TOKEN .env || { echo "Falta LOCALSTACK_AUTH_TOKEN no arquivo .env (laboratório 06)"; exit 1; }
	docker compose up -d localstack

drawio: ## Liga só o draw.io
	docker compose up -d drawio

clean: ## Apaga dist/ e arquivos gerados
	rm -rf dist public/excalidraw-assets labs/funcoes/*/*.zip

node_modules: package.json
	npm install
	@touch node_modules
