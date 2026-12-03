# Plano 088 — Foto da postagem de Extensão na proporção dela, sem moldura 3:2 nem fundo (RF-15)

**Status:** DONE
**RFs cobertos:** RF-15 (página da postagem); RNF-02 (melhoria progressiva: só CSS até o ciclo 3; no ciclo 4 o script recorta a faixa e abre o modal, e sem JS a página continua legível e navegável); F-08 sem mudança. Não fecha item do §12: plano transversal, na pasta da fase em curso (`plans/README.md`, "Terceira exceção registrada")
**Depende de:** plano 080 (`responsiveImage` em `src/lib/images.ts` e a integração `uploadVariants`)
**Modelo recomendado:** sonnet
**Agente recomendado:** implementer
**Executável por:** agente; a verificação no navegador, o RF-15 do PRD e o `docs/identidade-visual.md` são do orquestrador
**PRD:** `S:\Projetos\academic_page\haroldo\PRD.md`
**Projeto:** `S:\Projetos\academic_page\haroldo`

## Objetivo

Na página da postagem (`/extensao/<slug>/` e `/en/outreach/<slug>/`), a foto grande deixa de ficar
numa moldura fixa 3:2 com fundo `--papel`. A moldura passa a ter a proporção da foto, sem fundo, com a
altura limitada à área visível do cartão. Com várias fotos, a moldura usa a proporção da mais larga.
O `<img>` da foto grande sai com `width`, `height`, `srcset` e `sizes` (esta parte saiu do 081 para cá).

## Arquivos afetados

- `src/lib/outreach.ts` — função pura nova `frameRatio` e a constante `FALLBACK_FRAME_RATIO` (no ciclo 4, `frameRatio` virou `frameRatios`, com `widest` e `tallest`, e entrou `photoRatio`)
- `tests/lib/outreach.test.ts` — `describe('frameRatio')` novo (no ciclo 4, `frameRatios` e `photoRatio`)
- `src/views/PostView.astro` — frontmatter, marcação do carrossel e `<style>`
- `tests/dist/site-gerado.test.ts` — `describe` novo
- `src/scripts/carousel.ts` — rolagem da fileira de miniaturas até a ativa (acrescentado no ciclo de revisão 1, decisão do orquestrador, 2026-12-03); no ciclo 4, recorte da faixa, miniaturas na borda da foto, centragem, foco e o modal
- `src/i18n/pt.ts`, `src/i18n/en.ts`, `tests/i18n/en.test.ts` — strings do modal (`closePhoto`, `photoCount`) e a amostra da função (ciclo 4, decisão do dono do produto, 2026-12-03)

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. **`src/lib/images.ts`, `src/views/OutreachView.astro`,
> `src/content.config.ts` e `tina/config.ts` não mudam.** O schema não muda: a proporção vem do
> arquivo, não de campo novo. O RF-15 do `PRD.md` e o §6.8 de `docs/identidade-visual.md` são do
> orquestrador, na promoção.

## Contexto necessário

**Por que existe.** Design aprovado pelo dono do produto em 2026-12-02:
`docs/superpowers/specs/2026-12-02-enquadramento-fotos-extensao-design.md`, parte A. Leia inteiro.
Resumo: as fotos publicadas são verticais (Pedreiras 1200×1600, Bacabal 720×1280), e a moldura 3:2
com `object-contain` deixa faixas cinza largas dos dois lados; a miniatura da lista ficou boa e não
muda.

**Como está hoje** (`src/views/PostView.astro`):
- O contêiner da dobra é `px-margem grid gap-x-8 pt-6 pb-10 lg:pt-8`, mais `lg:grid-cols-12` quando
  há foto. O carrossel é `carrossel lg:order-2 lg:col-span-7`, e o texto
  `mt-8 lg:order-1 lg:col-span-5 lg:mt-0`.
- Cada `[data-slide]` é `bg-papel aspect-[3/2] w-full shrink-0 snap-start`, com o `<img>` em
  `h-full w-full object-contain`.
- As miniaturas (`.miniatura`, `aspect-[3/2]`, `object-cover`) **não mudam**.
- A partir de `lg`, o `#conteudo` (`src/layouts/BaseLayout.astro`) é `lg:min-h-0 lg:flex-1
  lg:overflow-y-auto`: a altura dele vem do cartão (`lg:h-svh`), não do conteúdo. Por isso ele pode
  ser contêiner de tamanho (`container-type: size`) sem colapsar, e `100cqh` é a altura visível dele.

**O que o 080 entrega e este plano usa:** `responsiveImage(src)` → `Promise<{ src; width?; height?;
srcset? }>`, com `width`/`height` do `autoOrient` do original. Sem dimensão (GIF, WebP animado, fora
de `/uploads/`, arquivo ausente), devolve só `{ src }`. **Antes de começar, confira que o 080 está
DONE** (`Status:` do arquivo `080-imagens-mecanismo-e-retrato.md`) e que `src/lib/images.ts` exporta
`responsiveImage`. Se não, pare e reporte.

**`frameRatio`** (em `src/lib/outreach.ts`; TSDoc; comentário citando o design de 2026-12-02):

```ts
/** Proporção da moldura quando nenhuma foto tem dimensão conhecida: a moldura 3:2 de antes do 088. */
export const FALLBACK_FRAME_RATIO = 1.5;

/**
 * Proporção (largura ÷ altura) da moldura do carrossel: a da foto mais larga, para que cada foto
 * apareça no maior tamanho que cabe na moldura comum. Ignora foto sem `width`/`height` positivos.
 */
export function frameRatio(photos: { width?: number; height?: number }[]): number
```

Devolve o máximo de `width / height`, **arredondado a 4 casas** (`Math.round(x * 1e4) / 1e4`), ou
`FALLBACK_FRAME_RATIO` se nenhuma foto tiver as duas dimensões positivas. Pura, sem `import`.
Atualize o cabeçalho §10.1 do arquivo (`Descrição`, `Atualizado em: 2026-12-0X`, `Versão: 0.2.0`).

**Testes de `frameRatio`:** `[{1200,1600}]` → `0.75`; `[{720,1280}]` → `0.5625`;
`[{1200,1600},{1500,1000}]` → `1.5`; `[{1000,3000}]` → `0.3333`; `[]` → `1.5`;
`[{}]` e `[{ width: 0, height: 100 }]` → `1.5`; `[{}, {720,1280}]` → `0.5625`.

**PostView — frontmatter.** `await` só no frontmatter (o mesmo cuidado do 081). Calcule um
`Map<string, ResponsiveImage>` com `Promise.all` sobre os `foto.imagem` **únicos**, monte `photos`
com `src`, `alt`, `width`, `height` e `srcset` a partir do mapa, e
`const ratio = frameRatio(photos)`. O 081 reaproveita esse mapa para a miniatura: deixe-o numa
constante nomeada (`images`). Importe o tipo de retorno de `responsiveImage` do próprio
`src/lib/images.ts`; se ele não exportar um tipo nomeado, use
`Awaited<ReturnType<typeof responsiveImage>>`.

**PostView — marcação** (o resto do carrossel, os `id`, `data-*`, `aria-*`, `loading`, `alt` e `lang`
ficam como estão):
- Contêiner da dobra: `grid` e `lg:grid-cols-12` saem; com foto, `lg:flex lg:gap-x-8`. Fica
  `class:list={['px-margem grid gap-x-8 pt-6 pb-10 lg:pt-8', photos.length > 0 && 'lg:flex']}`. O
  `grid` abaixo de `lg` mantém o empilhamento de hoje.
- Carrossel: `carrossel lg:order-2`, sem `lg:col-span-7`, com
  `style={`--proporcao: ${ratio}`}`. **Esse atributo `style` é o único estilo em linha do plano**: a
  proporção varia por postagem e não há classe que a represente. O plano 083 (CSP) já trata de
  atributos `style` (Shiki) e ganha esta ocorrência; não use `define:vars` (gera o mesmo atributo, com
  mais variáveis).
- Texto: `mt-8 lg:order-1 lg:mt-0 lg:min-w-0 lg:flex-1` (sai `lg:col-span-5`).
- `[data-slide]`: sai `bg-papel aspect-[3/2]`; entra a classe `foto`. Fica
  `foto w-full shrink-0 snap-start`.
