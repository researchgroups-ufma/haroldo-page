# Plano 088 — Foto da postagem de Extensão na proporção dela, sem moldura 3:2 nem fundo (RF-15)

**Status:** TODO
**RFs cobertos:** RF-15 (página da postagem); RNF-02 (melhoria progressiva: só CSS); F-08 sem mudança. Não fecha item do §12: plano transversal, na pasta da fase em curso (`plans/README.md`, "Terceira exceção registrada")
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

- `src/lib/outreach.ts` — função pura nova `frameRatio` e a constante `FALLBACK_FRAME_RATIO`
- `tests/lib/outreach.test.ts` — `describe('frameRatio')` novo
- `src/views/PostView.astro` — frontmatter, marcação do carrossel e `<style>`
- `tests/dist/site-gerado.test.ts` — `describe` novo

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. **`src/lib/images.ts`, `src/scripts/carousel.ts`, `src/views/OutreachView.astro`,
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

- [ ] `frameRatio` com TSDoc e os testes da lista verdes
- [ ] Slides sem `bg-papel`/`aspect-[3/2]`, carrossel com `--proporcao` igual à `frameRatio` das dimensões reais; asserções de `dist` verdes
- [ ] `<img>` da foto grande com `width`, `height`, `srcset` e `sizes`
- [ ] Miniaturas do carrossel e miniatura da lista sem mudança
- [ ] Canários A e B vermelhos
- [ ] Verificação no navegador, incluindo várias fotos e sem JS (orquestrador)
- [ ] `lint`, `format:check`, `astro check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada

## Evidência

<Preenchida pelo executor, com saída literal capturada em arquivo (ver `plans/DESPACHO.md`). Plano
sem esta seção preenchida não é DONE.>
