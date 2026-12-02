# Plano 077 — Meta description da disciplina e do item de Extensão (RF-30, Decisões 2, 6 e 9)

**Status:** DONE
**RFs cobertos:** **RF-30** (description de disciplina e de item de Extensão, limite e corte); sabatina "Lacunas da auditoria de qualidade", Decisões 2, 6 e 9 (Q-10); §12 fase 5, item "SEO completo" (fecha com 075, 076 e 078)
**Depende de:** plano 076 (textos de Ensino e de Extensão, a reserva desta regra)
**Modelo recomendado:** sonnet
**Agente recomendado:** implementer
**Executável por:** agente
**PRD:** `S:\Projetos\academic_page\haroldo\PRD.md`
**Projeto:** `S:\Projetos\academic_page\haroldo`

## Objetivo

A página de disciplina e a de item de Extensão passam a ter description vinda do próprio conteúdo,
com a regra de idioma da Decisão 6 e o corte da Decisão 9, por uma função pura testada em
`src/lib/text.ts`.

## Arquivos afetados

- `src/lib/text.ts` — função `metaDescription`
- `tests/lib/text.test.ts` — testes dela
- `src/views/CourseView.astro` — a prop `description` no `<BaseLayout>` (linha 100)
- `src/views/PostView.astro` — a prop `description` no `<BaseLayout>` (linha 65)
- `tests/dist/site-gerado.test.ts` — `describe` novo

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. O schema não muda (Decisão 2).

## Contexto necessário

**A regra** (Decisões 2, 6 e 9 da sabatina "Lacunas da auditoria de qualidade"; RF-30):

| Página | Rota PT, em ordem | Rota EN, em ordem |
|---|---|---|
| Disciplina | `descricao`, `ementa`, `pt.teaching.description` | `en.descricao`, `en.ementa`, `en.teaching.description` |
| Item de Extensão | `corpo`, `pt.outreach.description` | `en.corpo`, `en.outreach.description` |

Vale o primeiro com texto (algo além de espaço). **Na rota EN o texto PT do item nunca entra**
(Decisão 6): por isso a regra **não** usa `localize`/`localizeOptional` de `src/i18n/fallback.ts`,
que caem no PT por desenho (RN-06). Use os campos direto. As chaves `teaching.description` e
`outreach.description` vêm do plano 076.

**Campos** (`src/content.config.ts`): disciplina `descricao` e `ementa` opcionais (linhas 431 e
433), com par `en.descricao`/`en.ementa` (409–411); extensão `corpo` obrigatório (522) e
`en.corpo` opcional (499). São `textarea` no Tina e **texto simples, não Markdown** (README da fase
3, decisão 2; `src/lib/text.ts` não interpreta nada). O "sem Markdown" da Decisão 6 fica atendido
porque o campo não tem Markdown a tirar: a função não remove `*`, `#` nem colchetes, e o texto sai
como o professor o digitou, só com os espaços normalizados. Se você achar Markdown de verdade num
`corpo` de `content/extensao/`, pare e reporte.

**`metaDescription(candidates, fallback)`** em `src/lib/text.ts`, exportada, TSDoc obrigatório:
- `candidates: readonly (string | undefined)[]`, `fallback: string`; devolve `string`;
- escolhe o primeiro candidato com algo além de espaço; sem nenhum, `fallback`;
- normaliza: toda sequência de espaço em branco (inclui `\r\n` e linha em branco entre parágrafos)
  vira um espaço; `trim` nas pontas;
- limite `MAX_DESCRIPTION_LENGTH = 160`, em `String.length` (Decisão 9). Até 160, sai inteira.
  Acima: o resultado tem no máximo 160 caracteres **com** as reticências, que são o caractere único
  `…` (U+2026). Corte em fim de palavra: se o caractere de índice 159 é espaço, a base é
  `texto.slice(0, 159)`; senão, a base vai até o último espaço dentro de `texto.slice(0, 159)`; sem
  espaço nenhum ali (uma palavra só com 160+), a base é `texto.slice(0, 159)`. Depois `trimEnd()` e
  `+ '…'`.

Testes mínimos em `tests/lib/text.test.ts`: primeiro candidato vazio ou só espaço é pulado; todos
vazios → `fallback`; quebra de linha e parágrafos viram um espaço; 160 exatos saem sem corte; 161
cortam em fim de palavra e terminam em `…` com no máximo 160; palavra que termina exatamente no
índice 158 (espaço no 159) fica inteira; palavra única de 200 caracteres sai com 160. O
`fallback` passa pela mesma normalização e corte.