- `<img>` da foto grande: acrescente `width={photo.width}`, `height={photo.height}`,
  `srcset={photo.srcset}` e `sizes="(min-width: 64rem) 58vw, 100vw"` (valor da tabela do 081). Atributo
  `undefined` não sai no HTML. A classe `h-full w-full object-contain` fica.

**PostView — `<style>`** (acrescentar; as regras existentes ficam):

```css
  /* A moldura tem a proporção da foto mais larga (frameRatio) e cabe na área visível; sem fundo. */
  .carrossel {
    --altura-max: 70svh;
    width: min(100%, calc(var(--altura-max) * var(--proporcao)));
  }
  .foto {
    aspect-ratio: var(--proporcao);
  }
  @media (min-width: 64rem) {
    /* A partir de lg o #conteudo rola por dentro e tem altura própria: 100cqh é a área visível. */
    :global(#conteudo:has([data-carrossel])) {
      container-type: size;
    }
    .carrossel {
      /* 4,5rem: o pt-8 da dobra acima e 2,5rem de respiro abaixo da foto. */
      --altura-max: max(16rem, calc(100cqh - 4.5rem));
      flex: none;
      /* No máximo as 7 de 12 colunas (gap de 2rem) da dobra de antes do 088. */
      width: min(calc((100% - 11 * 2rem) * 7 / 12 + 6 * 2rem), calc(var(--altura-max) * var(--proporcao)));
    }
  }
```

O breakpoint `lg` é `64rem` (`src/styles/global.css:18`). O seletor `:global(...)` é obrigatório: o
`#conteudo` está fora do componente (o Astro escoparia a regra e ela não pegaria). O `%` da largura,
dentro do `flex`, é a largura de conteúdo da dobra. A foto encosta à direita porque o texto é `flex-1`
e vem antes (`order`).

**Asserções de `dist`** (`describe('foto da postagem na proporção dela (plano 088)')`). Esperado
calculado com o `sharp` sobre `public/` (fonte independente do `dist/`, como no 080) e com a própria
`frameRatio`. Para cada item publicado de `extensao` **com fotos**, nas duas rotas
(`postPath(slug, locale)`):
1. o elemento `[data-carrossel]` tem `style="--proporcao: <frameRatio das dimensões autoOrient>"`;
2. nenhum `[data-slide]` tem `bg-papel` nem `aspect-[3/2]`, e todo `[data-slide]` tem a classe `foto`;
3. cada `<img>` dentro de `[data-slide]` tem `width`/`height` iguais ao `autoOrient` do original, e
   `srcset` e `sizes` presentes;
4. o contêiner da dobra não tem `lg:grid-cols-12`.

Para cada item publicado **sem fotos**: nenhum `[data-carrossel]` (F-08; se já houver asserção
equivalente, não duplique, cite-a na Evidência). Todo laço com `expect` de contagem maior que zero.
Use o helper de leitura de HTML que o arquivo já usa (`readFileSync` + regex, como os `describe` de
RF-30); não acrescente dependência de parser.

**Regras de código:** `plans/fase-5-polimento-e-entrega/README.md`, seção "Regras de código".
Cabeçalho §10.1 do `PostView.astro`: `Descrição` (a frase "nas 7 da direita, a foto grande (3:2, sem
corte)" passa a descrever a moldura na proporção da foto), `Dependências` (+ `src/lib/images.ts`,
`src/lib/outreach.ts`), `Atualizado em`, `Versão: 0.3.0`. Registre `wc -l` do `PostView.astro` (hoje
187; acima de 150 é aceito desde a v0.1.71 do PRD).

## Passos

1. `frameRatio` e os testes → verify: `npm test -- tests/lib/outreach.test.ts` colado.
2. `PostView.astro` (frontmatter, marcação, estilo, cabeçalho) → verify: `npm run build:pipeline`
   colado; o trecho do carrossel de `dist/extensao/ifma-pedreiras/index.html` (do
   `data-carrossel` até o fim do `<ul data-trilho>`) colado.
3. Asserções de `dist` → verify: `npm run test:dist` colado.
4. Canário A: faça `frameRatio` devolver sempre `FALLBACK_FRAME_RATIO` e refaça o build → a
   asserção 1 reprova nomeando `ifma-pedreiras`; desfaça e refaça → verify: saídas coladas.
5. Canário B: volte `aspect-[3/2]` ao `[data-slide]` e refaça o build → a asserção 2 reprova; desfaça
   e refaça → verify: saídas coladas.
6. Portão → verify: `npm run lint`, `npm run format:check`, `npx astro check`, `npm run test:coverage`
   colados; `wc -l src/views/PostView.astro src/lib/outreach.ts` colado.

**Do orquestrador** (não é do executor; o executor deixa estas alegações em suspenso e diz que não as
rodou):

- **Navegador** (Edge, `npx astro preview`, nota [[verificar-no-painel-nao-no-codigo]]), Pedreiras e
  Bacabal, PT e EN:
  - Janela de topo (largura ≥ `lg`): retângulo do `<img>` igual ao do `[data-slide]` (±1 px, sem faixa);
    `getComputedStyle(slide).backgroundColor` transparente; fundo do carrossel encostado na régua
    direita do cabeçalho; `#conteudo` com `scrollHeight === clientHeight` (texto curto); fundo da
    foto ≤ fundo visível do `#conteudo` menos 2,5rem (±1 px). Medidas de referência da validação de
    2026-12-02 a 1528×732: Pedreiras 294×392, Bacabal 220×392.
  - Iframes de 360, 768 e 1024 px (método do iframe, `box-sizing: content-box`): a 360, Pedreiras com
    ~270×359 (hoje 270×180); a 1024, título em duas linhas e a foto ainda dentro da área visível
    (`100cqh` acompanha); iframe `sandbox="allow-same-origin"` sem `allow-scripts` com o mesmo layout
    (RNF-02).
  - **Várias fotos:** postagem **temporária, não commitada** em `content/extensao/` com três fotos
    (uma vertical e duas horizontais de `public/uploads/`), `publicado: true`, build local: moldura com
    a proporção da mais larga; a vertical aparece na altura toda, sem fundo; clicar nas miniaturas rola a
    faixa e move o `aria-current`; a altura da página não muda ao trocar de foto. **Apague a postagem e
    refaça o build depois**; confira `git status` limpo em `content/`.
  - Foto horizontal (a da postagem temporária, ou `--proporcao: 1.5` por DevTools) numa janela alta
    (≥ 900 px de altura útil): largura igual à de produção hoje (696 px a 1528 de largura).
- **Depois do push:** produção conferida nas duas postagens; Workers Builds verde.
- **Na promoção:**
  - RF-15 do PRD ganha, no critério: "a foto grande aparece inteira, na proporção dela, sem fundo,
    com a altura limitada à área visível; com várias fotos, a moldura segue a mais larga". Versão do
    PRD sobe, com uma linha no §0.1.
  - `docs/identidade-visual.md` §6.8: troque "a foto grande numa moldura 3:2 que mostra a foto
    inteira, sem corte, sobre `--papel`" pela regra nova, e "dobra 5/7" pela dobra com a foto à
    direita na largura dela (no máximo as 7 colunas).
  - O plano 081 já foi ajustado no planejamento (a foto grande da postagem saiu dele); confira que ele
    continua coerente com o código entregue.

## Critérios de aceitação

