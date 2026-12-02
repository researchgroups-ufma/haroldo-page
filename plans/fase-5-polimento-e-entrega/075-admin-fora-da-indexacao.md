# Plano 075 — `/admin` fora da indexação por um bloco próprio no `_headers` (RF-30, Decisão 8)

**Status:** DONE
**RFs cobertos:** **RF-30** (`/admin` fora da indexação); sabatina "Lacunas da auditoria de qualidade", Decisão 5, item 1, corrigida pela Decisão 8; §12 fase 5, item "SEO completo" (parte `/admin`; o item fecha com 076, 077 e 078)
**Depende de:** nenhum
**Modelo recomendado:** sonnet
**Agente recomendado:** implementer
**Executável por:** agente; o `curl` em produção é do orquestrador, depois do push
**PRD:** `S:\Projetos\academic_page\haroldo\PRD.md`
**Projeto:** `S:\Projetos\academic_page\haroldo`

## Objetivo

`public/_headers` ganha um bloco `/admin/*` com `X-Robots-Tag: noindex`, separado do bloco global
`/*`, para o painel continuar fora da indexação quando a Q-05 tirar o `noindex` provisório. O
`robots.txt` **não** ganha `Disallow: /admin/`. O teste de `dist` lê o `_headers` por blocos, com um
leitor que os planos 082 e 084 reaproveitam.

## Arquivos afetados

- `public/_headers` — bloco `/admin/*` novo e comentário do topo atualizado
- `tests/dist/site-gerado.test.ts` — função `parseHeadersFile` e um `describe` novo

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. **`public/robots.txt` não muda** (Decisão 8).

## Contexto necessário

**Decisão 8** (`docs/sabatinas/CHANGELOG_sabatina_auditoria-qualidade.md`): o `/admin` sai da
indexação **só** pelo `X-Robots-Tag: noindex` num bloco `/admin/*` próprio, que fica depois que o
`/*` sair. Sem `Disallow: /admin/`, porque o buscador que não pode rastrear a URL não lê o `noindex`
e pode indexá-la sem conteúdo se houver link externo (recomendação documentada do Google). A
Decisão 5, item 1, pedia o `Disallow` e foi corrigida por esta.

**`public/_headers` hoje** (12 linhas; o comentário explica o provisório):

