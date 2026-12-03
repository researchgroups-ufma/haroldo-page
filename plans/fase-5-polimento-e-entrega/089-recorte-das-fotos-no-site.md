# Plano 089 — Recorte das fotos de Extensão no site: campo `recorte`, variantes recortadas pelo `sharp` e as três `<img>` (RF-15)

**Status:** TODO
**RFs cobertos:** RF-15 (enquadramento escolhido pelo professor); D-06 (Zod é o portão; paridade com o Tina); RN-07 (dado factual, fora do grupo `en`). Não fecha item do §12: plano transversal, na pasta da fase em curso
**Depende de:** planos 088 e 081 (e, por eles, o 080)
**Modelo recomendado:** sonnet
**Agente recomendado:** implementer
**Executável por:** agente; a verificação no navegador, o §7.3 e o RF-15 do PRD são do orquestrador
**PRD:** `S:\Projetos\academic_page\haroldo\PRD.md`
**Projeto:** `S:\Projetos\academic_page\haroldo`

## Objetivo

Cada foto de Extensão ganha um campo opcional `recorte` (`{ x, y, largura, altura }`, frações de 0 a 1
da foto orientada). Quando ele existe, o build gera variantes WebP **do recorte** e as três `<img>` da
foto (foto grande e miniatura do carrossel, no `PostView`; miniatura da lista, no `OutreachView`)
mostram só a área recortada, com `width`/`height` do recorte. Sem `recorte`, nada muda. No painel, o
campo entra **escondido** (`ui.component: 'hidden'`): o componente visível é o plano 090. Por isso este
plano pode ir para produção sozinho, sem o professor ver nada novo.

## Arquivos afetados

- `src/lib/crop.ts` — arquivo novo
- `tests/lib/crop.test.ts` — arquivo novo
- `src/content.config.ts` — `recorteSchema` e o campo `recorte` em `fotoExtensaoSchema`
- `tests/content/schemas.test.ts` — casos de `recorte`
- `tina/config.ts` — subcampo `recorte` (escondido) em `fotos`
- `src/lib/images.ts` — `responsiveCrop`, nome de variante com recorte, geração com `extract`
- `tests/lib/images.test.ts` — casos de recorte
- `src/views/PostView.astro` — mapa `images` por foto + recorte
- `src/views/OutreachView.astro` — capa com o recorte da primeira foto
- `tests/dist/site-gerado.test.ts` — asserções de recorte e ajuste da asserção geral do 080/081

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. **`content/` não muda** (o conteúdo é do professor); a prova com recorte de verdade é do
> orquestrador, com uma postagem temporária. `public/uploads/` não muda. O §7.3 e o RF-15 do `PRD.md`
> são do orquestrador, na promoção.

## Contexto necessário

**Design aprovado:** `docs/superpowers/specs/2026-12-02-enquadramento-fotos-extensao-design.md`,
parte C (leia inteira; as "chamadas minhas" valem como especificação). Decisões do dono do produto em
2026-12-02: retângulo livre; vale nos três lugares; a miniatura da lista continua 3:2 com corte central,
agora sobre a área recortada.

**Antes de começar:** confira `Status: DONE` nos planos 080, 081 e 088 e leia o `src/lib/images.ts`,
o `PostView.astro` e o `OutreachView.astro` **como estão**, não como os planos anteriores os
descreveram. Os nomes abaixo (`responsiveImage`, `variantPath`, `originalFromVariant`,
`generateUploadVariants`, `VARIANT_WIDTHS`, o mapa `images`, `frameRatios`) vêm desses planos (o 088
entregou `frameRatios`, com `widest` e `tallest`, no lugar da `frameRatio` do planejamento). Se algum
não existir com esse nome ou contrato, pare e reporte.

### `src/lib/crop.ts` (cabeçalho §10.1; TSDoc em tudo que exportar; sem `import`)

```ts
/** Área da foto, em frações (0–1) da foto já orientada pelo EXIF. */
export interface Recorte { x: number; y: number; largura: number; altura: number }
/** Retângulo do recorte em pixels inteiros da foto orientada. */
export interface CropPixels { left: number; top: number; width: number; height: number }

export const MIN_CROP_SIDE = 0.05;      // lado mínimo, em fração
export const WHOLE_PHOTO_COVERAGE = 0.995; // acima disso, o recorte vale como "foto inteira"

export function emptyCropToUndefined(value: unknown): unknown
export function normalizeCrop(raw: Partial<Recorte> | null | undefined): Recorte | undefined
export function cropToPixels(recorte: Recorte, width: number, height: number): CropPixels
export function cropKey(px: CropPixels): string
```