- [x] `frameRatio` com TSDoc e os testes da lista verdes
- [x] Slides sem `bg-papel`/`aspect-[3/2]`, carrossel com `--proporcao` igual à `frameRatio` das dimensões reais; asserções de `dist` verdes
- [x] `<img>` da foto grande com `width`, `height`, `srcset` e `sizes`
- [x] Miniatura da lista sem mudança; miniaturas do carrossel com altura fixa de 4rem a partir de `lg` e faixa descontada da altura da foto (decisão do dono do produto, 2026-12-02); abaixo de `lg`, sem mudança — **substituído no ciclo 4** (2026-12-03): coluna à direita da foto, na borda da foto à vista, par centrado
- [x] Ciclo 4: moldura de fotos mistas (`frameRatios`), faixa recortada na foto à vista, modal da foto ampliada; revisão APROVADA no ciclo 3, canários H a P vermelhos
- [x] Canários A e B vermelhos
- [x] Verificação no navegador, incluindo várias fotos e sem JS (orquestrador)
- [x] `lint`, `format:check`, `astro check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada

## Evidência

Executado em 2026-12-02 (executor). Plano 080 conferido DONE antes de começar; `src/lib/images.ts`
exporta `responsiveImage` e o tipo `ResponsiveImage`, usado como está. Os blocos abaixo são saída
literal de arquivos `.txt` capturados depois da última edição de código; cada bloco foi conferido por
script (OK/DIFERENTE) ao final.

**Desvios e decisões do executor**

- A asserção 1 de `dist` calcula o esperado sem chamar `frameRatio` (máximo de `width / height` do
  `sharp`, arredondado a 4 casas, escrito no teste). Na primeira versão ela usava a própria
  `frameRatio`, e o canário A passou verde (esperado e obtido mudavam juntos); por isso o plano
  ("com a própria `frameRatio`") foi seguido só no que cabe: a função continua testada à parte em
  `tests/lib/outreach.test.ts`.
- `srcset` é exigido na asserção 3 só quando a largura do original passa de 480 px (regra do 080).
  As duas fotos publicadas (1200 e 720) o exigem.
- **Asserção "sem fotos":** `content/extensao/` não tem hoje item publicado sem fotos (o único sem
  fotos é o `[EXEMPLO]`, `publicado: false`, sem página). O laço dessa asserção fica, portanto,
  **vazio** nesta árvore, e ela **não tem `expect` de contagem nem canário** (substituído no ciclo de revisão 1: agora `it.skipIf`, aparece como skipped) (não há como falsificá-la
  sem criar conteúdo em `content/`, fora do escopo). O orquestrador decide se a postagem temporária
  da verificação no navegador a exercita.
- Canários C e D são extras: as asserções 3 (`width`) e 4 (`lg:grid-cols-12`) também foram
  falsificadas. Todos os canários (A a G, ciclos 1 a 3) foram desfeitos editando o arquivo de volta (conferido por
  igualdade de conteúdo antes/depois), e o build final é de depois disso.
- O contêiner da dobra é identificado pela classe `dobra` (substituído no ciclo de revisão 1; antes, por `px-margem` e `gap-x-8`).
- Os critérios que dependem do navegador ficam vazios.

**NÃO rodado (reservado ao orquestrador):** toda a verificação no navegador (janela de topo, iframes
de 360/768/1024, sem JS com `sandbox`, a postagem temporária com várias fotos, a foto horizontal em
janela alta), a produção depois do push, o Workers Builds, o RF-15 do PRD e o §6.8 de
`docs/identidade-visual.md`. Também não rodei `triage-runner` nem revisão. Nenhum servidor foi
iniciado; nada foi criado em `content/`. Quanto ao CSS (`container-type: size`, `cqh`, `min()`), a
evidência é só o HTML gerado e o build; o comportamento visual não foi observado.


**Ciclo 2 (correções do orquestrador, 2026-12-02, depois da medição no navegador)** -- só
`PostView.astro` e o teste de `dist`:

1. Aviso de idioma acima da dobra: a dobra ganhou a classe escopada `dobra` e a regra `:global(p) + .dobra .carrossel { --aviso: 2.4rem; }`, fora do `@media`
   (substituído no ciclo 3: `--altura-max` desconta `--aviso`; regra compilada no bloco de CSS compilado). Asserção nova: nas rotas EN com aviso (esperado
   do front matter: título ou texto EN vazio), o `<p>` é o que vem imediatamente antes da dobra; nas
   rotas PT, nada de `</p>` antes dela. Canário E: `FallbackNotice` embrulhado num `<div>` reprova.
2. `sizes` por postagem: `(min-width: 64rem) min(58vw, calc(<ratio> * 100vh)), min(100vw, calc(<ratio> * 70vh))`,
   com o mesmo `ratio` do `--proporcao`. A asserção 3 confere o valor exato, com o `ratio` calculado no
   teste a partir do `sharp` (helper `expectedRatio`, compartilhado com a asserção 1). Canário F:
   `sizes` antigo de volta reprova a asserção 3. O canário A (fallback fixo) agora reprova também a
   asserção 3.
3. Os canários A, B, C e D foram refeitos sobre o teste novo; todos desfeitos por edição e o build
   final é de depois deles. A medição visual das duas correções continua do orquestrador.

**Ciclo 3 (medição do orquestrador com postagens temporárias, 2026-12-02)** -- só `PostView.astro` e o
teste de `dist`:

1. **Decisão do dono do produto, 2026-12-02:** a faixa das miniaturas é reservada. A partir de `lg`, as
   miniaturas do carrossel têm altura fixa de 4rem (`aspect-[3/2]`, largura automática, fileira com
   `gap-2`; com muitas fotos a fileira rola na horizontal) e o carrossel com mais de uma foto leva a
   classe `com-miniaturas`, que desconta `--faixa: 4.75rem` (`mt-3` + 4rem) da altura máxima da foto.
   O CSS passou a usar as variáveis `--aviso`, `--faixa` e `--altura-max: max(16rem, calc(100cqh - 4.5rem - var(--aviso) - var(--faixa)))`.
   Abaixo de `lg` as miniaturas não mudam. O `sizes` não muda (a foto só fica menor).
2. Asserção nova: `com-miniaturas` presente só com mais de uma foto. Hoje todas as postagens
   publicadas têm uma foto: o laço confere o caso de uma foto (contagem > 0); o ramo de várias vale
   quando existir (comentado no teste). Canário G (`com-miniaturas` com `> 0`) reprova.
3. Defeito do teste F-08: ele procurava o texto `data-carrossel`, que o script embutido em toda
   postagem contém. Agora procura o elemento (`/<[a-z]+\b[^>]*\sdata-carrossel[\s>=]/`), com um caso
   unitário no mesmo `describe` contra um `<script>` (não casa) e contra um `<div data-carrossel …>`
   (casa). O laço sobre postagens sem fotos continua vazio nesta árvore (sem canário de build).
4. Canários A a G refeitos sobre o estado final; todos desfeitos por edição, build final depois.
   Não rodei o navegador: a medição visual das miniaturas e da faixa é do orquestrador.

**Correções do ciclo de revisão 1 (2026-12-03):** `carousel.ts` entrou em "Arquivos afetados" (decisão do
orquestrador). Itens e blocos: (1) teste F-08 com `it.skipIf` e o "1 skipped" no bloco do passo 3;
(2) barra da fileira escondida com `.pronto` (`scrollbar-width: none`, bloco de CSS compilado), comentário
do `lg:pb-2 lg:-mb-2` no `<style>`, `carousel.ts` rola só a fileira com `row.scrollTo` (linhas no bloco de
miniaturas; a prova do comportamento é de navegador, do orquestrador, e **não foi rodada**); (3) as três
frases da Evidência corrigidas; (4) a dobra dos testes 4 e 5 vem de um só padrão (`dobraTag`); (5) uma
busca em `images` no `PostView` e `expectedRatio` uma vez por postagem. Canários A a G refeitos e
desfeitos; blocos recapturados: unit, build, trecho, trecho-en, test-dist, css, miniaturas, lint, format,
check, coverage, wc e os sete canários.

### Passo 1 -- `npm test -- tests/lib/outreach.test.ts` (frameRatio; a falha antes da implementação foi vista na execução: 5 testes vermelhos por `frameRatio` não existir; esta é a saída final)

```

> haroldo-page@0.1.0 test
> vitest run tests/lib/outreach.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  1 passed (1)
      Tests  17 passed (17)
   Start at  00:43:49
   Duration  199ms (transform 27ms, setup 0ms, import 42ms, tests 20ms, environment 0ms)

EXIT=0
```

### Passo 2 -- `npm run build:pipeline`, com os carimbos das páginas de postagem

```

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  00:44:12
   Duration  1.03s (transform 1.78s, setup 0ms, import 3.08s, tests 128ms, environment 1ms)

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
00:44:38 [content] Syncing content
00:44:38 [content] Synced content
00:44:38 [types] Generated 452ms
00:44:38 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (119 files): 
- 0 errors
- 0 warnings
- 0 hints

00:44:47 [content] Syncing content
00:44:47 [content] Synced content
00:44:47 [types] Generated 456ms
00:44:47 [build] output: "static"
00:44:47 [build] mode: "static"
00:44:47 [build] directory: S:\Projetos\academic_page\haroldo\dist\
00:44:47 [build] Collecting build info...
00:44:47 [build] ✓ Completed in 491ms.
00:44:47 [build] Building static entrypoints...
00:44:48 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
57 |  }
58 |  
59 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
60 |    opacity: 1;
61 |  }
00:44:48 [vite] ✓ built in 408ms
00:44:48 [vite] ✓ built in 79ms
00:44:48 [build] Rearranging server assets...

 generating static routes 