**Nas views:** `CourseView` já tem `data` (linha 70) e `lang`; `PostView` também (linhas 50–52).
Monte os candidatos pela tabela acima e passe `description={...}` ao `<BaseLayout>`. Comentário
citando RF-30 e a sabatina, Decisão 6.

**Conteúdo de hoje** (para o canário; não conte com ele nas asserções): `relatividade-geral.md` tem
`descricao` e `ementa`, sem grupo `en`; os três `content/extensao/*exemplo*` têm `corpo` curto, e um
deles é rascunho (`publicado: false`).

**Asserções** (`describe('description da disciplina e da Extensão (RF-30, Decisão 6)')`), com o
esperado calculado de `content/` (via `gray-matter`, como o teste já faz) e de `metaDescription`,
nunca do `dist/`:
1. para toda disciplina publicada, `dist/ensino/<slug>/index.html` e
   `dist/en/teaching/<slug>/index.html` têm o `content` da regra; o mesmo para todo item de Extensão
   publicado em `dist/extensao/<slug>/` e `dist/en/outreach/<slug>/` (slug por `courseSlug` sobre o
   caminho do arquivo, como `src/views/outreach-paths.ts` faz);
2. em toda rota EN de disciplina ou de Extensão cujo item não tem o campo `en` correspondente, o
   `content` é o texto em inglês da página-mãe, e nunca contém o início (40 primeiros caracteres)
   do texto PT do item;
3. todo laço confere ao menos um item (`expect(n).toBeGreaterThan(0)`).

O limite de 160 em toda página já é a asserção 3 do plano 076.

**Armadilhas:** o Astro escapa atributo com `&amp;`/`&quot;`
(`node_modules/astro/dist/runtime/server/render/util.js:14`): compare decodificado. `tests/dist/i18n.test.ts`
(M-07) lê `meta[content]` — se a rota EN mostrar texto PT, ele reprova também.

**Regras de código:** `plans/fase-5-polimento-e-entrega/README.md`, seção "Regras de código".
Cabeçalho §10.1 de `text.ts` (Descrição, `Atualizado em`, `Versão`) e das views.

## Passos

1. `metaDescription` e seus testes → verify: `npm test -- tests/lib/text.test.ts` colado.
2. A prop `description` em `CourseView` e `PostView` → verify: `npm run build:pipeline` colado.
3. Asserções 1–3 → verify: `npm run test:dist` colado.
4. Canário A: em `CourseView`, troque os candidatos EN pelos campos PT (`data.descricao`) e refaça o build → a asserção 2 reprova; desfaça e refaça o build → verify: saídas coladas.
5. Canário B: em `metaDescription`, troque o limite para 200 → os testes de corte reprovam; desfaça → verify: saída colada.
6. Saída do `<meta name="description">` de cada rota de disciplina e de Extensão, nos dois idiomas → verify: comando e saída colados.
7. Portão → verify: `npm run lint`, `npm run format:check`, `npm run test:coverage` colados.

## Critérios de aceitação

- [x] `metaDescription` exportada, com TSDoc e os testes da lista, verdes
- [x] Disciplina e Extensão com a description da regra nos dois idiomas (asserção 1)
- [x] Rota EN sem campo `en` usa o texto em inglês da página-mãe, nunca o PT do item (asserção 2 e canário A)
- [x] Canário B vermelho
- [x] `lint`, `format:check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada

## Evidência

Executor: implementer, 2026-12-02. Saídas capturadas em arquivo e inseridas por script; nenhuma redigitada.

### Passo 1 — `npm test -- tests/lib/text.test.ts`

```

> haroldo-page@0.1.0 test
> vitest run tests/lib/text.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  1 passed (1)
      Tests  22 passed (22)
   Start at  15:42:15
   Duration  188ms (transform 26ms, setup 0ms, import 41ms, tests 6ms, environment 0ms)

