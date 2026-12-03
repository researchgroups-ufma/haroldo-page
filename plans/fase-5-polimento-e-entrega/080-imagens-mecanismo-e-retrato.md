# Plano 080 — Variantes WebP de `/uploads` no build, com `sharp`, e o retrato da Home e da Sobre (Decisão 3)

**Status:** DONE
**RFs cobertos:** §12 fase 5, item "Otimização de imagens" (parte 1 de 2; fecha com o 081); sabatina "Lacunas da auditoria de qualidade", Decisão 3; RNF-01; §7.2 (dependência direta nova)
**Depende de:** nenhum
**Modelo recomendado:** sonnet
**Agente recomendado:** implementer
**Executável por:** agente; a verificação no navegador e a linha da §7.2 do PRD são do orquestrador
**PRD:** `S:\Projetos\academic_page\haroldo\PRD.md`
**Projeto:** `S:\Projetos\academic_page\haroldo`

## Objetivo

O build gera variantes WebP das imagens de `public/uploads/` que as páginas exibem, e uma função lê
as dimensões do original para o `<img>` sair com `width`, `height`, `srcset` e `sizes`. O original
continua servido, e o painel e o caminho gravado no conteúdo não mudam. Neste plano, o mecanismo
entra com o retrato da Home e da Sobre; o 081 aplica o mesmo às outras oito `<img>`.

## Arquivos afetados

- `package.json`, `package-lock.json` — `sharp` 0.35.5, exata, em `dependencies`
- `src/lib/images.ts` — arquivo novo
- `tests/lib/images.test.ts` — arquivo novo
- `astro.config.mjs` — integração `uploadVariants` (gancho `astro:build:done` e, (alterado no ciclo 1, decisão do orquestrador, 2026-12-02), o gancho `astro:server:setup`) e cabeçalho §10.1
- `src/views/HomeView.astro` (`<img>` da linha 89; era 110 em 2026-10-12), `src/views/AboutView.astro` (`<img>` da linha 106)
- `tests/dist/site-gerado.test.ts` — `describe` novo

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. **`public/uploads/` e `tina/config.ts` não mudam.** A linha da §7.2 do `PRD.md` é do
> orquestrador, na promoção (texto da §7.2 sobe a versão do PRD).

## Contexto necessário

**Decisão 3** (`docs/sabatinas/CHANGELOG_sabatina_auditoria-qualidade.md`): o build gera, para cada
imagem de `public/uploads/` que o site exibe, variantes WebP em poucas larguras e lê as dimensões do
original; as páginas usam `srcset`/`sizes` com `width` e `height`; o original continua servido; o
painel e o caminho no conteúdo não mudam. Descartados: transformação de imagem da Cloudflare e
gravar só as dimensões.

**Medido em 2026-10-12 (auditoria):** as imagens vêm cruas de `/uploads/*.jpg`; `profile.jpg` tem
140 KB, 960×1280, e aparece com 144–176 px no celular; `extensao-exemplo-*.jpg` têm 37–49 KB. O
Lighthouse estima ~123 KiB de economia. 33 `<img>` em produção sem `width`/`height`; só o retrato da
Home e da Sobre tem (960×1280, fixo no código). O Astro **não** otimiza arquivos de `public/`. Tina:
`media.tina.publicFolder: 'public'`, `mediaRoot: 'uploads'` (`tina/config.ts:104-107`).

**`sharp` como dependência direta.** Hoje só existe transitivo: `astro@7.2.10` o pede em
`optionalDependencies` (`^0.35.4`) e o `miniflare` do `wrangler` fixa a versão exata (ADR-0010,
"Exceções datadas"; a exceção `GHSA-wq5f-xc86-pv6w` que havia em `scripts/auditar-dependencias.mjs`
**já saiu** do script — conferido em 2026-12-02: hoje só há `GHSA-mrhx` e `GHSA-37g9`).
**Atualizado em 2026-12-02:** depois do 087 (`wrangler` 4.166.0), a árvore tem `sharp` **0.35.5**
(`npm ls sharp`: `astro` → `sharp@0.35.5`, `miniflare@5.20261119.0-beta` → `sharp@0.35.5 deduped`);
a versão 0.35.4 citada antes neste plano era a de 2026-10-12. Instale **a versão que o `npm ls sharp`
mostrar no momento** (hoje `npm install --save-exact sharp@0.35.5`): outra versão criaria uma segunda
cópia, porque o `miniflare` a fixa. O portão tem de sair com exit 0 sem exceção nova para o `sharp`; se
aparecer aviso dele, pare e reporte. Confira com `npm ls sharp` (uma cópia, `deduped` sob `astro` e `miniflare`) e
`git diff --stat package-lock.json`: o esperado é a entrada da raiz e a troca de marcador
`optional` dos pacotes `sharp`/`@img/*`. Pacote fora dessa cadeia é alerta: pare e reporte. **Não
rode `npm audit fix`** (já trouxe uma segunda cópia do `tinacms`). O portão de auditoria do CI é
`node scripts/auditar-dependencias.mjs` (`.github/workflows/auditoria.yml:40`; saiu do `ci.yml` em 2026-12-02).

**Desenho** (decisões técnicas do fatiamento):
- **URL da variante:** `/uploads/_webp/<caminho relativo a uploads>.w<largura>.webp` — ex.:
  `/uploads/profile.jpg` → `/uploads/_webp/profile.jpg.w480.webp`. Fica sob `/uploads/*` (o
  `Cache-Control` do plano 082 vale para ela) e, no build, só existe em `dist/`; no `astro dev`, é gerada sob demanda pelo middleware (alterado no ciclo 1, decisão do orquestrador, 2026-12-02): o painel nunca a vê.
- **Larguras (alterado no ciclo 1, decisão do orquestrador, 2026-12-02):** `VARIANT_WIDTHS = [480, 960, 1600]`,
  só as **estritamente menores** que a largura do original, e o `srcset` termina com o próprio original
  (`<src> <largura>w`); sem nenhuma menor, sem `srcset`. De onde saíram: retrato de 144–176 px CSS no
  celular a 2–3× (~350–530 px); capas e cartões de até 288 px CSS a 2× (~580 px); foto da postagem
  de Extensão, a partir de `lg`, ~7/12 do conteúdo (~780 px CSS, ~1560 px a 2×). O orquestrador pode
  trocar os valores se a medição mostrar defeito, registrando na Evidência (critério da Decisão 9).