00:44:48   ├─ /404.html (+12ms) 
00:44:48   ├─ /en/404/index.html (+3ms) 
00:44:48   ├─ /en/about/index.html (+17ms) 
00:44:48   ├─ /en/outreach/ifma-pedreiras/index.html (+4ms) 
00:44:48   ├─ /en/outreach/ufma-bacabal/index.html (+3ms) 
00:44:48   ├─ /en/outreach/index.html (+4ms) 
00:44:48   ├─ /en/publications/index.html (+6ms) 
00:44:48   ├─ /en/research/index.html (+5ms) 
00:44:48   ├─ /en/teaching/fisica-moderna/index.html (+4ms) 
00:44:48   ├─ /en/teaching/mecanica-classica/index.html (+2ms) 
00:44:48   ├─ /en/teaching/index.html (+5ms) 
00:44:48   ├─ /en/index.html (+5ms) 
00:44:48   ├─ /ensino/fisica-moderna/index.html (+2ms) 
00:44:48   ├─ /ensino/mecanica-classica/index.html (+2ms) 
00:44:48   ├─ /ensino/index.html (+3ms) 
00:44:48   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
00:44:48   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
00:44:48   ├─ /extensao/index.html (+3ms) 
00:44:48   ├─ /pesquisa/index.html (+4ms) 
00:44:48   ├─ /publicacoes/index.html (+4ms) 
00:44:48   ├─ /sobre/index.html (+3ms) 
00:44:48   ├─ /index.html (+2ms) 
00:44:48 ✓ Completed in 135ms.

00:44:48 [build] ✓ Completed in 677ms.
00:44:48 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
00:44:48 [build] 22 page(s) built in 1.49s
00:44:48 [build] Complete!
EXIT=0

FullName                                                                     Length LastWriteTime      
--------                                                                     ------ -------------      
S:\Projetos\academic_page\haroldo\dist\extensao\ifma-pedreiras\index.html     12684 03/12/2026 00:44:48
S:\Projetos\academic_page\haroldo\dist\extensao\ufma-bacabal\index.html       12483 03/12/2026 00:44:48
S:\Projetos\academic_page\haroldo\dist\en\outreach\ifma-pedreiras\index.html  12684 03/12/2026 00:44:48
```

### Passo 2 -- trecho do carrossel de `dist/extensao/ifma-pedreiras/index.html` (da abertura do `<div class="carrossel` ao fim do `<ul data-trilho>`)

```
<div class="carrossel lg:order-2" style="--proporcao: 0.75" data-carrossel role="region" aria-roledescription="carrossel" aria-label="Fotos" data-astro-cid-bkddzv6o><ul data-trilho class="trilho flex snap-x snap-mandatory overflow-x-auto" tabindex="0" data-astro-cid-bkddzv6o><li id="foto-1" data-slide class="foto w-full shrink-0 snap-start" data-astro-cid-bkddzv6o><img src="/uploads/WhatsApp-Image-2026-12-01-at-23.23.22.jpeg" width="1200" height="1600" srcset="/uploads/_webp/WhatsApp-Image-2026-12-01-at-23.23.22.jpeg.w480.webp 480w, /uploads/_webp/WhatsApp-Image-2026-12-01-at-23.23.22.jpeg.w960.webp 960w, /uploads/WhatsApp-Image-2026-12-01-at-23.23.22.jpeg 1200w" sizes="(min-width: 64rem) min(58vw, calc(0.75 * 100vh)), min(100vw, calc(0.75 * 70vh))" alt="Foto ao final do evento com todos os participantes." loading="eager" decoding="async" class="h-full w-full object-contain" data-astro-cid-bkddzv6o></li></ul>
```

### Passo 3 -- `npm run test:dist` (inclui o `describe` novo; um teste sai como skipped: não há postagem publicada sem fotos)

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  2 passed (2)
      Tests  83 passed | 1 skipped (84)
   Start at  00:44:50
   Duration  719ms (transform 140ms, setup 0ms, import 343ms, tests 504ms, environment 0ms)

EXIT=0
```

### Passo 4 -- canário A (`frameRatio` sempre devolve o fallback): `npm run test:dist` reprova nomeando `ifma-pedreiras`; desfeito por edição e build refeito (bloco do passo 2/3 acima é do estado desfeito)

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (74 tests | 2 failed | 1 skipped) 331ms
     × o carrossel tem --proporcao igual à da foto mais larga, calculada das dimensões do original 7ms
     × cada <img> da foto grande tem width/height do original, srcset (original > 480 px) e sizes 3ms

 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 81 passed | 1 skipped (84)
   Start at  00:39:32
   Duration  727ms (transform 140ms, setup 0ms, import 340ms, tests 507ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > o carrossel tem --proporcao igual à da foto mais larga, calculada das dimensões do original
AssertionError: pt ifma-pedreiras: expected '--proporcao: 1.5' to be '--proporcao: 0.75' // Object.is equality

Expected: "--proporcao: 0.75"
Received: "--proporcao: 1.5"

 ❯ tests/dist/site-gerado.test.ts:1342:69
    1340|         const tag = /<[^>]*\sdata-carrossel[\s>][^>]*>/.exec(htmlOf(sl…
    1341|         expect(tag, `${locale} ${slug}: [data-carrossel]`).toBeDefined…
    1342|         expect(attrOf(tag as string, 'style'), `${locale} ${slug}`).to…
       |                                                                     ^
    1343|           `--proporcao: ${ratio}`,
    1344|         );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > cada <img> da foto grande tem width/height do original, srcset (original > 480 px) e sizes
AssertionError: pt ifma-pedreiras #1: sizes: expected '(min-width: 64rem) min(58vw, calc(1.5…' to be '(min-width: 64rem) min(58vw, calc(0.7…' // Object.is equality

Expected: "(min-width: 64rem) min(58vw, calc(0.75 * 100vh)), min(100vw, calc(0.75 * 70vh))"
Received: "(min-width: 64rem) min(58vw, calc(1.5 * 100vh)), min(100vw, calc(1.5 * 70vh))"

 ❯ tests/dist/site-gerado.test.ts:1389:69
    1387|             String(autoOrient.height),
    1388|           );
    1389|           expect(attrOf(tag as string, 'sizes'), `${where}: sizes`).to…
       |                                                                     ^
    1390|             `(min-width: 64rem) min(58vw, calc(${ratio} * 100vh)), min…
    1391|           );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯

EXIT=1
```

### Passo 5 -- canário B (`aspect-[3/2]` de volta ao `[data-slide]`): `npm run test:dist`

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (74 tests | 1 failed | 1 skipped) 328ms
     × nenhum slide tem bg-papel nem aspect-[3/2]; todo slide tem a classe foto 6ms

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 82 passed | 1 skipped (84)
   Start at  00:40:13
   Duration  730ms (transform 144ms, setup 0ms, import 350ms, tests 503ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > nenhum slide tem bg-papel nem aspect-[3/2]; todo slide tem a classe foto
AssertionError: pt ifma-pedreiras: aspect: expected [ 'foto', 'aspect-[3/2]', …(3) ] to not include 'aspect-[3/2]'
 ❯ tests/dist/site-gerado.test.ts:1363:60
    1361|           expect(classes, `${locale} ${slug}: foto`).toContain('foto');
    1362|           expect(classes, `${locale} ${slug}: bg-papel`).not.toContain…
    1363|           expect(classes, `${locale} ${slug}: aspect`).not.toContain('…
       |                                                            ^
    1364|           slides += 1;
    1365|         }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

EXIT=1
```

### Canário C (sem `width` no `<img>`; extra, para a asserção 3): `npm run test:dist`

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (74 tests | 1 failed | 1 skipped) 340ms
     × cada <img> da foto grande tem width/height do original, srcset (original > 480 px) e sizes 7ms

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 82 passed | 1 skipped (84)
   Start at  00:40:54
   Duration  742ms (transform 163ms, setup 0ms, import 357ms, tests 517ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > cada <img> da foto grande tem width/height do original, srcset (original > 480 px) e sizes
AssertionError: pt ifma-pedreiras #1: width: expected undefined to be '1200' // Object.is equality

- Expected:
"1200"

+ Received:
undefined

 ❯ tests/dist/site-gerado.test.ts:1385:69
    1383|           ).metadata();
    1384|           const where = `${locale} ${slug} #${index + 1}`;
    1385|           expect(attrOf(tag as string, 'width'), `${where}: width`).to…
       |                                                                     ^
    1386|           expect(attrOf(tag as string, 'height'), `${where}: height`).…
    1387|             String(autoOrient.height),

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