EXIT=0
```

### Passo 2 — `npm run build:pipeline`, depois da última edição de código, com os carimbos dos arquivos

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  15:42:26
   Duration  1.09s (transform 1.86s, setup 0ms, import 3.19s, tests 137ms, environment 1ms)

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
15:43:04 [content] Syncing content
15:43:04 [content] Synced content
15:43:04 [types] Generated 455ms
15:43:04 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

15:43:15 [content] Syncing content
15:43:15 [content] Synced content
15:43:15 [types] Generated 459ms
15:43:15 [build] output: "static"
15:43:15 [build] mode: "static"
15:43:15 [build] directory: S:\Projetos\academic_page\haroldo\dist\
15:43:15 [build] Collecting build info...
15:43:15 [build] ✓ Completed in 499ms.
15:43:15 [build] Building static entrypoints...
15:43:15 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
15:43:15 [vite] ✓ built in 432ms
15:43:15 [vite] ✓ built in 81ms
15:43:15 [build] Rearranging server assets...

 generating static routes 
15:43:15   ├─ /404.html (+11ms) 
15:43:15   ├─ /en/404/index.html (+3ms) 
15:43:15   ├─ /en/about/index.html (+6ms) 
15:43:15   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
15:43:15   ├─ /en/outreach/ufma-bacabal/index.html (+2ms) 
15:43:15   ├─ /en/outreach/index.html (+4ms) 
15:43:15   ├─ /en/publications/index.html (+7ms) 
15:43:15   ├─ /en/research/index.html (+5ms) 
15:43:15   ├─ /en/teaching/fisica-moderna/index.html (+4ms) 
15:43:15   ├─ /en/teaching/mecanica-classica/index.html (+12ms) 
15:43:15   ├─ /en/teaching/index.html (+7ms) 
15:43:15   ├─ /en/index.html (+5ms) 
15:43:15   ├─ /ensino/fisica-moderna/index.html (+17ms) 
15:43:15   ├─ /ensino/mecanica-classica/index.html (+2ms) 
15:43:15   ├─ /ensino/index.html (+3ms) 
15:43:15   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
15:43:15   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
15:43:16   ├─ /extensao/index.html (+2ms) 
15:43:16   ├─ /pesquisa/index.html (+3ms) 
15:43:16   ├─ /publicacoes/index.html (+3ms) 
15:43:16   ├─ /sobre/index.html (+3ms) 
15:43:16   ├─ /index.html (+2ms) 
15:43:16 ✓ Completed in 148ms.

15:43:16 [build] ✓ Completed in 728ms.
15:43:16 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
15:43:16 [build] 22 page(s) built in 1.29s
15:43:16 [build] Complete!
EXIT=0

FullName                                                     Length LastWriteTime      
--------                                                     ------ -------------      
S:\Projetos\academic_page\haroldo\src\lib\text.ts              4044 02/12/2026 15:41:09
S:\Projetos\academic_page\haroldo\src\views\CourseView.astro   7548 02/12/2026 15:42:08
S:\Projetos\academic_page\haroldo\src\views\PostView.astro     6679 02/12/2026 15:39:35
S:\Projetos\academic_page\haroldo\dist\index.html              8909 02/12/2026 15:43:16
```

### Passo 3 — `npm run test:dist`, sobre o build acima

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  2 passed (2)
      Tests  69 passed (69)
   Start at  15:43:17
   Duration  591ms (transform 132ms, setup 0ms, import 275ms, tests 439ms, environment 0ms)

EXIT=0
```

### Passo 4 — canário A, build com `CourseView` usando os campos PT na rota EN

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  15:41:14
   Duration  1.10s (transform 1.95s, setup 0ms, import 3.25s, tests 130ms, environment 1ms)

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
15:41:52 [content] Syncing content
15:41:52 [content] Synced content
15:41:52 [types] Generated 453ms
15:41:52 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

15:42:03 [content] Syncing content
15:42:03 [content] Synced content
15:42:03 [types] Generated 447ms
15:42:03 [build] output: "static"
15:42:03 [build] mode: "static"
15:42:03 [build] directory: S:\Projetos\academic_page\haroldo\dist\
15:42:03 [build] Collecting build info...
15:42:03 [build] ✓ Completed in 487ms.
15:42:03 [build] Building static entrypoints...
15:42:03 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
15:42:04 [vite] ✓ built in 418ms
15:42:04 [vite] ✓ built in 78ms
15:42:04 [build] Rearranging server assets...

 generating static routes 
15:42:04   ├─ /404.html (+11ms) 
15:42:04   ├─ /en/404/index.html (+3ms) 
15:42:04   ├─ /en/about/index.html (+6ms) 
15:42:04   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
15:42:04   ├─ /en/outreach/ufma-bacabal/index.html (+1ms) 
15:42:04   ├─ /en/outreach/index.html (+4ms) 
15:42:04   ├─ /en/publications/index.html (+6ms) 
15:42:04   ├─ /en/research/index.html (+5ms) 
15:42:04   ├─ /en/teaching/fisica-moderna/index.html (+4ms) 
15:42:04   ├─ /en/teaching/mecanica-classica/index.html (+2ms) 
15:42:04   ├─ /en/teaching/index.html (+5ms) 
15:42:04   ├─ /en/index.html (+4ms) 
15:42:04   ├─ /ensino/fisica-moderna/index.html (+2ms) 
15:42:04   ├─ /ensino/mecanica-classica/index.html (+2ms) 
15:42:04   ├─ /ensino/index.html (+2ms) 
15:42:04   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
15:42:04   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
15:42:04   ├─ /extensao/index.html (+2ms) 
15:42:04   ├─ /pesquisa/index.html (+3ms) 
15:42:04   ├─ /publicacoes/index.html (+3ms) 
15:42:04   ├─ /sobre/index.html (+3ms) 
15:42:04   ├─ /index.html (+2ms) 
15:42:04 ✓ Completed in 114ms.

15:42:04 [build] ✓ Completed in 677ms.
15:42:04 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
15:42:04 [build] 22 page(s) built in 1.20s
15:42:04 [build] Complete!
EXIT=0
```

