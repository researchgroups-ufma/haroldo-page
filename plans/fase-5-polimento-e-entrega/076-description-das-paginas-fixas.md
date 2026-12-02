# Plano 076 — Meta description própria das páginas fixas (RF-30, Decisões 2 e 9)

**Status:** DONE
**RFs cobertos:** **RF-30** (description por página: as páginas fixas); sabatina "Lacunas da auditoria de qualidade", Decisões 2 e 9; §12 fase 5, item "SEO completo" (fecha com 075, 077 e 078)
**Depende de:** nenhum
**Modelo recomendado:** sonnet
**Agente recomendado:** implementer
**Executável por:** agente; a revisão dos textos é do stakeholder, pelo orquestrador, antes do DONE
**PRD:** `S:\Projetos\academic_page\haroldo\PRD.md`
**Projeto:** `S:\Projetos\academic_page\haroldo`

## Objetivo

As sete páginas fixas de cada idioma (Home, Sobre, Pesquisa, Publicações, Ensino, Extensão e 404)
passam a ter `<meta name="description">` próprio, vindo de `src/i18n/pt.ts` e `src/i18n/en.ts`,
sem repetir o de outra página fixa do mesmo idioma. O teste de `dist` prova isso e o limite de 160
caracteres em toda página.

## Arquivos afetados

- `src/i18n/pt.ts`, `src/i18n/en.ts` — seis chaves novas em cada
- `src/views/AboutView.astro`, `ResearchView.astro`, `PublicationsView.astro`, `TeachingView.astro`, `OutreachView.astro`, `NotFoundView.astro`, `HomeView.astro` — a prop `description` no `<BaseLayout>`
- `tests/dist/site-gerado.test.ts` — `describe` novo

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. **`src/layouts/BaseLayout.astro` não muda**: a prop `description` já existe e a
> reserva `t.site.description` fica.

## Contexto necessário

**Decisão 2** (`docs/sabatinas/CHANGELOG_sabatina_auditoria-qualidade.md`): as páginas fixas
ganham texto próprio no dicionário; o schema não muda. **Decisão 9:** toda description com no
máximo 160 caracteres. Disciplina e item de Extensão são o plano 077, que usa os textos de Ensino e
de Extensão daqui como reserva.

**Hoje** as 20 rotas do sitemap têm só dois textos, `t.site.description` PT e EN; nenhuma view passa
`description` (`grep -rn "description=" src/views src/pages` vazio). O `BaseLayout.astro:61` usa
`description = t.site.description` quando a prop falta. As chamadas a mudar:

| View | Linha | Hoje |
|---|---|---|
| `HomeView.astro` | 69 | `<BaseLayout title={undefined} bare>` |
| `AboutView.astro` | 94 | `<BaseLayout title={t.nav.about}>` |
| `ResearchView.astro` | 116 | `<BaseLayout title={t.nav.research}>` |
| `PublicationsView.astro` | 61 | `<BaseLayout title={t.nav.publications}>` |
| `TeachingView.astro` | 87 | `<BaseLayout title={t.nav.teaching}>` |
| `OutreachView.astro` | 70 | `<BaseLayout title={t.nav.outreach}>` |
| `NotFoundView.astro` | 46 | `<BaseLayout title={t.notFound.title} notFound>` |

**Chaves** (proposta do fatiamento; nomes em inglês, como o resto do dicionário): a Home usa a
`site.description` que já existe; as outras seis são novas, uma por grupo, sempre `description`:
`about.description`, `research.description`, `publications.description`,
`teaching.description`, `outreach.description`, `notFound.description`. O `en.ts` é tipado por
`UiStrings`, então o `astro check` reprova chave faltando.