- `emptyCropToUndefined`: `null`, `undefined`, `{}` e objeto com os quatro campos `null`/`undefined`
  → `undefined`; qualquer outro valor passa intacto (o Zod reprova o que estiver pela metade). Usado
  como `z.preprocess` no Zod.
- `normalizeCrop`: para o painel (plano 090) e para os testes. Sem os quatro números finitos →
  `undefined`. Senão, recorta para [0, 1], limita `largura ≤ 1 − x` e `altura ≤ 1 − y`, arredonda a
  4 casas. Lado menor que `MIN_CROP_SIDE` → `undefined`. `largura × altura ≥ WHOLE_PHOTO_COVERAGE` →
  `undefined` (foto inteira não grava recorte).
- `cropToPixels`: `left = round(x·W)`, `top = round(y·H)`, `width = round(largura·W)`,
  `height = round(altura·H)`, depois `width = min(width, W − left)`, `height = min(height, H − top)`,
  e `width`/`height` no mínimo 1.
- `cropKey`: `c<left>-<top>-<width>-<height>` (ex.: `c0-400-1200-800`).

**Testes** (`tests/lib/crop.test.ts`): os quatro casos vazios de `emptyCropToUndefined` e um objeto
pela metade passando intacto; `normalizeCrop` arredonda (`0.123456` → `0.1235`), limita
(`x: 0.9, largura: 0.5` → `largura: 0.1`), devolve `undefined` para lado de 0,04, para cobertura de
99,6% e para campo `NaN`; `cropToPixels` em 1200×1600 com `{0, 0.25, 1, 0.5}` → `{0, 400, 1200, 800}`;
borda (`x: 0.9999, largura: 0.0001` em 1200 px) com `width ≥ 1` e `left + width ≤ 1200`; `cropKey`.

### Zod (`src/content.config.ts`)

```ts
const recorteSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    largura: z.number().min(MIN_CROP_SIDE).max(1),
    altura: z.number().min(MIN_CROP_SIDE).max(1),
  })
  .refine((r) => r.x + r.largura <= 1 + 1e-6 && r.y + r.altura <= 1 + 1e-6, {
    message: 'recorte passa da borda da foto',
  });
```

Em `fotoExtensaoSchema`: `recorte: z.preprocess(emptyCropToUndefined, recorteSchema.optional())`.
Atualize o TSDoc de `fotoExtensaoSchema`/`extensaoSchema` e o cabeçalho §10.1 (`Atualizado em`,
`Versão`). **Não** acrescente `recorte` ao grupo `en` (RN-07).

**Testes** (`tests/content/schemas.test.ts`, onde ficam os casos de `extensaoSchema`): foto sem
`recorte` passa; `recorte: null` e `recorte: {}` passam e saem `undefined`; recorte válido passa
intacto; reprovam: `largura: 0.04`, `x: -0.1`, `x: 0.6` com `largura: 0.5`, recorte com só `x` e `y`.

### Tina (`tina/config.ts`)

No `fields` de `fotos`, depois de `alt`:

```ts
{
  type: 'object',
  name: 'recorte',
  label: 'Enquadramento',
  // Plano 089: escondido até o componente do plano 090 existir.
  ui: { component: 'hidden' },
  fields: [
    { type: 'number', name: 'x', label: 'x' },
    { type: 'number', name: 'y', label: 'y' },
    { type: 'number', name: 'largura', label: 'Largura' },
    { type: 'number', name: 'altura', label: 'Altura' },
  ],
},
```

O plugin `hidden` existe no `tinacms` 3.15.2 (`name: "hidden"` em `node_modules/tinacms/dist/index.js`).
O teste de paridade (`tests/content/paridade-schema.test.ts`) **não muda** e tem de passar: ele já
desembrulha `pipe` (linhas 153 e 173) e compara objetos aninhados. Se reprovar por `refine` ou por
`preprocess`, pare e reporte; não ajuste o teste.

### `src/lib/images.ts`

Acréscimos, sem mudar o contrato de `responsiveImage`:

- **Nome da variante com recorte:** `/uploads/_webp/<relativo>.<cropKey>.w<largura>.webp` (ex.:
  `/uploads/_webp/foto.jpeg.c0-400-1200-800.w960.webp`). Estenda `variantPath(src, width, crop?)` e
  crie `parseVariant(path)` → `{ original: string; width: number; crop?: CropPixels } | undefined`.
  `originalFromVariant` continua existindo e devolvendo o original, para quem já o usa.
