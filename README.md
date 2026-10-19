# SUMAD — novo frontend

React + Vite + [Motion](https://motion.dev), consumindo a API Django do SUMAD (`/api/v1`).

```bash
npm install
npm run dev
```

## Como a API é acessada

- Em dev, o Vite faz proxy de `/api` para `SUMAD_API_TARGET` (padrão `https://sumad.devmais.com`). Veja `vite.config.ts` e `.env.example`.
- Autenticação por sessão: `GET auth/csrf/` → `POST auth/login/` → `GET auth/me/`. O cookie `sessionid` é HttpOnly; o `csrftoken` vai no header `X-CSRFToken` em requisições que não são GET (`src/api/client.ts`).
- Qualquer 401/403 fora de `/auth/` derruba a sessão e volta para o login.
- O menu é filtrado por `CurrentUser.permissions` (`src/menu.ts`).

Mapa das telas e contratos: [docs/mapa-sumad.md](docs/mapa-sumad.md).

## Telas

- `/dashboard` — dashboard financeiro (`src/pages/Dashboard.tsx`).
- Telas de lista: configuradas em `src/resources/registry.tsx` e renderizadas por `src/pages/ResourcePage.tsx` (busca, filtros, paginação, tabela que vira cartões no mobile). Para criar uma tela nova, basta adicionar um `PageConfig`.
- `/integracoes` e `/organizacao` — telas somente leitura (`src/pages/Integrations.tsx`, `src/pages/Organization.tsx`).
- Contas a receber e a pagar: detalhe (`/:id`), criar (`/nova`) e editar (`/:id/editar`), com baixa, estorno, cancelamento e emissão de PIX/boleto (`src/pages/finance/`, `src/finance/`).
- Orçamentos: colunas Documentos (boleto, PIX, PDF/aceite, envio por e-mail) e Baixar (cupom fiscal = XML da NFS-e, boleto em PDF) em `src/quotes/QuoteDocs.tsx`.
- Nas outras telas, o botão "Abrir" ainda leva ao registro no SUMAD atual.
- No modo demonstração, o que você cria ou edita fica só na memória da aba e some ao recarregar.

O schema completo da API não fica no repositório. Para gerar uma cópia local: `curl -o docs/openapi.json "https://sumad.devmais.com/api/v1/schema/?format=json"`.