**Textos** — proposta do fatiamento, **o stakeholder revisa antes do DONE** (mesmo rito do `en.ts`
na fase 4, Decisão 11). Genéricos de propósito: nenhum cita tema de pesquisa nem disciplina, porque
o professor muda esse conteúdo no painel e o dicionário não acompanharia. O inglês segue o
vocabulário de David Tong (Lectures, Problem sheets, caixa de frase).

| Chave | PT | EN |
|---|---|---|
| `about` | Biografia, formação acadêmica, atuação profissional e contato do Prof. Haroldo Lima Junior, do Departamento de Física da UFMA. | Biography, education, professional experience and contact details of Prof. Haroldo Lima Junior, Department of Physics, UFMA. |
| `research` | Linhas e projetos de pesquisa do Prof. Haroldo Lima Junior no Departamento de Física da UFMA, com as publicações ligadas a cada linha. | Research areas and projects of Prof. Haroldo Lima Junior at the Department of Physics, UFMA, with the publications linked to each one. |
| `publications` | Artigos, preprints e demais publicações do Prof. Haroldo Lima Junior, organizados por ano, com links para DOI, arXiv e PDF. | Papers, preprints and other publications by Prof. Haroldo Lima Junior, grouped by year, with links to DOI, arXiv and PDF. |
| `teaching` | Disciplinas do Prof. Haroldo Lima Junior na UFMA, em curso e encerradas, com ementa, aulas, listas de exercícios e materiais. | Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials. |
| `outreach` | Atividades de extensão do Prof. Haroldo Lima Junior na UFMA, com o relato e as fotos de cada ação. | Outreach activities of Prof. Haroldo Lima Junior at UFMA, with a short report and photos of each event. |
| `notFound` | Página não encontrada no site do Prof. Haroldo Lima Junior, com a lista de todas as páginas do site. | Page not found on the website of Prof. Haroldo Lima Junior, with a list of all pages on the site. |

Todos têm menos de 160 caracteres; o teste confere. Comentário curto acima de cada chave nova
citando RF-30 e a Decisão 2.

**Armadilhas medidas neste projeto:**
- `tests/i18n/en.test.ts` reprova par `pt`/`en` igual fora de `tests/i18n/excecoes-m07.ts`, e
  `tests/dist/i18n.test.ts` (M-07) lê **valores de atributo**, inclusive `meta[content]`: um valor do
  dicionário `pt` com 4+ caracteres no HTML de `/en/**` reprova, e o simétrico também. Se reprovar,
  **não** acrescente exceção: ajuste o texto, cole a falha e reporte a troca.
- O Astro escapa atributo com `&amp;` e `&quot;` (`toAttributeString`,
  `node_modules/astro/dist/runtime/server/render/util.js:14`), não com o `escapeLikeAstro` do
  texto. Compare o `content` decodificado com o valor do dicionário.
- HTML do `dist/` sai numa linha: conte com `grep -o … | wc -l`.

**Asserções** (`describe('description das páginas fixas (RF-30, Decisões 2 e 9)')`), com o esperado
tirado do dicionário (fonte independente do `dist/`):
1. para cada idioma e cada página fixa (`routePath(key, lang)` de `src/lib/routes.ts` para as seis
   rotas; `dist/404.html` e `dist/en/404.html` para a 404), o `content` do
   `<meta name="description">` é o valor da chave da tabela (Home: `site.description`);
2. os sete textos de um idioma são distintos entre si;
3. **toda** página `.html` de `dist/` fora de `admin/` tem exatamente um `<meta name="description">`,
   com 1 a 160 caracteres (`String.length` do valor decodificado).

**Regras de código:** `plans/fase-5-polimento-e-entrega/README.md`, seção "Regras de código".
Cabeçalho §10.1 dos arquivos tocados atualizado (`Atualizado em`, `Versão`).

## Passos