- **`responsiveCrop(src, recorte, publicDir = <o mesmo padrão de responsiveImage>)`**:
  - sem `recorte` → devolve `responsiveImage(src, publicDir)`;
  - com `recorte` e sem variante possível (formato fora da lista, animada, ausente: os mesmos casos
    em que `responsiveImage` devolve só `{ src }`) → devolve `responsiveImage(src, publicDir)` (o recorte
    é ignorado; a foto aparece inteira, como decidido para GIF);
  - senão: `px = cropToPixels(recorte, W, H)` sobre as dimensões `autoOrient`; larguras =
    `VARIANT_WIDTHS` ≤ `px.width` (nenhuma → `[px.width]`); devolve `{ src: <maior variante>, width:
    px.width, height: px.height, srcset }`. O `src` é a **maior variante recortada**, para o recorte
    valer mesmo onde o `srcset` não for usado.
  - Cache pelo par `src` + `cropKey`.
- **`generateUploadVariants`** reconhece as variantes com recorte (use `parseVariant`) e as gera com
  `sharp(original).autoOrient().extract(px).resize({ width }).webp({ quality: 80 })`. Variante citada
  com recorte fora da foto lança erro nomeando o caminho.

**Testes** (`tests/lib/images.test.ts`, imagens criadas pelo `sharp` em `os.tmpdir()`, como no 080):
`variantPath`/`parseVariant` inversas com e sem recorte; `responsiveCrop` sem recorte igual a
`responsiveImage`; com recorte em 1200×1600 `{0, 0.25, 1, 0.5}` → `width 1200`, `height 800`, `src`
terminando em `.c0-400-1200-800.w960.webp` ou na maior largura gerada, `srcset` só com variantes
recortadas; EXIF orientação 6 com recorte usa as dimensões já orientadas; GIF e WebP animado com
recorte → mesmo resultado de `responsiveImage`; `generateUploadVariants` gera a variante recortada
com as dimensões certas (`sharp(...).metadata()` do arquivo gerado: largura = a do nome, altura =
`round(largura × px.height / px.width)`, ±1) e lança com recorte fora da foto.

### As páginas

- **`PostView.astro`:** o mapa `images` (do 088, reaproveitado pelo 081) passa a ser chaveado por
  foto **e** recorte (`` `${foto.imagem}#${foto.recorte ? cropKey(...) : ''}` `` ou equivalente) e
  preenchido com `responsiveCrop(foto.imagem, foto.recorte)`. A foto grande e a miniatura do carrossel
  leem do mesmo item. O `src` do `<img>` passa a vir do mapa (é a variante recortada quando houver
  recorte). A `frameRatios` e a proporção de cada foto (`--proporcao-foto`, `--proporcao-final`) não mudam: já
  recebem `width`/`height`, que agora são os do recorte.
- **`OutreachView.astro`:** a capa usa `responsiveCrop(fotos[0].imagem, fotos[0].recorte)`; `src`,
  `width`, `height`, `srcset` e `sizes` vêm daí. Classes (`aspect-[3/2] object-cover`) ficam.
- Cabeçalhos §10.1 das duas views (`Dependências` + `src/lib/crop.ts` onde usado, `Atualizado em`,
  `Versão`). `wc -l` das duas na Evidência.

### Asserções de `dist`

1. **Ajuste da asserção geral do 080/081** ("toda `<img>` de `/uploads/`"): `<img>` cujo `src` é uma
   variante com recorte (`parseVariant(src)?.crop`) não é comparada ao `autoOrient` do original nessa
   asserção (é coberta pela 2); as outras checagens dela (toda URL do `srcset` existe em `dist/` com a
   largura declarada; `sizes` presente) continuam valendo para ela.
2. **`describe('recorte das fotos de Extensão (plano 089)')`:** para cada item publicado de `extensao`
   e cada foto com `recorte` (lido do frontmatter em `content/extensao/`, fonte independente do
   `dist/`), com `px = cropToPixels(recorte, autoOrient do original)`: nas duas rotas da postagem, a
   foto grande de índice `i` (`[data-slide]` na ordem) tem `width = px.width`, `height = px.height`,
   e `src` e todas as URLs do `srcset` contêm `.<cropKey(px)>.w` e existem em `dist/`; a miniatura de
   índice `i` (quando há mais de uma foto) usa as mesmas URLs; se for a primeira foto, a capa da linha
   da postagem em `/extensao/` e `/en/outreach/` também. O `--proporcao` e o `--proporcao-alta` do
   carrossel e o `--proporcao-foto` de cada slide vêm das dimensões **recortadas**.