- **WebP** com `quality: 80` (o padrão do `sharp`).
- **Formatos:** só `.jpg`, `.jpeg`, `.png` e `.webp` (sem distinção de caixa). Caminho fora de
  `/uploads/`, outro formato ou arquivo ausente → a função devolve só `{ src }` e o `<img>` sai como
  hoje.
- **Imagem animada não ganha variante** (pedido do stakeholder em 2026-10-19: GIF enviado pelo painel
  tem de continuar animado no site). O Tina aceita GIF (`image/*` na lista padrão de upload, sem
  `media.accept` no `tina/config.ts`), e hoje o GIF aparece animado porque o `<img>` serve o
  original. O `sharp` lê só o primeiro quadro sem `animated: true`, e a variante sairia parada.
  Por isso: **`.gif` fica fora da lista de formatos** (não acrescente) e um `.webp` animado
  (`metadata().pages > 1`) também devolve só `{ src }`. Medido em 2026-10-19 no `sharp` 0.35.4: WebP e
  GIF de dois quadros dão `pages = 2`, imagem estática dá `pages` ausente, e `resize().webp()` sem
  `animated` devolve um quadro só. PNG animado (APNG) não é detectado pelo `sharp` e fica de fora
  deste plano.
- **Orientação EXIF:** dimensões de `metadata().autoOrient.width/height`
  (`node_modules/sharp/lib/index.d.ts:1238`; `width`/`height` simples ignoram a orientação) e variantes
  geradas com `.autoOrient()` antes do `resize`.

**`src/lib/images.ts`** (cabeçalho §10.1; TSDoc em tudo que exportar; comentário citando a Decisão 3):
- `variantPath(src, width)` e `originalFromVariant(path)` — inversas, puras.
- `responsiveImage(src, publicDir = join(process.cwd(), 'public'))` →
  `Promise<{ src: string; width?: number; height?: number; srcset?: string }>`, com cache por `src`
  num `Map`. O `process.cwd()` é deliberado: no build o `import.meta.url` aponta para um pedaço
  pré-renderizado dentro de `dist/`, e os scripts npm rodam na raiz. Não é `process.env`.
- `generateUploadVariants(distDir, publicDir)` → `Promise<number>`: percorre os `.html` de `distDir`
  fora de `admin/`, acha toda URL `/uploads/_webp/…\.w(\d+)\.webp`, gera cada uma uma vez a partir de
  `publicDir/uploads/…`, e devolve quantas gerou. Variante citada sem original lança erro nomeando os
  dois caminhos.
- `renderVariant(publicDir, path)` → `Promise<Buffer | undefined>` (alterado no ciclo 1, decisão do orquestrador, 2026-12-02): gera uma variante em
  memória; devolve `undefined` se `path` não for URL de variante, se o original resolvido não ficar
  dentro de `publicDir/uploads/` (contenção de caminho: `..`, barra invertida e `%5C` decodificado; o mesmo vale
  para `responsiveImage`), se o formato não for suportado ou se o original não existir. Usada por
  `generateUploadVariants` e pelo middleware do `astro dev`.
- Sem `import` de `src/lib/config.ts`: o `astro.config.mjs` importa este módulo (mesmo cuidado de
  `src/lib/routes.ts`, README da fase 4, "Por onde isto pode dar errado", item 3).

**`astro.config.mjs`:** uma integração no formato de `english404FileName` (linhas 27–40), com
`'astro:build:done': async ({ dir }) => generateUploadVariants(fileURLToPath(dir), fileURLToPath(new URL('./public/', import.meta.url)))`,
acrescentada a `integrations` (linha 101). O `.mjs` já importa `.ts` (`./src/lib/routes.ts`, plano
071). (alterado no ciclo 1, decisão do orquestrador, 2026-12-02): a mesma integração tem o gancho `astro:server:setup`, que registra
um middleware (`server.middlewares.use`) para `/uploads/_webp/*`: decodifica o caminho, chama
`renderVariant`, responde `image/webp` e, sem resultado, chama `next()`; no `astro dev` as variantes
não existem em disco.

**As duas views.** Como o frontmatter pode usar `await`, chame `responsiveImage(perfil.foto)` lá e
espalhe `width`, `height` e `srcset` no `<img>`, no lugar do `width="960" height="1280"` fixo.
`sizes`, derivados das classes (breakpoints do projeto: só `sm` = 40rem e `lg` = 64rem,
`src/styles/global.css:16-18`):
- Home (`w-36 sm:w-44 lg:h-full lg:max-h-[24rem] lg:w-auto`, `aspect-[3/4]`):
  `(min-width: 64rem) 288px, (min-width: 40rem) 176px, 144px`;
- Sobre (`w-40 sm:w-48 lg:h-full lg:max-h-[20rem] lg:w-auto`, `aspect-[3/4]`):
  `(min-width: 64rem) 240px, (min-width: 40rem) 192px, 160px`.
`fetchpriority`, `decoding`, `alt` e `class` ficam como estão.

**Testes unitários** (`tests/lib/images.test.ts`), com imagens criadas pelo próprio `sharp`
(`sharp({ create: … })`) num diretório de `os.tmpdir()`: `variantPath`/`originalFromVariant`
inversas; larguras (alterado no ciclo 1, decisão do orquestrador, 2026-12-02: 2000 → variantes 480, 960, 1600 e o original a 2000w; 1000 → 480, 960 e 1000w; 960 → 480 e 960w; 300 → sem `srcset`); EXIF orientação 6
(`.withMetadata({ orientation: 6 })`) devolve largura e altura trocadas; caminho fora de `/uploads/`,
`.svg`, `.gif` e arquivo ausente devolvem só `{ src }`; WebP animado de dois quadros
(`sharp([a, b], { join: { animated: true } }).webp()`) devolve só `{ src }`, e o mesmo arquivo
estático (um quadro) ganha `srcset`; `generateUploadVariants` gera só as variantes citadas
num `.html` de teste, com a largura certa, ignora `admin/` e lança com variante sem original.

