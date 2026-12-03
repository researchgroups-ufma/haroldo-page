# Plano 090 — Campo "Enquadramento" no painel: o professor marca a área de cada foto (RF-15)

**Status:** TODO
**RFs cobertos:** RF-15 (enquadramento escolhido pelo professor); RF-03 (vocabulário do painel); F-09 (o painel não grava o que o build recusa); §7.2 (dependência direta nova). Não fecha item do §12: plano transversal, na pasta da fase em curso
**Depende de:** plano 089 (campo `recorte`, `src/lib/crop.ts`, o site já aplicando o recorte)
**Modelo recomendado:** sonnet
**Agente recomendado:** implementer
**Executável por:** agente para o código e os testes; **o painel é do orquestrador** (o executor não tem navegador), inclusive o portão do passo 2
**PRD:** `S:\Projetos\academic_page\haroldo\PRD.md`
**Projeto:** `S:\Projetos\academic_page\haroldo`

## Objetivo

Dentro de cada foto da postagem de Extensão, o painel mostra o campo **Enquadramento**: a imagem da
própria foto, sobre a qual o professor arrasta um retângulo livre. Ao soltar, o campo grava
`recorte` (frações, pelo `normalizeCrop` do 089). O botão **Usar a foto inteira** apaga o recorte. Sem
imagem escolhida, uma frase pede para escolher antes. GIF não é recortável e o campo diz isso. O
`beforeSubmit` da coleção normaliza o `recorte` de cada foto antes de gravar.

## Arquivos afetados

- `package.json`, `package-lock.json` — `react-image-crop` 11.1.2, exata, em `dependencies` (onde está
  o `tinacms`)
- `tina/fields/CropField.tsx` — arquivo novo
- `tina/config.ts` — `recorte` deixa de ser `hidden` e usa o `CropField`; `beforeSubmit` normaliza
- `src/lib/crop.ts` — `toPercentCrop` e `fromPercentCrop`
- `tests/lib/crop.test.ts` — casos das duas funções
- `tests/content/tina-extensao.test.ts` — casos de `recorte` no `beforeSubmit`
- `docs/avisos-do-painel-para-o-manual.md` — aviso novo

> O executor não toca em arquivo fora desta lista. Se precisar, para e reporta. `Status:` fica `TODO`.
> Não commite. **O schema Zod não muda** (já veio no 089); o teste de paridade tem de continuar verde
> sem mudança. `content/` não muda. A linha da §7.2 do PRD é do orquestrador, na promoção.

## Contexto necessário

**Design aprovado:** `docs/superpowers/specs/2026-12-02-enquadramento-fotos-extensao-design.md`,
parte C. **Antes de começar:** confira `Status: DONE` no 089 e leia `src/lib/crop.ts` e o campo
`recorte` em `tina/config.ts` como estão.

**Biblioteca:** `react-image-crop` 11.1.2 (licença ISC, sem `dependencies`, `peerDependencies`
`react >= 16.13.1`; o projeto tem `react` 19.2.8). Consultado no registro do npm em 2026-12-02. Recorte
livre é o modo padrão dela (sem `aspect`). Instale com `npm install --save-exact react-image-crop@11.1.2`;
confira `git diff package.json` (só esta linha em `dependencies`) e `git diff --stat package-lock.json`
(só a entrada nova). Pacote fora disso é alerta: pare e reporte. **Não rode `npm audit fix`.** O portão
de auditoria é `node scripts/auditar-dependencias.mjs`.

**Risco principal: componente próprio em campo `object` do Tina, com CSS de biblioteca.** Nunca foi
feito neste projeto (os campos usam só `ui.component: 'textarea'`). Por isso o passo 2 é um **portão**:
o executor escreve a versão mínima, o `npx tinacms build` tem de compilar, e o orquestrador confere no
painel que ela aparece e grava antes de o resto ser escrito. O tipo de `ui.component` aceita função
(`component?: FC<any> | null` em `node_modules/tinacms/dist/toolkit/fields/plugins/wrap-field-with-meta.d.ts`
e tipos vizinhos). Se o `import 'react-image-crop/dist/ReactCrop.css'` não compilar no build do Tina,
use o plano B: copie o CSS para `tina/fields/react-image-crop-css.ts` como texto exportado, injetado
num `<style>` pelo próprio componente, **com o aviso de copyright ISC da biblioteca no topo do
arquivo**. Registre na Evidência qual caminho valeu.

