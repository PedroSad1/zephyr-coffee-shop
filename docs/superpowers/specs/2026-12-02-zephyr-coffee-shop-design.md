# Design — Loja de cafés com Module Federation + Zephyr Cloud

Data: 2026-12-02 · Status: rascunho para aprovação

## 1. Intenção e o porquê

Teste técnico de processo seletivo. A tarefa pedida: _"Deploy an application using Zephyr and
Module Federation, relying on Zephyr's default Cloud integration."_

Entregas exigidas:

1. Repositório **público** no GitHub, na conta pessoal **PedroSad1**.
2. Vídeo curto mostrando o workflow de deploy, os passos para fazer funcionar e a aplicação rodando.

Depois, o candidato precisará (a) explicar o entendimento da implementação e do deploy e
(b) dar feedback sobre o teste.

O avaliador vai olhar além de "funciona": **qualidade de código, documentação, boas práticas e
uma aplicação funcional**. O projeto deve servir de vitrine de engenharia, e o diferencial do
Zephyr (deploy independente de micro-frontends, versões imutáveis, troca de versão e rollback
sem rebuild) precisa ficar evidente.

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos**

- Monorepo com 1 host + 2 remotes React, publicados no Zephyr Cloud (integração de nuvem padrão,
  sem provedor de nuvem próprio).
- Cada remote publicável de forma independente; o host em produção passa a usar a nova versão
  de um remote **sem rebuild do host**.
- Comunicação entre micro-frontends desacoplada, por contrato tipado.
- CI no GitHub Actions: lint, typecheck, testes e deploy no Zephyr dos projetos afetados.
- Documentação clara: README, diagrama, ADRs, guia de deploy, roteiro do vídeo.
- Testes: unitários/componentes + 1 fluxo ponta a ponta.

**Não-objetivos**

- Backend real, autenticação, pagamento, i18n, SSR.
- Infra de nuvem própria (Cloudflare, AWS etc.): usa-se só a nuvem padrão do Zephyr.

**Anti-objetivos** (fracasso mesmo que "funcione")

- Remotes acoplados a ponto de exigir deploy conjunto (ex.: store compartilhada com formato fixo).
- Host com URLs de remotes fixas no código (perderia a resolução de versões do Zephyr).
- Over-engineering que o candidato não consiga explicar com segurança na entrevista.
- Segredos (token do Zephyr) commitados no repositório.

## 3. Restrições

- Conta GitHub **PedroSad1**. Hoje o token do `gh` dessa conta está inválido; o usuário precisa
  rodar `gh auth login -h github.com` antes de criar o repositório. Commits com identidade dessa conta.
- Zephyr exige repositório git com remote configurado (erros ZE10014/ZE10015) e conta em
  app.zephyr-cloud.io com o GitHub vinculado ao autor dos deploys.
- CI autentica por `ZE_CI_TOKEN` (token de CI da organização, guardado como secret
  `ZEPHYR_CI_TOKEN`), com `ZE_FAIL_BUILD: true`.
- **Pré-requisitos manuais do usuário** (bloqueiam o primeiro deploy; o resto pode avançar antes):
  (1) `gh auth login` na conta PedroSad1; (2) criar conta em app.zephyr-cloud.io (ainda não existe
  em 2026-12-02) com login via GitHub PedroSad1; (3) gerar o token de CI e salvá-lo como secret
  `ZEPHYR_CI_TOKEN` no repositório. A implementação começa pelo código local e pede esses passos
  quando chegar ao primeiro deploy.
- Recursos do plano gratuito do Zephyr (token de CI, ambientes, tags, rollback) não foram
  confirmados. Se o token de CI não estiver disponível, o deploy passa a ser feito localmente com
  login no Zephyr, e a CI fica só com lint/testes/build; o spike (5.5) verifica isso.
- Remotes devem ser publicados antes do host no primeiro deploy (o grafo de dependências do Zephyr
  é montado em ordem).

## 4. Abordagens consideradas

### 4.1 Tamanho/forma do projeto

- A) Host + 1 remote simples — rápido, mas mostra pouco.
- B) Host + 2–3 remotes com domínio real, repositório simples.
- **C) B dentro de um monorepo — escolhida pelo usuário.** Mais impressionante; custo: mais
  ferramenta para explicar.

### 4.2 Ferramenta do monorepo (decisão do Claude, aceita sem objeção)

- **Nx + Rspack — escolhida.** Geradores de host/remote para Module Federation, grafo de
  dependências, `nx affected` para CI enxuta. Rspack é o bundler recomendado pelo Zephyr.
- Turborepo — mais leve, porém toda a configuração de MF seria manual.

### 4.3 Comunicação entre micro-frontends

- **A) Eventos tipados no navegador (`CustomEvent`) — escolhida pelo usuário.** Estado do carrinho
  vive no remote `cart` (persistido em `localStorage`); catálogo emite `cart:add`; header do shell
  escuta `cart:updated`. Acoplamento mínimo, deploy independente preservado.
- B) Store compartilhada (Zustand singleton via MF) — menos código, mas acopla versões e obriga
  deploy conjunto.
- C) Shell dono do estado, passando props — shell vira gargalo.

## 5. O que foi decidido

### 5.1 Domínio

Loja de cafés especiais (catálogo de grãos). Escolhido por ser um exemplo clássico de
micro-frontends: o avaliador reconhece as fronteiras imediatamente.

