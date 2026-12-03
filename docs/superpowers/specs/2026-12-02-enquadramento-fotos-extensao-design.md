# Enquadramento das fotos da Extensão — design

Data: 2026-12-02. Origem: retorno do professor sobre a página Extensão, conversado com o dono do
produto nesta data. Duas partes, executadas em ordem: **A** (plano 088) e depois **C** (planos 089 e
090).

## O problema, medido em produção (Edge, janela 1528×732, 2026-12-02)

As duas postagens publicadas têm fotos verticais do WhatsApp: Pedreiras 1200×1600 (3:4) e Bacabal
720×1280 (9:16). Na página da postagem, a foto grande fica numa moldura fixa 3:2 (696×464) com fundo
`--papel`, e `object-contain`: a foto de Pedreiras ocupa ~348 px de largura e o resto é faixa cinza; a
moldura passa 32 px da área visível do `#conteudo` (464 px), então o pé da foto exige rolagem.
**A miniatura da lista ficou boa** e não muda (decisão do dono do produto).

## Intenção

Tirar a faixa cinza e o espaço mal usado em volta da foto da postagem, sem trabalho novo para o
professor (A); depois, deixar o professor escolher que parte da foto aparece (C), a ideia original
dele.

## Abordagens consideradas

|     | Abordagem                                                  | Troca                                                                        | Escolha         |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------- |
| A   | A moldura segue a proporção da foto e cabe na área visível | Foto inteira, sem cinza; vertical não cresce no notebook (cresce no celular) | **Primeiro**    |
| B   | Foto na largura da coluna, na proporção dela               | Vertical grande, mas exige rolar para vê-la inteira                          | Descartada      |
| C   | Recorte no painel                                          | Preenche a área; custo de campo próprio no Tina e um passo a mais por foto   | **Depois do A** |

Limite que orienta tudo: num espaço horizontal, uma foto vertical só fica grande se ficar mais alta
que a tela ou se for cortada.

## A — desenho (plano 088)

- A foto grande aparece na proporção dela, inteira, **sem fundo**: a moldura é a própria foto.
- **Altura máxima:** a partir de `lg`, a altura visível do `#conteudo` menos 4,5rem (o `pt-8` de cima
  e um respiro embaixo), com piso de 16rem; abaixo de `lg`, `70svh`.
- **Largura:** a partir de `lg`, no máximo a das 7 colunas de hoje; a foto encosta à direita e o texto
  fica à esquerda, com a largura que sobrar. Abaixo de `lg`, no máximo a largura do conteúdo, à
  esquerda, antes do texto (como hoje).
- **Várias fotos:** a moldura do carrossel usa a proporção da foto **mais larga** do conjunto; cada
  foto aparece no maior tamanho que cabe nela, sem fundo. A página não pula ao trocar de foto.
- **Sem dimensão conhecida** (GIF, WebP animado, arquivo ausente: o `responsiveImage` do 080 devolve
  só `{ src }`): vale 3:2, a proporção de hoje.
- Miniaturas do carrossel e miniatura da lista: sem mudança.
- Só CSS: sem JS o layout é o mesmo (RNF-02). O script do carrossel não muda.
- Depende do plano 080 (dimensões lidas no build pelo `sharp`). A foto grande da postagem sai do
  escopo do 081 e passa ao 088, com `width`, `height`, `srcset` e `sizes`.

**Validado no navegador antes do plano** (CSS injetado na página de produção, 2026-12-02, janela
1528×732): Pedreiras 294×392, Bacabal 220×392, foto 3:2 simulada 588×392; `#conteudo` sem rolagem
(464/464); a 360 px, Pedreiras passa de 270×180 para 270×359. Numa janela baixa como essa a foto 3:2
encolhe em relação aos 696×464 de hoje, porque passa a caber na área visível; numa tela de 1080p ela
fica nos mesmos 696 px de largura.

**Chamadas minhas (do orquestrador), para o dono do produto conferir:** foto à direita a partir de
`lg` e à esquerda abaixo; altura máxima de `70svh` no celular; piso de 16rem; respiro de 2,5rem abaixo
da foto.

### Emenda de 2026-12-03 (plano 088, decisões do dono do produto ao ver a página)