**Props do componente.** O Tina passa `{ input, field, form, meta, tinaForm }` ao componente (final-form).
`input.name` é o caminho do campo (ex.: `fotos.0.recorte`); `input.value` é o objeto atual ou vazio;
`input.onChange(v)` grava. A imagem da mesma foto está no caminho irmão (troque o `recorte` final por
`imagem`). Leia-a dos valores do formulário por caminho e **assine as mudanças**
(`form.subscribe(({ values }) => …, { values: true })` num `useEffect`, devolvendo o cancelamento), para
o campo acompanhar quando o professor troca a imagem. Use o valor como `src` do `<img>` **sem
transformá-lo**: no painel local ele é `/uploads/…`; no TinaCloud, o próprio Tina entrega a URL do
`assets.tina.io`. O componente não lê pixel nenhum (sem canvas), então não há CORS.

**`src/lib/crop.ts` — acréscimos** (TSDoc; testes):
- `toPercentCrop(recorte?: Recorte)` → `{ unit: '%', x, y, width, height }` com valores ×100, ou
  `undefined`.
- `fromPercentCrop(c: { x: number; y: number; width: number; height: number })` → `Recorte | undefined`,
  dividindo por 100 e passando por `normalizeCrop` (que já arredonda, limita, descarta lado < 5% e
  cobertura ≥ 99,5%).
- Testes: ida e volta (`fromPercentCrop(toPercentCrop(r))` igual a `r` para um recorte válido);
  `fromPercentCrop` de 100%×100% → `undefined`; de 3% de largura → `undefined`; `toPercentCrop(undefined)`
  → `undefined`.

**`tina/fields/CropField.tsx`** (cabeçalho §10.1, docstring do componente; textos em pt-BR, vocabulário
do RF-03, sem "arquivo", "pixel" nem "fração"):
- Rótulo **Enquadramento** e a descrição: "Arraste sobre a foto para marcar a parte que aparece no
  site. Sem marcação, a foto aparece inteira." Use `wrapFieldsWithMeta` do `tinacms` se ele estiver
  exportado para manter o visual dos outros campos; senão, reproduza rótulo e descrição com marcação
  simples.
- Sem imagem: só a frase "Escolha a imagem acima para marcar o enquadramento." e nada mais.
- Imagem `.gif` (sem distinção de caixa): a imagem e a frase "GIF aparece sempre inteiro no site.",
  sem recorte.
- Com imagem: `<ReactCrop crop={…} onChange={(_, percent) => setCrop(percent)} onComplete={(_, percent) =>
  input.onChange(fromPercentCrop(percent) ?? null)}>` envolvendo `<img src={imagem} alt="" />`, com a
  imagem limitada a `max-height: 20rem` e `max-width: 100%`. O estado inicial vem de
  `toPercentCrop(input.value)` (se o `input.value` for um recorte válido pelo `normalizeCrop`).
- Botão **Usar a foto inteira** (`type="button"`), visível quando há recorte: limpa o estado e chama
  `input.onChange(null)`.
- Um `key` derivado da imagem no `ReactCrop`, para o estado de arrasto reiniciar quando a imagem muda.
  **O recorte gravado não é apagado ao trocar a imagem** (chamada do design); o aviso vai para o
  manual.

**`tina/config.ts`:**
- No campo `recorte`: `ui: { component: CropField }` no lugar de `'hidden'`; os quatro subcampos
  numéricos ficam (a paridade os exige); o comentário do 089 sai.
- No `beforeSubmit` de `extensao` (o que já filtra fotos vazias e recusa foto pela metade): depois do
  filtro, cada foto passa por `recorte = normalizeCrop(foto.recorte)`; `undefined` → a chave `recorte`
  sai do objeto (o `.md` não ganha `recorte: null`). Atualize o comentário do `beforeSubmit` com uma
  frase sobre isso.

**Testes do `beforeSubmit`** (`tests/content/tina-extensao.test.ts`, no padrão que o arquivo já usa):
foto com recorte válido sai com ele arredondado a 4 casas; `recorte: null`, `{}` e recorte de 99,8%
saem **sem** a chave `recorte`; recorte com lado de 0,02 sai sem a chave; as regras antigas (foto
vazia some, foto pela metade recusa com alerta) continuam verdes.

**`docs/avisos-do-painel-para-o-manual.md`:** um aviso novo, no formato dos existentes, com origem
citada (`tina/fields/CropField.tsx`, design de 2026-12-02): trocar a imagem de uma foto **mantém** o
enquadramento anterior; para recomeçar, use "Usar a foto inteira" e marque de novo.

**Regras de código:** `plans/fase-5-polimento-e-entrega/README.md`, seção "Regras de código". O
`tina/` está fora do `include` da cobertura (`vitest.config.ts:20`): a lógica testável fica em
`src/lib/crop.ts`, e o componente só a chama.

