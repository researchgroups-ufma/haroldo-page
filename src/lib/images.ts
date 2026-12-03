/**
 * ============================================================================
 *  Arquivo      : images.ts
 *  Projeto      : Site Pessoal Acadêmico — Prof. Haroldo
 *  Descrição    : Variantes WebP das imagens de `public/uploads/` (RNF-01; sabatina "Lacunas da
 *                 auditoria de qualidade", Decisão 3): `responsiveImage` lê as dimensões do
 *                 original e devolve `src`, `width`, `height` e `srcset` para o `<img>`;
 *                 `generateUploadVariants` grava as variantes citadas pelo HTML depois do build e
 *                 `renderVariant` gera uma variante sob demanda (servidor de desenvolvimento).
 *  Autor        : Desenvolvedor
 *  Criado em    : 2026-12-02
 *  Atualizado em: 2026-12-02
 *  Versão       : 0.2.0
 *
 *  Dependências : sharp, node:fs, node:path
 *  Entradas     : caminho `/uploads/...` gravado no conteúdo; diretório `public/` e `dist/`
 *  Saídas       : atributos do `<img>`; arquivos `dist/uploads/_webp/<caminho>.w<largura>.webp`
 *  Uso          : `const retrato = await responsiveImage(perfil.foto)` no frontmatter de uma view
 *
 *  Notas        : sem `import` de `src/lib/config.ts` — o `astro.config.mjs` importa este módulo
 *                 (mesmo cuidado de `src/lib/routes.ts`). O original continua servido e o caminho
 *                 no conteúdo não muda: a variante só existe em `dist/`. Imagem animada não ganha
 *                 variante (o `sharp` lê um quadro só): `.gif` fica fora da lista de formatos e
 *                 WebP com mais de uma página devolve só `{ src }`.
 * ============================================================================
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import sharp from 'sharp';

/** Larguras (px) das variantes; só entram as estritamente menores que a do original. */
export const VARIANT_WIDTHS = [480, 960, 1600] as const;