```
# Provisório: enquanto o site vive no subdomínio *.workers.dev (A-07, Q-05 em aberto),
# `Disallow: /` no robots.txt bloqueia rastreamento, mas não garante não indexação — uma
# URL descoberta por link externo pode ser indexada mesmo assim. Este header garante a
# não indexação de fato. A fase 5 (RF-30) remove o bloco `/*` abaixo junto com a reativação
# da linha `Sitemap` no robots.txt, quando o domínio próprio (Q-05) estiver definido. O
# bloco `/_astro/*` (cache imutável dos arquivos com hash no nome) fica.
/*
  X-Robots-Tag: noindex

/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```

O comentário tem de mudar em dois pontos: (1) quando a Q-05 chegar, sai **só a linha
`X-Robots-Tag` do `/*`**, não o bloco (o plano 082 põe cabeçalhos de segurança nele); (2) o bloco
`/admin/*` fica para sempre, com a citação da Decisão 8 e do RF-30. Não reescreva o resto.

**Formato do `_headers`** (Cloudflare Workers Static Assets): linha sem recuo = padrão de caminho
(`*` casa qualquer sequência); linhas recuadas abaixo dele = `Nome: valor`; `#` é comentário;
linha em branco separa blocos. Quando vários blocos casam a mesma URL, os cabeçalhos se somam; a
documentação da Cloudflare diz que o mesmo nome em dois blocos sai com os valores unidos por
vírgula — **não medido neste projeto**. Hoje `/admin/index.html` casa `/*` e passará a casar
`/admin/*`: em produção o valor pode sair `noindex` ou `noindex, noindex`. Os dois valem; registre o
que sair.

O painel é `public/admin/` (gerado pelo `tinacms build`, no `.gitignore`), copiado para
`dist/admin/` pelo build. O `_headers` também é copiado para `dist/_headers`.

**`parseHeadersFile(text)`**, no topo do teste, ao lado de `listFiles`: devolve
`{ pattern: string; headers: [string, string][] }[]` na ordem do arquivo; ignora comentário e linha
em branco; linha recuada antes de qualquer padrão lança erro com o número da linha. Os planos 082
e 084 vão usá-la, então nada de asserção dentro dela. TSDoc obrigatório.

**Asserções** (`describe('/admin fora da indexação (RF-30, Decisão 8)')`), todas sobre
`dist/_headers` e `dist/robots.txt`:
1. existe um bloco de padrão **exatamente** `/admin/*` com `X-Robots-Tag: noindex`;
2. o `noindex` do `/admin/*` não depende do `/*`: o teste remove, numa cópia em memória da lista de
   blocos, toda linha `X-Robots-Tag` do `/*` e confere que o `/admin/*` continua com ela;
3. `dist/robots.txt` não tem linha que case `/^Disallow:\s*\/admin/im`.

Sem asserção sobre o `Disallow: /` global: ele sai no plano 085.

**Regras de código:** `plans/fase-5-polimento-e-entrega/README.md`, seção "Regras de código".
Atualize o cabeçalho §10.1 do teste (Descrição, `Atualizado em`, `Versão`).

## Passos

1. Bloco `/admin/*` e comentário em `public/_headers` → verify: `git diff -- public/_headers` colado.
2. `parseHeadersFile` e as três asserções → verify: `npm run build:pipeline` e `npm run test:dist` colados.
3. Canário A: apague o bloco `/admin/*` de `dist/_headers` (o artefato, não a fonte) e rode `npm run test:dist` → a asserção 1 reprova; refaça o build → verify: saídas coladas.
4. Canário B: acrescente `Disallow: /admin/` a `dist/robots.txt` e rode `npm run test:dist` → a asserção 3 reprova; refaça o build → verify: saídas coladas.
5. Prova local de que o bloco vale sem o `/*`: com o `dist/` do build final, apague a linha `X-Robots-Tag` do `/*` **só em `dist/_headers`**, suba `npx wrangler dev --port 8787` com `Start-Process` (sem deixá-lo rodando no fim), e rode `curl.exe -sI http://localhost:8787/admin/index.html` e `curl.exe -sI http://localhost:8787/sobre/`. Esperado: `x-robots-tag: noindex` no primeiro e ausente no segundo. Pare o processo e refaça o build → verify: as duas saídas do `curl` coladas e `Get-Process` sem `workerd`. Se o `wrangler dev` pedir login ou ignorar o `_headers`, cole a saída e siga: a prova fica para o `curl` de produção.
6. Portão → verify: `npm run lint`, `npm run format:check`, `npm run test:coverage` colados; `git diff --stat -- public/robots.txt` vazio.

**Do orquestrador, depois do push e do Workers Builds verde:** `curl.exe -sI https://haroldo-page.and-near.workers.dev/admin/index.html` e o mesmo em `/admin/`, colados na Evidência.

## Critérios de aceitação

- [x] `public/_headers` com bloco `/admin/*` e `X-Robots-Tag: noindex`; comentário diz que sai só a linha do `/*`
- [x] Teste "o noindex do /admin/* não depende do /*" verde, e os canários A e B vermelhos
- [x] `robots.txt` intocado, sem `Disallow: /admin/`
- [x] Prova local do passo 5 colada, ou o bloqueio dela registrado
- [x] `curl` de produção em `/admin/index.html` com `x-robots-tag` (orquestrador)
- [x] `lint`, `format:check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada
- [x] TSDoc em `parseHeadersFile`

## Evidência

Saídas capturadas em `.txt` no scratchpad e inseridas por script, depois da última edição de código. Datas locais de 2026-12-02.

**Passo 1 — `git diff -- public/_headers`**

```
diff --git a/public/_headers b/public/_headers
index 1c30a67..f091a40 100644
--- a/public/_headers
+++ b/public/_headers
@@ -1,11 +1,19 @@
 # Provisório: enquanto o site vive no subdomínio *.workers.dev (A-07, Q-05 em aberto),
 # `Disallow: /` no robots.txt bloqueia rastreamento, mas não garante não indexação — uma
 # URL descoberta por link externo pode ser indexada mesmo assim. Este header garante a
-# não indexação de fato. A fase 5 (RF-30) remove o bloco `/*` abaixo junto com a reativação
-# da linha `Sitemap` no robots.txt, quando o domínio próprio (Q-05) estiver definido. O
-# bloco `/_astro/*` (cache imutável dos arquivos com hash no nome) fica.
+# não indexação de fato. A fase 5 (RF-30) remove, do bloco `/*` abaixo, só a linha
+# `X-Robots-Tag` (o bloco fica: os cabeçalhos de segurança entram nele, RNF-17), junto com a
+# reativação da linha `Sitemap` no robots.txt, quando o domínio próprio (Q-05) estiver
+# definido. O bloco `/_astro/*` (cache imutável dos arquivos com hash no nome) fica.
 /*
   X-Robots-Tag: noindex
 
+# Permanente (RF-30, sabatina "Lacunas da auditoria de qualidade", Decisão 8): o painel
+# fica fora da indexação só por este header, sem `Disallow: /admin/` no robots.txt — o
+# buscador que não pode rastrear a URL não lê o `noindex` e pode indexá-la sem conteúdo.
+# Este bloco não sai quando o `/*` perder o `X-Robots-Tag`.
+/admin/*
+  X-Robots-Tag: noindex
+
 /_astro/*
   Cache-Control: public, max-age=31536000, immutable
EXIT=0
```

**Passo 2 — `npm run build:pipeline` (primeiro build, com o teste novo já escrito)**

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  13:54:59
   Duration  1.05s (transform 1.82s, setup 0ms, import 3.09s, tests 132ms, environment 1ms)

Starting Tina build
│
○  Tina build complete ───────────────────────────────────────────────────────────────────────────────────────────╮
│                                                                                                                 │
│  🦙 Tina Config                                                                                                 │
│     API url:            https://content.tinajs.io/4.1/content/8be98053-68c3-4262-b7bd-dd1286e1c7ad/github/main  │
│                                                                                                                 │
│  🤖 Auto-generated files                                                                                        │
│     GraphQL Client:     tina/__generated__/client.ts                                                            │
│     Typescript Types:   tina/__generated__/types.ts                                                             │
│     Static HTML file:   public/admin/index.html                                                                 │
│                                                                                                                 │
│                                                                                                                 │
├─────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
13:55:25 [content] Syncing content
13:55:25 [content] Synced content
13:55:25 [types] Generated 462ms
13:55:25 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

13:55:34 [content] Syncing content
13:55:34 [content] Synced content
13:55:34 [types] Generated 458ms
13:55:34 [build] output: "static"
13:55:34 [build] mode: "static"
13:55:34 [build] directory: S:\Projetos\academic_page\haroldo\dist\
13:55:34 [build] Collecting build info...
13:55:34 [build] ✓ Completed in 502ms.
13:55:35 [build] Building static entrypoints...
13:55:35 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
13:55:35 [vite] ✓ built in 421ms
13:55:35 [vite] ✓ built in 78ms
13:55:35 [build] Rearranging server assets...

 generating static routes 
13:55:35   ├─ /404.html (+12ms) 
13:55:35   ├─ /en/404/index.html (+3ms) 
13:55:35   ├─ /en/about/index.html (+6ms) 
13:55:35   ├─ /en/outreach/ifma-pedreiras/index.html (+2ms) 
13:55:35   ├─ /en/outreach/ufma-bacabal/index.html (+2ms) 
13:55:35   ├─ /en/outreach/index.html (+4ms) 
13:55:35   ├─ /en/publications/index.html (+6ms) 
13:55:35   ├─ /en/research/index.html (+5ms) 
13:55:35   ├─ /en/teaching/fisica-moderna/index.html (+13ms) 
13:55:35   ├─ /en/teaching/mecanica-classica/index.html (+3ms) 
13:55:35   ├─ /en/teaching/index.html (+5ms) 
13:55:35   ├─ /en/index.html (+4ms) 
13:55:35   ├─ /ensino/fisica-moderna/index.html (+2ms) 
13:55:35   ├─ /ensino/mecanica-classica/index.html (+2ms) 
13:55:35   ├─ /ensino/index.html (+3ms) 
13:55:35   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
13:55:35   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
13:55:35   ├─ /extensao/index.html (+2ms) 
13:55:35   ├─ /pesquisa/index.html (+2ms) 
13:55:35   ├─ /publicacoes/index.html (+3ms) 
13:55:35   ├─ /sobre/index.html (+2ms) 
13:55:35   ├─ /index.html (+2ms) 
13:55:35 ✓ Completed in 122ms.

13:55:35 [build] ✓ Completed in 680ms.
13:55:35 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
13:55:35 [build] 22 page(s) built in 1.21s
13:55:35 [build] Complete!
EXIT=0
```

**Passo 2 — `npm run test:dist` (63 testes, os 3 novos incluídos)**

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  2 passed (2)
      Tests  63 passed (63)
   Start at  13:55:37
   Duration  550ms (transform 140ms, setup 0ms, import 272ms, tests 392ms, environment 0ms)

EXIT=0
```

**Passo 3 — canário A: bloco `/admin/*` apagado de `dist/_headers`, `npm run test:dist` reprova as asserções 1 e 2**

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (53 tests | 2 failed) 233ms
     × existe um bloco /admin/* com X-Robots-Tag: noindex 4ms
     × o noindex do /admin/* não depende do /* 1ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > /admin fora da indexação (RF-30, Decisão 8) > existe um bloco /admin/* com 
X-Robots-Tag: noindex
AssertionError: bloco /admin/* ausente de dist/_headers: expected undefined to be defined
 ❯ tests/dist/site-gerado.test.ts:961:67
    959|   it('existe um bloco /admin/* com X-Robots-Tag: noindex', () => {
    960|     const adminBlock = blocks.find((block) => block.pattern === '/admi…
    961|     expect(adminBlock, 'bloco /admin/* ausente de dist/_headers').toBe…
       |                                                                   ^
    962|     expect(adminBlock?.headers.filter(robotsTag).map(([, value]) => va…
    963|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/dist/site-gerado.test.ts > /admin fora da indexação (RF-30, Decisão 8) > o noindex do /admin/* não 
depende do /*
AssertionError: bloco /admin/* ausente depois de tirar o X-Robots-Tag do /*: expected undefined to be defined
 ❯ tests/dist/site-gerado.test.ts:970:87
    968|     );
    969|     const adminBlock = withoutGlobalTag.find((block) => block.pattern …
    970|     expect(adminBlock, 'bloco /admin/* ausente depois de tirar o X-Rob…
       |                                                                                       ^
    971|     expect(adminBlock?.headers.filter(robotsTag).map(([, value]) => va…
    972|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 61 passed (63)
   Start at  13:55:39
   Duration  564ms (transform 141ms, setup 0ms, import 270ms, tests 397ms, environment 0ms)

EXIT=1
```

**Passo 3 — build refeito depois do canário A**

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  13:55:41
   Duration  1.03s (transform 1.75s, setup 0ms, import 3.06s, tests 132ms, environment 1ms)

Starting Tina build
│
○  Tina build complete ───────────────────────────────────────────────────────────────────────────────────────────╮
│                                                                                                                 │
│  🦙 Tina Config                                                                                                 │
│     API url:            https://content.tinajs.io/4.1/content/8be98053-68c3-4262-b7bd-dd1286e1c7ad/github/main  │
│                                                                                                                 │
│  🤖 Auto-generated files                                                                                        │
│     GraphQL Client:     tina/__generated__/client.ts                                                            │
│     Typescript Types:   tina/__generated__/types.ts                                                             │
│     Static HTML file:   public/admin/index.html                                                                 │
│                                                                                                                 │
│                                                                                                                 │
├─────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
13:56:07 [content] Syncing content
13:56:07 [content] Synced content
13:56:07 [types] Generated 454ms
13:56:07 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

13:56:16 [content] Syncing content
13:56:16 [content] Synced content
13:56:16 [types] Generated 442ms
13:56:16 [build] output: "static"
13:56:16 [build] mode: "static"
13:56:16 [build] directory: S:\Projetos\academic_page\haroldo\dist\
13:56:16 [build] Collecting build info...
13:56:16 [build] ✓ Completed in 480ms.
13:56:16 [build] Building static entrypoints...
13:56:17 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
13:56:17 [vite] ✓ built in 418ms
13:56:17 [vite] ✓ built in 79ms
13:56:17 [build] Rearranging server assets...

 generating static routes 
13:56:17   ├─ /404.html (+12ms) 
13:56:17   ├─ /en/404/index.html (+3ms) 
13:56:17   ├─ /en/about/index.html (+7ms) 
13:56:17   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
13:56:17   ├─ /en/outreach/ufma-bacabal/index.html (+2ms) 
13:56:17   ├─ /en/outreach/index.html (+5ms) 
13:56:17   ├─ /en/publications/index.html (+7ms) 
13:56:17   ├─ /en/research/index.html (+5ms) 
13:56:17   ├─ /en/teaching/fisica-moderna/index.html (+4ms) 
13:56:17   ├─ /en/teaching/mecanica-classica/index.html (+2ms) 
13:56:17   ├─ /en/teaching/index.html (+4ms) 
13:56:17   ├─ /en/index.html (+4ms) 
13:56:17   ├─ /ensino/fisica-moderna/index.html (+2ms) 
13:56:17   ├─ /ensino/mecanica-classica/index.html (+2ms) 
13:56:17   ├─ /ensino/index.html (+3ms) 
13:56:17   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
13:56:17   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
13:56:17   ├─ /extensao/index.html (+13ms) 
13:56:17   ├─ /pesquisa/index.html (+3ms) 
13:56:17   ├─ /publicacoes/index.html (+3ms) 
13:56:17   ├─ /sobre/index.html (+2ms) 
13:56:17   ├─ /index.html (+2ms) 
13:56:17 ✓ Completed in 131ms.

13:56:17 [build] ✓ Completed in 717ms.
13:56:17 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
13:56:17 [build] 22 page(s) built in 1.26s
13:56:17 [build] Complete!
EXIT=0
```

**Passo 4 — canário B: `Disallow: /admin/` acrescentado a `dist/robots.txt`, `npm run test:dist` reprova a asserção 3**

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (53 tests | 1 failed) 227ms
     × dist/robots.txt não tem Disallow: /admin 4ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > /admin fora da indexação (RF-30, Decisão 8) > dist/robots.txt não tem 
Disallow: /admin
AssertionError: expected '# Provisório: enquanto o site vive no…' not to match /^Disallow:\s*\/admin/admin

- Expected:
/^Disallow:\s*\/admin/im

+ Received:
"# Provisório: enquanto o site vive no subdomínio *.workers.dev (A-07, Q-05 em aberto),
# a indexação é desencorajada. A fase 5 (RF-30) publica o robots definitivo com o sitemap.
User-agent: *
Disallow: /

# Sitemap: https://haroldo-page.and-near.workers.dev/sitemap-index.xml  (fase 5, RF-30)
Disallow: /admin/
"

 ❯ tests/dist/site-gerado.test.ts:977:24
    975|     const robots = readFileSync(join(distDir, 'robots.txt'), 'utf-8');
    976|     expect(robots).toMatch(/^User-agent:/im);
    977|     expect(robots).not.toMatch(/^Disallow:\s*\/admin/im);
       |                        ^
    978|   });
    979| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 62 passed (63)
   Start at  13:56:19
   Duration  550ms (transform 116ms, setup 0ms, import 252ms, tests 391ms, environment 0ms)

EXIT=1
```

**Passo 4 — build refeito depois do canário B**

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  13:56:21
   Duration  1.04s (transform 1.81s, setup 0ms, import 3.07s, tests 131ms, environment 1ms)

Starting Tina build
│
○  Tina build complete ───────────────────────────────────────────────────────────────────────────────────────────╮
│                                                                                                                 │
│  🦙 Tina Config                                                                                                 │
│     API url:            https://content.tinajs.io/4.1/content/8be98053-68c3-4262-b7bd-dd1286e1c7ad/github/main  │
│                                                                                                                 │
│  🤖 Auto-generated files                                                                                        │
│     GraphQL Client:     tina/__generated__/client.ts                                                            │
│     Typescript Types:   tina/__generated__/types.ts                                                             │
│     Static HTML file:   public/admin/index.html                                                                 │
│                                                                                                                 │
│                                                                                                                 │
├─────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
13:56:47 [content] Syncing content
13:56:47 [content] Synced content
13:56:47 [types] Generated 456ms
13:56:47 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

13:56:56 [content] Syncing content
13:56:56 [content] Synced content
13:56:56 [types] Generated 439ms
13:56:56 [build] output: "static"
13:56:56 [build] mode: "static"
13:56:56 [build] directory: S:\Projetos\academic_page\haroldo\dist\
13:56:56 [build] Collecting build info...
13:56:56 [build] ✓ Completed in 480ms.
13:56:56 [build] Building static entrypoints...
13:56:57 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
13:56:57 [vite] ✓ built in 410ms
13:56:57 [vite] ✓ built in 79ms
13:56:57 [build] Rearranging server assets...

 generating static routes 
13:56:57   ├─ /404.html (+11ms) 
13:56:57   ├─ /en/404/index.html (+3ms) 
13:56:57   ├─ /en/about/index.html (+6ms) 
13:56:57   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
13:56:57   ├─ /en/outreach/ufma-bacabal/index.html (+2ms) 
13:56:57   ├─ /en/outreach/index.html (+4ms) 
13:56:57   ├─ /en/publications/index.html (+6ms) 
13:56:57   ├─ /en/research/index.html (+5ms) 
13:56:57   ├─ /en/teaching/fisica-moderna/index.html (+13ms) 
13:56:57   ├─ /en/teaching/mecanica-classica/index.html (+3ms) 
13:56:57   ├─ /en/teaching/index.html (+5ms) 
13:56:57   ├─ /en/index.html (+4ms) 
13:56:57   ├─ /ensino/fisica-moderna/index.html (+2ms) 
13:56:57   ├─ /ensino/mecanica-classica/index.html (+2ms) 
13:56:57   ├─ /ensino/index.html (+3ms) 
13:56:57   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
13:56:57   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
13:56:57   ├─ /extensao/index.html (+2ms) 
13:56:57   ├─ /pesquisa/index.html (+3ms) 
13:56:57   ├─ /publicacoes/index.html (+3ms) 
13:56:57   ├─ /sobre/index.html (+2ms) 
13:56:57   ├─ /index.html (+2ms) 
13:56:57 ✓ Completed in 132ms.

13:56:57 [build] ✓ Completed in 680ms.
13:56:57 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
13:56:57 [build] 22 page(s) built in 1.23s
13:56:57 [build] Complete!
EXIT=0
```

**Passo 4 — `npm run test:dist` depois do build refeito**

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  2 passed (2)
      Tests  63 passed (63)
   Start at  13:56:59
   Duration  555ms (transform 142ms, setup 0ms, import 274ms, tests 393ms, environment 0ms)

EXIT=0
```

**Passo 5 — saída do `wrangler dev --port 8787` (dist/_headers sem a linha `X-Robots-Tag` do `/*`; o aviso sobre o `/*` vazio é a consequência dessa edição no artefato)**

```

 ⛅️ wrangler 4.166.0
────────────────────

Cloudflare collects anonymous telemetry about your usage of Wrangler. Learn more at https://github.com/cloudflare/workers-sdk/tree/main/packages/wrangler/telemetry.md
Using secrets defined in .env
Your Worker has access to the following bindings:
Binding                               Resource                  Mode
env.TINA_CLIENT_ID ("(hidden)")       Environment Variable      local
env.TINA_TOKEN ("(hidden)")           Environment Variable      local
env.TINA_BRANCH ("(hidden)")          Environment Variable      local
env.PUBLIC_SITE_URL ("(hidden)")      Environment Variable      local

⎔ Starting local server...
[wrangler:info] ✨ Parsed 2 valid header rules.
[wrangler:warn] Found 1 invalid header rule:
▶︎ No headers specified
    at dist\_headers:14 | /*


Wrangler detected this dev session is running in an AI agent.
The Local Explorer API is available at http://127.0.0.1:8787/cdn-cgi/local/explorer/api
Useful routes:
  GET http://127.0.0.1:8787/cdn-cgi/local/explorer/api/local/workers - local Workers and bindings
  POST http://127.0.0.1:8787/cdn-cgi/local/explorer/api/local/scheduled?worker=<name> - invoke a Worker's scheduled handler; cron is required (see the OpenAPI schema for the full request)
  GET http://127.0.0.1:8787/cdn-cgi/local/explorer/api/storage/kv/namespaces - KV namespaces
  GET http://127.0.0.1:8787/cdn-cgi/local/explorer/api/d1/database - D1 databases
  GET http://127.0.0.1:8787/cdn-cgi/local/explorer/api/r2/buckets - R2 buckets
  GET http://127.0.0.1:8787/cdn-cgi/local/explorer/api/workers/durable_objects/namespaces - Durable Object namespaces
  GET http://127.0.0.1:8787/cdn-cgi/local/explorer/api/workflows - Workflows
  POST http://127.0.0.1:8787/cdn-cgi/local/explorer/api/local/observability/query - run a read-only SQL query (SELECT/WITH only) over captured request traces and console logs. Tables: spans, logs (read attributes via json(attributes)). Example:
    curl -X POST http://127.0.0.1:8787/cdn-cgi/local/explorer/api/local/observability/query -H 'Content-Type: application/json' -d '{"sql":"SELECT service, name, outcome, duration_ms FROM spans WHERE parent_id IS NULL LIMIT 20"}'
  POST http://127.0.0.1:8787/cdn-cgi/local/explorer/api/local/observability/clear - clear all captured traces and logs
If the routes above don't cover what you need, fetch the full OpenAPI schema (large - use only as a last resort):
  GET http://127.0.0.1:8787/cdn-cgi/local/explorer/api - OpenAPI schema
[wrangler:info] Ready on http://127.0.0.1:8787
[wrangler:info] HEAD /admin/index.html 307 Temporary Redirect (77ms)
[wrangler:info] HEAD /sobre/ 200 OK (38ms)
[wrangler:info] HEAD /admin/ 200 OK (17ms)
```

**Passo 5 — `curl.exe -sI` em `/admin/index.html` e `/sobre/`**

```
> curl.exe -sI http://localhost:8787/admin/index.html
HTTP/1.1 307 Temporary Redirect
Location: /admin/
x-robots-tag: noindex

> curl.exe -sI http://localhost:8787/sobre/
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Cache-Control: public, max-age=0, must-revalidate
ETag: "5dc85bde71de677f16cb59fbc9570450"
CF-Cache-Status: HIT
```

**Passo 5 — `curl.exe -sI` em `/admin/`**

```
> curl.exe -sI http://localhost:8787/admin/
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Cache-Control: public, max-age=0, must-revalidate
ETag: "ad08a764fe66a979594ad1c1226d3f85"
CF-Cache-Status: HIT
x-robots-tag: noindex
```

**Passo 5 — encerramento do `wrangler dev` (nenhum node/wrangler, nenhum workerd, 8787 sem `Listen`)**

```
node wrangler restantes:
workerd restantes:
Listen 8787:
(fim da conferencia)
```

**Passo 6 — `npm run lint`**

```

> haroldo-page@0.1.0 lint
> eslint .

EXIT=0
```

**Passo 6 — `npm run format:check`**

```

> haroldo-page@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
EXIT=0
```

**Passo 6 — `npm run test:coverage`**

```

> haroldo-page@0.1.0 test:coverage
> vitest run --coverage


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo
      Coverage enabled with v8


 Test Files  27 passed (27)
      Tests  529 passed (529)
   Start at  13:57:07
   Duration  1.69s (transform 5.22s, setup 0ms, import 10.10s, tests 515ms, environment 3ms)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |     100 |    99.62 |     100 |     100 |                   
 src/lib           |     100 |    99.59 |     100 |     100 |                   
  orcid.ts         |     100 |    98.41 |     100 |     100 | 147               
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 100% ( 448/448 )
Branches     : 99.62% ( 268/269 )
Functions    : 100% ( 131/131 )
Lines        : 100% ( 392/392 )
================================================================================
EXIT=0
```

**Passo 6 — `npm run build:pipeline` final, com a listagem de `dist/_headers` e `dist/robots.txt`**

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  13:57:10
   Duration  1.05s (transform 1.85s, setup 0ms, import 3.16s, tests 135ms, environment 1ms)

Starting Tina build
│
○  Tina build complete ───────────────────────────────────────────────────────────────────────────────────────────╮
│                                                                                                                 │
│  🦙 Tina Config                                                                                                 │
│     API url:            https://content.tinajs.io/4.1/content/8be98053-68c3-4262-b7bd-dd1286e1c7ad/github/main  │
│                                                                                                                 │
│  🤖 Auto-generated files                                                                                        │
│     GraphQL Client:     tina/__generated__/client.ts                                                            │
│     Typescript Types:   tina/__generated__/types.ts                                                             │
│     Static HTML file:   public/admin/index.html                                                                 │
│                                                                                                                 │
│                                                                                                                 │
├─────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
13:57:36 [content] Syncing content
13:57:36 [content] Synced content
13:57:36 [types] Generated 447ms
13:57:36 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

13:57:46 [content] Syncing content
13:57:46 [content] Synced content
13:57:46 [types] Generated 444ms
13:57:46 [build] output: "static"
13:57:46 [build] mode: "static"
13:57:46 [build] directory: S:\Projetos\academic_page\haroldo\dist\
13:57:46 [build] Collecting build info...
13:57:46 [build] ✓ Completed in 483ms.
13:57:46 [build] Building static entrypoints...
13:57:46 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
13:57:46 [vite] ✓ built in 427ms
13:57:46 [vite] ✓ built in 79ms
13:57:46 [build] Rearranging server assets...

 generating static routes 
13:57:46   ├─ /404.html (+11ms) 
13:57:46   ├─ /en/404/index.html (+3ms) 
13:57:46   ├─ /en/about/index.html (+6ms) 
13:57:46   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
13:57:46   ├─ /en/outreach/ufma-bacabal/index.html (+1ms) 
13:57:46   ├─ /en/outreach/index.html (+4ms) 
13:57:46   ├─ /en/publications/index.html (+6ms) 
13:57:46   ├─ /en/research/index.html (+5ms) 
13:57:46   ├─ /en/teaching/fisica-moderna/index.html (+4ms) 
13:57:46   ├─ /en/teaching/mecanica-classica/index.html (+2ms) 
13:57:46   ├─ /en/teaching/index.html (+4ms) 
13:57:46   ├─ /en/index.html (+4ms) 
13:57:46   ├─ /ensino/fisica-moderna/index.html (+2ms) 
13:57:46   ├─ /ensino/mecanica-classica/index.html (+2ms) 
13:57:46   ├─ /ensino/index.html (+3ms) 
13:57:46   ├─ /extensao/ifma-pedreiras/index.html (+2ms) 
13:57:46   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
13:57:46   ├─ /extensao/index.html (+2ms) 
13:57:46   ├─ /pesquisa/index.html (+3ms) 
13:57:46   ├─ /publicacoes/index.html (+3ms) 
13:57:46   ├─ /sobre/index.html (+3ms) 
13:57:46   ├─ /index.html (+2ms) 
13:57:46 ✓ Completed in 112ms.

13:57:46 [build] ✓ Completed in 665ms.
13:57:46 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
13:57:46 [build] 22 page(s) built in 1.22s
13:57:46 [build] Complete!
EXIT=0

FullName                                          Length LastWriteTime      
--------                                          ------ -------------      
S:\Projetos\academic_page\haroldo\dist\_headers     1091 02/12/2026 13:43:54
S:\Projetos\academic_page\haroldo\dist\robots.txt    298 01/09/2026 22:37:29
```

**Passo 6 — `npm run test:dist` final**

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  2 passed (2)
      Tests  63 passed (63)
   Start at  13:57:48
   Duration  561ms (transform 117ms, setup 0ms, import 260ms, tests 404ms, environment 0ms)

EXIT=0
```

**Passo 6 — `git diff --stat -- public/robots.txt` (vazio)**

```
EXIT=0
```

**Estado final do artefato — `dist/_headers` igual a `public/_headers`; `dist/robots.txt` sem `Disallow: /admin`**

```
> cmp public/_headers dist/_headers && echo IGUAIS
IGUAIS
> cat dist/robots.txt
# Provisório: enquanto o site vive no subdomínio *.workers.dev (A-07, Q-05 em aberto),
# a indexação é desencorajada. A fase 5 (RF-30) publica o robots definitivo com o sitemap.
User-agent: *
Disallow: /

# Sitemap: https://haroldo-page.and-near.workers.dev/sitemap-index.xml  (fase 5, RF-30)
> grep -ci "^Disallow:.*/admin" dist/robots.txt
0
```

**Cabeçalho §10.1:** o trecho da Descrição sobre o menu do celular cobre a omissão do commit `2dcd34f`, em que o teste do menu entrou sem atualizar o cabeçalho.

**Rodado pelo orquestrador depois do push:** o `curl` de produção está na seção "Do orquestrador", abaixo.

**Observação do passo 5 (dedução, não medição em produção):** no `wrangler dev` local, `/admin/index.html` devolveu `307` para `/admin/` com `x-robots-tag: noindex`, e `/admin/` devolveu `200` com `x-robots-tag: noindex`; `/sobre/` não trouxe o cabeçalho. O valor repetido (`noindex, noindex`) só apareceria com os dois blocos ativos, o que esta prova local deliberadamente evitou; fica para o `curl` de produção.

**Verificador de fidelidade (OK/DIFERENTE por bloco) e contagem de BOM no plano**

```
19 19
OK diff-headers.txt
OK build1.txt
OK test-dist1.txt
OK canary-a.txt
OK build2.txt
OK canary-b.txt
OK build3.txt
OK test-dist2.txt
OK wrangler.txt
OK curl-local.txt
OK curl-local-admin-slash.txt
OK wrangler-stop.txt
OK lint.txt
OK format.txt
OK coverage.txt
OK build-final.txt
OK test-dist-final.txt
OK robots-diff.txt
OK dist-final.txt
DIVERGENTES: 0
BOM no plano:
0
```

### Do orquestrador (2026-12-02)

Verificação independente (`triage-runner`, depois da última edição do ciclo 1): `lint`, `format:check`,
`test:coverage` (529), `build:pipeline`, `test:dist` (63) e o portão `node scripts/auditar-dependencias.mjs`,
todos `EXIT=0` (`scratchpad\075\triage2\`). Revisão: REPROVADO no ciclo 0 (espaço apagado no TSDoc de
`isAdminFile`, fora do escopo; asserção intermediária tautológica no teste 2), APROVADO no ciclo 1.
Trabalho em `bd20025`; push com `0b2929b`.

**CI no SHA empurrado (`0b2929b`):**

```
$ gh api repos/researchgroups-ufma/haroldo-page/commits/0b2929b773549839b070d01c2dba26a23454ad11/check-runs
Workers Builds: haroldo-page	completed	success	2026-12-02T17:22:56Z
auditoria	completed	success	2026-12-02T17:20:09Z
qualidade	completed	success	2026-12-02T17:20:50Z
```

**`curl` de produção** (Workers Version ID `d7653dc4-71bd-4a35-8f69-0453daa67a85`). Os dois blocos casam a URL
e o cabeçalho sai **repetido em duas linhas**, não unido por vírgula; os dois formatos valem:

```
# 2026-12-02 14:23:22 -03:00 — produção, HEAD 0b2929b, Workers Version ID d7653dc4-71bd-4a35-8f69-0453daa67a85
$ curl.exe -sI https://haroldo-page.and-near.workers.dev/admin/index.html
HTTP/1.1 307 Temporary Redirect
Date: Wed, 02 Dec 2026 17:23:14 GMT
Connection: keep-alive
Location: /admin/
x-robots-tag: noindex
x-robots-tag: noindex
Report-To: {"group":"cf-nel","max_age":604800,"endpoints":[{"url":"https://a.nel.cloudflare.com/report/v4?s=xHxAkmVYjPPGbP03TDppH0EuAI47i1bl08ZhY1p6VKviy5R71y7BYxZVZhpNebZvZ%2F%2BgKShUeWh1spK11snV1r0kgzejaQf%2BDTIB7fJe1%2FWuB7ltYXkaCZTUGPkNO%2Bvtb%2BAr4P67iC2DM%2BVlXF%2BEn%2B2XCDw%3D"}]}
Nel: {"report_to":"cf-nel","success_fraction":0.0,"max_age":604800}
Server: cloudflare
CF-RAY: a63c04b01da516b3-GRU
alt-svc: h3=":443"; ma=86400

$ curl.exe -sI https://haroldo-page.and-near.workers.dev/admin/
HTTP/1.1 200 OK
Date: Wed, 02 Dec 2026 17:23:15 GMT
Content-Type: text/html
Connection: keep-alive
CF-Cache-Status: MISS
Cache-Control: public, max-age=0, must-revalidate
x-robots-tag: noindex
x-robots-tag: noindex
Report-To: {"group":"cf-nel","max_age":604800,"endpoints":[{"url":"https://a.nel.cloudflare.com/report/v4?s=Dlwj2TU31bf6jES2KaX%2FseXC03EgwhgVJ3O0vYbzsOaWWBwyN%2FOwlWgzz1370nzOshzQ%2B6clO28kcs5II4B%2Bog8CeyiVtIFBKZ1LQsPH334gom4p0aMo%2FZ2Sew5HrZ4DQPLyxX%2BjUUCu%2B34txDYNyc67bfw%3D"}]}
Nel: {"report_to":"cf-nel","success_fraction":0.0,"max_age":604800}
Server: cloudflare
CF-RAY: a63c04b1bc53c8ae-GRU
alt-svc: h3=":443"; ma=86400
```
