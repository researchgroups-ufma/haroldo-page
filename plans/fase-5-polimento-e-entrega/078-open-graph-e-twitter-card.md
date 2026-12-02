# Plano 078 — Open Graph, Twitter card e a imagem fixa `public/og.png` (RF-30, Decisões 1 e 9)

**Status:** DONE
**RFs cobertos:** **RF-30** (Open Graph e Twitter card com uma `og:image` fixa); sabatina "Lacunas da auditoria de qualidade", Decisões 1 e 9; §12 fase 5, item "SEO completo" (fecha com 075, 076 e 077 — o último dos quatro marca a caixa)
**Depende de:** nenhum em código; a ordem o põe depois do 077 para o `og:description` já sair por página
**Modelo recomendado:** sonnet
**Agente recomendado:** implementer
**Executável por:** agente; a aprovação visual da imagem (orquestrador + stakeholder) e a conferência em produção são do orquestrador
**PRD:** `S:\Projetos\academic_page\haroldo\PRD.md`
**Projeto:** `S:\Projetos\academic_page\haroldo`

## Objetivo

Toda página traz `og:title`, `og:type`, `og:url`, `og:description`, `og:image` e
`twitter:card=summary_large_image`, com o `og:image` apontando, por URL absoluta, para a mesma
`public/og.png` (PNG 1200×630 com nome, cargo e UFMA), gerada uma vez, versionada, e com o método de
geração registrado na Evidência para poder ser refeita.

## Arquivos afetados

- `public/og.png` — arquivo novo, binário
- `src/layouts/BaseLayout.astro` — as seis `<meta>` no `<head>`; cabeçalho §10.1 (a nota "só o Open Graph fica para a fase 5" sai)
- `tests/dist/site-gerado.test.ts` — `describe` novo

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. O HTML-modelo da imagem e o comando de captura ficam no scratchpad e entram **por
> inteiro** na Evidência; não vão para o repositório.

## Contexto necessário

**Decisão 1:** uma imagem só, 1200×630, com nome, cargo e UFMA, gerada uma vez e versionada; toda
página usa a mesma, inclusive as EN (o texto da imagem fica em português). **Decisão 9:**
`twitter:card` = `summary_large_image`; imagem em `public/og.png`, PNG 1200×630.

**Os valores das tags**, no `<head>` do `BaseLayout.astro` (depois do `<meta name="description">`,
linha 86); as variáveis já existem no frontmatter:
- `<meta property="og:title" content={pageTitle} />`
- `<meta property="og:type" content="website" />` — valor técnico, igual em toda página
- `<meta property="og:url" content={canonical} />` — **só quando há canonical** (ver abaixo)
- `<meta property="og:description" content={description} />`
- `<meta property="og:image" content={absolute('/og.png')} />` — `absolute` é a função da linha 69, a
  partir de `siteConfig.siteUrl`; muda sozinha quando a Q-05 trocar o domínio
- `<meta name="twitter:card" content="summary_large_image" />` — `name`, não `property`

O Twitter/X lê `og:title`, `og:description` e `og:image` quando faltam as `twitter:*`; não
acrescente outras tags.

**Interpretação a confirmar pelo orquestrador antes do despacho — `og:url` nas 404.** O RF-30 diz
"dada qualquer rota". As duas 404 não têm canonical (decisão 9 do fatiamento da fase 4: a 404 é
servida em qualquer caminho), e o `og:url` é a URL canônica do objeto. O plano segue o precedente:
**as 404 levam as outras cinco tags e não levam `og:url`**, e o teste afirma as duas coisas. Se o
orquestrador preferir outra leitura, ele a escreve aqui antes de despachar.
**Confirmada pelo orquestrador em 2026-12-02:** as 404 ficam sem `og:url`.

**A imagem.** Conteúdo (proposta do fatiamento; o stakeholder aprova a imagem antes do DONE):
- linha 1, grande: `Haroldo Lima Junior` (`siteConfig.shortTitle`, `src/lib/config.ts:42`);
- linha 2: `Professor Adjunto A · Departamento de Física` (`content/perfil/index.md`, `cargo` e
  `departamento`);
- linha 3: `Universidade Federal do Maranhão (UFMA)`.

Visual pela identidade (`docs/identidade-visual.md` §2 e §3; tokens em `src/styles/global.css:20-32`):
fundo `#efedea` (`papel`), texto `#111112` (`tinta`), linhas 2 e 3 em `#5a5754` (`secundario`);
linha 1 em Archivo peso 300 com o espaçamento do `text-display-1` (`letter-spacing: -0.035em`,
`line-height: 1`), cerca de 96 px; linhas 2 e 3 em `'Helvetica Neue', Helvetica, Arial, sans-serif`,
cerca de 32 px; alinhado à esquerda, margem de 80 px, bloco de texto na metade de baixo.