### Passo 4 — canário A, `npm run test:dist` reprova (asserções 1 e 2, disciplina); desfeito por edição e build refeito (blocos "Passo 2" e "Passo 3" são o estado desfeito)

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (59 tests | 2 failed) 281ms
     × toda disciplina publicada tem, nos dois idiomas, a description da regra 8ms
     × rota EN sem o campo `en` usa o texto em inglês da página-mãe, nunca o início do PT do item 2ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > description da disciplina e da Extensão (RF-30, Decisão 6) > toda disciplina 
publicada tem, nos dois idiomas, a description da regra
AssertionError: en fisica-moderna: expected [ Array(1) ] to deeply equal [ Array(1) ]

- Expected
+ Received

  [
-   "Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets 
and materials.",
+   "Curso de nível de graduação que descreve a quebra dos paradigmas da física clássica e o nascimento dos pilares da 
física moderna: A Teoria da Relatividade…",
  ]

 ❯ tests/dist/site-gerado.test.ts:1093:73
    1091|           strings(locale).teaching.description,
    1092|         );
    1093|         expect(readMeta(coursePath(slug, locale)), `${locale} ${slug}`…
       |                                                                         ^
    1094|         checked += 1;
    1095|       }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/dist/site-gerado.test.ts > description da disciplina e da Extensão (RF-30, Decisão 6) > rota EN sem o 
campo `en` usa o texto em inglês da página-mãe, nunca o início do PT do item
AssertionError: en fisica-moderna: texto PT: expected 'Curso de nível de graduação que descr…' not to contain 'Curso 
de nível de graduação que descr…'