**Asserções de `dist`** (`describe('imagens de /uploads (Decisão 3)')`), com o esperado vindo do
`sharp` sobre `public/uploads/` (fonte independente do `dist/`): em `/`, `/sobre/`, `/en/` e
`/en/about/`, o retrato tem `src` `/uploads/profile.jpg`, `width`/`height` iguais a
`autoOrient` do original, e `srcset` cujas URLs existem em `dist/` com a largura declarada;
`dist/uploads/profile.jpg` continua existindo; `public/uploads/_webp` não existe. Todo laço com
`expect` de ao menos um item.

**Armadilha:** o `sharp` nunca rodou no Workers Builds (Linux). O primeiro build depois do push é a
prova; o orquestrador confere o log.

**Regras de código:** `plans/fase-5-polimento-e-entrega/README.md`, seção "Regras de código".

## Passos

1. Instalação → verify: `npm install --save-exact sharp@<versão do npm ls>` (hoje 0.35.5), `npm ls sharp`, `git diff package.json` e `git diff --stat package-lock.json` colados.
2. `src/lib/images.ts` e os testes unitários → verify: `npm test -- tests/lib/images.test.ts` colado.
3. Integração no `astro.config.mjs` e as duas views → verify: `npm run build:pipeline` colado; `Get-ChildItem dist/uploads/_webp` e o `<img>` do retrato de `dist/index.html` colados.
4. Asserções de `dist` → verify: `npm run test:dist` colado.
5. Canário A: faça `generateUploadVariants` devolver `0` sem gerar e refaça o build → as asserções de existência reprovam; desfaça e refaça → verify: saídas coladas.
6. Canário B: troque `autoOrient.width/height` por `width/height` → o teste da orientação 6 reprova; desfaça. Canário C: tire a checagem de `pages` → o teste do WebP animado reprova; desfaça → verify: saídas coladas.
7. Tamanho: `Get-Item` de `dist/uploads/profile.jpg` e das variantes, com `Length` → verify: saída colada.
8. Portão → verify: `npm ci` (lock sem mudança: hash SHA-256 antes e depois), `node scripts/auditar-dependencias.mjs` (exit 0), `npm run lint`, `npm run format:check`, `npm run test:coverage` colados.

**Do orquestrador:** no Vivaldi, com `astro preview`, Home e Sobre em 360, 768 e 1440 px (método do
iframe): retrato igual ao de produção, `currentSrc` numa variante `.webp`, sem deslocamento de
layout. Depois do push: log do Workers Builds com o build verde. Na promoção: linha da §7.2 do PRD
(`| Imagens | \`sharp\` | <versão instalada> (fixada na fase 5, plano 080) | Variantes WebP de \`public/uploads/\` no build (sabatina "Lacunas da auditoria de qualidade", Decisão 3) |`) e a versão do PRD.

## Critérios de aceitação