1. Chaves e textos em `pt.ts` e `en.ts` → verify: `npm test -- tests/i18n` colado.
2. A prop `description` nas sete views → verify: `git diff --stat -- src/views` colado (sete arquivos).
3. Asserções 1–3 → verify: `npm run build:pipeline` e `npm run test:dist` colados.
4. Canário: tire a prop `description` da `AboutView` e refaça o build → a asserção 1 (Sobre) e a 2 reprovam, porque a Sobre volta ao texto da Home; desfaça editando de volta e refaça o build → verify: saídas coladas.
5. Saída do `<meta name="description">` das 14 páginas fixas → verify: um comando que imprima rota e `content` de cada uma, colado.
6. Portão → verify: `npm run lint`, `npm run format:check`, `npm run test:coverage` colados.

**Do orquestrador, antes do DONE:** mostrar a tabela de textos (saída do passo 5) ao stakeholder e
registrar a aprovação, ou as trocas pedidas, com data.

## Critérios de aceitação

- [x] Seis chaves novas `description` em `pt.ts` e `en.ts`; Home com `site.description`
- [x] As sete views passam `description`; `BaseLayout.astro` intocado
- [x] Asserções 1–3 verdes e o canário do passo 4 vermelho
- [x] `tests/i18n/en.test.ts` e `tests/dist/i18n.test.ts` verdes sem exceção nova
- [x] Textos aprovados pelo stakeholder (orquestrador)
- [x] `lint`, `format:check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada

## Evidência

Saídas literais capturadas em arquivo (scratchpad `076`) e inseridas por script. Execução de 2026-12-02.

### Passo 1 — `npm test -- tests/i18n` (`i18n.txt`)

```

> haroldo-page@0.1.0 test
> vitest run tests/i18n


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  3 passed (3)
      Tests  49 passed (49)
   Start at  14:16:35
   Duration  904ms (transform 941ms, setup 0ms, import 1.54s, tests 19ms, environment 0ms)

EXIT=0
```

### Passo 2 — `git diff --stat -- src/views`, `git status --short` e `BaseLayout` (`diffstat.txt`)

```
 src/views/AboutView.astro        | 6 +++---
 src/views/HomeView.astro         | 4 ++--
 src/views/NotFoundView.astro     | 6 +++---
 src/views/OutreachView.astro     | 6 +++---
 src/views/PublicationsView.astro | 6 +++---
 src/views/ResearchView.astro     | 6 +++---
 src/views/TeachingView.astro     | 6 +++---
 7 files changed, 20 insertions(+), 20 deletions(-)

 M src/i18n/en.ts
 M src/i18n/pt.ts
 M src/views/AboutView.astro
 M src/views/HomeView.astro
 M src/views/NotFoundView.astro
 M src/views/OutreachView.astro
 M src/views/PublicationsView.astro
 M src/views/ResearchView.astro
 M src/views/TeachingView.astro
 M tests/dist/site-gerado.test.ts