EXIT=1
```

### Canário D (`lg:grid-cols-12` de volta no contêiner; extra, para a asserção 4): `npm run test:dist`

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (74 tests | 1 failed | 1 skipped) 336ms
     × o contêiner da dobra não é a grade de 12 colunas 6ms

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 82 passed | 1 skipped (84)
   Start at  00:41:35
   Duration  736ms (transform 137ms, setup 0ms, import 342ms, tests 512ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > o contêiner da dobra não é a grade de 12 colunas
AssertionError: pt ifma-pedreiras: expected 'dobra px-margem grid gap-x-8 pt-6 pb-…' not to contain 'lg:grid-cols-12'

Expected: "lg:grid-cols-12"
Received: "dobra px-margem grid gap-x-8 pt-6 pb-10 lg:pt-8 lg:flex lg:grid-cols-12"

 ❯ tests/dist/site-gerado.test.ts:1409:73
    1407|         const tag = dobraTag.exec(htmlOf(slug, locale))?.[0];
    1408|         expect(tag, `${locale} ${slug}: contêiner da dobra`).toBeDefin…
    1409|         expect(attrOf(tag as string, 'class'), `${locale} ${slug}`).no…
       |                                                                         ^
    1410|         checked += 1;
    1411|       }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

EXIT=1
```

### Passo 6 -- `npm run lint`

```

> haroldo-page@0.1.0 lint
> eslint .

EXIT=0
```

### Passo 6 -- `npm run format:check`

```

> haroldo-page@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
EXIT=0
```

### Passo 6 -- `npx astro check`

```
00:43:59 [content] Syncing content
00:43:59 [content] Synced content
00:43:59 [types] Generated 448ms
00:43:59 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (119 files): 
- 0 errors
- 0 warnings
- 0 hints

EXIT=0
```

### Passo 6 -- `npm run test:coverage`

```

> haroldo-page@0.1.0 test:coverage
> vitest run --coverage


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo
      Coverage enabled with v8


 Test Files  28 passed (28)
      Tests  560 passed (560)
   Start at  00:44:08
   Duration  1.85s (transform 5.78s, setup 0ms, import 11.22s, tests 901ms, environment 4ms)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |     100 |     98.2 |     100 |     100 |                   
 src/lib           |     100 |    98.07 |     100 |     100 |                   
  images.ts        |     100 |    89.58 |     100 |     100 | 95,117,145-161    
  orcid.ts         |     100 |    98.41 |     100 |     100 | 147               
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 100% ( 530/530 )
Branches     : 98.2% ( 329/335 )
Functions    : 100% ( 147/147 )
Lines        : 100% ( 462/462 )
================================================================================
EXIT=0
```

### Passo 6 -- `wc -l src/views/PostView.astro src/lib/outreach.ts src/scripts/carousel.ts` (PostView acima de 150 linhas: aceito desde a v0.1.71 do PRD)

```
  243 src/views/PostView.astro
   95 src/lib/outreach.ts
   88 src/scripts/carousel.ts
  426 total
```