Expected: "Curso de nível de graduação que descreve"
Received: "Curso de nível de graduação que descreve a quebra dos paradigmas da física clássica e o nascimento dos 
pilares da física moderna: A Teoria da Relatividade…"

 ❯ tests/dist/site-gerado.test.ts:1127:56
    1125|       for (const pt of [data.descricao, data.ementa]) {
    1126|         if (typeof pt === 'string' && pt.trim() !== '') {
    1127|           expect(found[0], `en ${slug}: texto PT`).not.toContain(start…
       |                                                        ^
    1128|         }
    1129|       }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 67 passed (69)
   Start at  15:42:06
   Duration  635ms (transform 180ms, setup 0ms, import 327ms, tests 469ms, environment 0ms)

EXIT=1
```

### Passo 4 — canário A', build com `PostView` usando `data.corpo` na rota EN (metade Extensão)

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  15:38:41
   Duration  1.07s (transform 1.81s, setup 0ms, import 3.14s, tests 134ms, environment 1ms)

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
15:39:19 [content] Syncing content
15:39:19 [content] Synced content
15:39:19 [types] Generated 457ms
15:39:19 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

15:39:30 [content] Syncing content
15:39:30 [content] Synced content
15:39:30 [types] Generated 444ms
15:39:30 [build] output: "static"
15:39:30 [build] mode: "static"
15:39:30 [build] directory: S:\Projetos\academic_page\haroldo\dist\
15:39:30 [build] Collecting build info...
15:39:30 [build] ✓ Completed in 483ms.
15:39:30 [build] Building static entrypoints...
15:39:30 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
15:39:30 [vite] ✓ built in 411ms
15:39:30 [vite] ✓ built in 78ms
15:39:30 [build] Rearranging server assets...

 generating static routes 
15:39:30   ├─ /404.html (+12ms) 
15:39:30   ├─ /en/404/index.html (+4ms) 
15:39:30   ├─ /en/about/index.html (+7ms) 
15:39:30   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
15:39:30   ├─ /en/outreach/ufma-bacabal/index.html (+2ms) 
15:39:30   ├─ /en/outreach/index.html (+4ms) 
15:39:30   ├─ /en/publications/index.html (+7ms) 
15:39:30   ├─ /en/research/index.html (+5ms) 
15:39:30   ├─ /en/teaching/fisica-moderna/index.html (+4ms) 
15:39:30   ├─ /en/teaching/mecanica-classica/index.html (+12ms) 
15:39:30   ├─ /en/teaching/index.html (+7ms) 
15:39:30   ├─ /en/index.html (+19ms) 
15:39:30   ├─ /ensino/fisica-moderna/index.html (+3ms) 
15:39:30   ├─ /ensino/mecanica-classica/index.html (+2ms) 
15:39:30   ├─ /ensino/index.html (+3ms) 
15:39:30   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
15:39:30   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
15:39:30   ├─ /extensao/index.html (+2ms) 
15:39:30   ├─ /pesquisa/index.html (+3ms) 
15:39:30   ├─ /publicacoes/index.html (+4ms) 
15:39:30   ├─ /sobre/index.html (+3ms) 
15:39:30   ├─ /index.html (+2ms) 
15:39:30 ✓ Completed in 145ms.

15:39:30 [build] ✓ Completed in 712ms.
15:39:30 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
15:39:30 [build] 22 page(s) built in 1.26s
15:39:30 [build] Complete!
EXIT=0
```

### Passo 4 — canário A', `npm run test:dist` reprova os dois `it` de Extensão (asserções 1 e 2); desfeito por edição e build refeito

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (59 tests | 2 failed) 257ms
     × todo item de Extensão publicado tem, nos dois idiomas, a description da regra 8ms
     × rota EN sem o campo `en` usa o texto em inglês da página-mãe, nunca o início do PT do item 5ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > description da disciplina e da Extensão (RF-30, Decisão 6) > todo item de 
Extensão publicado tem, nos dois idiomas, a description da regra
AssertionError: en ifma-pedreiras: expected [ Array(1) ] to deeply equal [ Array(1) ]

- Expected
+ Received

  [
-   "Outreach activities of Prof. Haroldo Lima Junior at UFMA, with a short report and photos of each event.",
+   "Marcamos presença na IV Semana de Física do Instituto Federal do Maranhão, Campus de Pedreiras. Nesse evento, foi 
discutido os buracos negros, como se formam e…",
  ]

 ❯ tests/dist/site-gerado.test.ts:1108:71
    1106|           strings(locale).outreach.description,
    1107|         );
    1108|         expect(readMeta(postPath(slug, locale)), `${locale} ${slug}`).…
       |                                                                       ^
    1109|         checked += 1;
    1110|       }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/dist/site-gerado.test.ts > description da disciplina e da Extensão (RF-30, Decisão 6) > rota EN sem o 
campo `en` usa o texto em inglês da página-mãe, nunca o início do PT do item
AssertionError: en ifma-pedreiras: texto PT: expected 'Marcamos presença na IV Semana de Fís…' not to contain 
'Marcamos presença na IV Semana de Fís…'