const UPLOADS_PREFIX = '/uploads/';
const VARIANT_PREFIX = '/uploads/_webp/';
const SUPPORTED_EXTENSION = /\.(jpe?g|png|webp)$/i;
const VARIANT_PATH = /^\/uploads\/_webp\/(.+)\.w(\d+)\.webp$/;
const VARIANT_URL = /\/uploads\/_webp\/[^\s"'<>,]+?\.w\d+\.webp/g;

/** Atributos de imagem de um `<img>`; só `src` quando a imagem não ganha variante. */
export interface ResponsiveImage {
  src: string;
  width?: number;
  height?: number;
  srcset?: string;
}

/**
 * URL da variante de `src` na largura `width`: `/uploads/profile.jpg` e 480 dão
 * `/uploads/_webp/profile.jpg.w480.webp`. `src` tem de começar por `/uploads/`.
 */
export function variantPath(src: string, width: number): string {
  return `${VARIANT_PREFIX}${src.slice(UPLOADS_PREFIX.length)}.w${width}.webp`;
}

/** Inversa de `variantPath`: o `/uploads/...` original de uma URL de variante, ou `null` se não for uma. */
export function originalFromVariant(path: string): string | null {
  const match = VARIANT_PATH.exec(path);
  return match ? `${UPLOADS_PREFIX}${match[1]}` : null;
}

/**
 * Caminho absoluto de `urlPath` (`/uploads/...`) sob `publicDir`, ou `undefined` se, resolvido, não
 * ficar dentro de `publicDir/uploads/` (`..`, `..\` e `%5C` decodificado não escapam). O separador no
 * prefixo impede que `uploads-x/` passe.
 */
function insideUploads(publicDir: string, urlPath: string): string | undefined {
  const file = resolve(publicDir, `.${urlPath}`);
  return file.startsWith(resolve(publicDir, 'uploads') + sep) ? file : undefined;
}

const cache = new Map<string, Promise<ResponsiveImage>>();

async function readImage(src: string, publicDir: string): Promise<ResponsiveImage> {
  const supported =
    src.startsWith(UPLOADS_PREFIX) &&
    !src.startsWith(VARIANT_PREFIX) &&
    SUPPORTED_EXTENSION.test(src);
  const file = supported ? insideUploads(publicDir, src) : undefined;
  if (!file || !existsSync(file)) return { src };
  try {
    const meta = await sharp(file).metadata();
    if ((meta.pages ?? 1) > 1) return { src };
    const { width, height } = meta.autoOrient;
    const smaller = VARIANT_WIDTHS.filter((w) => w < width);
    if (smaller.length === 0) return { src, width, height };
    // O original fecha o srcset: uma variante WebP maior que o original (medido: 166778 contra
    // 140194 bytes em 960 px) deixaria o `srcset` pior que servir o arquivo cru.
    const candidates = [...smaller.map((w) => `${variantPath(src, w)} ${w}w`), `${src} ${width}w`];
    return { src, width, height, srcset: candidates.join(', ') };
  } catch (error) {
    // Upload ilegível não derruba o build do site; o aviso evita que o `sharp` quebrado (por exemplo
    // no Linux do Workers Builds) passe em silêncio.
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[images] ${src}: sem variantes (${reason})`);
    return { src };
  }
}

/**
 * Atributos de imagem para `src` (caminho `/uploads/...` do conteúdo). O `srcset` tem as variantes
 * de `VARIANT_WIDTHS` estritamente menores que o original e termina com o próprio original; sem
 * nenhuma menor, devolve `{ src, width, height }` sem `srcset`. `width`/`height` seguem a orientação
 * EXIF. Caminho fora de `/uploads/`, formato fora de jpg/jpeg/png/webp, WebP animado ou arquivo
 * ausente: devolve só `{ src }`. Arquivo ilegível também devolve só `{ src }`, mas emite
 * `console.warn` com o caminho e o motivo.
 * `publicDir` ausente vale `<cwd>/public` (os scripts npm rodam na raiz do projeto; no build,
 * `import.meta.url` aponta para código pré-renderizado dentro de `dist/`). Resultado em cache.
 */
export function responsiveImage(
  src: string,
  publicDir: string = join(process.cwd(), 'public'),
): Promise<ResponsiveImage> {
  const key = `${publicDir}\0${src}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = readImage(src, publicDir);
    cache.set(key, pending);
  }
  return pending;
}

/**
 * Gera em memória a variante `path` (`/uploads/_webp/<caminho>.w<largura>.webp`) a partir do
 * original em `publicDir/uploads/`. Devolve `undefined` se `path` não for URL de variante, se o
 * original resolvido ficar fora de `publicDir/uploads/` (`..`, `..\`), se o formato dele não for
 * suportado ou se ele não existir.
 */
export async function renderVariant(publicDir: string, path: string): Promise<Buffer | undefined> {
  const original = originalFromVariant(path);
  const width = Number(VARIANT_PATH.exec(path)?.[2]);
  if (!original || !SUPPORTED_EXTENSION.test(original)) return;
  const file = insideUploads(publicDir, original);
  if (!file || !existsSync(file)) return;
  return sharp(file).autoOrient().resize({ width }).webp({ quality: 80 }).toBuffer();
}

/** Caminhos dos `.html` sob `dir`, sem descer na pasta `admin/` da raiz de `distDir`. */
function listHtml(dir: string, skipAdmin: boolean): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory())
      return skipAdmin && entry.name === 'admin' ? [] : listHtml(full, false);
    return entry.name.endsWith('.html') ? [full] : [];
  });
}

/**
 * Grava em `distDir` cada variante `/uploads/_webp/...` citada por algum `.html` de `distDir`
 * (fora de `admin/`), uma vez cada, a partir de `publicDir/uploads/...` (RNF-01, Decisão 3 da
 * sabatina "Lacunas da auditoria de qualidade"). Devolve quantas gerou. Variante citada sem o
 * original lança erro nomeando os dois caminhos.
 */
export async function generateUploadVariants(distDir: string, publicDir: string): Promise<number> {
  const cited = new Set<string>();
  for (const file of listHtml(distDir, true)) {
    for (const url of readFileSync(file, 'utf-8').match(VARIANT_URL) ?? []) cited.add(url);
  }
  for (const url of cited) {
    const original = join(publicDir, originalFromVariant(url) ?? url);
    if (!existsSync(original)) {
      throw new Error(`variante ${join(distDir, url)} citada sem original em ${original}`);
    }
    const rendered = await renderVariant(publicDir, url);
    if (!rendered)
      throw new Error(`variante ${url} citada, mas o original ${original} não é suportado`);
    const target = join(distDir, url);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, rendered);
  }
  return cited.size;
}