> **Decisão do stakeholder em 2026-12-02 (antes do despacho), substitui a composição acima:** o bloco
> de texto fica **centralizado** na horizontal e na vertical (`text-align: center`), com tipos,
> tamanhos e cores inalterados. Motivo: o WhatsApp pode recortar a miniatura em quadrado pelo centro,
> e o bloco à esquerda perderia o começo das linhas. O stakeholder viu e aprovou as duas prévias
> (`og-preview-078.png`, à esquerda, e `og-preview-078-centralizado.png`, centralizada) geradas pelo
> orquestrador por este mesmo método. O HTML-modelo aprovado é
> `C:\Users\andne\AppData\Local\Temp\claude\61fafbdd38f56936\4c479e6c-b5a4-429e-a1f9-3d44930b796b\scratchpad\og-preview\og-centro.html`.
> O nome em 96 px ainda passa dos 630 px do recorte quadrado; o stakeholder aceitou assim.

**Método de geração** (o `sharp`/librsvg usaria fontes do sistema, não a Archivo do `@fontsource`;
por isso a captura é feita por navegador headless):
1. Um HTML no scratchpad, 1200×630, `margin: 0`, com a Archivo 300 **embutida em base64** num
   `@font-face` (`src: url(data:font/woff2;base64,…)`), lida de
   `node_modules/@fontsource/archivo/files/archivo-latin-300-normal.woff2`. Não aponte para
   `file:///`: o Chromium bloqueia fonte de `file://` por CORS e cairia em Arial sem avisar.