Substitui, no A, a altura e a largura a partir de `lg`, as várias fotos, as miniaturas e o "só CSS".
O resto do A vale.

- **Texto e foto, a partir de `lg`:** o texto tem a largura de leitura (`clamp(22rem, 40vw, 38rem)`) e
  o carrossel, o resto da linha. A foto tem no máximo a altura visível do `#conteudo` menos 3,5rem
  (o `pt-8` de cima e 1,5rem de respiro), piso de 16rem.
- **Várias fotos:** a moldura tem a largura da foto mais larga e a altura da **mais alta**
  (`frameRatios`): a vertical de uma postagem mista não encolhe até a altura das horizontais. Na
  faixa, cada foto ocupa só a própria largura, emendada na seguinte, encostada no canto de cima à
  esquerda; a faixa é recortada na borda da foto à vista.
- **Miniaturas:** 3:2, numa coluna à direita da foto a partir de `lg` (abaixo, a fileira de 5 de
  antes, embaixo da foto). Elas acompanham a borda da foto à vista, também durante a rolagem.
- **Posição:** o par foto e miniaturas fica centrado no espaço à direita do texto.
- **Foto ampliada:** clicar na foto abre um modal (`<dialog>`) com setas entre as fotos; sem JS, o
  link abre o arquivo.
- **Script:** o do carrossel muda (recorte e posição das miniaturas, modal); sem JS a página continua
  legível e navegável (RNF-02), com as fotos alinhadas no canto e sem o deslocamento das miniaturas.
- **Recusado no caminho:** foto na largura toda da coluna, mais alta que a tela (grande demais);
  miniaturas na proporção de cada foto (não era o pedido).

## C — desenho (planos 089 e 090)

**Decisões do dono do produto (2026-12-02):** recorte em **retângulo livre** (a moldura do A assume o
formato da área marcada), valendo **nos três lugares** — foto grande da postagem, miniaturas do
carrossel e miniatura da lista (esta continua 3:2 com corte central, agora sobre a área marcada).

- **Dado:** `fotos[].recorte` opcional, `{ x, y, largura, altura }` em **frações de 0 a 1** da foto já
  orientada (EXIF). Sem `recorte`, vale a foto inteira (comportamento do A). Frações, e não pixels:
  independem da resolução e o painel não precisa ler pixel nenhum (sem canvas, sem CORS com o
  `assets.tina.io`). Factual: não entra no grupo `en` (RN-07).
- **Validação (Zod, D-06):** cada valor em [0, 1]; `largura` e `altura` ≥ 0,05; `x + largura` e
  `y + altura` ≤ 1 (tolerância 1e-6). Vazio (`null`, `{}`, os quatro ausentes) vira ausente; recorte
  pela metade reprova o build.
- **Site:** o build recorta de verdade, com o `sharp` (`extract` depois do `autoOrient`), gerando
  variantes WebP do recorte pelo mesmo mecanismo do 080, com o retângulo em pixels no nome do arquivo.
  O `<img>` sai com `width`/`height` do recorte, então a `frameRatios` do A já usa a proporção certa.
  GIF e WebP animado ignoram o recorte (o 080 não gera variante deles) e aparecem inteiros.
- **Painel:** campo "Enquadramento" dentro de cada foto, componente próprio com `react-image-crop`
  (ISC, sem dependências, recorte livre): mostra a imagem da própria foto, o professor arrasta o
  retângulo; botão "Usar a foto inteira" apaga o recorte; sem imagem escolhida, uma frase pede para
  escolher antes.
- **Fatiamento:** 089 = lado do site (Zod, Tina com o campo escondido, `sharp`, páginas, testes),
  publicável sozinho porque o professor não vê nada; 090 = o componente do painel, que troca o campo
  escondido pelo visível.

**Chamadas minhas:** frações com 4 casas; mínimo de 5% por lado; recorte que cobre ≥ 99,5% da foto é
gravado como ausente; trocar a imagem de uma foto **não** apaga o recorte (fica registrado no
`docs/avisos-do-painel-para-o-manual.md`); a biblioteca `react-image-crop` 11.1.2, fixada.