(BaseLayout: diff vazio acima)
```

### Passo 3 — `npm run build:pipeline`, final, com carimbos dos arquivos gerados (`build.txt`)

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  14:15:54
   Duration  1.02s (transform 1.85s, setup 0ms, import 3.08s, tests 126ms, environment 1ms)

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
14:16:20 [content] Syncing content
14:16:20 [content] Synced content
14:16:20 [types] Generated 430ms
14:16:20 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

14:16:30 [content] Syncing content
14:16:30 [content] Synced content
14:16:30 [types] Generated 428ms
14:16:30 [build] output: "static"
14:16:30 [build] mode: "static"
14:16:30 [build] directory: S:\Projetos\academic_page\haroldo\dist\
14:16:30 [build] Collecting build info...
14:16:30 [build] ✓ Completed in 466ms.
14:16:30 [build] Building static entrypoints...
14:16:30 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
14:16:30 [vite] ✓ built in 399ms
14:16:30 [vite] ✓ built in 79ms
14:16:30 [build] Rearranging server assets...

 generating static routes 
14:16:30   ├─ /404.html (+11ms) 
14:16:30   ├─ /en/404/index.html (+3ms) 
14:16:30   ├─ /en/about/index.html (+6ms) 
14:16:30   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
14:16:30   ├─ /en/outreach/ufma-bacabal/index.html (+1ms) 
14:16:30   ├─ /en/outreach/index.html (+4ms) 
14:16:30   ├─ /en/publications/index.html (+6ms) 
14:16:30   ├─ /en/research/index.html (+5ms) 
14:16:30   ├─ /en/teaching/fisica-moderna/index.html (+3ms) 
14:16:30   ├─ /en/teaching/mecanica-classica/index.html (+2ms) 
14:16:30   ├─ /en/teaching/index.html (+4ms) 
14:16:30   ├─ /en/index.html (+3ms) 
14:16:30   ├─ /ensino/fisica-moderna/index.html (+2ms) 
14:16:30   ├─ /ensino/mecanica-classica/index.html (+2ms) 
14:16:30   ├─ /ensino/index.html (+2ms) 
14:16:30   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
14:16:30   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
14:16:30   ├─ /extensao/index.html (+2ms) 
14:16:30   ├─ /pesquisa/index.html (+2ms) 
14:16:30   ├─ /publicacoes/index.html (+3ms) 
14:16:30   ├─ /sobre/index.html (+2ms) 
14:16:30   ├─ /index.html (+2ms) 
14:16:30 ✓ Completed in 112ms.

14:16:30 [build] ✓ Completed in 659ms.
14:16:30 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
14:16:30 [build] 22 page(s) built in 1.19s
14:16:30 [build] Complete!
EXIT=0

FullName                                                Length LastWriteTime      
--------                                                ------ -------------      
S:\Projetos\academic_page\haroldo\dist\index.html         8909 02/12/2026 14:16:30
S:\Projetos\academic_page\haroldo\dist\sobre\index.html  10867 02/12/2026 14:16:30
S:\Projetos\academic_page\haroldo\dist\en\404.html        9959 02/12/2026 14:16:30
```

### Passo 3 — `npm run test:dist`, final (`test-dist.txt`)

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  2 passed (2)
      Tests  66 passed (66)
   Start at  14:16:32
   Duration  558ms (transform 124ms, setup 0ms, import 262ms, tests 418ms, environment 0ms)

EXIT=0
```

### Passo 4 — build do canário das asserções 1 e 2, sem `description` na `AboutView` (`build-canario.txt`)

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  14:14:18
   Duration  1.03s (transform 1.83s, setup 0ms, import 3.06s, tests 131ms, environment 1ms)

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
14:14:44 [content] Syncing content
14:14:44 [content] Synced content
14:14:44 [types] Generated 462ms
14:14:44 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

14:14:54 [content] Syncing content
14:14:54 [content] Synced content
14:14:54 [types] Generated 449ms
14:14:54 [build] output: "static"
14:14:54 [build] mode: "static"
14:14:54 [build] directory: S:\Projetos\academic_page\haroldo\dist\
14:14:54 [build] Collecting build info...
14:14:54 [build] ✓ Completed in 489ms.
14:14:54 [build] Building static entrypoints...
14:14:54 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
14:14:54 [vite] ✓ built in 442ms
14:14:54 [vite] ✓ built in 79ms
14:14:54 [build] Rearranging server assets...

 generating static routes 
14:14:54   ├─ /404.html (+12ms) 
14:14:54   ├─ /en/404/index.html (+3ms) 
14:14:54   ├─ /en/about/index.html (+7ms) 
14:14:54   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
14:14:54   ├─ /en/outreach/ufma-bacabal/index.html (+1ms) 
14:14:54   ├─ /en/outreach/index.html (+4ms) 
14:14:54   ├─ /en/publications/index.html (+7ms) 
14:14:54   ├─ /en/research/index.html (+5ms) 
14:14:54   ├─ /en/teaching/fisica-moderna/index.html (+4ms) 
14:14:54   ├─ /en/teaching/mecanica-classica/index.html (+2ms) 
14:14:54   ├─ /en/teaching/index.html (+5ms) 
14:14:54   ├─ /en/index.html (+4ms) 
14:14:54   ├─ /ensino/fisica-moderna/index.html (+2ms) 
14:14:54   ├─ /ensino/mecanica-classica/index.html (+2ms) 
14:14:54   ├─ /ensino/index.html (+3ms) 
14:14:54   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
14:14:54   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
14:14:54   ├─ /extensao/index.html (+2ms) 
14:14:54   ├─ /pesquisa/index.html (+3ms) 
14:14:54   ├─ /publicacoes/index.html (+3ms) 
14:14:54   ├─ /sobre/index.html (+3ms) 
14:14:54   ├─ /index.html (+2ms) 
14:14:54 ✓ Completed in 120ms.

14:14:54 [build] ✓ Completed in 706ms.
14:14:54 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
14:14:54 [build] 22 page(s) built in 1.26s
14:14:54 [build] Complete!
EXIT=0
```