2. Captura com o Edge headless desta máquina (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`,
   que existe; o executor roda o comando, isto não é verificação de navegador):
   `& $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=5000 --screenshot="<scratch>\og.png" "file:///<scratch>/og.html"`
3. Confira as dimensões lendo o cabeçalho PNG (bytes 16–23 do IHDR, largura e altura big-endian) e
   copie para `public/og.png`. Se não sair 1200×630, pare e reporte.
4. Na Evidência: o HTML inteiro (com o base64 abreviado para os 40 primeiros caracteres e a
   indicação do arquivo de origem), o comando exato, a saída das dimensões e o tamanho em bytes.

**Armadilhas:**
- O `robots.txt` está em `Disallow: /` até a Q-05, e o robô do X/Twitter respeita o `robots.txt`: a
  prévia de compartilhamento em validadores de terceiros **pode não aparecer** enquanto isso. A
  conferência deste plano é a das tags e a da imagem servida; a prévia real fica para o plano 085.
- `tests/dist/i18n.test.ts` (M-07) lê `meta[content]`: o `og:title` e o `og:description` das rotas
  EN não podem trazer valor do dicionário `pt`. Hoje eles repetem `<title>` e description, que já
  passam.
- O Astro escapa atributo com `&amp;`/`&quot;` (`node_modules/astro/dist/runtime/server/render/util.js:14`).

**Asserções** (`describe('Open Graph e Twitter card (RF-30, Decisões 1 e 9)')`), sobre todo `.html`
fora de `admin/`, com o esperado vindo do próprio `<head>` só para os valores que espelham outra tag,
e de `siteConfig` para a imagem:
1. exatamente uma de cada: `og:title`, `og:type`, `og:description`, `og:image`, `twitter:card`;
2. `og:title` = texto do `<title>`; `og:description` = `content` do `<meta name="description">`;
   `og:type` = `website`; `twitter:card` = `summary_large_image`;
3. `og:image` = `new URL('/og.png', siteConfig.siteUrl).href` em todas;
4. fora das 404, exatamente um `og:url`, igual ao `href` do canonical; nas duas 404, nenhum `og:url`;
5. `dist/og.png` existe, começa pela assinatura PNG e o IHDR diz 1200×630.

**Regras de código:** `plans/fase-5-polimento-e-entrega/README.md`, seção "Regras de código".

## Passos

1. HTML-modelo, captura e conferência das dimensões; cópia para `public/og.png` → verify: comando e saída das dimensões colados.
2. As seis tags no `BaseLayout.astro` → verify: `npm run build:pipeline` colado.
3. Asserções 1–5 → verify: `npm run test:dist` colado.
4. Canário A: troque `og:image` por `absolute('/og.jpg')` e refaça o build → a asserção 3 reprova; desfaça e refaça → verify: saídas coladas.
5. Canário B: emita `og:url` também quando não há canonical (`canonical ?? ''`) e refaça o build → a asserção 4 reprova nas 404; desfaça e refaça → verify: saídas coladas.
6. O `<head>` de `/`, `/en/teaching/` e `/404.html` com as tags novas → verify: trecho colado.
7. Portão → verify: `npm run lint`, `npm run format:check`, `npm run test:coverage` colados.

**Do orquestrador:** antes do DONE, abrir `public/og.png` e mostrá-la ao stakeholder, registrando a
aprovação (ou as trocas pedidas, que reabrem o passo 1). Depois do push e do Workers Builds verde:
`curl.exe -sI https://haroldo-page.and-near.workers.dev/og.png` (200, `content-type: image/png`) e o
`<head>` de uma rota em produção, colados.

## Critérios de aceitação

- [x] `public/og.png` PNG 1200×630, com método de geração completo na Evidência
- [x] As seis tags no `<head>`, com os valores da lista; 404 sem `og:url` (interpretação confirmada pelo orquestrador)
- [x] Asserções 1–5 verdes; canários A e B vermelhos
- [x] Imagem aprovada pelo stakeholder (orquestrador)
- [x] `og.png` servida em produção com 200 (orquestrador)
- [x] `lint`, `format:check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada

## Evidência

### 1. Método de geração da imagem (passo 1)

HTML-modelo aprovado (cópia de `scratchpad\og-preview\og-centro.html`, sem alteração). O base64 da Archivo 300 foi abreviado para os 40 primeiros caracteres; origem: `node_modules/@fontsource/archivo/files/archivo-latin-300-normal.woff2`.

Arquivo-fonte: `og.html`

```text
<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
@font-face{font-family:"Archivo";font-weight:300;src:url(data:font/woff2;base64,d09GMgABAAAAADhsABAAAAAAn0AAADgKAAEAAAAA...) format("woff2");}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#efedea;}
.box{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;}
h1{margin:0 0 36px;font-family:"Archivo",sans-serif;font-weight:300;font-size:96px;letter-spacing:-0.035em;line-height:1;color:#111112;}
p{margin:0;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;font-size:32px;line-height:1.35;color:#5a5754;}
</style></head><body><div class="box"><h1>Haroldo Lima Junior</h1>
<p>Professor Adjunto A · Departamento de Física</p>
<p>Universidade Federal do Maranhão (UFMA)</p></div></body></html>
```

Comando de captura (`Start-Process -Wait`, com `--user-data-dir` próprio, como a prévia aprovada; o `&` direto do plano devolveu antes de o Edge gravar o arquivo).

Arquivo-fonte: `comando.txt`

```text
Start-Process -Wait -FilePath "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" -ArgumentList --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=5000 --user-data-dir=C:\Users\andne\AppData\Local\Temp\claude\61fafbdd38f56936\4c479e6c-b5a4-429e-a1f9-3d44930b796b\scratchpad\078\edge-profile --screenshot=C:\Users\andne\AppData\Local\Temp\claude\61fafbdd38f56936\4c479e6c-b5a4-429e-a1f9-3d44930b796b\scratchpad\078\og.png file:///C:/Users/andne/AppData/Local/Temp/claude/61fafbdd38f56936/4c479e6c-b5a4-429e-a1f9-3d44930b796b/scratchpad/078/og.html
```

Dimensões (IHDR), bytes e SHA-256 de `public/og.png`, comparados com a prévia aprovada (`og-centro.png`).

Arquivo-fonte: `og-dados.txt`

```text
bytes 32720 sha256 095d1f4b18884ce0b87de21387e9d502d7e9c2de53dba92bb584fab6a9911a8e IHDR 1200 x 630
aprovada sha256 095d1f4b18884ce0b87de21387e9d502d7e9c2de53dba92bb584fab6a9911a8e igual: True
```

### 2. Vermelho antes do build (`npm run test:dist` com as asserções novas e o `dist/` anterior, sem as tags)

Saída literal.

Arquivo-fonte: `red-antes-do-build.txt`

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (64 tests | 5 failed) 276ms
     × toda página fora de admin/ tem exatamente uma de cada tag 6ms
     × og:title e og:description espelham <title> e a description; og:type e twitter:card são fixos 2ms
     × og:image é a URL absoluta de /og.png em toda página 1ms
     × og:url é igual ao canonical fora das 404 e não existe nas duas 404 0ms
     × dist/og.png é um PNG de 1200x630 0ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > toda página fora de admin/ 
tem exatamente uma de cada tag
AssertionError: \404.html: og:title: expected +0 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 0

 ❯ tests/dist/site-gerado.test.ts:1170:86
    1168|       const html = readFileSync(file, 'utf-8');
    1169|       for (const key of ['og:title', 'og:type', 'og:description', 'og:…
    1170|         expect(metaValues(html, key).length, `${file.replace(distDir, …
       |                                                                                      ^
    1171|       }
    1172|     }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/5]⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > og:title e og:description 
espelham <title> e a description; og:type e twitter:card são fixos
AssertionError: \404.html: og:title: expected [] to deeply equal [ Array(1) ]

- Expected
+ Received

- [
-   "Página não encontrada — Haroldo Lima Junior",
- ]
+ []

 ❯ tests/dist/site-gerado.test.ts:1179:66
    1177|       const html = readFileSync(file, 'utf-8');
    1178|       const route = file.replace(distDir, '');
    1179|       expect(metaValues(html, 'og:title'), `${route}: og:title`).toEqu…
       |                                                                  ^
    1180|       expect(metaValues(html, 'og:description'), `${route}: og:descrip…
    1181|         metaValues(html, 'description'),

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/5]⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > og:image é a URL absoluta 
de /og.png em toda página
AssertionError: \404.html: expected [] to deeply equal [ Array(1) ]

- Expected
+ Received

- [
-   "https://haroldo-page.and-near.workers.dev/og.png",
- ]
+ []

 ❯ tests/dist/site-gerado.test.ts:1193:94
    1191|     const expected = new URL('/og.png', siteConfig.siteUrl).href;
    1192|     for (const file of files) {
    1193|       expect(metaValues(readFileSync(file, 'utf-8'), 'og:image'), file…
       |                                                                                              ^
    1194|         expected,
    1195|       ]);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/5]⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > og:url é igual ao 
canonical fora das 404 e não existe nas duas 404
AssertionError: \404.html: canonical: expected undefined to be defined
 ❯ tests/dist/site-gerado.test.ts:1211:50
    1209|       } else {
    1210|         const canonical = /<link rel="canonical" href="([^"]*)"/.exec(…
    1211|         expect(canonical, `${route}: canonical`).toBeDefined();
       |                                                  ^
    1212|         expect(urls, `${route}: og:url`).toEqual([decodeAttr(canonical…
    1213|         withUrl += 1;

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/5]⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > dist/og.png é um PNG de 
1200x630
AssertionError: dist/og.png ausente: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ tests/dist/site-gerado.test.ts:1222:53
    1220|   it('dist/og.png é um PNG de 1200x630', () => {
    1221|     const path = join(distDir, 'og.png');
    1222|     expect(existsSync(path), 'dist/og.png ausente').toBe(true);
       |                                                     ^
    1223|     const bytes = readFileSync(path);
    1224|     expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[5/5]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  5 failed | 69 passed (74)
   Start at  15:59:45
   Duration  650ms (transform 152ms, setup 0ms, import 291ms, tests 462ms, environment 0ms)

EXIT=1
```

### 3. Build e asserções verdes (estado final)

`npm run build:pipeline` (saída literal, com a listagem de carimbos; `dist/og.png` e `public/og.png` com 32720 bytes).

Arquivo-fonte: `build.txt`

```text

> haroldo-page@0.1.0 build:pipeline
> vitest run tests/content && tinacms build --skip-cloud-checks && astro check && astro build


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  7 passed (7)
      Tests  166 passed (166)
   Start at  16:15:00
   Duration  1.05s (transform 1.94s, setup 0ms, import 3.16s, tests 124ms, environment 1ms)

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
16:15:33 [content] Syncing content
16:15:33 [content] Synced content
16:15:33 [types] Generated 441ms
16:15:33 [check] Getting diagnostics for Astro files in S:\Projetos\academic_page\haroldo...
Result (117 files): 
- 0 errors
- 0 warnings
- 0 hints

16:15:44 [content] Syncing content
16:15:44 [content] Synced content
16:15:44 [types] Generated 437ms
16:15:44 [build] output: "static"
16:15:44 [build] mode: "static"
16:15:44 [build] directory: S:\Projetos\academic_page\haroldo\dist\
16:15:44 [build] Collecting build info...
16:15:44 [build] ✓ Completed in 479ms.
16:15:44 [build] Building static entrypoints...
16:15:44 [WARN] [vite] [lightningcss minify] 'global' is not recognized as a valid pseudo-class. Did you mean '::global' (pseudo-element) or is this a typo?
25 |  }
26 |  
27 |  .carrossel[data-astro-cid-bkddzv6o]:not(:global(.pronto)) .miniatura[data-astro-cid-bkddzv6o] {
   |                                                  ^
28 |    opacity: 1;
29 |  }
16:15:44 [vite] ✓ built in 405ms
16:15:45 [vite] ✓ built in 79ms
16:15:45 [build] Rearranging server assets...

 generating static routes 
16:15:45   ├─ /404.html (+12ms) 
16:15:45   ├─ /en/404/index.html (+3ms) 
16:15:45   ├─ /en/about/index.html (+6ms) 
16:15:45   ├─ /en/outreach/ifma-pedreiras/index.html (+3ms) 
16:15:45   ├─ /en/outreach/ufma-bacabal/index.html (+1ms) 
16:15:45   ├─ /en/outreach/index.html (+4ms) 
16:15:45   ├─ /en/publications/index.html (+6ms) 
16:15:45   ├─ /en/research/index.html (+5ms) 
16:15:45   ├─ /en/teaching/fisica-moderna/index.html (+14ms) 
16:15:45   ├─ /en/teaching/mecanica-classica/index.html (+3ms) 
16:15:45   ├─ /en/teaching/index.html (+6ms) 
16:15:45   ├─ /en/index.html (+18ms) 
16:15:45   ├─ /ensino/fisica-moderna/index.html (+2ms) 
16:15:45   ├─ /ensino/mecanica-classica/index.html (+2ms) 
16:15:45   ├─ /ensino/index.html (+3ms) 
16:15:45   ├─ /extensao/ifma-pedreiras/index.html (+2ms) 
16:15:45   ├─ /extensao/ufma-bacabal/index.html (+1ms) 
16:15:45   ├─ /extensao/index.html (+2ms) 
16:15:45   ├─ /pesquisa/index.html (+2ms) 
16:15:45   ├─ /publicacoes/index.html (+3ms) 
16:15:45   ├─ /sobre/index.html (+4ms) 
16:15:45   ├─ /index.html (+3ms) 
16:15:45 ✓ Completed in 146ms.

16:15:45 [build] ✓ Completed in 693ms.
16:15:45 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
16:15:45 [build] 22 page(s) built in 1.20s
16:15:45 [build] Complete!
EXIT=0

FullName                                          Length LastWriteTime      
--------                                          ------ -------------      
S:\Projetos\academic_page\haroldo\dist\og.png      32720 02/12/2026 15:59:14
S:\Projetos\academic_page\haroldo\dist\index.html   9395 02/12/2026 16:15:45
S:\Projetos\academic_page\haroldo\dist\404.html    10374 02/12/2026 16:15:45
S:\Projetos\academic_page\haroldo\public\og.png    32720 02/12/2026 15:59:14
```

`npm run test:dist`.

Arquivo-fonte: `test-dist.txt`

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo


 Test Files  2 passed (2)
      Tests  74 passed (74)
   Start at  16:15:46
   Duration  642ms (transform 140ms, setup 0ms, import 275ms, tests 493ms, environment 0ms)

EXIT=0
```

### 4. `<head>` de `/`, `/en/teaching/` e `/404.html` (passo 6)

`grep -o` sobre `dist/index.html`, `dist/en/teaching/index.html` e `dist/404.html` (a 404 sem `og:url`).

Arquivo-fonte: `head.txt`

```text
== dist/index.html
<meta name="description" content="Site acadêmico do Prof. Haroldo Cilas Duarte Lima Junior, Professor Adjunto A do Departamento de Física da UFMA.">
<meta property="og:title" content="Prof. Haroldo C. D. Lima Junior">
<meta property="og:type" content="website">
<meta property="og:url" content="https://haroldo-page.and-near.workers.dev/">
<meta property="og:description" content="Site acadêmico do Prof. Haroldo Cilas Duarte Lima Junior, Professor Adjunto A do Departamento de Física da UFMA.">
<meta property="og:image" content="https://haroldo-page.and-near.workers.dev/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://haroldo-page.and-near.workers.dev/">
== dist/en/teaching/index.html
<meta name="description" content="Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials.">
<meta property="og:title" content="Teaching — Haroldo Lima Junior">
<meta property="og:type" content="website">
<meta property="og:url" content="https://haroldo-page.and-near.workers.dev/en/teaching/">
<meta property="og:description" content="Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials.">
<meta property="og:image" content="https://haroldo-page.and-near.workers.dev/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://haroldo-page.and-near.workers.dev/en/teaching/">
== dist/404.html
<meta name="description" content="Página não encontrada no site do Prof. Haroldo Lima Junior, com a lista de todas as páginas do site.">
<meta property="og:title" content="Página não encontrada — Haroldo Lima Junior">
<meta property="og:type" content="website">
<meta property="og:description" content="Página não encontrada no site do Prof. Haroldo Lima Junior, com a lista de todas as páginas do site.">
<meta property="og:image" content="https://haroldo-page.and-near.workers.dev/og.png">
<meta name="twitter:card" content="summary_large_image">
```

### 5. Canários (cada um com build novo e `test:dist`; `BaseLayout.astro` e `public/og.png` desfeitos por edição/cópia, nunca por `git checkout`)

Canário A (asserção 3): `og:image` com `absolute('/og.jpg')`. `test:dist`:

Arquivo-fonte: `canarioA-test.txt`

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (64 tests | 1 failed) 296ms
     × og:image é a URL absoluta de /og.png em toda página 7ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > og:image é a URL absoluta 
de /og.png em toda página
AssertionError: \404.html: expected [ Array(1) ] to deeply equal [ Array(1) ]

- Expected
+ Received

  [
-   "https://haroldo-page.and-near.workers.dev/og.png",
+   "https://haroldo-page.and-near.workers.dev/og.jpg",
  ]

 ❯ tests/dist/site-gerado.test.ts:1193:94
    1191|     const expected = new URL('/og.png', siteConfig.siteUrl).href;
    1192|     for (const file of files) {
    1193|       expect(metaValues(readFileSync(file, 'utf-8'), 'og:image'), file…
       |                                                                                              ^
    1194|         expected,
    1195|       ]);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 73 passed (74)
   Start at  16:02:04
   Duration  638ms (transform 131ms, setup 0ms, import 278ms, tests 469ms, environment 0ms)

EXIT=1
```

Build do canário A:

Arquivo-fonte: `canarioA-build-exit.txt`

```text
16:02:02 [build] 22 page(s) built in 1.25s
EXIT=0
```

Canário B (asserção 4): `og:url` com `canonical ?? ''`, emitido também nas 404. `test:dist`:

Arquivo-fonte: `canarioB-test.txt`

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (64 tests | 1 failed) 293ms
     × og:url é igual ao canonical fora das 404 e não existe nas duas 404 6ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > og:url é igual ao 
canonical fora das 404 e não existe nas duas 404
AssertionError: \404.html: og:url na 404: expected 1 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 1

 ❯ tests/dist/site-gerado.test.ts:1207:56
    1205|       const urls = metaValues(html, 'og:url');
    1206|       if (is404(file)) {
    1207|         expect(urls.length, `${route}: og:url na 404`).toBe(0);
       |                                                        ^
    1208|         without += 1;
    1209|       } else {

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 73 passed (74)
   Start at  16:03:03
   Duration  630ms (transform 127ms, setup 0ms, import 274ms, tests 467ms, environment 0ms)

EXIT=1
```

Build do canário B:

Arquivo-fonte: `canarioB-build-exit.txt`

```text
16:03:01 [build] 22 page(s) built in 1.27s
EXIT=0
```

Canário C (asserção 1): `<meta property="og:type">` duplicada. `test:dist`:

Arquivo-fonte: `canarioC-test.txt`

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (64 tests | 2 failed) 297ms
     × toda página fora de admin/ tem exatamente uma de cada tag 6ms
     × og:title e og:description espelham <title> e a description; og:type e twitter:card são fixos 3ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > toda página fora de admin/ 
tem exatamente uma de cada tag
AssertionError: \404.html: og:type: expected 2 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 2

 ❯ tests/dist/site-gerado.test.ts:1170:86
    1168|       const html = readFileSync(file, 'utf-8');
    1169|       for (const key of ['og:title', 'og:type', 'og:description', 'og:…
    1170|         expect(metaValues(html, key).length, `${file.replace(distDir, …
       |                                                                                      ^
    1171|       }
    1172|     }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > og:title e og:description 
espelham <title> e a description; og:type e twitter:card são fixos
AssertionError: \404.html: og:type: expected [ 'website', 'website' ] to deeply equal [ 'website' ]

- Expected
+ Received

  [
    "website",
+   "website",
  ]

 ❯ tests/dist/site-gerado.test.ts:1183:64
    1181|         metaValues(html, 'description'),
    1182|       );
    1183|       expect(metaValues(html, 'og:type'), `${route}: og:type`).toEqual…
       |                                                                ^
    1184|       expect(metaValues(html, 'twitter:card'), `${route}: twitter:card…
    1185|         'summary_large_image',

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  2 failed | 72 passed (74)
   Start at  16:04:03
   Duration  645ms (transform 138ms, setup 0ms, import 286ms, tests 473ms, environment 0ms)

EXIT=1
```

Build do canário C:

Arquivo-fonte: `canarioC-build-exit.txt`

```text
16:04:01 [build] 22 page(s) built in 1.27s
EXIT=0
```

Canário D (asserção 2): `og:description` com valor fixo `x`. `test:dist`:

Arquivo-fonte: `canarioD-test.txt`

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (64 tests | 1 failed) 305ms
     × og:title e og:description espelham <title> e a description; og:type e twitter:card são fixos 7ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > og:title e og:description 
espelham <title> e a description; og:type e twitter:card são fixos
AssertionError: \404.html: og:description: expected [ 'x' ] to deeply equal [ Array(1) ]

- Expected
+ Received

  [
-   "Página não encontrada no site do Prof. Haroldo Lima Junior, com a lista de todas as páginas do site.",
+   "x",
  ]

 ❯ tests/dist/site-gerado.test.ts:1180:78
    1178|       const route = file.replace(distDir, '');
    1179|       expect(metaValues(html, 'og:title'), `${route}: og:title`).toEqu…
    1180|       expect(metaValues(html, 'og:description'), `${route}: og:descrip…
       |                                                                              ^
    1181|         metaValues(html, 'description'),
    1182|       );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 73 passed (74)
   Start at  16:05:04
   Duration  643ms (transform 134ms, setup 0ms, import 282ms, tests 480ms, environment 0ms)

EXIT=1
```

Build do canário D:

Arquivo-fonte: `canarioD-build-exit.txt`

```text
16:05:02 [build] 22 page(s) built in 1.28s
EXIT=0
```

Canário E (asserção 5): cópia de `public/og.png` com 1 byte do IHDR alterado (largura 1200 -> 1201), restaurada depois pela cópia original (SHA-256 conferido no relatório). `test:dist`:

Arquivo-fonte: `canarioE-test.txt`

```text

> haroldo-page@0.1.0 test:dist
> vitest run -c vitest.dist.config.ts


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo

 ❯ tests/dist/site-gerado.test.ts (64 tests | 1 failed) 314ms
     × dist/og.png é um PNG de 1200x630 6ms
node.exe : 
No linha:1 caractere:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  tests/dist/site-gerado.test.ts > Open Graph e Twitter card (RF-30, Decisões 1 e 9) > dist/og.png é um PNG de 
1200x630
AssertionError: largura: expected 1201 to be 1200 // Object.is equality

- Expected
+ Received

- 1200
+ 1201

 ❯ tests/dist/site-gerado.test.ts:1226:47
    1224|     expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0…
    1225|     expect(bytes.subarray(12, 16).toString('latin1')).toBe('IHDR');
    1226|     expect(bytes.readUInt32BE(16), 'largura').toBe(1200);
       |                                               ^
    1227|     expect(bytes.readUInt32BE(20), 'altura').toBe(630);
    1228|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯


 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 73 passed (74)
   Start at  16:06:04
   Duration  659ms (transform 158ms, setup 0ms, import 293ms, tests 493ms, environment 0ms)

EXIT=1
```

Build do canário E:

Arquivo-fonte: `canarioE-build-exit.txt`

```text
16:06:02 [build] 22 page(s) built in 1.27s
EXIT=0
```

### 6. Portão (depois da última edição de código, e do build final da seção 3)

`npm run lint`.

Arquivo-fonte: `lint.txt`

```text

> haroldo-page@0.1.0 lint
> eslint .

EXIT=0
```

`npm run format:check`.

Arquivo-fonte: `format.txt`

```text

> haroldo-page@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
EXIT=0
```

`npm run test:coverage`.

Arquivo-fonte: `coverage.txt`

```text

> haroldo-page@0.1.0 test:coverage
> vitest run --coverage


 RUN  v4.1.11 S:/Projetos/academic_page/haroldo
      Coverage enabled with v8


 Test Files  27 passed (27)
      Tests  538 passed (538)
   Start at  16:14:56
   Duration  1.76s (transform 5.10s, setup 0ms, import 9.88s, tests 490ms, environment 4ms)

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

### 7. Arquivos tocados

`file`, mojibake, contagem de linhas (`BaseLayout.astro` passa de 150 linhas, aceito pelo PRD v0.1.71) e `git status`/`git diff --stat` (o plano consta como modificado por causa desta Evidência e das decisões do orquestrador anteriores ao despacho).

Arquivo-fonte: `final-checks.txt`

```text
--- file
src/layouts/BaseLayout.astro:   JavaScript source, Unicode text, UTF-8 text
tests/dist/site-gerado.test.ts: JavaScript source, Unicode text, UTF-8 text
public/og.png:                  PNG image data, 1200 x 630, 8-bit/color RGB, non-interlaced
--- mojibake (esperado 0 por arquivo)
src/layouts/BaseLayout.astro: 0
tests/dist/site-gerado.test.ts: 0
--- wc -l
  161 src/layouts/BaseLayout.astro
 1229 tests/dist/site-gerado.test.ts
 1390 total
--- git status
 M plans/fase-5-polimento-e-entrega/078-open-graph-e-twitter-card.md
 M src/layouts/BaseLayout.astro
 M tests/dist/site-gerado.test.ts
?? public/og.png
--- git diff --stat
 src/layouts/BaseLayout.astro   | 23 ++++++++----
 tests/dist/site-gerado.test.ts | 84 +++++++++++++++++++++++++++++++++++++++++-
 2 files changed, 99 insertions(+), 8 deletions(-)
```

### Correções do ciclo 1

- `src/layouts/BaseLayout.astro`: o comentário das tags passou a citar `RF-30, sabatina "Lacunas da auditoria de qualidade", Decisões 1 e 9` (item 1 da revisão); o `prettier --write` quebrou a linha longa em bloco `{ /* ... */ }`.
- Blocos recapturados depois da edição: seção 3 (`build.txt`, `test-dist.txt`), seção 4 (`head.txt`), seção 6 (`lint.txt`, `format.txt`, `coverage.txt`) e seção 7 (`final-checks.txt`). Os canários da seção 5 não foram refeitos: a mudança é só de comentário.

### 8. O que NÃO foi rodado

- Aprovação final da imagem pelo stakeholder e abertura de `public/og.png` (orquestrador).
- `curl` do `/og.png` e do `<head>` em produção, push, Workers Builds e CI (orquestrador).
- Verificação independente pelo `triage-runner` e revisão pelo `code-reviewer`.
- `node scripts/auditar-dependencias.mjs` (portão do `triage-runner`).
- Nenhuma prévia de compartilhamento em validador de terceiros (o `robots.txt` está em `Disallow: /`).

### Do orquestrador (2026-12-02)

**Imagem.** O stakeholder viu as duas prévias (bloco à esquerda e centralizado, geradas pelo método deste plano)
e aprovou a **centralizada** antes do despacho (decisão registrada na seção "A imagem"). O `public/og.png`
tem o SHA-256 da prévia aprovada (`095d1f4b…1a8e`), e o corpo servido em produção também (bloco abaixo).
A prévia real de compartilhamento fica para depois da Q-05 (plano 085), com o `robots.txt` ainda em `Disallow: /`.

Verificação independente (`triage-runner`, depois da última edição do ciclo 1): `lint`, `format:check`,
`test:coverage` (538), `build:pipeline`, `test:dist` (74) e o portão `node scripts/auditar-dependencias.mjs`,
todos `EXIT=0` (`scratchpad\078-triage2\`). Revisão: REPROVADO no ciclo 0 (comentário citava "Decisões 1 e 9"
sem a sabatina, num arquivo em que "Decisão 9" já tinha outro sentido), APROVADO no ciclo 1. Trabalho e push em
`6b19dc3`.

**CI no SHA empurrado (`6b19dc3`):**

```
$ gh api repos/researchgroups-ufma/haroldo-page/commits/6b19dc3d05cbca924f1198cd35d6c9557227a0ff/check-runs
build-de-deploy	completed	success	2026-12-02T19:30:15Z
Workers Builds: haroldo-page	completed	success	2026-12-02T19:29:46Z
qualidade	completed	success	2026-12-02T19:27:50Z
auditoria	completed	success	2026-12-02T19:26:51Z
```

**Produção** (`curl` no Git Bash; a 404 medida num caminho inexistente, que é o que o visitante recebe):

```
# 2026-12-02 16:30:50 -0300 — produção, HEAD 6b19dc3
$ curl.exe -sI https://haroldo-page.and-near.workers.dev/og.png
HTTP/1.1 200 OK
Content-Type: image/png
$ sha256 do corpo servido
095d1f4b18884ce0b87de21387e9d502d7e9c2de53dba92bb584fab6a9911a8e *-
$ <head> de / (og:*, twitter:*)
<meta property="og:title" content="Prof. Haroldo C. D. Lima Junior">
<meta property="og:type" content="website">
<meta property="og:url" content="https://haroldo-page.and-near.workers.dev/">
<meta property="og:description" content="Site acadêmico do Prof. Haroldo Cilas Duarte Lima Junior, Professor Adjunto A do Departamento de Física da UFMA.">
<meta property="og:image" content="https://haroldo-page.and-near.workers.dev/og.png">
<meta name="twitter:card" content="summary_large_image">
$ <head> de /en/teaching/ (og:*, twitter:*)
<meta property="og:title" content="Teaching — Haroldo Lima Junior">
<meta property="og:type" content="website">
<meta property="og:url" content="https://haroldo-page.and-near.workers.dev/en/teaching/">
<meta property="og:description" content="Courses taught by Prof. Haroldo Lima Junior at UFMA, ongoing and past, with syllabus, lectures, problem sheets and materials.">
<meta property="og:image" content="https://haroldo-page.and-near.workers.dev/og.png">
<meta name="twitter:card" content="summary_large_image">
$ <head> de /pagina-que-nao-existe/ (og:*, twitter:*)
<meta property="og:title" content="Página não encontrada — Haroldo Lima Junior">
<meta property="og:type" content="website">
<meta property="og:description" content="Página não encontrada no site do Prof. Haroldo Lima Junior, com a lista de todas as páginas do site.">
<meta property="og:image" content="https://haroldo-page.and-near.workers.dev/og.png">
<meta name="twitter:card" content="summary_large_image">
```