Expected: "Marcamos presença na IV Semana de Física"
Received: "Marcamos presença na IV Semana de Física do Instituto Federal do Maranhão, Campus de Pedreiras. Nesse 
evento, foi discutido os buracos negros, como se formam e…"

 ❯ tests/dist/site-gerado.test.ts:1139:54
    1137|       expect(found.length, `en ${slug}`).toBe(1);
    1138|       if (typeof data.corpo === 'string' && data.corpo.trim() !== '') {
    1139|         expect(found[0], `en ${slug}: texto PT`).not.toContain(startOf…
       |                                                      ^
    1140|       }
    1141|       if (!data.en?.corpo?.trim()) expect(found[0], `en ${slug}`).toBe…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 67 passed (69)
   Start at  15:39:32
   Duration  599ms (transform 152ms, setup 0ms, import 286ms, tests 432ms, environment 0ms)

EXIT=1
```

### Passo 1 — canário do ramo `room.slice(0, room.lastIndexOf(' '))` trocado por `room`: o teste de 161 caracteres reprova; desfeito por edição

```

> haroldo-page@0.1.0 test
> vitest run tests/lib/text.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/lib/text.test.ts (22 tests | 1 failed) 9ms
     × 161 caracteres cortam em fim de palavra, terminam em reticências e têm no máximo 160 4ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/lib/text.test.ts > metaDescription (RF-30, Decisões 6 e 9) > 161 caracteres cortam em fim de palavra, 
terminam em reticências e têm no máximo 160
AssertionError: expected 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…' to be 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…' // 
Object.is equality

Expected: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…"
Received: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa bbbbbbbb…"

 ❯ tests/lib/text.test.ts:95:20
     93|     expect(text.charAt(159)).not.toBe(' ');
     94|     const result = metaDescription([text], fallback);
     95|     expect(result).toBe('a'.repeat(150) + '…');
       |                    ^
     96|     expect(result.length).toBeLessThanOrEqual(160);
     97|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 21 passed (22)
   Start at  15:38:33
   Duration  193ms (transform 27ms, setup 0ms, import 41ms, tests 9ms, environment 0ms)

EXIT=1
```

### Passo 5 — canário B, `MAX_DESCRIPTION_LENGTH = 200` reprova os testes de corte; desfeito por edição (o bloco "Passo 1" é o estado desfeito)

```

> haroldo-page@0.1.0 test
> vitest run tests/lib/text.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/lib/text.test.ts (22 tests | 4 failed) 11ms
     × 161 caracteres cortam em fim de palavra, terminam em reticências e têm no máximo 160 4ms
     × palavra que termina no índice 158 (espaço no 159) fica inteira 0ms
     × palavra única de 200 caracteres sai com 160, a última sendo a reticência 0ms
     × o fallback passa pela mesma normalização e corte 0ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 4 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/lib/text.test.ts > metaDescription (RF-30, Decisões 6 e 9) > 161 caracteres cortam em fim de palavra, 
terminam em reticências e têm no máximo 160
AssertionError: expected 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…' to be 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…' // 
Object.is equality

Expected: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…"
Received: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa bbbbbbbbbb"

 ❯ tests/lib/text.test.ts:95:20
     93|     expect(text.charAt(159)).not.toBe(' ');
     94|     const result = metaDescription([text], fallback);
     95|     expect(result).toBe('a'.repeat(150) + '…');
       |                    ^
     96|     expect(result.length).toBeLessThanOrEqual(160);
     97|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/4]⎯

 FAIL  tests/lib/text.test.ts > metaDescription (RF-30, Decisões 6 e 9) > palavra que termina no índice 158 (espaço no 
159) fica inteira
AssertionError: expected 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…' to be 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa…' // 
Object.is equality

Expected: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa 
bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb…"
Received: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa 
bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb cccccccccccccccccccc"

 ❯ tests/lib/text.test.ts:103:20
    101|     expect(text.charAt(159)).toBe(' ');
    102|     const result = metaDescription([text], fallback);
    103|     expect(result).toBe('a'.repeat(80) + ' ' + 'b'.repeat(78) + '…');
       |                    ^
    104|     expect(result).toHaveLength(160);
    105|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/4]⎯

 FAIL  tests/lib/text.test.ts > metaDescription (RF-30, Decisões 6 e 9) > palavra única de 200 caracteres sai com 160, 
a última sendo a reticência
AssertionError: expected 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx…' to be 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx…' // 
Object.is equality

Expected: "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx…"
Received: "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

 ❯ tests/lib/text.test.ts:109:20
    107|   it('palavra única de 200 caracteres sai com 160, a última sendo a re…
    108|     const result = metaDescription(['x'.repeat(200)], fallback);
    109|     expect(result).toBe('x'.repeat(159) + '…');
       |                    ^
    110|     expect(result).toHaveLength(160);
    111|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/4]⎯

 FAIL  tests/lib/text.test.ts > metaDescription (RF-30, Decisões 6 e 9) > o fallback passa pela mesma normalização e 
corte
AssertionError: expected 'yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy…' to be 'yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy…' // 
Object.is equality