### 5.2 Estrutura

```
apps/
  shell     (host)   → layout, rotas, header com contador do carrinho, fallbacks de erro
  catalog   (remote) → lista de produtos, filtro, página de detalhe, botão "adicionar"
  cart      (remote) → carrinho, alterar quantidade/remover, resumo, checkout simulado
libs/
  shared/ui        → componentes de design system (Button, Card, Badge, etc.)
  shared/contracts → tipos de domínio (Product, CartItem) e contrato de eventos
  shared/data      → catálogo estático em JSON/TS (sem backend)
```

### 5.3 Comportamento

- **Shell**: roteamento (`/` → catálogo, `/product/:id` → detalhe, `/cart` → carrinho); header
  com contador de itens que escuta `cart:updated`; cada remote carregado sob demanda, envolto em
  `Suspense` + error boundary — se o remote falhar, o shell mostra um aviso e o resto continua.
- **Catalog**: lista com filtro (ex.: torra/origem), detalhe do produto, emite `cart:add`.
- **Cart**: dono único do estado do carrinho; escuta `cart:add`; persiste em `localStorage`;
  emite `cart:updated` (com contagem/total) a cada mudança, inclusive no carregamento inicial;
  checkout simulado limpa o carrinho e mostra confirmação.
- **Carrinho ativo desde o início** _(decisão do Claude)_: o remote `cart` expõe, além da página,
  um componente "headless" `CartRuntime` (sem UI) que o shell monta no layout logo ao iniciar. É ele
  que escuta `cart:add`, persiste e emite `cart:updated`, então o contador funciona em qualquer rota
  sem o shell conhecer o formato do `localStorage`. Se o remote `cart` falhar ao carregar, o shell
  emite `cart:unavailable` e o catálogo desabilita o botão "adicionar" com uma mensagem — degradação
  explícita, não erro silencioso.
- **Contrato de eventos**: definido em `shared/contracts` com nomes, payloads tipados e helpers
  `emit`/`subscribe`; mudanças de contrato devem ser retrocompatíveis.

### 5.4 Stack

React (versão estável atual) + TypeScript estrito, Rspack, Module Federation via Nx, Tailwind
em `shared/ui`, React Router no shell, pnpm, Vitest + Testing Library, Playwright para E2E,
ESLint + Prettier.

### 5.5 Zephyr e deploy

- Plugin `zephyr-rspack-plugin` (`withZephyr()`) em todos os apps.
- Shell resolve remotes via `zephyr:dependencies` por tag/ambiente (ex.: `catalog@latest`),
  nunca por URL fixa.
- Fluxo no GitHub Actions _(decisão do Claude, simplificada após revisão)_: PR → lint, typecheck,
  testes e build dos projetos afetados, **sem deploy** (preview por PR fica fora do escopo: um PR
  que muda só o `cart` não teria um shell próprio para visualizá-lo); merge na `main` → deploy no
  Zephyr dos projetos afetados, remotes antes do host.
- **Primeira tarefa da implementação é um spike** _(decisão do Claude)_: confirmar na prática como
  o shell publicado passa a usar uma nova versão de um remote — se automaticamente (tag/ambiente que
  segue `latest`) ou via promoção da versão num ambiente no painel do Zephyr. Qualquer dos dois
  serve para a demo; o resultado define a "URL de produção" (URL de ambiente do Zephyr) e o roteiro
  dos passos 4 e 5 do vídeo. Se for manual, a demo apresenta isso como release controlado.

### 5.6 Documentação

README (visão, diagrama de arquitetura, como rodar, como publicar), ADRs curtos (monorepo/Nx,
comunicação por eventos, resolução de remotes pelo Zephyr), guia de deploy passo a passo,
roteiro do vídeo de demonstração.

### 5.7 Demonstração (vídeo)

1. Visão da arquitetura e do repositório.
2. Deploy inicial (remotes → host), URLs geradas no Zephyr.
3. App rodando: navegar, adicionar ao carrinho, contador atualiza, checkout.
4. Alteração só no `cart` → PR/merge → CI publica só o `cart` → produção reflete sem rebuild do shell.
5. Rollback do `cart` no painel do Zephyr, sem rebuild.

### 5.8 Ordem de construção _(decisão do Claude)_

Em fases, para ter sempre algo entregável:

1. Monorepo + shell/catalog/cart mínimos rodando local com MF; spike do Zephyr; primeiro deploy.
2. Funcionalidades completas, contrato de eventos, `shared/ui`, testes unitários.
3. CI no GitHub Actions com deploy.
4. E2E com Playwright, documentação (README, ADRs, guia de deploy), roteiro do vídeo.
   Se faltar tempo, corta-se nesta ordem: filtro do catálogo, depois Playwright.

## 6. Decisões do Claude (o usuário pode revisar)

- Repositório e documentação em **inglês** (o teste é em inglês); conversa segue em português.
- Nx + Rspack; pnpm; Tailwind; React Router; Vitest + Playwright.
- Sem backend; dados estáticos.
- Fluxo de CI descrito em 5.5.

## 7. O que fica com quem vai construir

- Versões exatas de Nx, React e plugins; configuração fina de `shared` no MF.
- Visual/design dos componentes (limpo e responsivo, sem exagero).
- Conteúdo do catálogo (8–12 produtos fictícios).
- Organização interna de pastas de cada app, regras de lint.