### Ciclo 2 -- canário E (`FallbackNotice` embrulhado num `<div>`, o `<p>` deixa de ser irmão da dobra): `npm run test:dist`

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (74 tests | 1 failed | 1 skipped) 343ms
     × o aviso de idioma, quando existe, é o <p> irmão imediatamente anterior da dobra (regra de CSS) 7ms

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 82 passed | 1 skipped (84)
   Start at  00:42:15
   Duration  740ms (transform 158ms, setup 0ms, import 349ms, tests 518ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > o aviso de idioma, quando existe, é o <p> irmão imediatamente anterior da dobra (regra de CSS)
AssertionError: en ifma-pedreiras: <p> antes da dobra: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ tests/dist/site-gerado.test.ts:1426:82
    1424|         // O aviso liga quando título ou texto caem no PT na rota EN (…
    1425|         const expectNotice = locale === 'en' && (!enTitle?.trim() || !…
    1426|         expect(before.endsWith('</p>'), `${locale} ${slug}: <p> antes …
       |                                                                                  ^
    1427|         if (expectNotice) withNotice += 1;
    1428|       }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

EXIT=1
```

### Ciclo 2 -- canário F (`sizes` antigo de volta): `npm run test:dist`

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (74 tests | 1 failed | 1 skipped) 345ms
     × cada <img> da foto grande tem width/height do original, srcset (original > 480 px) e sizes 8ms

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 82 passed | 1 skipped (84)
   Start at  00:42:56
   Duration  736ms (transform 154ms, setup 0ms, import 341ms, tests 521ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > cada <img> da foto grande tem width/height do original, srcset (original > 480 px) e sizes
AssertionError: pt ifma-pedreiras #1: sizes: expected '(min-width: 64rem) 58vw, 100vw' to be '(min-width: 64rem) min(58vw, calc(0.7…' // Object.is equality

Expected: "(min-width: 64rem) min(58vw, calc(0.75 * 100vh)), min(100vw, calc(0.75 * 70vh))"
Received: "(min-width: 64rem) 58vw, 100vw"

 ❯ tests/dist/site-gerado.test.ts:1389:69
    1387|             String(autoOrient.height),
    1388|           );
    1389|           expect(attrOf(tag as string, 'sizes'), `${where}: sizes`).to…
       |                                                                     ^
    1390|             `(min-width: 64rem) min(58vw, calc(${ratio} * 100vh)), min…
    1391|           );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

EXIT=1
```

### Ciclo 2 -- trecho de `dist/en/outreach/ifma-pedreiras/index.html`: o aviso `<p>` e a dobra, em sequência

```
<p class="text-pequeno text-secundario mt-2" data-astro-cid-b2i3gsw2>November 12, 2026</p></div></div><div aria-hidden="true" class="regua-entrada bg-tinta h-px" data-astro-cid-b2i3gsw2></div></div><div class="relative flex flex-col lg:min-h-0 lg:flex-1"><div id="conteudo" tabindex="-1" class="relative flex flex-col outline-none lg:min-h-0 lg:flex-1 lg:overflow-y-auto"><p class="text-pequeno text-secundario px-margem pt-4">Some content on this page is only available in Portuguese.</p><div class="dobra px-margem grid gap-x-8 pt-6 pb-10 lg:pt-8 lg:flex" data-astro-cid-bkddzv6o><div class="carrossel
```

### Ciclo 2, 3 e revisão 1 -- regras de CSS compiladas da dobra, do aviso, da faixa e da barra das miniaturas (`grep` no HTML da postagem, onde o Astro embute o estilo)

```
$ grep -o '[^{}]*\(dobra\|com-miniaturas\|--faixa\|miniaturas\)[^}]*}' dist/extensao/ifma-pedreiras/index.html
--aviso:0rem;--faixa:0rem;--altura-max:70svh;width:min(100%, calc(var(--altura-max) * var(--proporcao)))}
p+.dobra[data-astro-cid-bkddzv6o] .carrossel[data-astro-cid-bkddzv6o]{--aviso:2.4rem}
.carrossel[data-astro-cid-bkddzv6o].com-miniaturas{--faixa:4.75rem}
--altura-max:max(16rem, calc(100cqh - 4.5rem - var(--aviso) - var(--faixa)));width:min(calc((100% - 11 * 2rem) * 7 / 12 + 6 * 2rem), calc(var(--altura-max) * var(--proporcao)));flex:none}
.carrossel[data-astro-cid-bkddzv6o].pronto .trilho[data-astro-cid-bkddzv6o],.carrossel[data-astro-cid-bkddzv6o].pronto .miniaturas[data-astro-cid-bkddzv6o]{scrollbar-width:none}
```

### Ciclo 3 -- canário G (`com-miniaturas` também com uma foto): `npm run test:dist`

```

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (74 tests | 1 failed | 1 skipped) 359ms
     × o carrossel tem a classe com-miniaturas só quando há mais de uma foto (plano 088) 7ms

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 82 passed | 1 skipped (84)
   Start at  00:43:37
   Duration  762ms (transform 134ms, setup 0ms, import 342ms, tests 535ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > o carrossel tem a classe com-miniaturas só quando há mais de uma foto (plano 088)
AssertionError: pt ifma-pedreiras: com-miniaturas: expected true to be false // Object.is equality

- Expected
+ Received

- false
+ true

 ❯ tests/dist/site-gerado.test.ts:1442:89
    1440|         const classes = (attrOf(tag as string, 'class') ?? '').split(/…
    1441|         // Hoje só há postagens de uma foto; o ramo de várias vale qua…
    1442|         expect(classes.includes('com-miniaturas'), `${locale} ${slug}:…
       |                                                                                         ^
    1443|           photos.length > 1,
    1444|         );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯

EXIT=1
```

### Ciclo de revisão 1 -- miniaturas do carrossel: linhas do `git diff` de `PostView.astro` e `carousel.ts` com os termos da faixa e da rolagem; `OutreachView.astro` (miniatura da lista) e `images.ts` sem alteração

```
$ git diff -U0 -- src/views/PostView.astro src/scripts/carousel.ts | grep -n 'lg:h-16\|com-miniaturas\|--faixa\|--aviso\|lg:flex lg:overflow\|scrollTo\|scrollIntoView'
17:+ *                 miniaturas rola só ela mesma até a ativa (`scrollTo` na fileira,
18:+ *                 nunca `scrollIntoView`, que rolaria também o `#conteudo`).
37:+      row.scrollTo({ left, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
93:+          class:list={['carrossel lg:order-2', photos.length > 1 && 'com-miniaturas']}
109:+            <ul class="miniaturas mt-3 grid grid-cols-5 gap-2 lg:-mb-2 lg:flex lg:overflow-x-auto lg:pb-2">
115:+                    class="miniatura block aspect-[3/2] lg:h-16"
123:+    --aviso: 0rem;
124:+    --faixa: 0rem;
134:+    --aviso: 2.4rem;
138:+  .carrossel.com-miniaturas {
139:+    --faixa: 4.75rem;
148:+      --altura-max: max(16rem, calc(100cqh - 4.5rem - var(--aviso) - var(--faixa)));
$ git status --short src/views/OutreachView.astro src/lib/images.ts
(fim)
```

### Verificação no navegador (orquestrador), 2026-12-02

Edge com a extensão, janela de topo 1528×698 (`devicePixelRatio = 1.25`), `npx astro preview` sobre
o `dist/` de builds do próprio orquestrador. Medidas pelo DOM (`getBoundingClientRect`, layout), porque a
janela não estava pintando (rAF de 1–2 quadros em 500 ms, captura com timeout de CDP: tela do PC
bloqueada), o que não afeta layout. Iframes com `box-sizing: content-box`, `innerWidth` conferido.
`gap` = fundo visível do `#conteudo` menos fundo do carrossel; `scroll` = `scrollHeight/clientHeight`
do `#conteudo`.

**Antes das correções do orquestrador (código da 1ª entrega do executor), o que mudou o código:**
- Rotas EN com o aviso de idioma acima da dobra: `/en/outreach/ifma-pedreiras/` a 1528×698, fundo da
  foto 673 contra 674 do `#conteudo`, `scroll` 469/430 (PT: 634/674, 430/430); a 1024×700, 674/676 e
  437/398. Causa: o aviso (38 px = `pt-4` + uma linha de `text-pequeno`) não entrava na conta de
  `100cqh`. → `--aviso: 2.4rem`.
- `sizes` `(min-width: 64rem) 58vw` fazia a janela de topo baixar o original de 1200 px para uma foto
  de 269 px de largura. → `sizes` por postagem com a proporção.
- Postagem temporária com três fotos (3:4, 3:2, 16:9): moldura 614×346, miniaturas abaixo passando
  50 px da área visível (`scroll` 507/418). → decisão do dono do produto: miniaturas com 4rem de altura a
  partir de `lg` e `--faixa: 4.75rem` descontada.
- Postagem temporária publicada sem fotos: o teste "sem fotos" reprovou numa página correta (o texto
  `data-carrossel` está no script embutido). → teste procura o elemento.

**Depois das correções, postagens publicadas** (código final, `dist/` do executor e do orquestrador):

| Postagem | Janela | Carrossel `[l, t, w, h]` | `gap` | `scroll` |
|---|---|---|---|---|
| `ifma-pedreiras` PT | 1528×698 (topo) | 1103, 276, 269, 358 | 40 | 430/430 |
| `ifma-pedreiras` PT | 1024×700 | 697, 310, 245, 326 | 40 | 398/398 |
| `ifma-pedreiras` PT | 768×1000 | 61, 269, 525, 700 | — (abaixo de `lg`) | 878/878 |
| `ifma-pedreiras` PT | 360×740 | 40, 318, 270, 359 | — | 619/619 |
| `ifma-pedreiras` EN | 1528×698 | 1132, 314, 240, 320 | 40 | 430/430 |
| `ifma-pedreiras` EN | 1024×700 | 726, 348, 216, 288 | 40 | 398/398 |
| `ufma-bacabal` PT | 1528×698 | 1170, 276, 202, 358 | 40 | 430/430 |
| `ufma-bacabal` PT | 1024×700 | 759, 310, 183, 326 | 40 | 398/398 |
| `ufma-bacabal` PT | 360×740 | 40, 318, 270, 479 | — | 711/711 |
| `ufma-bacabal` EN | 1528×698 | 1192, 314, 180, 320 | 40 | 430/430 |
| `ufma-bacabal` EN | 1024×700 | 780, 348, 162, 288 | 40 | 398/398 |

As linhas de 768 e 360 px e a de "sem JS" foram medidas sobre a 1ª entrega; as correções só mudam regras a
partir de `lg` (`--aviso`, `--faixa`, que valem 0 em postagem de uma foto na rota PT) e o `sizes`, que não
mexe em layout. As linhas de 1528 e 1024 foram medidas de novo depois das correções, com os mesmos números
para PT. Em todas: retângulo do `<img>` igual ao do `[data-slide]` (sem faixa), fundo do slide
`rgba(0, 0, 0, 0)`, carrossel encostado na régua direita (1372 a 1528 de largura), `--proporcao: 0.75`
(Pedreiras) e `0.5625` (Bacabal). A 1024×700 o título ocupa duas linhas e a foto continua dentro da área
visível (`100cqh` acompanha). Sem JS (iframe `sandbox="allow-same-origin"`, `.pronto` ausente):
Pedreiras a 1024×700 com o mesmo carrossel (697, 310, 245, 326) e `gap` 40. A 360 px, Pedreiras passa
de 270×180 (produção) para 270×359. `sizes` servido em Pedreiras:
`(min-width: 64rem) min(58vw, calc(0.75 * 100vh)), min(100vw, calc(0.75 * 70vh))`, e o `currentSrc` na
janela de topo passou do original de 1200 px para a variante `w960`. Nos iframes o `currentSrc` não serve
de prova: o Chromium reaproveita a imagem maior já em cache.

**Postagens temporárias, não commitadas** (`content/extensao/2026-12-02-temporario-varias-fotos.md` com
Pedreiras 1200×1600, `extensao-exemplo-1.jpg` 1600×1067 e `extensao-exemplo-4.jpg` 1600×900;
`2026-12-01-temporario-sem-fotos.md` sem `fotos`; as duas `publicado: true`), build do orquestrador:
`npm run test:dist` (às 23:42 de 2026-12-02, com as descrições das fotos trocadas por textos sem palavra do dicionário PT: "Grupo de estudantes no auditório", "Oficina de óptica com lentes", "Palestra no laboratório"; a cópia arquivada em `orq/` guarda a versão anterior, com "Foto…", que fez o M-07 reprovar às 23:27) com **84 passed** (as asserções "sem fotos" e `com-miniaturas` conferindo itens de
verdade). Carrossel de três fotos, `--proporcao: 1.7778`:

| Janela | Carrossel | Slide (w×h) | Miniaturas | `gap` | `scroll` |
|---|---|---|---|---|---|
| 1528×698 PT | 870, 276, 502, 358 | 502×282 | 96×64 ×3 | 40 | 430/430 |
| 1528×698 EN (com aviso) | 917, 314, 455, 332 | 455×256 | 96×64 ×3 | 28 | 442/430 |
| 1024×700 PT | 454, 266, 488, 351 | 488×275 | 96×64 ×3 | 59 | 442/442 |
| 1024×700 EN | 477, 305, 455, 332 | 455×256 | 96×64 ×3 | 39 | 442/442 |
| 1528×1000 PT | 676, 276, 696, 467 | 696×391 (7 colunas) | 96×64 ×3 | 233 | 732/732 |
| 360×740 PT | 40, 255, 280, 203 | 280×157 | 50×33 ×3 (5 colunas, abaixo de `lg`) | — | 353/353 |
| 1528×698 PT sem JS | 860, 276, 502, 374 | 502×282 | 96×64 ×3 | 25 | 446/430 |

Na mesma medição, a foto vertical aparece com a altura toda do slide e as horizontais com a largura toda,
sem fundo (1ª entrega: 259×346, 518×346 e 614×345 numa moldura de 614×346). Os dois casos que passam da área
visível são do próprio desenho: **EN a 1528×698** passa 12 px porque o piso de 16rem venceu (aviso +
faixa numa janela baixa dariam 244 px de foto); **sem JS** passa 16 px pela barra de rolagem nativa da faixa,
que só some com o script (`.pronto`, comportamento anterior ao 088).

Clique nas miniaturas, 1ª medição (janela sem pintar; janela de topo, `element.click()` com
`Element.prototype.scrollTo` envolvido): miniaturas 3, 2 e 1 mandam a faixa para `left` 958, 479 e 0, iguais
aos `offsetLeft` dos slides da janela de topo daquele momento (os três com 479 de largura; a altura útil da
janela de topo é menor que a dos iframes de 698, por isso não é a linha de 502 da tabela). Substituído pela
verificação interativa abaixo.

**Fotos verticais (achado da revisão, medido em 2026-12-03).** Postagens temporárias com 2, 3, 4 e 5 fotos
verticais (Pedreiras 3:4, `extensao-exemplo-3.jpg` 3:4, `profile.jpg` 3:4; e três vezes a de Bacabal 9:16).
**Antes da correção do ciclo de revisão 1:** moldura de 144 a 220 px de largura, fileira com `scrollWidth`
304 a 512, barra horizontal de 15 px, 1 ou 2 miniaturas visíveis de 3 a 5, `#conteudo` rolando 15 a 28 px
(ex.: 3 fotos a 1528×698, `scroll` 446/430). **Depois** (fileira rola com a barra escondida sob `.pronto`,
decisão do dono do produto), com as mesmas postagens, a 1528×698 e a 1024×700: barra da fileira 0 px em
todos os casos; PT com `gap` 40 e `#conteudo` sem rolagem (430/430 e 442/442) para 2, 3, 4 e 5 fotos e para
a de proporções mistas; EN a 1528×698 com `gap` 28 e 442/430 (o piso de 16rem, já descrito acima).

**Verificação interativa (tela desbloqueada, rAF 61 quadros em 500 ms), 2026-12-03, janela de topo
1528×684**, postagem temporária de 5 fotos verticais, com capturas de tela:
- carga: miniatura 1 com `aria-current` e o traço; fileira mostra as miniaturas 1 e 2 (`scrollLeft` 0,
  `scrollWidth` 512, largura 201);
- roda horizontal sobre a foto (6 passos): faixa em 603 (= 3 × 201, foto 4), `aria-current` na miniatura 4,
  **fileira rolada para 207 com a miniatura 4 inteira à vista**, `#conteudo` `scrollTop` 0 (a página não rola);
- clique real na miniatura 3: faixa em 402 (foto 3), `aria-current` na 3, endereço sem `#`, `#conteudo` 0;
- roda de volta (10 passos para a esquerda): faixa em 0, `aria-current` na 1, fileira de volta a 0.

**Não medido:** sem JS com fotos verticais. A barra da fileira de miniaturas volta a aparecer, como a da faixa, e é ela que deixa alcançar as miniaturas sem script (RNF-02); o `#conteudo` deve rolar a altura da barra, como no caso sem JS de proporções mistas acima.

`test:dist` com as seis postagens temporárias (4 verticais, a de proporções mistas e a sem fotos) e o código
final: **84 passed, nenhum skipped** (o F-08, que fica "skipped" sem conteúdo, conferiu a postagem sem fotos).

Postagens temporárias apagadas depois; `git status --short content/` vazio.

**Achado fora do plano (anterior ao 088):** na rota EN de postagem com várias fotos, o `aria-label` das
miniaturas sai "Photo N: <alt em PT>" sem `lang`, e o M-07 (`tests/dist/i18n.test.ts`) reprova quando a
descrição contém uma palavra do dicionário PT (reproduzido com descrições começando por "Foto").

### Ciclo 4 -- ajustes do dono do produto ao ver a página (orquestrador, 2026-12-03)

Commit de trabalho: `f41108b` (o primeiro, `7303a76`, é o dos ciclos 1 a 3). O dono do produto viu a
página localmente com postagens temporárias (fotos verticais, mistas e um texto longo de lorem ipsum) e
decidiu, uma rodada de cada vez, com medição no Edge entre elas:

1. **Texto e foto, a partir de `lg`:** a foto vinha encostada à direita, com um vão de ~400 px até o
   texto. Agora o texto tem a largura de leitura (`clamp(22rem, 40vw, 38rem)`) e o carrossel ocupa o
   resto da linha. A foto tem no máximo a altura visível do `#conteudo` menos 3,5rem (piso de 16rem).
   Recusado no caminho: foto na largura toda da coluna, mais alta que a tela ("ficou muito grande").
2. **Modal da foto ampliada:** clicar na foto abre um `<dialog>` com fundo `--tinta` a 95%, "Fechar"/
   "Close", setas e ← → (com volta), contagem "N de M"/"N of M". Esc, o botão ou clique fora fecham, e
   a faixa fica na foto em que o modal parou, com o foco nela. Sem JS o link abre o arquivo (RNF-02).
   Strings novas `outreach.closePhoto` e `outreach.photoCount`; `previousPhoto`/`nextPhoto` já existiam
   sem uso.
3. **Miniaturas numa coluna à direita da foto** (3:2; abaixo de `lg`, a fileira de 5 de antes), à
   vista sem rolar a página. Recusado: miniaturas na proporção de cada foto (não era o pedido).
4. **Moldura para fotos mistas:** `frameRatio` virou `frameRatios` (`widest` dá a largura, `tallest`
   a altura) e `photoRatio` (uma foto). A vertical de uma postagem mista não encolhe mais até a altura
   das horizontais (306×408 em vez de ~243×324 a 1528×732).
5. **Miniaturas encostadas na borda da foto à vista,** também durante a rolagem; abaixo de `lg`, a
   fileira sobe até a borda de baixo. Cada foto ocupa na faixa só a própria largura (`--proporcao-foto`),
   emendada na seguinte; um `::after` (`--proporcao-final`) deixa a última encaixar. A faixa é recortada
   (`clip-path`) exatamente na borda da foto à vista: na troca, a foto que entra não passa por baixo das
   miniaturas, e a vizinha não aparece nem recebe clique. Com zoom de 125% a rolagem anda em passos de
   0,8 px; parada a menos de 1 px de uma foto, o recorte segue a posição exata dela (`--recuo-esquerda`),
   sem a linha fina da vizinha.
6. **Par centrado:** foto e miniaturas ficam centradas no espaço à direita do texto, contando metade
   do espaçamento de 32 px da dobra (`--centro`).

A faixa saiu da ordem de Tab (o contorno dela seria cortado pelo recorte); o Tab passa pelo link de
cada foto, com o contorno por dentro (`outline-offset: -2px`), e a faixa vai até a foto focada.

**Arquivos deste ciclo** (além dos da lista acima): `src/i18n/pt.ts`, `src/i18n/en.ts`,
`tests/i18n/en.test.ts` (amostra de `outreach.photoCount`). `src/lib/images.ts`, `OutreachView.astro`,
`content.config.ts` e `tina/config.ts` continuam sem mudança.

**Revisão (`code-reviewer`):** ciclo 1 REPROVADO com 10 achados, todos procedentes e corrigidos:
(1) Tab numa foto dentro do scrollport mas na parte recortada não rolava a faixa → `focusin` leva a
faixa até ela, no quadro seguinte (a rolagem do próprio foco cancelava a animação); (2) a faixa
transformada passava até 52 px da borda do carrossel com fotos 9:16 e 16:9 (medido; cabia no
`px-margem`, sem rolagem) → `overflow-x: clip` no carrossel; (3) as asserções novas de `dist` não viam
defeito de várias fotos (as postagens publicadas têm uma foto) → `photoRatio` com teste de lista mista,
`test:dist` com postagens temporárias e canários N, O e P; (4) `ResizeObserver` também no carrossel;
(5) larguras fracionárias em `emptySpace`; (6) `<img>` do modal com `src` e `loading="lazy"`; (7)
comentário do modal corrigido; (8) uma só conta de proporção; (9) cabeçalhos §10.1; (10) este registro.
Ciclo 2 REPROVADO com 2 achados novos, corrigidos: ao fechar o modal depois de navegar, o `focusin`
levava a faixa de volta à foto do clique (agora segue o foco do quadro; medido com Esc real, clique real
em "Fechar" e clique real fora: faixa, `aria-current` e foco na foto 3); `lang=""` na foto ampliada da
rota PT (agora o atributo só é copiado quando existe; PT sem `lang`, EN com `pt-BR`). **Ciclo 3
APROVADO**, com o portão posterior à última edição.

**Navegador (Edge, `astro dev`, janela de topo 1528×684 com `devicePixelRatio` 1.25, e iframes):**

| Postagem | Janela | Medida |
|---|---|---|
| mista (3:4, 3:2, 16:9) | 1528×684 | foto 1: 270×360, texto→foto 125, miniaturas→margem 125; fotos 2 e 3: 488 de largura, a 32 do texto |
| mista | 1528, 1100, 800, 375 | vão foto–miniaturas 11,6 a 12,0 em todas as fotos (à direita a partir de `lg`, embaixo abaixo) |
| mista | 1528×684 | janela recortada dentro da foto à vista nas paradas 1→2→3→2→1 (até 0,4 px por dentro); clique 1 e 6 px depois da borda da vertical cai no carrossel, não na foto 2 |
| 3 verticais | 1528 / 1024 | par centrado: 125/125 e 65/65 |
| uma foto (`ifma-pedreiras`) | 1528 | 169/169, sem miniaturas |
| revisor (9:16, 3:4, 3:2) | 1528×684 | `.focus()` na foto 2: faixa 229,6 (alvo 229,5), `aria-current` 2, link = janela; foto 3: 535,2; foto 1: 0 |
| 9:16 + 16:9 | 1280, 1400, 1528×560 | foto e miniaturas dentro do carrossel; `#conteudo` `scrollWidth = clientWidth` |
| mista e revisor | 1024×700 a 1528×684, 1024×1100 a 1280×1200 | `#conteudo` `scrollWidth = clientWidth` |
| modal | 1528×684 | antes de abrir `complete: false`; 456×608 (3:4), 912×608 (3:2), 342×608 (9:16); ao fechar, faixa e foco na foto final |
| sem JS (`sandbox="allow-same-origin"`) | 1528 / 375 | `ifma-pedreiras` 270×360 / 285×380, link para o arquivo, modal fechado, sem rolagem lateral |

Capturas de tela confirmaram: a sobreposição das miniaturas na troca (antes) e a troca com as fotos
emendadas (depois); a borda limpa da vertical e da última foto; o par centrado. Cliques reais nas
miniaturas 2 e 1. **Não exercitado:** a tecla Tab de verdade (a automação não move o foco) e a animação
com arrasto (só posições congeladas da faixa).

**Canários deste ciclo** (`build:pipeline` + `test:dist`; cada um desfeito e conferido byte a byte):

```
### Canário H -- tallest errado (frameRatios devolve a mais larga nas duas pontas) (src/lib/outreach.ts)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > o carrossel tem --proporcao e --proporcao-alta iguais às da foto mais larga e da mais alta
AssertionError: pt ifma-pedreiras: expected '--proporcao: 0.75; --proporcao-alta: …' to be '--proporcao: 0.75; --proporcao-alta: …' // Object.is equality
### Canário I -- proporção de cada foto fixa em 1.5 (src/views/PostView.astro)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > cada slide tem --proporcao-foto da sua foto, e a faixa, --proporcao-final da última (2026-12-03)
AssertionError: pt ifma-pedreiras: faixa: expected '--proporcao-final: 1.5' to be '--proporcao-final: 0.75' // Object.is equality
### Canário J -- contagem PT com outro formato (src/i18n/pt.ts)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > cada foto grande é um link para o próprio arquivo, com a contagem "N de M" do modal (2026-12-03)
AssertionError: pt ifma-pedreiras #1: contagem: expected '1/1' to be '1 de 1' // Object.is equality
### Canário K -- botão do modal com outro texto (src/i18n/en.ts)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > o modal da foto ampliada tem "Fechar"/"Close" e as setas só com mais de uma foto (2026-12-03)
AssertionError: en ifma-pedreiras: Fechar: expected 'Close photo' to be 'Close' // Object.is equality
### Canário L -- sizes antigo de volta (src/views/PostView.astro)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > cada <img> da foto grande tem width/height do original, srcset (original > 480 px) e sizes
AssertionError: pt ifma-pedreiras #1: sizes: expected '(min-width: 64rem) min(58vw, calc(0.7…' to be '(min-width: 64rem) min(calc(100vw - 2…' // Object.is equality
### Canário M -- link da foto sem href (src/views/PostView.astro)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > cada foto grande é um link para o próprio arquivo, com a contagem "N de M" do modal (2026-12-03)
AssertionError: pt ifma-pedreiras #1: href: expected undefined to be '/uploads/WhatsApp-Image-2026-12-01-at…' // Object.is equality
### Canário N -- proporção de cada foto = a da mais larga (com postagens temporárias de várias fotos) (src/views/PostView.astro)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > cada slide tem --proporcao-foto da sua foto, e a faixa, --proporcao-final da última (2026-12-03)
AssertionError: pt 2026-12-02-temporario-varias-fotos #1: expected '--proporcao-foto: 1.7778' to be '--proporcao-foto: 0.75' // Object.is equality
### Canário O -- widest e tallest trocados no style do carrossel (idem) (src/views/PostView.astro)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > o carrossel tem --proporcao e --proporcao-alta iguais às da foto mais larga e da mais alta
AssertionError: pt 2026-12-02-temporario-varias-fotos: expected '--proporcao: 0.75; --proporcao-alta: …' to be '--proporcao: 1.7778; --proporcao-alta…' // Object.is equality
### Canário P -- modal sem setas: o botão de voltar perde o data-anterior (idem) (src/views/PostView.astro)
build exit 0; test:dist exit 1
      Tests  1 failed | 85 passed | 1 skipped (87)
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  tests/dist/site-gerado.test.ts > foto da postagem na proporção dela (plano 088, RF-15) > o modal da foto ampliada tem "Fechar"/"Close" e as setas só com mais de uma foto (2026-12-03)
AssertionError: pt 2026-12-02-temporario-varias-fotos: setas: expected false to be true // Object.is equality
```

**Portão final** (código final, `content/` limpo, build depois dos canários):

```
$ npm run build:pipeline
      Tests  166 passed (166)
14:14:03 [build] 22 page(s) built in 1.74s
14:14:03 [build] Complete!
$ npm run test:dist
 Test Files  2 passed (2)
      Tests  86 passed | 1 skipped (87)
$ npm run test:coverage
 Test Files  28 passed (28)
      Tests  562 passed (562)
Statements   : 100% ( 535/535 )
Branches     : 98.21% ( 331/337 )
Functions    : 100% ( 150/150 )
Lines        : 100% ( 465/465 )
$ npm run lint
> eslint .
$ npm run format:check
Checking formatting...
All matched files use Prettier code style!
$ npx astro check
Result (119 files):
- 0 errors
- 0 warnings
- 0 hints
$ wc -l src/views/PostView.astro src/lib/outreach.ts src/scripts/carousel.ts (acima de 150: aceito desde a v0.1.71)
  433 src/views/PostView.astro
  117 src/lib/outreach.ts
  276 src/scripts/carousel.ts
  826 total
```

`test:dist` com as três postagens temporárias de várias fotos (mista, revisor, 9:16 + 16:9):
`Tests  86 passed | 1 skipped (87)`. Postagens apagadas depois; `git status --short content/` vazio.