### Passo 4 — canário das asserções 1 e 2: `description` fora da `AboutView`, build EXIT=0 e `test:dist` vermelho (`dist-canario.txt`)

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (56 tests | 2 failed) 243ms
     × cada página fixa tem a description da sua chave do dicionário 7ms
     × as sete descriptions de um idioma, como saíram no dist/, são distintas entre si 4ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > description das páginas fixas (RF-30, Decisões 2 e 9) > cada página fixa tem a 
description da sua chave do dicionário
AssertionError: pt about: description: expected [ Array(1) ] to deeply equal [ Array(1) ]

- Expected
+ Received

  [
-   "Biografia, formação acadêmica, atuação profissional e contato do Prof. Haroldo Lima Junior, do Departamento de 
Física da UFMA.",
+   "Site acadêmico do Prof. Haroldo Cilas Duarte Lima Junior, Professor Adjunto A do Departamento de Física da UFMA.",
  ]

 ❯ tests/dist/site-gerado.test.ts:1014:53
    1012|       for (const page of fixedPages(locale)) {
    1013|         const found = descriptionsOf(readFileSync(join(distDir, page.f…
    1014|         expect(found, `${page.label}: description`).toEqual([page.expe…
       |                                                     ^
    1015|         checked += 1;
    1016|       }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/dist/site-gerado.test.ts > description das páginas fixas (RF-30, Decisões 2 e 9) > as sete descriptions 
de um idioma, como saíram no dist/, são distintas entre si
AssertionError: pt: descriptions repetidas: expected 6 to be 7 // Object.is equality

- Expected
+ Received

- 7
+ 6

 ❯ tests/dist/site-gerado.test.ts:1027:72
    1025|       );
    1026|       expect(texts.length, `${locale}: páginas fixas`).toBe(7);
    1027|       expect(new Set(texts).size, `${locale}: descriptions repetidas`)…
       |                                                                        ^
    1028|     }
    1029|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 64 passed (66)
   Start at  14:14:56
   Duration  575ms (transform 127ms, setup 0ms, import 267ms, tests 417ms, environment 0ms)

EXIT=1
```

### Passo 4 — canário da asserção 3: `description` de 161 caracteres só no `dist/sobre/index.html`, `test:dist` vermelho (`dist-canario3.txt`)

```
CANARIO: dist/sobre/index.html com description de 161 caracteres

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (56 tests | 2 failed) 247ms
     × cada página fixa tem a description da sua chave do dicionário 7ms
     × toda página fora de admin/ tem uma única description de 1 a 160 caracteres 10ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > description das páginas fixas (RF-30, Decisões 2 e 9) > cada página fixa tem a 
description da sua chave do dicionário
AssertionError: pt about: description: expected [ Array(1) ] to deeply equal [ Array(1) ]

- Expected
+ Received

  [
-   "Biografia, formação acadêmica, atuação profissional e contato do Prof. Haroldo Lima Junior, do Departamento de 
Física da UFMA.",
+   "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  ]

 ❯ tests/dist/site-gerado.test.ts:1014:53
    1012|       for (const page of fixedPages(locale)) {
    1013|         const found = descriptionsOf(readFileSync(join(distDir, page.f…
    1014|         expect(found, `${page.label}: description`).toEqual([page.expe…
       |                                                     ^
    1015|         checked += 1;
    1016|       }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/dist/site-gerado.test.ts > description das páginas fixas (RF-30, Decisões 2 e 9) > toda página fora de 
admin/ tem uma única description de 1 a 160 caracteres
AssertionError: \sobre\index.html: tamanho da description: expected 161 to be less than or equal to 160
 ❯ tests/dist/site-gerado.test.ts:1039:67
    1037|       expect(found.length, `${route}: número de <meta name="descriptio…
    1038|       expect(found[0].length, `${route}: tamanho da description`).toBe…
    1039|       expect(found[0].length, `${route}: tamanho da description`).toBe…
       |                                                                   ^
    1040|     }
    1041|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 64 passed (66)
   Start at  14:15:43
   Duration  574ms (transform 116ms, setup 0ms, import 254ms, tests 423ms, environment 0ms)

EXIT=1
```

### Passo 5 — rota e `content` das 14 páginas fixas, com a conferência contra a tabela do plano (`step5.txt`; script `step5.py`)

```
/	[112]	(Home: site.description, fora da tabela)
  Site acadêmico do Prof. Haroldo Cilas Duarte Lima Junior, Professor Adjunto A do Departamento de Física da UFMA.
/sobre/	[126]	CONFERE
  Biografia, formação acadêmica, atuação profissional e contato do Prof. Haroldo Lima Junior, do Departamento de Física da UFMA.
/pesquisa/	[134]	CONFERE
  Linhas e projetos de pesquisa do Prof. Haroldo Lima Junior no Departamento de Física da UFMA, com as publicações ligadas a cada linha.
/publicacoes/	[123]	CONFERE
  Artigos, preprints e demais publicações do Prof. Haroldo Lima Junior, organizados por ano, com links para DOI, arXiv e PDF.
/ensino/	[125]	CONFERE
  Disciplinas do Prof. Haroldo Lima Junior na UFMA, em curso e encerradas, com ementa, aulas, listas de exercícios e materiais.
/extensao/	[98]	CONFERE
  Atividades de extensão do Prof. Haroldo Lima Junior na UFMA, com o relato e as fotos de cada ação.
/404.html	[100]	CONFERE
  Página não encontrada no site do Prof. Haroldo Lima Junior, com a lista de todas as páginas do site.
/en/	[136]	(Home: site.description, fora da tabela)
  Academic website of Prof. Haroldo Cilas Duarte Lima Junior, Assistant Professor of Physics at the Federal University of Maranhão (UFMA).
/en/about/	[124]	CONFERE
  Biography, education, professional experience and contact details of Prof. Haroldo Lima Junior, Department of Physics, UFMA.
/en/research/	[134]	CONFERE
  Research areas and projects of Prof. Haroldo Lima Junior at the Department of Physics, UFMA, with the publications linked to each one.
/en/publications/	[121]	CONFERE
  Papers, preprints and other publications by Prof. Haroldo Lima Junior, grouped by year, with links to DOI, arXiv and PDF.
/en/teaching/	[125]	CONFERE
  Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials.
/en/outreach/	[103]	CONFERE
  Outreach activities of Prof. Haroldo Lima Junior at UFMA, with a short report and photos of each event.
/en/404.html	[97]	CONFERE
  Page not found on the website of Prof. Haroldo Lima Junior, with a list of all pages on the site.
DIFERENTES: 0 de 12 comparadas
```

### Passo 6 — `npm run lint` (`lint.txt`)

```

> haroldo-page@0.1.0 lint
> eslint .

EXIT=0
```

### Passo 6 — `npm run format:check` (`format.txt`)

```

> haroldo-page@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
EXIT=0
```

### Passo 6 — `npm run test:coverage` (`coverage.txt`)

```

> haroldo-page@0.1.0 test:coverage
> vitest run --coverage


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo
      Coverage enabled with v8


 Test Files  27 passed (27)
      Tests  529 passed (529)
   Start at  14:15:51
   Duration  1.66s (transform 5.23s, setup 0ms, import 10.05s, tests 449ms, environment 3ms)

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

### Codificação dos arquivos tocados e contagem de linhas das views (`enc.txt`)

```
BOM src/i18n/pt.ts: 0
mojibake src/i18n/pt.ts: 0
BOM src/i18n/en.ts: 0
mojibake src/i18n/en.ts: 0
BOM src/views/AboutView.astro: 0
mojibake src/views/AboutView.astro: 0
BOM src/views/CourseView.astro: 0
mojibake src/views/CourseView.astro: 0
BOM src/views/HomeView.astro: 0
mojibake src/views/HomeView.astro: 0
BOM src/views/NotFoundView.astro: 0
mojibake src/views/NotFoundView.astro: 0
BOM src/views/OutreachView.astro: 0
mojibake src/views/OutreachView.astro: 0
BOM src/views/PostView.astro: 0
mojibake src/views/PostView.astro: 0
BOM src/views/PublicationsView.astro: 0
mojibake src/views/PublicationsView.astro: 0
BOM src/views/ResearchView.astro: 0
mojibake src/views/ResearchView.astro: 0
BOM src/views/TeachingView.astro: 0
mojibake src/views/TeachingView.astro: 0
BOM tests/dist/site-gerado.test.ts: 0
mojibake tests/dist/site-gerado.test.ts: 0
  129 src/views/HomeView.astro
  144 src/views/AboutView.astro
  372 src/views/ResearchView.astro
  133 src/views/PublicationsView.astro
  336 src/views/TeachingView.astro
  124 src/views/OutreachView.astro
   80 src/views/NotFoundView.astro
 1318 total
```

### Contagens de linhas (limite de 150 aceito, PRD v0.1.71)

As views passam de 150 linhas em `ResearchView.astro` (372) e `TeachingView.astro` (336) desde antes deste plano; esta mudança acrescentou zero linhas a cada view (só alterou a linha do `<BaseLayout>` e o cabeçalho). Contagens no bloco `enc.txt` acima.

### Aprovação do stakeholder (orquestrador)

Tabela de textos do plano (seis chaves, PT e EN) aprovada sem alteração pelo dono do produto em 2026-12-02, no chat da sessão, antes da execução. A saída do passo 5 confere com a tabela (ver o bloco do passo 5).

### O que NÃO foi rodado

- Verificação independente pelo `triage-runner` e revisão pelo `code-reviewer` (etapas do orquestrador).
- `node scripts/auditar-dependencias.mjs` (portão do triage-runner, não do executor).
- Navegador: não se aplica a este plano.

### Observações

- A asserção 2 lê as descriptions do `dist/` (não do dicionário), porque só assim o canário da Sobre a reprova, como o plano exige; a asserção 1 usa o dicionário como fonte do esperado.
- A linha da `HomeView` ficou na 66 (não 69), como informado no despacho.

### Fidelidade e BOM (final)

```
i18n.txt OK
diffstat.txt OK
build.txt OK
test-dist.txt OK
build-canario.txt OK
dist-canario.txt OK
dist-canario3.txt OK
step5.txt OK
lint.txt OK
format.txt OK
coverage.txt OK
enc.txt OK
blocos: 12
BOM no plano: 0
```

### Do orquestrador (2026-12-02)

Verificação independente (`triage-runner`, depois da última edição do ciclo 1): `lint`, `format:check`,
`test:coverage` (529), `build:pipeline`, `test:dist` (66) e o portão `node scripts/auditar-dependencias.mjs`,
todos `EXIT=0` (`scratchpad\076\triage2\`). Revisão: REPROVADO no ciclo 0 (`decodeAttr` duplicado; build do
canário e verificador final fora da Evidência), APROVADO no ciclo 1. Trabalho e push em `0b2929b`.

**CI no SHA empurrado (`0b2929b`):**

```
$ gh api repos/researchgroups-ufma/haroldo-page/commits/0b2929b773549839b070d01c2dba26a23454ad11/check-runs
Workers Builds: haroldo-page	completed	success	2026-12-02T17:22:56Z
auditoria	completed	success	2026-12-02T17:20:09Z
qualidade	completed	success	2026-12-02T17:20:50Z
```

**`<meta name="description">` em produção** (`curl` no Git Bash; a 404 medida num caminho inexistente de
cada idioma, que é o que o visitante recebe):

```
# 2026-12-02 14:23:48 -0300 — produção, HEAD 0b2929b, Workers Version ID d7653dc4-71bd-4a35-8f69-0453daa67a85
/ | Site acadêmico do Prof. Haroldo Cilas Duarte Lima Junior, Professor Adjunto A do Departamento de Física da UFMA.
/sobre/ | Biografia, formação acadêmica, atuação profissional e contato do Prof. Haroldo Lima Junior, do Departamento de Física da UFMA.
/pesquisa/ | Linhas e projetos de pesquisa do Prof. Haroldo Lima Junior no Departamento de Física da UFMA, com as publicações ligadas a cada linha.
/publicacoes/ | Artigos, preprints e demais publicações do Prof. Haroldo Lima Junior, organizados por ano, com links para DOI, arXiv e PDF.
/ensino/ | Disciplinas do Prof. Haroldo Lima Junior na UFMA, em curso e encerradas, com ementa, aulas, listas de exercícios e materiais.
/extensao/ | Atividades de extensão do Prof. Haroldo Lima Junior na UFMA, com o relato e as fotos de cada ação.
/en/ | Academic website of Prof. Haroldo Cilas Duarte Lima Junior, Assistant Professor of Physics at the Federal University of Maranhão (UFMA).
/en/about/ | Biography, education, professional experience and contact details of Prof. Haroldo Lima Junior, Department of Physics, UFMA.
/en/research/ | Research areas and projects of Prof. Haroldo Lima Junior at the Department of Physics, UFMA, with the publications linked to each one.
/en/publications/ | Papers, preprints and other publications by Prof. Haroldo Lima Junior, grouped by year, with links to DOI, arXiv and PDF.
/en/teaching/ | Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials.
/en/outreach/ | Outreach activities of Prof. Haroldo Lima Junior at UFMA, with a short report and photos of each event.
/pagina-que-nao-existe/ (HTTP 404) | Página não encontrada no site do Prof. Haroldo Lima Junior, com a lista de todas as páginas do site.
/en/page-that-does-not-exist/ (HTTP 404) | Page not found on the website of Prof. Haroldo Lima Junior, with a list of all pages on the site.
```

**Conferência contra a tabela aprovada** (script lê a tabela do próprio plano):

```
CONFERE /sobre/
CONFERE /pesquisa/
CONFERE /publicacoes/
CONFERE /ensino/
CONFERE /extensao/
CONFERE /en/about/
CONFERE /en/research/
CONFERE /en/publications/
CONFERE /en/teaching/
CONFERE /en/outreach/
CONFERE /pagina-que-nao-existe/ (HTTP 404)
CONFERE /en/page-that-does-not-exist/ (HTTP 404)
DIFERENTES: 0 de 12 comparadas (tabela lida do plano: 6 chaves)
```