3. **Sem conteúdo com recorte** (é o estado do repositório hoje): o laço da asserção 2 não tem item.
   Neste caso, e só neste, o teste **imprime** `0 fotos com recorte no conteúdo` e passa: o conteúdo é
   do professor, e a prova de ponta a ponta é a postagem temporária do orquestrador (abaixo). Registre a
   exceção num comentário que cite este plano.

**Regras de código:** `plans/fase-5-polimento-e-entrega/README.md`, seção "Regras de código".

## Passos

1. `src/lib/crop.ts` e testes → verify: `npm test -- tests/lib/crop.test.ts` colado.
2. Zod, testes de schema e campo escondido no Tina → verify: `npm test -- tests/content` colado (inclui
   a paridade).
3. `images.ts` e testes → verify: `npm test -- tests/lib/images.test.ts` colado.
4. As duas views → **antes** de editá-las, rode `npm run build:pipeline` e copie `dist/` para o
   scratchpad (`dist-antes`). Depois das edições → verify: `npm run build:pipeline` colado; `cmp` de
   `index.html` de `extensao/`, `en/outreach/` e de cada postagem entre `dist-antes` e `dist/`, todos
   idênticos (sem recorte no conteúdo, o HTML não muda), saída colada.
5. Asserções de `dist` → verify: `npm run test:dist` colado, com a linha `0 fotos com recorte`.
6. Canário A: em `responsiveCrop`, ignore o `recorte` (devolva sempre `responsiveImage`) → o teste
   unitário de recorte reprova; desfaça. Canário B: tire o `refine` do `recorteSchema` → o caso
   `x: 0.6, largura: 0.5` reprova; desfaça → verify: saídas coladas.
7. Portão → verify: `npm run lint`, `npm run format:check`, `npx astro check`, `npm run test:coverage`
   (o `src/lib/crop.ts` entra na cobertura) colados; `wc -l` das views.

**Do orquestrador** (o executor não roda e diz que não rodou):

- **Postagem temporária, não commitada**, em `content/extensao/`, com a foto de Pedreiras
  (`/uploads/WhatsApp-Image-2026-12-01-at-23.23.22.jpeg`) e `recorte: { x: 0, y: 0.3, largura: 1,
  altura: 0.6 }` (tira o teto), mais uma segunda foto sem recorte; `publicado: true`; data recente para
  ser a primeira da lista. `npm run build:pipeline` e `npm run test:dist`: a asserção 2 passa a conferir
  itens (contagem > 0 colada). **Canário C:** troque `y: 0.3` por `y: 0.31` no frontmatter **sem**
  rebuild → `test:dist` reprova; refaça o build → passa.
- **Navegador** (Edge, `npx astro preview`): na postagem temporária, a foto grande mostra só a faixa do
  grupo, sem teto, e a moldura tem a proporção 1200×960 (1,25); a miniatura do carrossel mostra o
  recorte; a linha da lista mostra a capa 3:2 tirada do recorte; `currentSrc` numa variante `.c…`.
- **Apague a postagem temporária, refaça o build** e confira `git status` limpo em `content/`.
- No painel local (`npx tinacms dev` + `npx astro dev`), abra uma postagem: o campo `recorte` **não**
  aparece; salve sem mudar nada e confira que o `.md` não ganhou `recorte`.
- **Na promoção:** §7.3 do PRD, coleção `extensao`: `fotos[]` passa a `{ imagem ✔, alt ✔, recorte }`,
  com a regra de frações e o mínimo; RF-15 ganha "o professor pode marcar a área de cada foto que
  aparece no site (plano 090)". Versão do PRD sobe, com linha no §0.1.

## Critérios de aceitação

- [ ] `src/lib/crop.ts` com TSDoc e os testes da lista verdes; cobertura ≥ 80%
- [ ] `recorte` no Zod (com `refine` e vazio → ausente) e no Tina escondido; paridade verde sem mudar o teste
- [ ] `responsiveCrop` e variantes recortadas geradas no build; testes verdes
- [ ] As três `<img>` usam o recorte; sem recorte, `dist/` idêntico ao do 088
- [ ] Asserções de `dist` verdes, com o registro `0 fotos com recorte`
- [ ] Canários A e B vermelhos (executor); canário C e a postagem temporária (orquestrador)
- [ ] Painel sem campo novo visível (orquestrador)
- [ ] `lint`, `format:check`, `astro check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada

## Evidência

<Preenchida pelo executor, com saída literal capturada em arquivo (ver `plans/DESPACHO.md`). Plano
sem esta seção preenchida não é DONE.>