## Passos

1. Instalação → verify: `npm install --save-exact react-image-crop@11.1.2`, `npm ls react-image-crop`,
   `git diff package.json` e `git diff --stat package-lock.json` colados.
2. **Portão.** `toPercentCrop`/`fromPercentCrop` com testes, e o `CropField` **mínimo** (imagem +
   `ReactCrop` + gravação no `onComplete`, sem os casos de GIF, sem imagem e sem o botão) ligado ao
   `tina/config.ts` → verify: `npm test -- tests/lib/crop.test.ts` e `npx tinacms build` colados.
   **Pare aqui e reporte ao orquestrador.** Ele confere no painel (abaixo, item "Portão") e só então
   devolve para os passos 3 a 6. Se o build do Tina falhar pelo CSS, aplique o plano B antes de parar.
3. O resto do `CropField` (sem imagem, GIF, botão, `key`, descrição) → verify: `npx tinacms build`
   colado.
4. `beforeSubmit` e testes → verify: `npm test -- tests/content` colado (inclui a paridade, sem mudança).
5. Aviso do manual → verify: `git diff docs/avisos-do-painel-para-o-manual.md` colado.
6. Portão final → verify: `npm ci` (lock sem mudança: SHA-256 antes e depois), `node
   scripts/auditar-dependencias.mjs` (exit 0), `npm run lint`, `npm run format:check`, `npx astro
   check`, `npm run test:coverage`, `npm run build:pipeline`, `npm run test:dist` colados.

**Do orquestrador** (Edge; painel local com `npx tinacms dev` em background e `npx astro dev`
separado, abrindo `/admin`; nota [[verificar-no-painel-nao-no-codigo]] — higiene das portas 4001 e
9000 ao terminar):

- **Portão (depois do passo 2):** numa postagem **temporária, não commitada**, com a foto de
  Pedreiras: o campo aparece dentro da foto; arrastar um retângulo e salvar grava `recorte` com quatro
  frações no `.md`; reabrir o formulário mostra o retângulo no mesmo lugar. Se o componente não
  aparecer, não gravar, ou o Tina recusar componente em campo `object`, **o plano para** e volta ao dono
  do produto com o que foi visto (alternativa a discutir: um campo `string` com os quatro números).
- **Depois do passo 6:** na mesma postagem temporária:
  1. sem imagem (foto nova pelo "+"): só a frase;
  2. GIF: a frase do GIF, sem retângulo;
  3. "Usar a foto inteira" + salvar: o `.md` fica **sem** a chave `recorte`;
  4. retângulo quase do tamanho da foto (≥ 99,5%) + salvar: sem a chave `recorte`;
  5. trocar a imagem: o retângulo some da tela, o `recorte` gravado continua (aviso do manual);
  6. salvar uma postagem antiga sem tocar no campo: o `.md` não ganha `recorte`;
  7. salvar a partir de dentro do subpainel da foto (armadilha da nota do navegador: o breadcrumb pode
     descartar o que foi feito);
  8. `npm run build:pipeline` com o recorte gravado: a postagem no site mostra a área marcada (o 089
     já faz isso), nos três lugares.
  Apague a postagem temporária e os uploads de teste, e confira `git status` limpo.
- **Depois do push:** Workers Builds verde; no `/admin` de **produção**, abra uma postagem publicada e
  confira que o campo mostra a imagem (URL do `assets.tina.io`) e deixa arrastar. **Não salve** sem o
  dono do produto decidir se o recorte de verdade numa postagem do professor será feito agora e por
  quem.
- **Na promoção:** §7.2 do PRD, linha nova (`| Painel | \`react-image-crop\` | 11.1.2 (fixada, plano
  090) | Campo "Enquadramento" das fotos de Extensão |`) e versão do PRD.

## Critérios de aceitação

- [ ] `react-image-crop` 11.1.2 exata, churn do lock conferido, `auditar-dependencias.mjs` exit 0
- [ ] Portão do passo 2 aprovado no painel pelo orquestrador
- [ ] `toPercentCrop`/`fromPercentCrop` e os casos do `beforeSubmit` verdes; paridade verde sem mudança
- [ ] Os oito casos do painel conferidos (orquestrador)
- [ ] Aviso no `docs/avisos-do-painel-para-o-manual.md`
- [ ] `lint`, `format:check`, `astro check`, `test:coverage`, `build:pipeline`, `test:dist` verdes, com saída colada

## Evidência

<Preenchida pelo executor, com saída literal capturada em arquivo (ver `plans/DESPACHO.md`). Plano
sem esta seção preenchida não é DONE.>
