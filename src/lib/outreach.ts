/**
 * ============================================================================
 *  Arquivo      : outreach.ts
 *  Projeto      : Site Pessoal Acadêmico — Prof. Haroldo
 *  Descrição    : Ordena as postagens de extensão (sabatina "Extensão",
 *                 2026-10-07, Decisão 2): data decrescente, empate por título; e
 *                 converte o instante gravado pelo seletor de data do painel na
 *                 data de calendário de São Luís; calcula a proporção de cada foto e
 *                 a da moldura do carrossel da postagem (`photoRatio`, `frameRatios`,
 *                 plano 088).
 *  Autor        : Desenvolvedor
 *  Criado em    : 2026-10-07
 *  Atualizado em: 2026-12-03
 *  Versão       : 0.2.0
 *
 *  Dependências : nenhuma
 *  Entradas     : array de entradas de `extensao`, na forma devolvida por
 *                 `getCollection` (`{ data: {...} }`), tipadas estruturalmente
 *  Saídas       : cópia ordenada, sem mutar a entrada; data `aaaa-mm-dd`
 *  Uso          : const posts = sortPosts(filterPublished(await getCollection('extensao')))
 *
 *  Notas        : funções puras, testáveis sem a content layer do Astro. O slug da
 *                 postagem segue a regra da disciplina (`courseSlug` em
 *                 `src/lib/courses.ts`, a partir do nome do arquivo).
 * ============================================================================
 */

/**
 * Data de calendário (`aaaa-mm-dd`) do campo `data` de uma postagem, como o professor a escolheu.
 *
 * O seletor de data do Tina grava o instante em UTC: a meia-noite local do dia escolhido, ou seja
 * `'2026-09-12T03:00:00.000Z'` para 12/09 escolhido em São Luís. O dia vale pelo calendário de São
 * Luís, não pelo de UTC. Limite aceito: quem escolher a data num fuso a leste de UTC grava a véspera
 * em UTC, e o site mostra a véspera — o painel é usado do Brasil.
 *
 * O Tina grava o instante sem aspas, e o YAML o lê como `Date`, não como texto (medido no painel
 * em 2026-10-07); por isso `Date` também é aceito. Valor que já é `aaaa-mm-dd` em texto, ou de outro
 * tipo, passa intacto — o Zod reprova o que sobrar fora do formato. Usado pelo Zod
 * (`content.config.ts`) e pelo nome de arquivo do painel (`tina/config.ts`).
 *
 * @param value Valor bruto do campo `data`.
 * @returns `aaaa-mm-dd` quando `value` é um `Date` ou um instante ISO em texto válidos; senão,
 *   `value` sem alteração.
 */
export function toCalendarDate(value: unknown): unknown {
  let instant: Date;
  if (value instanceof Date) instant = value;
  else if (typeof value === 'string' && value.includes('T')) instant = new Date(value);
  else return value;
  if (Number.isNaN(instant.getTime())) return value;
  // `en-CA` formata como `aaaa-mm-dd`; `America/Fortaleza` é o fuso IANA do Maranhão (UTC−3, sem horário de verão).
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Fortaleza',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/** Entrada de `extensao` com os campos usados na ordenação. */
type PostLike = { data: { data: string; titulo: string } };

/**
 * Ordena postagens da mais recente para a mais antiga. `data` é `aaaa-mm-dd` (o Zod garante), então
 * a comparação de texto é a comparação de datas. No mesmo dia, ordem alfabética do título em
 * pt-BR, para a página não depender da ordem dos arquivos no disco.
 *
 * @param posts Entradas de `extensao`.
 * @returns Novo array ordenado; não muta `posts`.
 */
export function sortPosts<T extends PostLike>(posts: T[]): T[] {
  return [...posts].sort(
    (a, b) =>
      b.data.data.localeCompare(a.data.data) || a.data.titulo.localeCompare(b.data.titulo, 'pt-BR'),
  );
}

/** Proporção da moldura quando nenhuma foto tem dimensão conhecida: a moldura 3:2 de antes do 088. */
export const FALLBACK_FRAME_RATIO = 1.5;

/**
 * Proporção (largura ÷ altura) de uma foto, arredondada a 4 casas: dá a largura dela na faixa do
 * carrossel (`--proporcao-foto`). Plano 088, decisão do dono do produto de 2026-12-03.
 *
 * @param photo Dimensões (px) da foto, já na orientação EXIF.
 * @returns `width / height`, ou `undefined` se a foto não tiver as duas dimensões positivas.
 */
export function photoRatio({
  width,
  height,
}: {
  width?: number;
  height?: number;
}): number | undefined {
  if (width === undefined || height === undefined || width <= 0 || height <= 0) return undefined;
  return Math.round((width / height) * 1e4) / 1e4;
}

/**
 * Proporções (largura ÷ altura) que dão a moldura do carrossel: a da foto mais larga fixa a largura
 * e a da mais alta, a altura, para que cada foto apareça no maior tamanho que cabe na moldura comum
 * (em postagem mista, a vertical não encolhe até a altura de uma horizontal). Ignora foto sem
 * `width`/`height` positivos. RF-15; plano 088, decisão do dono do produto de 2026-12-03.
 *
 * @param photos Dimensões (px) das fotos da postagem, já na orientação EXIF.
 * @returns `widest` (maior `width / height`) e `tallest` (o menor), arredondados a 4 casas;
 *   `FALLBACK_FRAME_RATIO` nos dois se nenhuma foto tiver as duas dimensões positivas (inclusive
 *   lista vazia).
 */
export function frameRatios(photos: { width?: number; height?: number }[]): {
  widest: number;
  tallest: number;
} {
  const ratios = photos.flatMap((photo) => photoRatio(photo) ?? []);
  if (ratios.length === 0) return { widest: FALLBACK_FRAME_RATIO, tallest: FALLBACK_FRAME_RATIO };
  return { widest: Math.max(...ratios), tallest: Math.min(...ratios) };
}