Expected: "yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy
yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy…"
Received: "yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy
yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy"

 ❯ tests/lib/text.test.ts:115:20
    113|   it('o fallback passa pela mesma normalização e corte', () => {
    114|     const result = metaDescription([undefined], 'y'.repeat(200));
    115|     expect(result).toBe('y'.repeat(159) + '…');
       |                    ^
    116|     expect(metaDescription([], '  a\nb  ')).toBe('a b');
    117|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/4]⎯


 Test Files  1 failed (1)
      Tests  4 failed | 18 passed (22)
   Start at  15:41:09
   Duration  210ms (transform 27ms, setup 0ms, import 42ms, tests 11ms, environment 0ms)

EXIT=1
```

### Passo 6 — `<meta name="description">` de cada rota de disciplina e de Extensão, nos dois idiomas

```
$ for f in dist/ensino/*/index.html dist/en/teaching/*/index.html dist/extensao/*/index.html dist/en/outreach/*/index.html; do echo "$f"; grep -o "<meta name=\"description\" content=\"[^\"]*\"" "$f"; done
dist/ensino/fisica-moderna/index.html
<meta name="description" content="Curso de nível de graduação que descreve a quebra dos paradigmas da física clássica e o nascimento dos pilares da física moderna: A Teoria da Relatividade…"
dist/ensino/mecanica-classica/index.html
<meta name="description" content="Curso de nível de graduação voltado para a abordagem da Mecânica Clássica via Leis de Newton. Estudo das leis de conservação de energia, momento linear e…"
dist/en/teaching/fisica-moderna/index.html
<meta name="description" content="Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials."
dist/en/teaching/mecanica-classica/index.html
<meta name="description" content="Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials."
dist/extensao/ifma-pedreiras/index.html
<meta name="description" content="Marcamos presença na IV Semana de Física do Instituto Federal do Maranhão, Campus de Pedreiras. Nesse evento, foi discutido os buracos negros, como se formam e…"
dist/extensao/ufma-bacabal/index.html
<meta name="description" content="Membros do grupo de gravitação da UFMA apresentaram seminários sobre gravitação e astronomia no II Encontro de Física do Campus de Bacabal."
dist/en/outreach/ifma-pedreiras/index.html
<meta name="description" content="Outreach activities of Prof. Haroldo Lima Junior at UFMA, with a short report and photos of each event."
dist/en/outreach/ufma-bacabal/index.html
<meta name="description" content="Outreach activities of Prof. Haroldo Lima Junior at UFMA, with a short report and photos of each event."
```

### Passo 7 — `npm run lint`

```

> haroldo-page@0.1.0 lint
> eslint .

EXIT=0
```

### Passo 7 — `npm run format:check`

```

> haroldo-page@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
EXIT=0
```

### Passo 7 — `npm run test:coverage` (`text.ts` não aparece na tabela: arquivo 100% coberto; a única linha com ramo descoberto é `orcid.ts`, anterior a este plano)

```

> haroldo-page@0.1.0 test:coverage
> vitest run --coverage


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo
      Coverage enabled with v8


 Test Files  27 passed (27)
      Tests  538 passed (538)
   Start at  15:42:23
   Duration  1.74s (transform 5.37s, setup 0ms, import 10.26s, tests 491ms, environment 3ms)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |     100 |    99.64 |     100 |     100 |                   
 src/lib           |     100 |     99.6 |     100 |     100 |                   
  orcid.ts         |     100 |    98.41 |     100 |     100 | 147               
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 100% ( 459/459 )
Branches     : 99.64% ( 278/279 )
Functions    : 100% ( 134/134 )
Lines        : 100% ( 400/400 )
================================================================================
EXIT=0
```

### Contagem de linhas, codificação e mojibake dos arquivos tocados

```
$ wc -l src/lib/text.ts src/views/CourseView.astro src/views/PostView.astro tests/lib/text.test.ts tests/dist/site-gerado.test.ts
   89 src/lib/text.ts
  167 src/views/CourseView.astro
  187 src/views/PostView.astro
  118 tests/lib/text.test.ts
 1147 tests/dist/site-gerado.test.ts
 1708 total
$ file (arquivos tocados)
src/lib/text.ts:                JavaScript source, Unicode text, UTF-8 text
src/views/CourseView.astro:     JavaScript source, Unicode text, UTF-8 text
src/views/PostView.astro:       JavaScript source, Unicode text, UTF-8 text
tests/lib/text.test.ts:         JavaScript source, Unicode text, UTF-8 text
tests/dist/site-gerado.test.ts: JavaScript source, Unicode text, UTF-8 text
$ grep -c mojibake
src/lib/text.ts 0
src/views/CourseView.astro 0
src/views/PostView.astro 0
tests/lib/text.test.ts 0
tests/dist/site-gerado.test.ts 0
$ git status --short
 M plans/fase-5-polimento-e-entrega/077-description-de-disciplina-e-extensao.md
 M src/lib/text.ts
 M src/views/CourseView.astro
 M src/views/PostView.astro
 M tests/dist/site-gerado.test.ts
 M tests/lib/text.test.ts
```

### Correções do ciclo 1

- `tests/lib/text.test.ts`: o teste de 161 caracteres passou a `'a'.repeat(150) + ' ' + 'b'.repeat(10)` com resultado exato `'a'.repeat(150) + '…'`; cobre o ramo do último espaço (canário "ramo trocado por `room`", bloco acima).
- `tests/dist/site-gerado.test.ts`, asserção 2: guarda `typeof corpo === 'string' && corpo.trim() !== ''` no laço de Extensão; um contador por laço, cada um com `toBeGreaterThan(0)`.
- Canário da metade Extensão (`PostView`): blocos "canário A'" acima.
- Recapturados depois da última edição: unit, lint, format, coverage, build, dist, meta, sizes, e os canários A e B (testes mudaram).

### O que NÃO foi rodado

- `node scripts/auditar-dependencias.mjs` e a verificação independente do `triage-runner`: são do orquestrador.
- Navegador, revisão de código e CI: reservados ao orquestrador. `Status:` fica `TODO`; nada foi commitado.
- A falha anterior à implementação (fase vermelha do passo 1, 9 reprovados e 13 aprovados) foi observada na sessão, mas não capturada em arquivo.

### Do orquestrador (2026-12-02)

Verificação independente (`triage-runner`, depois da última edição do ciclo 1): `lint`, `format:check`,
`test:coverage` (538), `build:pipeline`, `test:dist` (69) e o portão `node scripts/auditar-dependencias.mjs`,
todos `EXIT=0` (`scratchpad\077-triage2\`). Revisão: REPROVADO no ciclo 0 (teste de corte sem o ramo do
último espaço, guarda de `corpo` vazio, contador único, canário do `PostView`), APROVADO no ciclo 1.
Trabalho em `dc955dd`, empurrado junto com o 078 (`6b19dc3`).

**CI no SHA empurrado (`6b19dc3`, que contém `dc955dd`):**

```
$ gh api repos/researchgroups-ufma/haroldo-page/commits/6b19dc3d05cbca924f1198cd35d6c9557227a0ff/check-runs
build-de-deploy	completed	success	2026-12-02T19:30:15Z
Workers Builds: haroldo-page	completed	success	2026-12-02T19:29:46Z
qualidade	completed	success	2026-12-02T19:27:50Z
auditoria	completed	success	2026-12-02T19:26:51Z
```

**`<meta name="description">` em produção** (`curl` no Git Bash, as oito rotas de disciplina e de Extensão):

```
# 2026-12-02 16:30:44 -0300 — produção, HEAD 6b19dc3, Workers Version ID ae28e384-b1d0-4dad-a2b7-5f61939426df
/ensino/fisica-moderna/ | Curso de nível de graduação que descreve a quebra dos paradigmas da física clássica e o nascimento dos pilares da física moderna: A Teoria da Relatividade…
/ensino/mecanica-classica/ | Curso de nível de graduação voltado para a abordagem da Mecânica Clássica via Leis de Newton. Estudo das leis de conservação de energia, momento linear e…
/en/teaching/fisica-moderna/ | Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials.
/en/teaching/mecanica-classica/ | Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials.
/extensao/ifma-pedreiras/ | Marcamos presença na IV Semana de Física do Instituto Federal do Maranhão, Campus de Pedreiras. Nesse evento, foi discutido os buracos negros, como se formam e…
/extensao/ufma-bacabal/ | Membros do grupo de gravitação da UFMA apresentaram seminários sobre gravitação e astronomia no II Encontro de Física do Campus de Bacabal.
/en/outreach/ifma-pedreiras/ | Outreach activities of Prof. Haroldo Lima Junior at UFMA, with a short report and photos of each event.
/en/outreach/ufma-bacabal/ | Outreach activities of Prof. Haroldo Lima Junior at UFMA, with a short report and photos of each event.
```

Confere com a regra: nas rotas PT, a `descricao` cortada em fim de palavra com `…` (disciplina) e o `corpo`
(Extensão); nas rotas EN, sem grupo `en` com texto em nenhum item, a description em inglês da página-mãe.