- [x] `sharp` exata, na versão que o `miniflare` fixa, uma cópia só (`npm ls sharp`), churn do lock conferido
- [x] `src/lib/images.ts` com TSDoc e os testes da lista verdes
- [x] Retrato da Home e da Sobre com `width`/`height` do original, `srcset` e `sizes`; variantes em `dist/uploads/_webp/`
- [x] `.gif` e `.webp` animado saem só com `{ src }` (imagem animada continua animada)
- [x] Canários A, B, C, D, E, F, G e W vermelhos
- [x] `node scripts/auditar-dependencias.mjs` exit 0
- [x] Verificação no navegador (orquestrador)
- [x] `lint`, `format:check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada

## Evidência

Execução de 2026-12-02. Cada bloco abaixo é a saída literal de um `.txt` capturado por `Tee-Object`,
inserido por script depois da última edição de código (o verificador de fidelidade está no relatório).

**Ciclo 1 (revisão), correções.** Medido: a variante `w960` do retrato tinha 166778 bytes, contra 140194 do
original `profile.jpg`; a `w480` tem 68356. Decisão do orquestrador (2026-12-02): variantes só nas larguras
estritamente menores que o original e o original como último candidato do `srcset`, para o `srcset` nunca ser
pior que o arquivo cru; hoje o retrato (960 px) sai com `w480` e o original a `960w`. Deduzido, não medido:
com essa regra a economia fica na `w480`. Outras mudanças do ciclo: o `catch` de arquivo ilegível passou a
emitir `console.warn` com o caminho e o motivo (teste com bytes inválidos); `renderVariant` extraída e usada
por `generateUploadVariants` e pelo gancho `astro:server:setup` da integração, que serve `/uploads/_webp/*`
sob demanda no `astro dev`; a asserção de `dist` exige `srcset` (mensagem `<página>: srcset`) e confere
que o último candidato é o original com a largura `autoOrient`.

**Linhas:** `src/lib/images.ts` 173 (`wc -l`; 161 pelo `Measure-Object -Line`, última linha do bloco 10);
`HomeView.astro` 132; `AboutView.astro` 147; `astro.config.mjs` 148. Passar de 150 é aceito (PRD v0.1.71).

**Correções do ciclo 2:** contenção de caminho em `renderVariant` e `readImage` (canário F, blocos 'Canário F'); teste de recursão de `listHtml` (canário G, bloco 'Canário G'); corpo do plano atualizado quanto ao `astro:server:setup`, a `renderVariant` e à contenção. Blocos recapturados: unit, suite, build, test-dist, sizes, coverage, lint, format, audit.

**`format:check` (bloco 25):** a primeira execução saiu com EXIT=1 por um arquivo de design fora do plano; o orquestrador o corrigiu no commit `60dd4e9`, e o bloco é a recaptura depois disso.

**Decisões do executor:** a chave do cache de `responsiveImage` é `publicDir` + `src`: evita resultado velho
quando a função é chamada com outro `publicDir`; nenhum teste atual depende disso. `sharp.cache(false)` no
`beforeAll` do teste unitário, porque no Windows o libvips mantém o arquivo aberto e o `rmSync` do diretório
temporário falhava com `EPERM`. A asserção de `dist` "GIF não ganha variante" que cheguei a escrever foi
removida: passaria vazia, já que nenhuma view usa GIF neste plano (a regra é coberta pelo teste unitário).
Canários: A (`generateUploadVariants` devolve 0), B (orientação), C (`pages`), D (`width + 1`), E (`responsiveImage`
sem `srcset`, mas com `width`/`height`: com só `{ src }` a asserção de `width` reprovaria antes), W (sem o
`console.warn`), F (sem a contenção de caminho) e G (sem a recursão de `listHtml`); A, D e E exigem rebuild e reprovam o `test:dist`, B, C, F, G e W reprovam o teste unitário.

**Não rodei (reservado ao orquestrador ou impossível aqui):** verificação no navegador (Home e Sobre em
360/768/1440 px, `currentSrc`); log do Workers Builds depois do push (o `sharp` nunca rodou no Linux
do Workers Builds); linha da §7.2 e versão do PRD; o gancho `astro:server:setup` no `astro dev` (verificação do orquestrador; só `renderVariant` tem teste); commit; `git push`; CI.


### 1. `npm ls sharp` antes da instalação

```text
haroldo-page@0.1.0 S:\Projetos\academic_page\haroldo
+-- astro@7.2.10
| `-- sharp@0.35.5
`-- wrangler@4.166.0
  `-- miniflare@5.20261119.0-beta
    `-- sharp@0.35.5 deduped

EXIT=0
```

### 2. `npm install --save-exact sharp@0.35.5`

```text
node.exe : npm warn ERESOLVE overriding peer dependency
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (npm warn ERESOL...peer dependency:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
npm warn While resolving: react-final-form@6.5.9
npm warn Found: react@19.2.8
npm warn node_modules/react
npm warn   peer react@"^17.0.0 || ^18.0.0 || ^19.0.0" from @ariakit/react@0.4.39
npm warn   node_modules/@ariakit/react
npm warn     @ariakit/react@"^0.4.15" from tinacms@3.15.2
npm warn     node_modules/tinacms
npm warn   124 more (@ariakit/react-components, @ariakit/react-store, ...)
npm warn
npm warn Could not resolve dependency:
npm warn peer react@"^16.8.0 || ^17.0.0 || ^18.0.0" from react-final-form@6.5.9
npm warn node_modules/tinacms/node_modules/react-final-form
npm warn   react-final-form@"^6.5.9" from tinacms@3.15.2
npm warn   node_modules/tinacms
npm warn
npm warn Conflicting peer dependency: react@18.3.1
npm warn node_modules/react
npm warn   peer react@"^16.8.0 || ^17.0.0 || ^18.0.0" from react-final-form@6.5.9
npm warn   node_modules/tinacms/node_modules/react-final-form
npm warn     react-final-form@"^6.5.9" from tinacms@3.15.2
npm warn     node_modules/tinacms

up to date, audited 1543 packages in 9s

333 packages are looking for funding
  run `npm fund` for details

34 vulnerabilities (3 low, 20 moderate, 11 high)

To address issues that do not require attention, run:
  npm audit fix

To address all issues (including breaking changes), run:
  npm audit fix --force

Run `npm audit` for details.
EXIT=0
```

### 3. `npm ls sharp` depois

```text
haroldo-page@0.1.0 S:\Projetos\academic_page\haroldo
+-- astro@7.2.10
| `-- sharp@0.35.5 deduped
+-- sharp@0.35.5
`-- wrangler@4.166.0
  `-- miniflare@5.20261119.0-beta
    `-- sharp@0.35.5 deduped

EXIT=0
```

### 4. `git diff package.json`

```text
diff --git a/package.json b/package.json
index e2e5c58..18ea34c 100644
--- a/package.json
+++ b/package.json
@@ -28,6 +28,7 @@
     "@tinacms/astro": "0.6.1",
     "astro": "7.2.10",
     "gsap": "3.15.0",
+    "sharp": "0.35.5",
     "tailwindcss": "4.3.3",
     "tinacms": "3.15.2"
   },
```

### 5. `git diff --stat package-lock.json` e `git diff package-lock.json` (só a entrada da raiz e a troca de `devOptional` de `sharp` e `@img/colour`)

```text
 package-lock.json | 3 +--
 1 file changed, 1 insertion(+), 2 deletions(-)
diff --git a/package-lock.json b/package-lock.json
index b90fd19..13653c6 100644
--- a/package-lock.json
+++ b/package-lock.json
@@ -14,6 +14,7 @@
         "@tinacms/astro": "0.6.1",
         "astro": "7.2.10",
         "gsap": "3.15.0",
+        "sharp": "0.35.5",
         "tailwindcss": "4.3.3",
         "tinacms": "3.15.2"
       },
@@ -2658,7 +2659,6 @@
       "version": "1.1.0",
       "resolved": "https://registry.npmjs.org/@img/colour/-/colour-1.1.0.tgz",
       "integrity": "sha512-Td76q7j57o/tLVdgS746cYARfSyxk8iEfRxewL9h4OMzYhbW4TAcppl0mT4eyqXddh6L/jwoM75mo7ixa/pCeQ==",
-      "devOptional": true,
       "license": "MIT",
       "engines": {
         "node": ">=18"
@@ -19884,7 +19884,6 @@
       "version": "0.35.5",
       "resolved": "https://registry.npmjs.org/sharp/-/sharp-0.35.5.tgz",
       "integrity": "sha512-Ywn4OnzGukp7CDMrp08RQ50YKmuwG47brZgIVPTvBaaAfQlRlygrRqSrxdCiL9M+LlzLBiJ68IR1QqvzHyjC7g==",
-      "devOptional": true,
       "license": "Apache-2.0",
       "dependencies": {
         "@img/colour": "^1.1.0",
```

### 6. `npm test -- tests/lib/images.test.ts` (final, depois de desfeitos os canários)

```text

> haroldo-page@0.1.0 test
> vitest run tests/lib/images.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  1 passed (1)
      Tests  17 passed (17)
   Start at  22:02:48
   Duration  502ms (transform 38ms, setup 0ms, import 113ms, tests 243ms, environment 0ms)

EXIT=0
```

### 7. `npm test` (suíte padrão inteira)

```text

> haroldo-page@0.1.0 test
> vitest run


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  28 passed (28)
      Tests  555 passed (555)
   Start at  22:02:50
   Duration  1.78s (transform 6.27s, setup 0ms, import 11.63s, tests 945ms, environment 4ms)

EXIT=0
```

### 8. `npm run build:pipeline` (final), mais `Get-ChildItem` de `dist/uploads/_webp` e do original

```text

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  22:03:03
   Duration  1.14s (transform 2.02s, setup 0ms, import 3.36s, tests 140ms, environment 1ms)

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
22:03:35 [vite] Re-optimizing dependencies because vite config has changed
22:03:35 [content] Syncing content
22:03:35 [content] Synced content
22:03:35 [types] Generated 588ms
22:03:35 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (119 files): 
- 0 errors
- 0 warnings
- 0 hints

22:03:47 [content] Syncing content
22:03:47 [content] Synced content
22:03:47 [types] Generated 467ms
22:03:47 [build] output: "static"
22:03:47 [build] mode: "static"
22:03:47 [build] directory: S:\Projetos\academic_page\haroldo\dist\
22:03:47 [build] Collecting build info...
22:03:47 [build] ✓ Completed in 503ms.
22:03:47 [build] Building static entrypoints...
22:03:47 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
22:03:47 [vite] ✓ built in 434ms
22:03:47 [vite] ✓ built in 83ms
22:03:47 [build] Rearranging server assets...

 generating static routes 
22:03:47   ├─ /404.html (+13ms) 
22:03:47   ├─ /en/404/index.html (+3ms) 
22:03:47   ├─ /en/about/index.html (+13ms) 
22:03:47   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
22:03:47   ├─ /en/outreach/ufma-bacabal/index.html (+2ms) 
22:03:47   ├─ /en/outreach/index.html (+4ms) 
22:03:47   ├─ /en/publications/index.html (+16ms) 
22:03:47   ├─ /en/research/index.html (+6ms) 
22:03:47   ├─ /en/teaching/fisica-moderna/index.html (+4ms) 
22:03:47   ├─ /en/teaching/mecanica-classica/index.html (+2ms) 
22:03:47   ├─ /en/teaching/index.html (+5ms) 
22:03:47   ├─ /en/index.html (+4ms) 
22:03:47   ├─ /ensino/fisica-moderna/index.html (+2ms) 
22:03:47   ├─ /ensino/mecanica-classica/index.html (+2ms) 
22:03:47   ├─ /ensino/index.html (+3ms) 
22:03:47   ├─ /extensao/ifma-pedreiras/index.html (+1ms) 
22:03:47   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
22:03:47   ├─ /extensao/index.html (+3ms) 
22:03:47   ├─ /pesquisa/index.html (+3ms) 
22:03:47   ├─ /publicacoes/index.html (+4ms) 
22:03:47   ├─ /sobre/index.html (+3ms) 
22:03:47   ├─ /index.html (+2ms) 
22:03:47 ✓ Completed in 140ms.

22:03:47 [build] ✓ Completed in 721ms.
22:03:48 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
22:03:48 [build] 22 page(s) built in 1.35s
22:03:48 [build] Complete!
EXIT=0

FullName                                                                   Length LastWriteTime      
--------                                                                   ------ -------------      
S:\Projetos\academic_page\haroldo\dist\uploads\_webp\profile.jpg.w480.webp  68356 02/12/2026 22:03:47
S:\Projetos\academic_page\haroldo\dist\uploads\profile.jpg                 140194 24/09/2026 11:36:38
```

### 9. `npm run test:dist` (final)

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  2 passed (2)
      Tests  76 passed (76)
   Start at  22:03:49
   Duration  746ms (transform 155ms, setup 0ms, import 352ms, tests 523ms, environment 0ms)

EXIT=0
```

### 10. Tamanhos e o `<img>` do retrato em `dist/index.html` e `dist/sobre/index.html`

```text

Name                  Length
----                  ------
profile.jpg           140194
profile.jpg.w480.webp  68356



<img alt="Retrato de Haroldo Lima" src="/uploads/profile.jpg" width="960" height="1280" srcset="/uploads/_webp/profile.jpg.w480.webp 480w, /uploads/profile.jpg 960w" sizes="(min-width: 64rem) 288px, (min-width: 40rem) 176px, 144px" fetchpriority="high" decoding="async" class="aspect-[3/4] w-36 object-cover sm:w-44 lg:col-span-3 lg:col-start-7 lg:h-full lg:max-h-[24rem] lg:w-auto">
<img alt="Retrato de Haroldo Lima" src="/uploads/profile.jpg" width="960" height="1280" srcset="/uploads/_webp/profile.jpg.w480.webp 480w, /uploads/profile.jpg 960w" sizes="(min-width: 64rem) 240px, (min-width: 40rem) 192px, 160px" decoding="async" class="aspect-[3/4] w-40 object-cover sm:w-48 lg:h-full lg:max-h-[20rem] lg:w-auto">
161
```

### 11. Canário A (`generateUploadVariants` devolve 0 sem gerar): build e `test:dist`

```text
21:49:13 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
21:49:13 [build] 22 page(s) built in 1.27s
21:49:13 [build] Complete!
EXIT=0
dist/uploads/_webp existe: False
```

### 12. Canário A: `test:dist` reprova

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (66 tests | 1 failed) 327ms
     × o retrato tem width/height do original e srcset com variantes existentes e o original por último 14ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > imagens de /uploads (RNF-01, Decisão 3) > o retrato tem width/height do 
original e srcset com variantes existentes e o original por último
AssertionError: index.html: /uploads/_webp/profile.jpg.w480.webp ausente em dist/: expected false to be true // 
Object.is equality

- Expected
+ Received

- true
+ false

 ❯ tests/dist/site-gerado.test.ts:1273:70
    1271|         const declared = Number(descriptor.replace('w', ''));
    1272|         const file = join(distDir, url);
    1273|         expect(existsSync(file), `${page}: ${url} ausente em dist/`).t…
       |                                                                      ^
    1274|         expect((await sharp(file).metadata()).width, `${page}: largura…
    1275|         checkedVariants += 1;

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 75 passed (76)
   Start at  21:49:15
   Duration  730ms (transform 149ms, setup 0ms, import 348ms, tests 506ms, environment 0ms)

EXIT=1
```

### 13. Canário B (`width/height` no lugar de `autoOrient`): reprova

```text

> haroldo-page@0.1.0 test
> vitest run tests/lib/images.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/lib/images.test.ts (15 tests | 1 failed) 208ms
     × orientação 6 troca largura e altura 17ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/lib/images.test.ts > responsiveImage: orientação EXIF > orientação 6 troca largura e altura
AssertionError: expected 600 to be 400 // Object.is equality

- Expected
+ Received

- 400
+ 600

 ❯ tests/lib/images.test.ts:108:25
    106|       .toFile(target);
    107|     const image = await responsiveImage('/uploads/girada.jpg', publicD…
    108|     expect(image.width).toBe(400);
       |                         ^
    109|     expect(image.height).toBe(600);
    110|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 14 passed (15)
   Start at  21:51:04
   Duration  457ms (transform 33ms, setup 0ms, import 108ms, tests 208ms, environment 0ms)

EXIT=1
```

### 14. Canário C (sem a checagem de `pages`): reprova

```text

> haroldo-page@0.1.0 test
> vitest run tests/lib/images.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/lib/images.test.ts (15 tests | 1 failed) 225ms
     × WebP animado de dois quadros devolve só { src }; o estático ganha srcset 21ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/lib/images.test.ts > responsiveImage: devolve só { src } > WebP animado de dois quadros devolve só { src 
}; o estático ganha srcset
AssertionError: expected { src: '/uploads/anim.webp', …(3) } to deeply equal { src: '/uploads/anim.webp' }

- Expected
+ Received

  {
+   "height": 40,
    "src": "/uploads/anim.webp",
+   "srcset": "/uploads/_webp/anim.webp.w480.webp 480w, /uploads/anim.webp 600w",
+   "width": 600,
  }

 ❯ tests/lib/images.test.ts:150:68
    148|       .toFile(join(publicDir, 'uploads', 'anim.webp'));
    149|     expect((await sharp(join(publicDir, 'uploads', 'anim.webp')).metad…
    150|     expect(await responsiveImage('/uploads/anim.webp', publicDir)).toE…
       |                                                                    ^
    151|       src: '/uploads/anim.webp',
    152|     });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 14 passed (15)
   Start at  21:51:11
   Duration  475ms (transform 34ms, setup 0ms, import 107ms, tests 225ms, environment 0ms)

EXIT=1
```

### 15. Canário E (`srcset` ausente): build

```text
21:50:48 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
21:50:48 [build] 22 page(s) built in 1.26s
21:50:48 [build] Complete!
EXIT=0
```

### 16. Canário E: `test:dist` reprova com `<página>: srcset`

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (66 tests | 1 failed) 340ms
     × o retrato tem width/height do original e srcset com variantes existentes e o original por último 13ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > imagens de /uploads (RNF-01, Decisão 3) > o retrato tem width/height do 
original e srcset com variantes existentes e o original por último
AssertionError: index.html: srcset: expected undefined to be truthy

- Expected:
true

+ Received:
undefined

 ❯ tests/dist/site-gerado.test.ts:1258:41
    1256|       expect(attrOf(tag as string, 'sizes'), `${page}: sizes`).toBeDef…
    1257|       const srcset = attrOf(tag as string, 'srcset');
    1258|       expect(srcset, `${page}: srcset`).toBeTruthy();
       |                                         ^
    1259|       const entries = (srcset as string)
    1260|         .split(',')

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 75 passed (76)
   Start at  21:50:50
   Duration  734ms (transform 153ms, setup 0ms, import 344ms, tests 518ms, environment 0ms)

EXIT=1
```

### 17. Canário F (sem a contenção de caminho em `insideUploads`): os testes de `renderVariant` e `responsiveImage` reprovam

```text

> haroldo-page@0.1.0 test
> vitest run tests/lib/images.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/lib/images.test.ts (17 tests | 2 failed) 282ms
     × caminho fora de /uploads/, .svg, .gif, arquivo ausente e variante 25ms
     × não sai de uploads/ com .., barra invertida nem prefixo parecido 16ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/lib/images.test.ts > responsiveImage: devolve só { src } > caminho fora de /uploads/, .svg, .gif, arquivo 
ausente e variante
AssertionError: /uploads/../outro/x.jpg: expected { Object (src, width, ...) } to deeply equal { src: 
'/uploads/../outro/x.jpg' }

- Expected
+ Received

  {
+   "height": 50,
    "src": "/uploads/../outro/x.jpg",
+   "width": 50,
  }

 ❯ tests/lib/images.test.ts:136:58
    134|       'https://exemplo.org/uploads/x.jpg',
    135|     ]) {
    136|       expect(await responsiveImage(src, publicDir), src).toEqual({ src…
       |                                                          ^
    137|     }
    138|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/lib/images.test.ts > renderVariant > não sai de uploads/ com .., barra invertida nem prefixo parecido
AssertionError: /uploads/_webp/..\x.jpg.w480.webp: expected Buffer[ 82, 73, 70, 70, 122, 0, …(131) ] to be undefined

- Expected:
undefined

+ Received:
Buffer [
  82,
  73,
  70,
  70,
  122,
  0,
  0,
  0,
  87,
  69,
  66,
  80,
  86,
  80,
  56,
  32,
  110,
  0,
  0,
  0,
  48,
  11,
  0,
  157,
  1,
  42,
  224,
  1,
  80,
  0,
  62,
  109,
  54,
  153,
  73,
  164,
  35,
  34,
  161,
  32,
  72,
  0,
  128,
  13,
  137,
  105,
  110,
  225,
  118,
  177,
  27,
  64,
  19,
  218,
  244,
  85,
  194,
  12,
  130,
  26,
  170,
  77,
  118,
  218,
  46,
  16,
  100,
  16,
  213,
  82,
  107,
  182,
  209,
  112,
  131,
  32,
  134,
  170,
  147,
  93,
  182,
  139,
  132,
  25,
  4,
  53,
  84,
  154,
  237,
  180,
  92,
  32,
  200,
  33,
  170,
  164,
  215,

 Test Files  1 failed (1)
      Tests  2 failed | 15 passed (17)
   Start at  22:02:00
   Duration  539ms (transform 35ms, setup 0ms, import 113ms, tests 282ms, environment 0ms)

  109,
  162,
  225,
  6,
  65,
  13,
  85,
  38,
  187,
  109,
  23,
  8,
  50,
  8,
  106,
  169,
  53,
  219,
  104,
  183,
  208,
  0,
  254,
  255,
  207,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
]

 ❯ tests/lib/images.test.ts:214:58
    212|       '/uploads/_webp/../uploads-x/y.jpg.w480.webp',
    213|     ]) {
    214|       expect(await renderVariant(publicDir, path), path).toBeUndefined…
       |                                                          ^
    215|     }
    216|     expect(await responsiveImage('/uploads/..\\x.jpg', publicDir)).toE…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯

EXIT=1
```

### 18. Canário G (sem a recursão de `listHtml`): o teste de `generateUploadVariants` reprova

```text

> haroldo-page@0.1.0 test
> vitest run tests/lib/images.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/lib/images.test.ts (17 tests | 1 failed) 221ms
     × gera só as variantes citadas, na largura certa, e ignora admin/ 82ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/lib/images.test.ts > generateUploadVariants > gera só as variantes citadas, na largura certa, e ignora 
admin/
AssertionError: expected 2 to be 3 // Object.is equality

- Expected
+ Received

- 3
+ 2

 ❯ tests/lib/images.test.ts:242:61
    240|         `<img src="${variantPath('/uploads/so-admin.jpg', 480)}">`,
    241|       );
    242|       expect(await generateUploadVariants(dist, publicDir)).toBe(3);
       |                                                             ^
    243|       expect(existsSync(join(dist, variantPath(nested, 480))), 'varian…
    244|         true,

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 16 passed (17)
   Start at  22:02:11
   Duration  477ms (transform 35ms, setup 0ms, import 112ms, tests 221ms, environment 0ms)

EXIT=1
```

### 19. Canário W (sem `console.warn`): o teste do arquivo ilegível reprova

```text

> haroldo-page@0.1.0 test
> vitest run tests/lib/images.test.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/lib/images.test.ts (15 tests | 1 failed) 209ms
     × devolve só { src } e avisa no log com o caminho e o motivo 8ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/lib/images.test.ts > responsiveImage: arquivo ilegível > devolve só { src } e avisa no log com o caminho 
e o motivo
AssertionError: expected "warn" to be called once, but got 0 times
 ❯ tests/lib/images.test.ts:172:20
    170|         src: '/uploads/quebrada.jpg',
    171|       });
    172|       expect(warn).toHaveBeenCalledOnce();
       |                    ^
    173|       expect(String(warn.mock.calls[0][0])).toContain('/uploads/quebra…
    174|     } finally {

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed (1)
      Tests  1 failed | 14 passed (15)
   Start at  21:50:58
   Duration  457ms (transform 33ms, setup 0ms, import 108ms, tests 209ms, environment 0ms)

EXIT=1
```

### 20. Canário D (`width + 1`): build

```text
21:50:00 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
21:50:00 [build] 22 page(s) built in 1.26s
21:50:00 [build] Complete!
EXIT=0
```

### 21. Canário D: `test:dist` reprova nomeando a rota

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (66 tests | 1 failed) 336ms
     × o retrato tem width/height do original e srcset com variantes existentes e o original por último 13ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > imagens de /uploads (RNF-01, Decisão 3) > o retrato tem width/height do 
original e srcset com variantes existentes e o original por último
AssertionError: index.html: width: expected '961' to be '960' // Object.is equality

Expected: "960"
Received: "961"

 ❯ tests/dist/site-gerado.test.ts:1254:64
    1252|         .find((candidate) => attrOf(candidate, 'src') === portraitSrc);
    1253|       expect(tag, `${page}: <img> do retrato`).toBeDefined();
    1254|       expect(attrOf(tag as string, 'width'), `${page}: width`).toBe(St…
       |                                                                ^
    1255|       expect(attrOf(tag as string, 'height'), `${page}: height`).toBe(…
    1256|       expect(attrOf(tag as string, 'sizes'), `${page}: sizes`).toBeDef…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 75 passed (76)
   Start at  21:50:02
   Duration  737ms (transform 132ms, setup 0ms, import 338ms, tests 515ms, environment 0ms)

EXIT=1
```

### 22. `npm ci` e hash SHA-256 do lock antes e depois

```text
ANTES:


Algorithm : SHA256
Hash      : 9606FE0D1F3601D4374C396AA4FC6A066EB9E685B3E7D67ED015E82BF3BE31B7





To address issues that do not require attention, run:
  npm audit fix

To address all issues (including breaking changes), run:
  npm audit fix --force

Run `npm audit` for details.
EXIT=0
DEPOIS:


Algorithm : SHA256
Hash      : 9606FE0D1F3601D4374C396AA4FC6A066EB9E685B3E7D67ED015E82BF3BE31B7




haroldo-page@0.1.0 S:\Projetos\academic_page\haroldo
+-- astro@7.2.10
| `-- sharp@0.35.5 deduped
+-- sharp@0.35.5
`-- wrangler@4.166.0
  `-- miniflare@5.20261119.0-beta
    `-- sharp@0.35.5 deduped

EXIT=0
```

### 23. `node scripts/auditar-dependencias.mjs`

```text
npm audit: {"info":0,"low":3,"moderate":20,"high":11,"critical":0,"total":34}
exceção aceita (desde 2026-12-02, ADR-0010): GHSA-37g9-w4hg-h9qr ws — só a cópia ws@8.21.0 do miniflare, que o wrangler fixa exata até o 4.170.0 (corrigida: 8.23.0); alcança só o wrangler dev local
exceção aceita (desde 2026-11-22, ADR-0010): GHSA-mrhx-c7xc-m3w5 zod — só as cópias zod@3.25.76 de tinacms/@tinacms/*; a linha 3 não tem correção (3.25.76 é a última 3.x) e o Tina pede ^3.24.2 até o CLI 4.0.5
aprovado: nenhum aviso high/critical fora das exceções.
EXIT=0
```

### 24. `npm run lint`

```text

> haroldo-page@0.1.0 lint
> eslint .

EXIT=0
```

### 25. `npm run format:check`

```text

> haroldo-page@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
EXIT=0
```

### 26. `npm run test:coverage`

```text

> haroldo-page@0.1.0 test:coverage
> vitest run --coverage


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo
      Coverage enabled with v8


 Test Files  28 passed (28)
      Tests  555 passed (555)
   Start at  22:02:44
   Duration  2.00s (transform 5.98s, setup 0ms, import 11.45s, tests 957ms, environment 4ms)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |     100 |    98.16 |     100 |     100 |                   
 src/lib           |     100 |    98.02 |     100 |     100 |                   
  images.ts        |     100 |    89.58 |     100 |     100 | 95,117,145-161    
  orcid.ts         |     100 |    98.41 |     100 |     100 | 147               
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 100% ( 524/524 )
Branches     : 98.16% ( 321/327 )
Functions    : 100% ( 145/145 )
Lines        : 100% ( 457/457 )
================================================================================
EXIT=0
```

### Verificação no navegador (orquestrador), 2026-12-02

Edge com a extensão; densidade de tela da máquina `devicePixelRatio = 1.25`. Método do iframe
(`box-sizing: content-box`, `innerWidth` conferido = largura pedida), 360, 768 e 1440 px, em `/`,
`/sobre/`, `/en/` e `/en/about/`. Retângulo do retrato `[left, top, width, height]` por
`getBoundingClientRect()` depois do `load` + 1,2 s.

**Contra a produção.** `npx astro preview` sobre o `dist/` do triage autoritativo do ciclo 2
(`triage2`, build das 21:55; repetido sobre o `triage3`, build das 22:05:59, depois da correção do ciclo 2: os 12 resultados abaixo se repetiram idênticos), comparado com `https://haroldo-page.and-near.workers.dev` (versão
anterior ao 080, medida no mesmo dia). `srcset` servido no 080:
`/uploads/_webp/profile.jpg.w480.webp 480w, /uploads/profile.jpg 960w`.

| Rota | Largura | Retângulo no `dist/` do 080 | Retângulo em produção | `currentSrc` no 080 |
|---|---|---|---|---|
| `/` | 360 | 40, 178, 144, 192 | 40, 178, 144, 192 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/` | 768 | 61, 131, 176, 235 | 61, 131, 176, 235 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/` | 1440 | 736, 168, 265, 354 | 736, 168, 265, 354 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/sobre/` | 360 | 40, 193, 160, 213 | 40, 193, 160, 213 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/sobre/` | 768 | 61, 200, 192, 256 | 61, 200, 192, 256 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/sobre/` | 1440 | 112, 355, 240, 320 | 112, 355, 240, 320 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/en/` | 360 | 40, 178, 144, 192 | 40, 178, 144, 192 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/en/` | 768 | 61, 131, 176, 235 | 61, 131, 176, 235 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/en/` | 1440 | 736, 168, 265, 354 | 736, 168, 265, 354 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/en/about/` | 360 | 40, 224, 160, 213 | 40, 224, 160, 213 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/en/about/` | 768 | 61, 200, 192, 256 | 61, 200, 192, 256 | `/uploads/_webp/profile.jpg.w480.webp` |
| `/en/about/` | 1440 | 112, 355, 240, 320 | 112, 355, 240, 320 | `/uploads/_webp/profile.jpg.w480.webp` |

Os 12 retângulos são iguais aos de produção: retrato igual, sem deslocamento de layout (`width`/`height`
já estavam no `<img>`, 960×1280, e continuam). Nas 12, o `<img>` carregou (`complete` e
`naturalWidth > 0`) a partir da variante `w480`. Não medido: densidade 2 ou 3, em que o maior candidato
passa a ser o original `/uploads/profile.jpg` (o mesmo arquivo servido hoje).

**No `astro dev` (O2 da revisão do ciclo 1).** Antes da correção (medido no ciclo 1):
`/uploads/_webp/profile.jpg.w480.webp` → 404 `text/html`, retrato com `naturalWidth = 0`. Depois da
correção do ciclo 1 (`astro:server:setup`): a variante responde **200 `image/webp`, 68356 bytes** (o
mesmo tamanho do arquivo de `dist/`), o retrato da Home carrega (`currentSrc` = `w480`,
`naturalWidth = 288`) e `/sobre/` responde 200. Uma variante inexistente
(`/uploads/_webp/nao-existe.jpg.w480.webp`) cai no `next()` e dá 404.

**Achado fora do plano (comportamento anterior ao 080):** no `astro dev`, qualquer caminho inexistente,
inclusive um de controle sem relação com variantes (`/uploads/nada-aqui.jpg`), abre o painel de erro do
Vite com o `src/lib/routes.ts`. O 404 de variante inexistente só repete isso.

**Contenção de caminho no `astro dev` (obrigatório do ciclo 2), sobre o código do ciclo 3.** `/og.png`
existe (200 `image/png`) e fica em `public/`, fora de `uploads/`. Tentativas de alcançá-lo pelo
middleware: `/uploads/_webp/..%5Cog.png.w480.webp` → 404; `/uploads/_webp/..%5C..%5Cpublic%5Cog.png.w480.webp`
→ 404; `/uploads/_webp/%2E%2E%2Fog.png.w480.webp` → 404. Controle positivo no mesmo servidor:
`/uploads/_webp/profile.jpg.w480.webp` → 200 `image/webp`, e o retrato da Home carregado (`naturalWidth = 288`).

### Produção (orquestrador), 2026-12-02

Push de `f3474c5..55dab07` para a `origin/main` (`a704274..55dab07`). Check-runs do SHA completo
`55dab076eb1a07f58c83af19f1c62bd2f1ca91e1` (`gh api .../commits/<sha>/check-runs`):

```
build-de-deploy|completed|success|2026-12-03T01:40:03Z
Workers Builds: haroldo-page|completed|success|2026-12-03T01:39:49Z
auditoria|completed|success|2026-12-03T01:38:25Z
qualidade|completed|success|2026-12-03T01:38:37Z
```

Workers Builds `9c449753-a0d0-45e9-bb95-70338e40c2cf`, Version ID `7b95a7d4-3d35-464b-b103-7d627090d58e`.
**Primeiro build com `sharp` no Linux do Workers Builds** (armadilha do plano): log lido pela API
(`/builds/builds/<id>/logs`, 192 linhas), filtrado por `images]|sem variantes|sharp|_webp|ERROR|Complete`:
`22 page(s) built`, `Complete!`, `+ /uploads/_webp/profile.jpg.w480.webp` no upload de assets e
`Success! Build completed.`; **nenhuma** linha `[images] ...: sem variantes` (o aviso do ciclo 1).

Produção (`curl` em `https://haroldo-page.and-near.workers.dev`): `/`, `/sobre/`, `/en/` e `/en/about/`
servem o retrato com `srcset="/uploads/_webp/profile.jpg.w480.webp 480w, /uploads/profile.jpg 960w"` e o
`sizes` do plano; `/uploads/_webp/profile.jpg.w480.webp` responde `200 image/webp 68356`, com SHA-256
`03d312dbbf7cda56161ef61788462030302c5b422b0273734f71e84bfebd6d43`, **igual** ao do arquivo gerado no
Windows (`dist/uploads/_webp/profile.jpg.w480.webp` do `triage3`).
