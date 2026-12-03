/**
 * ============================================================================
 *  Arquivo      : site-gerado.test.ts
 *  Projeto      : Site Pessoal Acadêmico — Prof. Haroldo
 *  Descrição    : Teste de integração sobre o `dist/` recém-gerado (§11 do PRD, nível
 *                 "Integração": rotas geradas, nenhum rascunho publicado), RN-01 (rascunho nunca
 *                 aparece no HTML), RNF-02 (JS < 50 KB gzip por rota, zero framework de UI), RF-10
 *                 (disciplina não publicada não gera página), RF-27 (existência de `dist/404.html` e `dist/en/404.html`),
 *                 RF-29 (um seletor de idioma por página, para o par da rota),
 *                 RF-30 e RN-09 (canonical e `hreflang` com `x-default` no PT; as 404 sem eles),
 *                 RF-30 (sitemap bilíngue: mesmas rotas do `dist/`, sem 404, com os pares do `<head>`)
 *                 e §8.3 (um `<h1>` por página, `lang` por árvore: pt-BR; en sob `dist/en/`). Lê arquivos de `dist/`, não sobe
 *                 servidor. Roda separado da suíte padrão (`vitest.dist.config.ts`, plano 052,
 *                 README da fase 3, decisão 9) porque depende de `npm run build:pipeline` já ter
 *                 rodado. RF-24 (aula e lista sem link, plano 086) também. RF-30 (`/admin` fora
 *                 da indexação por bloco `/admin/*` no `_headers`, lido por `parseHeadersFile`,
 *                 plano 075, Decisão 8) e o menu do celular (um botão para o contêiner da
 *                 navegação e do seletor) também. RF-30 (description própria das sete páginas
 *                 fixas por idioma, 1 a 160 caracteres em toda página, plano 076, Decisões 2 e 9) também.
 *                 RF-30 (description da disciplina e do item de Extensão, regra de idioma da
 *                 Decisão 6, plano 077) também.
 *                 RF-30 (Open Graph, Twitter card e `dist/og.png` 1200x630, plano 078,
 *                 Decisões 1 e 9) também.
 *                 RNF-01 (retrato da Home e da Sobre com dimensões do original e variantes WebP em
 *                 `dist/uploads/_webp/`, plano 080, Decisão 3) também.
 *                 RF-15 (foto da postagem de Extensão na proporção dela, plano 088: `--proporcao`
 *                 e `--proporcao-alta` da moldura, `--proporcao-foto` de cada slide e
 *                 `--proporcao-final` da faixa, slides sem moldura 3:2, `<img>` com dimensões,
 *                 link da foto para o arquivo e o modal da foto ampliada) também.
 *  Autor        : Desenvolvedor
 *  Criado em    : 2026-09-23
 *  Atualizado em: 2026-12-03
 *  Versão       : 0.11.0
 *
 *  Dependências : vitest, gray-matter, node:fs, node:path, node:zlib, src/lib/courses.ts,
 *                 src/i18n, src/lib/routes.ts, src/lib/text.ts
 *  Entradas     : os arquivos reais de `dist/` (gerado por `npm run build:pipeline`) e de
 *                 `content/{linhas-pesquisa,projetos,disciplinas,publicacoes}/`
 *  Saídas       : nenhuma — só asserções; a tabela rota → bytes gzip vai para `console.log`
 *  Uso          : npm run test:dist  (depois de `npm run build:pipeline`)
 *
 *  Notas        : todas as asserções são invariantes (existência, ausência, limite) — nenhuma
 *                 contagem exata de conteúdo (README da fase 3, decisão 6): uma alteração do
 *                 professor no `content/` não pode deixar este teste vermelho.
 *
 *                 v0.2.0 (revisão do ciclo 1): unificada a travessia de `<script>` em
 *                 `routeScriptFiles`, usada pelas asserções 6 e 7 — antes cada uma reimplementava a
 *                 recursão, com chave de deduplicação em dois formatos (`\` do `path.join` do
 *                 Windows × `/` do `path.posix`), o que contava o mesmo módulo duas vezes quando
 *                 alcançado por `<script src>` e por import. A chave passou a ser `resolve()` nos
 *                 dois casos. `src`/import que não resolve para arquivo existente agora lança, em
 *                 vez de contar `0` em silêncio.
 * ============================================================================
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import matter from 'gray-matter';
import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import { courseSlug } from '../../src/lib/courses';
import { strings } from '../../src/i18n';
import {
  HTML_LANG,
  counterpartPath,
  coursePath,
  localeFromPath,
  postPath,
  routePath,
} from '../../src/lib/routes';
import { metaDescription } from '../../src/lib/text';
import { siteConfig } from '../../src/lib/config';

const repoRoot = join(__dirname, '../..');
const distDir = join(repoRoot, 'dist');
const contentDir = join(repoRoot, 'content');

beforeAll(() => {
  if (!existsSync(distDir)) {
    throw new Error(
      'tests/dist: dist/ não existe — rode `npm run build:pipeline` antes de `npm run test:dist`',
    );
  }
});

/** Lista recursivamente os arquivos sob `dir` cujo nome termina em algum de `extensions`. */
function listFiles(dir: string, extensions: string[]): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(fullPath, extensions);
    return extensions.some((ext) => entry.name.endsWith(ext)) ? [fullPath] : [];
  });
}

/** Um bloco do `_headers`: o padrão de caminho e os pares `[nome, valor]` recuados abaixo dele. */
type HeadersBlock = { pattern: string; headers: [string, string][] };

/**
 * Lê o texto de um `_headers` (Cloudflare Workers Static Assets) em blocos, na ordem do arquivo.
 * Linha sem recuo é padrão de caminho; linha recuada é `Nome: valor`; `#` é comentário e linha em
 * branco é ignorada. Linha recuada antes de qualquer padrão lança erro com o número da linha.
 * Não faz asserção: os testes que a usam decidem o que esperar.
 */
function parseHeadersFile(text: string): HeadersBlock[] {
  const blocks: HeadersBlock[] = [];
  text.split(/\r?\n/).forEach((line, index) => {
    if (line.trim() === '' || line.trim().startsWith('#')) return;
    if (!/^\s/.test(line)) {
      blocks.push({ pattern: line.trim(), headers: [] });
      return;
    }
    const current = blocks.at(-1);
    if (!current) {
      throw new Error(`_headers linha ${index + 1}: cabeçalho recuado antes de qualquer padrão`);
    }
    const colon = line.indexOf(':');
    current.headers.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()]);
  });
  return blocks;
}

/** `true` se `absolutePath` estiver sob `dist/admin/` — o painel do Tina, fora do site público. */
function isAdminFile(absolutePath: string): boolean {
  return absolutePath.replace(/\\/g, '/').includes('/dist/admin/');
}

/** Todo `.html` de `dist/` fora de `dist/admin/`. */
function listSiteHtmlFiles(): string[] {
  return listFiles(distDir, ['.html']).filter((file) => !isAdminFile(file));
}

/**
 * Escapa `& < > ' "` exatamente como `html-escaper` (dependência de `astro/dist/runtime/server/
 * escape.js`, usada pela interpolação `{expr}` do Astro) — confirmado lendo
 * `node_modules/html-escaper/index.js`: `'` → `&#39;`, `"` → `&quot;`.
 */
function escapeLikeAstro(input: string): string {
  const table: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  };
  return input.replace(/[&<>'"]/g, (char) => table[char]);
}

/**
 * Decodifica o valor de um atributo HTML como o navegador: desfaz `&quot;`, `&#39;`, `&lt;`, `&gt;`
 * e `&amp;` (o Astro escapa o atributo com `toAttributeString`, não com o `escapeLikeAstro`).
 */
function decodeAttr(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** Idioma da árvore a que o `.html` pertence (RF-28: `dist/en/**` é inglês; o resto, português). */
function fileLocale(htmlAbsolutePath: string) {
  return localeFromPath(htmlAbsolutePath.replace(distDir, '').replace(/\\/g, '/'));
}

/** Lista recursivamente os `.md` sob um diretório de coleção de `content/`. */
function listMarkdownFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) return listMarkdownFiles(fullPath);
    return entry.name.endsWith('.md') ? [fullPath] : [];
  });
}

describe('rotas fixas existem (§11)', () => {
  it('dist/index.html, dist/sobre, dist/pesquisa, dist/ensino, dist/publicacoes, dist/404.html e dist/en/404.html existem', () => {
    const rotasFixas = [
      'index.html',
      'sobre/index.html',
      'pesquisa/index.html',
      'ensino/index.html',
      'publicacoes/index.html',
      '404.html',
      'en/index.html',
      'en/about/index.html',
      'en/research/index.html',
      'en/publications/index.html',
      'en/teaching/index.html',
      'en/404.html',
    ];
    for (const rota of rotasFixas) {
      expect(existsSync(join(distDir, rota)), `esperava dist/${rota}`).toBe(true);
    }
  });
});

describe('disciplina publicada gera página; rascunho não gera página (§11, RF-06, RF-10)', () => {
  const disciplinasFiles = listMarkdownFiles(join(contentDir, 'disciplinas'));
  const publicadas = disciplinasFiles.filter((file) => matter.read(file).data.publicado === true);
  // courseSlug só usa o nome-base do caminho (`path.posix.basename`), então o caminho absoluto
  // do sistema de arquivos serve tal como o `entry.filePath` relativo que o Astro passaria.
  const slugsEsperados = new Set(publicadas.map((file) => courseSlug(file)));

  it('toda disciplina publicada tem dist/ensino/<courseSlug>/index.html', () => {
    for (const slug of slugsEsperados) {
      expect(
        existsSync(join(distDir, 'ensino', slug, 'index.html')),
        `esperava dist/ensino/${slug}/index.html`,
      ).toBe(true);
    }
  });

  // RF-29, sabatina fase 4, Decisão 3: a disciplina EN usa o mesmo slug da rota PT.
  it('toda disciplina publicada tem dist/en/teaching/<courseSlug>/index.html (mesmo slug)', () => {
    for (const slug of slugsEsperados) {
      expect(
        existsSync(join(distDir, 'en', 'teaching', slug, 'index.html')),
        `esperava dist/en/teaching/${slug}/index.html`,
      ).toBe(true);
    }
  });

  it('nenhuma pasta em dist/en/teaching/ sem disciplina publicada correspondente', () => {
    const pastas = readdirSync(join(distDir, 'en', 'teaching'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    for (const pasta of pastas) {
      expect(slugsEsperados.has(pasta), `dist/en/teaching/${pasta}/ sem disciplina publicada`).toBe(
        true,
      );
    }
  });

  it('nenhuma pasta em dist/ensino/ sem disciplina publicada correspondente (rascunho não gera página)', () => {
    const ensinoDir = join(distDir, 'ensino');
    const pastas = readdirSync(ensinoDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    for (const pasta of pastas) {
      expect(slugsEsperados.has(pasta), `dist/ensino/${pasta}/ não corresponde a nenhuma disciplina publicada`).toBe(
        true,
      );
    }
  });
});

describe('rascunho nunca aparece em HTML algum (RN-01)', () => {
  it('a varredura inclui as rotas de dist/en/ (o rascunho também some em /en/)', () => {
    const rotas = listSiteHtmlFiles().map(routeLabel);
    expect(rotas).toContain('/en/research/index.html');
    expect(rotas).toContain('/en/publications/index.html');
  });

  const colecoes: { pasta: string; campoTitulo: 'titulo' | 'nome' }[] = [
    { pasta: 'linhas-pesquisa', campoTitulo: 'titulo' },
    { pasta: 'projetos', campoTitulo: 'titulo' },
    { pasta: 'disciplinas', campoTitulo: 'nome' },
    { pasta: 'publicacoes', campoTitulo: 'titulo' },
    { pasta: 'extensao', campoTitulo: 'titulo' },
  ];

  const rascunhos: { arquivo: string; titulo: string }[] = colecoes.flatMap(({ pasta, campoTitulo }) =>
    listMarkdownFiles(join(contentDir, pasta))
      .map((file) => ({ file, data: matter.read(file).data }))
      .filter(({ data }) => data.publicado === false)
      .map(({ file, data }) => ({ arquivo: file, titulo: String(data[campoTitulo]) })),
  );

  const htmlFiles = listSiteHtmlFiles();
  const htmlContents = htmlFiles.map((file) => readFileSync(file, 'utf-8'));

  it(
    rascunhos.length > 0
      ? `título de cada um dos ${rascunhos.length} rascunho(s) de content/ não aparece em nenhum .html de dist/ (cru nem escapado)`
      : 'passa trivialmente — nenhum arquivo com publicado: false em content/ hoje; não é prova de que a RN-01 está implementada',
    () => {
      for (const { arquivo, titulo } of rascunhos) {
        const escapado = escapeLikeAstro(titulo);
        htmlFiles.forEach((file, index) => {
          const conteudo = htmlContents[index];
          const apareceCru = conteudo.includes(titulo);
          const apareceEscapado = conteudo.includes(escapado);
          expect(
            apareceCru || apareceEscapado,
            `título do rascunho "${titulo}" (${arquivo}) aparece em ${file}`,
          ).toBe(false);
        });
      }
    },
  );
});

describe('um <h1> por página e `lang` por árvore (pt-BR; en sob dist/en/) (§8.3)', () => {
  const htmlFiles = listSiteHtmlFiles();

  it('todo .html de dist/ (fora de admin/) tem exatamente um <h1>', () => {
    for (const file of htmlFiles) {
      const conteudo = readFileSync(file, 'utf-8');
      const h1Count = (conteudo.match(/<h1[\s>]/g) ?? []).length;
      expect(h1Count, `${file} tem ${h1Count} <h1>, esperado 1`).toBe(1);
    }
  });

  it('todo .html de dist/ (fora de admin/) declara o <html lang> da sua árvore (pt-BR; en sob dist/en/)', () => {
    for (const file of htmlFiles) {
      const conteudo = readFileSync(file, 'utf-8');
      const esperado = HTML_LANG[fileLocale(file)];
      expect(conteudo, `${file} não declara <html lang="${esperado}">`).toContain(
        `<html lang="${esperado}">`,
      );
    }
  });
});

describe('aviso de idioma (F-07, RF-28)', () => {
  /** Quantas vezes o aviso do dicionário en aparece no `<main>` do arquivo. */
  const noticeCount = (rota: string, notice: string) => {
    const html = readFileSync(join(distDir, rota), 'utf-8');
    const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '';
    return main.split(notice).length - 1;
  };
  const notice = strings('en').fallback.notice;

  // Pedido de 2026-10-07: a Home EN sai do aviso, como a Sobre; o `lang` continua.
  it('em /en/ o aviso aparece exatamente 0 vezes no <main>', () => {
    expect(noticeCount('en/index.html', notice)).toBe(0);
  });

  // Sabatina fase 4, Decisão 16: o aviso quebrava a Sobre EN a 1366x650; o `lang` continua.
  it('em /en/about/ o aviso aparece exatamente 0 vezes no <main> (Decisão 16)', () => {
    expect(noticeCount('en/about/index.html', notice)).toBe(0);
  });

  // F-07, RF-28: a Pesquisa EN mostra o aviso quando campo "T" caiu no PT (no máximo uma vez, sem
  // contar o conteúdo exato); Publicações EN não exibe campo "T" nem "P" (Decisões 13 e 15).
  it('em /en/research/ o aviso aparece no máximo uma vez no <main>', () => {
    expect(noticeCount('en/research/index.html', notice)).toBeLessThanOrEqual(1);
  });

  // Ensino e Disciplina EN: só `nome`/`descricao`/`ementa` ligam o aviso (Decisão 13: campos "P" não).
  it('em /en/teaching/ e em cada disciplina EN o aviso aparece no máximo uma vez no <main>', () => {
    expect(noticeCount('en/teaching/index.html', notice)).toBeLessThanOrEqual(1);
    const dir = join(distDir, 'en', 'teaching');
    for (const entry of readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory())) {
      expect(
        noticeCount(`en/teaching/${entry.name}/index.html`, notice),
        entry.name,
      ).toBeLessThanOrEqual(1);
    }
  });

  it('em /en/publications/ não há aviso nem lang="pt-BR" no <main>', () => {
    const html = readFileSync(join(distDir, 'en/publications/index.html'), 'utf-8');
    const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '';
    expect(noticeCount('en/publications/index.html', notice)).toBe(0);
    expect(main.includes('lang="pt-BR"')).toBe(false);
  });

  it('nenhuma rota fora de dist/en/ traz o aviso', () => {
    for (const file of listSiteHtmlFiles().filter((f) => fileLocale(f) === 'pt')) {
      expect(readFileSync(file, 'utf-8').includes(notice), `${file} traz o aviso`).toBe(false);
    }
  });
});

describe('nenhuma fonte de terceiro (RNF-02)', () => {
  it('nenhum .html ou .css de dist/ (fora de admin/) referencia fonts.googleapis.com ou fonts.gstatic.com', () => {
    const arquivos = listFiles(distDir, ['.html', '.css']).filter((file) => !isAdminFile(file));
    for (const file of arquivos) {
      const conteudo = readFileSync(file, 'utf-8');
      expect(conteudo.includes('fonts.googleapis.com'), `${file} referencia fonts.googleapis.com`).toBe(
        false,
      );
      expect(conteudo.includes('fonts.gstatic.com'), `${file} referencia fonts.gstatic.com`).toBe(false);
    }
  });
});

/** Rótulo de rota (caminho relativo a `dist/`, com `/`) para mensagens de asserção e a tabela. */
function routeLabel(htmlAbsolutePath: string): string {
  return htmlAbsolutePath.replace(distDir, '').replace(/\\/g, '/');
}

// Import estático relativo (`import ... from "./x.js"` / `import"./x.js"`). Só specifiers `./` ou
// `../` são seguidos — hoje o Vite só emite import relativo entre chunks de `dist/_astro/`; um
// specifier absoluto (pacote npm) não é um arquivo de `dist/` para resolver. Imports **dentro** de
// `<script>` inline (sem `src`) também não são seguidos: o Astro nunca emite `import` num inline do
// site público (confirmado no `dist/` real — só chamadas diretas, sem `import`), e um professor não
// edita JavaScript.
const STATIC_IMPORT_REGEX = /(?:from|import)\s*["']([^"']+\.js)["']/g;

/**
 * Resolve, recursivamente e sem contar duas vezes, os arquivos JS **externos** referenciados por
 * uma rota (`<script src="/_astro/....js">`, mais o que cada um importa estaticamente) e separa o
 * conteúdo de cada `<script>` inline — a função única de que as asserções 6 (peso) e 7 (zero
 * framework) partem, para não reimplementar a travessia duas vezes.
 *
 * A chave de deduplicação é `resolve()` de `node:path` (sempre separador nativo do SO) nos dois
 * casos — `<script src>` e specifier de import —, para o mesmo arquivo alcançado pelos dois
 * caminhos não ser contado duas vezes por causa de uma chave em `\` e outra em `/`.
 *
 * @param routeHtmlPath Caminho do `.html` da rota, só para nomear o problema na mensagem de erro.
 * @param htmlContent Conteúdo do `.html` da rota.
 * @returns `{ externos, inlines }`: caminhos absolutos únicos dos arquivos JS externos (na ordem
 *   de descoberta) e o texto de cada `<script>` inline não vazio.
 * @throws {Error} se um `src` de `<script>` ou um specifier de import estático não resolver para um
 *   arquivo existente em `dist/` — nomeia a rota e o caminho resolvido, em vez de contar `0` em
 *   silêncio.
 */
function routeScriptFiles(
  routeHtmlPath: string,
  htmlContent: string,
): { externos: string[]; inlines: string[] } {
  const visited = new Set<string>();
  const externos: string[] = [];

  function collect(absolutePath: string): void {
    const key = resolve(absolutePath);
    if (visited.has(key)) return;
    visited.add(key);
    if (!existsSync(key)) {
      throw new Error(
        `${routeLabel(routeHtmlPath)}: script referenciado não existe em dist/ — caminho resolvido "${key}"`,
      );
    }
    externos.push(key);
    const source = readFileSync(key, 'utf-8');
    const dir = dirname(key);
    for (const match of source.matchAll(STATIC_IMPORT_REGEX)) {
      const specifier = match[1];
      if (!specifier.startsWith('.')) continue; // só relativos — ver comentário de STATIC_IMPORT_REGEX
      collect(resolve(dir, specifier));
    }
  }

  const inlines: string[] = [];
  const scriptTagRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
  for (const match of htmlContent.matchAll(scriptTagRegex)) {
    const attrs = match[1];
    const inlineBody = match[2];
    const srcMatch = attrs.match(/\bsrc="([^"]+\.js)"/);
    if (srcMatch) {
      collect(resolve(distDir, srcMatch[1].replace(/^\//, '')));
    } else if (inlineBody.trim() !== '') {
      inlines.push(inlineBody);
    }
  }

  return { externos, inlines };
}

describe('JS < 50 KB gzip por rota e zero framework de UI (RNF-02)', () => {
  const LIMITE_BYTES = 50 * 1024;
  const htmlFiles = listSiteHtmlFiles();

  it('cada rota tem menos de 50 KB de JavaScript comprimido (script externo + módulos importados + inline)', () => {
    const tabela: { rota: string; bytes: number }[] = [];
    for (const file of htmlFiles) {
      const conteudo = readFileSync(file, 'utf-8');
      const { externos, inlines } = routeScriptFiles(file, conteudo);
      let bytes = 0;
      for (const externo of externos) bytes += gzipSync(readFileSync(externo)).length;
      for (const inline of inlines) bytes += gzipSync(inline).length;
      tabela.push({ rota: routeLabel(file), bytes });
    }
    console.log('Rota → bytes gzip de JS:');
    for (const { rota, bytes } of tabela) {
      console.log(`  ${rota} → ${bytes} bytes`);
    }
    for (const { rota, bytes } of tabela) {
      expect(bytes, `rota ${rota} tem ${bytes} bytes gzip de JS, limite ${LIMITE_BYTES}`).toBeLessThan(
        LIMITE_BYTES,
      );
    }
  });

  it('nenhum JS referenciado pelas rotas do site contém "react-dom" ou "__REACT_DEVTOOLS" (o React do painel fica em dist/admin/)', () => {
    for (const file of htmlFiles) {
      const conteudo = readFileSync(file, 'utf-8');
      const { externos, inlines } = routeScriptFiles(file, conteudo);
      const bodies = [...externos.map((externo) => readFileSync(externo, 'utf-8')), ...inlines];
      for (const body of bodies) {
        expect(body.includes('react-dom'), `${routeLabel(file)} referencia react-dom`).toBe(false);
        expect(
          body.includes('__REACT_DEVTOOLS'),
          `${routeLabel(file)} referencia __REACT_DEVTOOLS`,
        ).toBe(false);
      }
    }
  });
});

describe('View Transitions: nomes únicos por página', () => {
  const htmlFiles = listSiteHtmlFiles();

  it('cada .html tem no máximo um vt-nome e um vt-menu, e ao menos um vt-nome', () => {
    for (const file of htmlFiles) {
      const conteudo = readFileSync(file, 'utf-8');
      for (const nome of ['vt-nome', 'vt-menu']) {
        const count = (conteudo.match(new RegExp(`class="[^"]*\\b${nome}\\b`, 'g')) ?? []).length;
        expect(count, `${file}: ${count} ${nome}`).toBeLessThanOrEqual(1);
      }
      expect(conteudo.includes('vt-nome'), `${file} sem vt-nome`).toBe(true);
    }
  });
});

describe('seletor de idioma (RF-29)', () => {
  /** Rota servida por um `.html` de `dist/`: `index.html` vira `/x/`; `404.html` fica como está. */
  const routeOf = (file: string) =>
    '/' +
    file
      .replace(distDir, '')
      .replace(/\\/g, '/')
      .replace(/^\//, '')
      .replace(/(^|\/)index\.html$/, '$1');

  it('toda página tem um único link com hreflang, para o par da rota, com o texto do idioma de destino', () => {
    for (const file of listSiteHtmlFiles()) {
      const html = readFileSync(file, 'utf-8');
      const route = routeOf(file);
      const lang = localeFromPath(route);
      const target = lang === 'pt' ? 'en' : 'pt';
      const links = [...html.matchAll(/<a\s[^>]*\bhreflang="[^"]*"[^>]*>[\s\S]*?<\/a>/g)].map(
        (m) => m[0],
      );
      expect(links.length, `${route}: ${links.length} links com hreflang`).toBe(1);
      const link = links[0];
      expect(link, `${route}: href`).toContain(`href="${counterpartPath(route)}"`);
      expect(link, `${route}: hreflang`).toContain(`hreflang="${HTML_LANG[target]}"`);
      expect(link, `${route}: lang`).toContain(` lang="${HTML_LANG[target]}"`);
      expect(link, `${route}: texto visível`).toContain(`>${strings(lang).language.code}</span>`);
      expect(link, `${route}: nome acessível`).toContain(strings(lang).language.name);
      expect(link, `${route}: sem vt-*`).not.toMatch(/\bvt-/);
    }
  });

  it('/ensino/ leva a /en/teaching/ e a disciplina troca só o prefixo e o segmento', () => {
    const href = (rota: string) =>
      readFileSync(join(distDir, rota, 'index.html'), 'utf-8').match(
        /<a\s[^>]*\bhreflang="[^"]*"[^>]*>/,
      )?.[0];
    expect(href('ensino')).toContain('href="/en/teaching/"');
    expect(href('en/teaching')).toContain('href="/ensino/"');
    const slug = readdirSync(join(distDir, 'ensino'), { withFileTypes: true }).find((e) =>
      e.isDirectory(),
    )?.name as string;
    expect(href(`ensino/${slug}`)).toContain(`href="/en/teaching/${slug}/"`);
    expect(href(`en/teaching/${slug}`)).toContain(`href="/ensino/${slug}/"`);
  });
});

describe('canonical e hreflang (RF-30, RN-09)', () => {
  const is404 = (route: string) => route === '/404.html' || route === '/en/404.html';
  /** Rota servida por um `.html`: `x/index.html` vira `/x/`; `404.html` fica como está. */
  const routeOf = (file: string) =>
    '/' +
    file
      .replace(distDir, '')
      .replace(/\\/g, '/')
      .replace(/^\//, '')
      .replace(/(^|\/)index\.html$/, '$1');
  const read = (route: string) =>
    readFileSync(join(distDir, route.replace(/^\//, ''), 'index.html'), 'utf-8');
  const canonicals = (html: string) => [...html.matchAll(/<link rel="canonical" href="([^"]*)"\s*\/?>/g)];
  const alternates = (html: string) =>
    [...html.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"\s*\/?>/g)].map(
      (m) => ({ hreflang: m[1], href: m[2] }),
    );
  const origin = new URL(siteConfig.siteUrl).origin;
  const pages = listSiteHtmlFiles()
    .map((file) => ({ file, route: routeOf(file) }))
    .filter(({ route }) => !is404(route));

  it('a origem do canonical da Home é a de `siteConfig.siteUrl`', () => {
    expect(new URL(canonicals(read('/'))[0][1]).origin).toBe(origin);
  });

  it('toda página (fora as 404) tem um canonical, igual à URL da própria rota', () => {
    for (const { file, route } of pages) {
      const found = canonicals(readFileSync(file, 'utf-8'));
      expect(found.length, `${route}: ${found.length} canonicals`).toBe(1);
      expect(found[0][1], `${route}: canonical`).toBe(`${origin}${route}`);
    }
  });

  it('toda página tem os alternates pt-BR, en e x-default, absolutos, com x-default = pt-BR', () => {
    for (const { file, route } of pages) {
      const found = alternates(readFileSync(file, 'utf-8'));
      expect(
        found.map((a) => a.hreflang),
        `${route}: hreflang`,
      ).toEqual(['pt-BR', 'en', 'x-default']);
      const [pt, en, xDefault] = found;
      expect(pt.href, `${route}: pt-BR`).toBe(
        `${origin}${localeFromPath(route) === 'pt' ? route : counterpartPath(route)}`,
      );
      expect(en.href, `${route}: en`).toBe(
        `${origin}${localeFromPath(route) === 'en' ? route : counterpartPath(route)}`,
      );
      expect(xDefault.href, `${route}: x-default`).toBe(pt.href);
    }
  });

  it('reciprocidade: a página apontada pelo alternate en existe e aponta de volta no pt-BR', () => {
    for (const { file, route } of pages) {
      const enHref = alternates(readFileSync(file, 'utf-8'))[1].href;
      const enRoute = enHref.slice(origin.length);
      expect(existsSync(join(distDir, enRoute, 'index.html')), `${route}: ${enRoute} não existe`).toBe(
        true,
      );
      const back = alternates(read(enRoute));
      const ptHref = back.find((a) => a.hreflang === 'pt-BR')?.href;
      const own = alternates(readFileSync(file, 'utf-8'))[0].href;
      expect(ptHref, `${enRoute} não aponta de volta para o pt-BR de ${route}`).toBe(own);
    }
  });

  it.each(['404.html', 'en/404.html'])('dist/%s não tem canonical nem alternate', (rota) => {
    const html = readFileSync(join(distDir, rota), 'utf-8');
    expect(canonicals(html).length).toBe(0);
    expect(alternates(html).length).toBe(0);
    expect(html.includes('rel="canonical"') || html.includes('rel="alternate"')).toBe(false);
  });
});

describe('sitemap bilíngue (RF-30, RN-01)', () => {
  const origin = new URL(siteConfig.siteUrl).origin;
  /** Rota servida por um `.html`: `x/index.html` vira `/x/`; `404.html` fica como está. */
  const routeOf = (file: string) =>
    '/' +
    file
      .replace(distDir, '')
      .replace(/\\/g, '/')
      .replace(/^\//, '')
      .replace(/(^|\/)index\.html$/, '$1');
  const sitemap = readFileSync(join(distDir, 'sitemap-0.xml'), 'utf-8');
  const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: m[1].match(/<loc>([^<]*)<\/loc>/)?.[1] as string,
    links: [...m[1].matchAll(/<xhtml:link rel="alternate" hreflang="([^"]*)" href="([^"]*)"\s*\/>/g)].map(
      (l) => ({ hreflang: l[1], href: l[2] }),
    ),
  }));
  // O conjunto esperado vem das rotas `.html` do `dist/`, não do próprio sitemap.
  const expected = listSiteHtmlFiles()
    .map(routeOf)
    .filter((route) => route !== '/404.html' && route !== '/en/404.html')
    .map((route) => `${origin}${route}`);

  it('o sitemap-index.xml aponta para o sitemap-0.xml', () => {
    const index = readFileSync(join(distDir, 'sitemap-index.xml'), 'utf-8');
    expect(index).toContain(`<loc>${origin}/sitemap-0.xml</loc>`);
  });

  it('o conjunto de <loc> é exatamente o das rotas .html de dist/ (fora de admin/ e das 404)', () => {
    expect(expected.length).toBeGreaterThan(0);
    expect(entries.map((e) => e.loc).sort()).toEqual([...expected].sort());
  });

  it('nenhum <loc> com /404 nem /admin, e nenhum duplicado', () => {
    const locs = entries.map((e) => e.loc);
    for (const loc of locs) {
      expect(loc, loc).not.toMatch(/\/404|\/admin/);
    }
    expect(new Set(locs).size).toBe(locs.length);
  });

  // RN-01: rascunho não gera página, então a rota nunca entra no sitemap.
  it('todo <loc> de disciplina tem o slug de uma disciplina publicada (nenhum rascunho)', () => {
    const publicadas = new Set(
      listMarkdownFiles(join(contentDir, 'disciplinas'))
        .filter((file) => matter.read(file).data.publicado === true)
        .map((file) => courseSlug(file)),
    );
    const courseLocs = entries
      .map((e) => e.loc)
      .filter((loc) => /\/(ensino|en\/teaching)\/[^/]+\/$/.test(loc));
    expect(courseLocs.length, 'nenhum <loc> de disciplina conferido').toBeGreaterThan(0);
    for (const loc of courseLocs) {
      const slug = loc.split('/').at(-2) as string;
      expect(publicadas.has(slug), `${loc}: slug fora das disciplinas publicadas`).toBe(true);
    }
  });

  it('todo <loc> traz os alternates pt-BR, en e x-default, iguais aos do <head> da mesma página', () => {
    const alternates = (html: string) =>
      [...html.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"\s*\/?>/g)].map(
        (m) => ({ hreflang: m[1], href: m[2] }),
      );
    for (const { loc, links } of entries) {
      const route = loc.slice(origin.length);
      const head = alternates(readFileSync(join(distDir, route, 'index.html'), 'utf-8'));
      expect(head.length, `${route}: head sem alternates`).toBe(3);
      expect(links, `${route}: alternates do sitemap × do <head>`).toEqual(head);
    }
  });

  it('os pares são recíprocos: o par aponta para um <loc> que aponta de volta', () => {
    const byLoc = new Map(entries.map((e) => [e.loc, e.links]));
    for (const { loc, links } of entries) {
      for (const link of links.filter((l) => l.hreflang !== 'x-default')) {
        expect(byLoc.has(link.href), `${loc}: ${link.href} não está no sitemap`).toBe(true);
        expect(byLoc.get(link.href), `${link.href} não aponta de volta`).toEqual(links);
      }
    }
  });
});

describe('desempenho e metadados', () => {
  const htmlFiles = listSiteHtmlFiles();

  it.each(['publicacoes', 'en/publications'])('HTML de /%s/ não carrega o ScrollTrigger de saída (GSAP sob demanda)', (rota) => {
    const html = readFileSync(join(distDir, rota, 'index.html'), 'utf-8');
    const pending = [...html.matchAll(/<script[^>]+src="\/([^"]+)"/g)].map((m) => m[1]);
    const seen = new Set<string>();
    // Segue os imports estáticos: um chunk importado estaticamente também baixa de saída.
    // O `import()` dinâmico não entra. `scrollerProxy` identifica o código da biblioteca — o
    // nome "ScrollTrigger" sozinho aparece no script da página, no caminho do import().
    while (pending.length > 0) {
      const file = pending.pop() as string;
      if (seen.has(file)) continue;
      seen.add(file);
      const code = readFileSync(join(distDir, file), 'utf-8');
      expect(code.includes('scrollerProxy'), `${file} traz o ScrollTrigger`).toBe(false);
      for (const m of code.matchAll(/(?:from|import)\s*["'`]\.\/([^"'`]+)["'`]/g)) {
        pending.push(`${dirname(file)}/${m[1]}`);
      }
    }
    expect(seen.size, `nenhum script lido em /${rota}/`).toBeGreaterThan(0);
  });

  it('dist/favicon.svg existe e toda página o declara', () => {
    expect(existsSync(join(distDir, 'favicon.svg'))).toBe(true);
    for (const file of htmlFiles) {
      expect(readFileSync(file, 'utf-8'), file).toContain('href="/favicon.svg"');
    }
  });
});

describe('navegação principal sem "Início"', () => {
  const htmlFiles = listSiteHtmlFiles();

  it('em toda página, o <nav> principal não tem link para "/" — a volta à Home é o nome', () => {
    for (const file of htmlFiles) {
      const html = readFileSync(file, 'utf-8');
      const label = strings(fileLocale(file)).site.mainNavLabel;
      const nav = html.match(new RegExp(`<nav aria-label="${label}"[\\s\\S]*?</nav>`))?.[0];
      expect(nav, `${file} sem navegação principal`).toBeDefined();
      expect(nav?.includes('href="/"'), `${file}: menu com "Início"`).toBe(false);
      expect(nav?.includes('href="/en/"'), `${file}: menu com "Início"`).toBe(false);
    }
  });
});

describe('menu do celular: um botão para o contêiner da navegação e do seletor', () => {
  /** Elemento que começa em `inicio`, até a tag que o fecha (conta o aninhamento da mesma tag). */
  const elementFrom = (html: string, inicio: number) => {
    const tag = html.slice(inicio).match(/^<([a-z]+)/)?.[1] ?? '';
    const tags = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g');
    tags.lastIndex = inicio;
    let depth = 0;
    for (let m = tags.exec(html); m; m = tags.exec(html)) {
      depth += m[0].startsWith('</') ? -1 : 1;
      if (depth === 0) return html.slice(inicio, m.index + m[0].length);
    }
    return html.slice(inicio);
  };

  it('em toda página, o botão fechado aponta (aria-controls) para o elemento com o <nav> e o seletor', () => {
    for (const file of listSiteHtmlFiles()) {
      const html = readFileSync(file, 'utf-8');
      const t = strings(fileLocale(file)).site;
      // As abas da disciplina também são botões com `aria-controls`: o do menu é o de rótulo "Abrir menu".
      const botoes = [...html.matchAll(/<button\s[^>]*\baria-controls="([^"]+)"[^>]*>/g)].filter((m) =>
        m[0].includes(`aria-label="${t.openMenu}"`),
      );
      expect(botoes.length, `${file}: ${botoes.length} botões de menu`).toBe(1);
      const [tagBotao, alvo] = botoes[0];
      expect(tagBotao, file).toContain('aria-expanded="false"');
      const inicio = html.search(new RegExp(`<[a-z]+\\s[^>]*\\bid="${alvo}"`));
      expect(inicio, `${file}: sem #${alvo}`).toBeGreaterThan(-1);
      const caixa = elementFrom(html, inicio);
      expect(caixa, `${file}: <nav> fora de #${alvo}`).toContain(`<nav aria-label="${t.mainNavLabel}"`);
      expect(caixa, `${file}: seletor fora de #${alvo}`).toMatch(/<a\s[^>]*\bhreflang="/);
    }
  });
});

describe('página de disciplina: seta de volta no lugar da trilha', () => {
  // PT: dist/ensino/<slug>/ -> /ensino/; EN (RF-28): dist/en/teaching/<slug>/ -> /en/teaching/.
  const arvores = [
    { dir: join(distDir, 'ensino'), locale: 'pt', href: '/ensino/' },
    { dir: join(distDir, 'en', 'teaching'), locale: 'en', href: '/en/teaching/' },
  ] as const;

  for (const { dir, locale, href } of arvores) {
    const rotulo = strings(locale).course.back;
    it(`${locale}: sem "Trilha de navegação"; um link "${rotulo}" para ${href} antes do <h1>`, () => {
      const pages = readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => join(dir, entry.name, 'index.html'));
      expect(pages.length).toBeGreaterThan(0);
      for (const file of pages) {
        const html = readFileSync(file, 'utf-8');
        expect(html.includes('Trilha de navegação'), `${file} ainda tem a trilha`).toBe(false);
        const backTag = html.match(
          new RegExp(`<a [^>]*aria-label="${rotulo}"[^>]*>`),
        )?.[0];
        expect(backTag, `${file} sem a seta de volta`).toBeDefined();
        expect(backTag, file).toContain(`href="${href}"`);
        expect(html.indexOf(backTag as string), `${file}: a seta vem antes do <h1>`).toBeLessThan(
          html.indexOf('<h1'),
        );
      }
    });
  }
});

describe('contato da Home igual ao da Sobre', () => {
  /** Links do parágrafo de contato (o que tem o `mailto:`), na ordem em que aparecem. */
  const contactHrefs = (rota: string) => {
    const html = readFileSync(join(distDir, rota, 'index.html'), 'utf-8');
    const bloco = html.match(/<p[^>]*>(?:(?!<\/p>)[\s\S])*?mailto:[\s\S]*?<\/p>/)?.[0] ?? '';
    return [...bloco.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  };

  it('mesmos links, na mesma sequência, começando pelo e-mail', () => {
    const sobre = contactHrefs('sobre');
    expect(sobre.length).toBeGreaterThan(1);
    expect(sobre[0]).toMatch(/^mailto:/);
    expect(contactHrefs('')).toEqual(sobre);
  });

  it('o mesmo vale em inglês (/en/ e /en/about/)', () => {
    const about = contactHrefs('en/about');
    expect(about.length).toBeGreaterThan(1);
    expect(about[0]).toMatch(/^mailto:/);
    expect(contactHrefs('en')).toEqual(about);
  });
});

describe('cabeçalho de página fora da área que rola', () => {
  it('nas páginas internas, o <h1> vem antes do #conteudo (que rola), não dentro dele', () => {
    for (const file of listSiteHtmlFiles()) {
      const html = readFileSync(file, 'utf-8');
      const scroller = html.indexOf('id="conteudo"');
      expect(scroller, `${file} sem #conteudo`).toBeGreaterThan(-1);
      // a Home (PT e EN) não tem cabeçalho de página
      if (file === join(distDir, 'index.html') || file === join(distDir, 'en', 'index.html')) continue;
      expect(html.indexOf('<h1'), `${file}: <h1> dentro da área que rola`).toBeLessThan(scroller);
    }
  });
});

describe('sublinhado que segue o cursor (link-traco) no menu e no contato', () => {
  /** Tags <a> de um trecho de HTML. */
  const anchors = (trecho: string) => trecho.match(/<a [^>]*>[\s\S]*?<\/a>/g) ?? [];

  it('todo link do menu principal usa link-traco', () => {
    for (const file of listSiteHtmlFiles()) {
      const html = readFileSync(file, 'utf-8');
      const label = strings(fileLocale(file)).site.mainNavLabel;
      const nav = html.match(new RegExp(`<nav aria-label="${label}"[\\s\\S]*?</nav>`))?.[0] ?? '';
      const links = anchors(nav);
      expect(links.length, file).toBeGreaterThan(0);
      for (const link of links) expect(link, file).toContain('link-traco');
    }
  });

  it('todo link do contato (Home e Sobre) usa link-traco', () => {
    for (const rota of ['', 'sobre', 'en', 'en/about']) {
      const html = readFileSync(join(distDir, rota, 'index.html'), 'utf-8');
      const bloco = html.match(/<p[^>]*>(?:(?!<\/p>)[\s\S])*?mailto:[\s\S]*?<\/p>/)?.[0] ?? '';
      const links = anchors(bloco);
      expect(links.length, rota).toBeGreaterThan(1);
      for (const link of links) expect(link, rota).toContain('link-traco');
    }
  });
});

describe('aula e lista sem link (plano 086, RF-24)', () => {
  const locales = ['pt', 'en'] as const;
  type Aula = { url?: string };
  type Disciplina = { slug: string; status: string; aulas: Aula[]; listas: Aula[] };

  /** Disciplinas publicadas, lidas de `content/` (nunca do `dist/`, que é o artefato testado). */
  const disciplinas: Disciplina[] = listMarkdownFiles(join(contentDir, 'disciplinas'))
    .map((file) => ({ file, data: matter.read(file).data }))
    .filter(({ data }) => data.publicado === true)
    .map(({ file, data }) => ({
      slug: courseSlug(file),
      status: String(data.status),
      aulas: data.aulas ?? [],
      listas: data.listas ?? [],
    }));

  // O `z.url()` do Zod 4 apara as pontas da URL; o esperado também usa `trim()` nas asserções 1 e 3.
  /** `url` preenchida: texto com algo além de espaço (RF-24: em branco vale como ausente). */
  const hasUrl = (item: Aula | undefined) => typeof item?.url === 'string' && item.url.trim() !== '';

  const pageOf = (slug: string, locale: (typeof locales)[number]) =>
    readFileSync(join(distDir, coursePath(slug, locale), 'index.html'), 'utf-8');

  /** HTML do painel `id` (`aulas` ou `listas`), do `<section>` ao `</section>`. */
  function panel(html: string, id: string): string {
    const start = html.indexOf(`<section id="${id}"`);
    if (start === -1) return '';
    return html.slice(start, html.indexOf('</section>', start));
  }

  /**
   * `href` de cada `<a>` com `class` começando em `cls`, decodificado, na ordem. Link sem `href`
   * (o Astro omite o valor vazio: `<a href class=…>`) entra como `''`, para não passar despercebida.
   */
  const linksOf = (html: string, cls: string) =>
    [...html.matchAll(/<a\s[^>]*>/g)]
      .map((m) => m[0])
      .filter((tag) => new RegExp(`\\sclass="${cls}[ "]`).test(tag))
      .map((tag) => decodeAttr(tag.match(/\shref="([^"]*)"/)?.[1] ?? ''));

  it('o conteúdo tem disciplina publicada (o laço não é vazio)', () => {
    expect(disciplinas.length).toBeGreaterThan(0);
  });

  it.each([
    ['aulas', 'aulas', 'cartao aula'],
    ['listas', 'listas', 'cartao flex-col'],
  ] as const)('%s: um <li> por item e um link só nos que têm url, na mesma ordem', (id, key, cls) => {
    let checked = 0;
    for (const course of disciplinas) {
      const items = course[key];
      if (items.length === 0) continue;
      for (const locale of locales) {
        const section = panel(pageOf(course.slug, locale), id);
        const itemCount = section.split(`<li class="${cls}`).length - 1;
        expect(itemCount, `${locale}/${course.slug} ${id}: <li>`).toBe(items.length);
        expect(linksOf(section, 'cartao-link'), `${locale}/${course.slug} ${id}: links`).toEqual(
          items.filter(hasUrl).map((item) => item.url?.trim()),
        );
        checked += 1;
      }
    }
    expect(checked, `nenhuma disciplina com ${id}`).toBeGreaterThan(0);
  });

  it('capa: o botão "Última aula" existe se e só se a última aula tem url', () => {
    let checked = 0;
    for (const course of disciplinas.filter((c) => c.status === 'atual')) {
      const latest = course.aulas.at(-1);
      for (const locale of locales) {
        const buttons = linksOf(pageOf(course.slug, locale), 'botao botao-cheio');
        expect(buttons, `${locale}/${course.slug}: botão`).toEqual(hasUrl(latest) ? [latest?.url?.trim()] : []);
        checked += 1;
      }
    }
    expect(checked, 'nenhuma disciplina em curso').toBeGreaterThan(0);
  });

  it('Ensino: o atalho da última aula tem <a> se e só se ela tem url', () => {
    let checked = 0;
    for (const locale of locales) {
      const html = readFileSync(
        join(distDir, locale === 'pt' ? 'ensino' : 'en/teaching', 'index.html'),
        'utf-8',
      );
      const cards = html.split('<article ').slice(1);
      for (const course of disciplinas.filter((c) => c.status === 'atual' && c.aulas.length > 0)) {
        const card = cards.find((c) => c.includes(`href="${coursePath(course.slug, locale)}"`));
        expect(card, `${locale}/${course.slug}: cartão em Ensino`).toBeDefined();
        const shortcut = card?.match(/·<\/span>\s*<(a|span)\b/)?.[1];
        expect(shortcut, `${locale}/${course.slug}: atalho`).toBe(hasUrl(course.aulas.at(-1)) ? 'a' : 'span');
        checked += 1;
      }
    }
    expect(checked, 'nenhuma disciplina em curso com aula').toBeGreaterThan(0);
  });
});

describe('/admin fora da indexação (RF-30, Decisão 8)', () => {
  const blocks = parseHeadersFile(readFileSync(join(distDir, '_headers'), 'utf-8'));
  const robotsTag = ([name]: [string, string]) => name.toLowerCase() === 'x-robots-tag';

  it('existe um bloco /admin/* com X-Robots-Tag: noindex', () => {
    const adminBlock = blocks.find((block) => block.pattern === '/admin/*');
    expect(adminBlock, 'bloco /admin/* ausente de dist/_headers').toBeDefined();
    expect(adminBlock?.headers.filter(robotsTag).map(([, value]) => value)).toContain('noindex');
  });

  it('o noindex do /admin/* não depende do /*', () => {
    const withoutGlobalTag = blocks.map((block) =>
      block.pattern === '/*' ? { ...block, headers: block.headers.filter((h) => !robotsTag(h)) } : block,
    );
    const adminBlock = withoutGlobalTag.find((block) => block.pattern === '/admin/*');
    expect(adminBlock, 'bloco /admin/* ausente depois de tirar o X-Robots-Tag do /*').toBeDefined();
    expect(adminBlock?.headers.filter(robotsTag).map(([, value]) => value)).toContain('noindex');
  });

  it('dist/robots.txt não tem Disallow: /admin', () => {
    const robots = readFileSync(join(distDir, 'robots.txt'), 'utf-8');
    expect(robots).toMatch(/^User-agent:/im);
    expect(robots).not.toMatch(/^Disallow:\s*\/admin/im);
  });
});

describe('description das páginas fixas (RF-30, Decisões 2 e 9)', () => {
  const locales = ['pt', 'en'] as const;
  const fixedKeys = ['about', 'research', 'publications', 'teaching', 'outreach'] as const;

  /** Todos os `content` de `<meta name="description">` do HTML, decodificados. */
  const descriptionsOf = (html: string) =>
    [...html.matchAll(/<meta name="description" content="([^"]*)"/g)].map((m) => decodeAttr(m[1]));

  /** As sete páginas fixas de um idioma: arquivo em `dist/` e a description esperada do dicionário. */
  const fixedPages = (locale: (typeof locales)[number]) => {
    const t = strings(locale);
    const prefix = locale === 'en' ? 'en/' : '';
    return [
      { label: `${locale} home`, file: `${prefix}index.html`, expected: t.site.description },
      ...fixedKeys.map((key) => ({
        label: `${locale} ${key}`,
        file: `${routePath(key, locale).slice(1)}index.html`,
        expected: t[key].description,
      })),
      { label: `${locale} 404`, file: `${prefix}404.html`, expected: t.notFound.description },
    ];
  };

  it('cada página fixa tem a description da sua chave do dicionário', () => {
    let checked = 0;
    for (const locale of locales) {
      for (const page of fixedPages(locale)) {
        const found = descriptionsOf(readFileSync(join(distDir, page.file), 'utf-8'));
        expect(found, `${page.label}: description`).toEqual([page.expected]);
        checked += 1;
      }
    }
    expect(checked, 'nenhuma página fixa conferida').toBe(14);
  });

  it('as sete descriptions de um idioma, como saíram no dist/, são distintas entre si', () => {
    for (const locale of locales) {
      const texts = fixedPages(locale).flatMap((page) =>
        descriptionsOf(readFileSync(join(distDir, page.file), 'utf-8')),
      );
      expect(texts.length, `${locale}: páginas fixas`).toBe(7);
      expect(new Set(texts).size, `${locale}: descriptions repetidas`).toBe(texts.length);
    }
  });

  it('toda página fora de admin/ tem uma única description de 1 a 160 caracteres', () => {
    const files = listSiteHtmlFiles();
    expect(files.length, 'nenhuma página em dist/').toBeGreaterThan(0);
    for (const file of files) {
      const found = descriptionsOf(readFileSync(file, 'utf-8'));
      const route = file.replace(distDir, '');
      expect(found.length, `${route}: número de <meta name="description">`).toBe(1);
      expect(found[0].length, `${route}: tamanho da description`).toBeGreaterThanOrEqual(1);
      expect(found[0].length, `${route}: tamanho da description`).toBeLessThanOrEqual(160);
    }
  });
});

describe('description da disciplina e da Extensão (RF-30, Decisão 6)', () => {
  const locales = ['pt', 'en'] as const;
  type Loc = (typeof locales)[number];
  /** Só os campos de texto que a regra lê; o resto do front matter não importa aqui. */
  type FrontMatter = {
    descricao?: string;
    ementa?: string;
    corpo?: string;
    en?: { descricao?: string; ementa?: string; corpo?: string };
  };

  /** Todos os `content` de `<meta name="description">` do HTML, decodificados. */
  const descriptionsOf = (html: string) =>
    [...html.matchAll(/<meta name="description" content="([^"]*)"/g)].map((m) => decodeAttr(m[1]));

  /** Os arquivos publicados de uma coleção de `content/`, com o front matter lido por gray-matter. */
  const publishedOf = (collection: string) =>
    listMarkdownFiles(join(contentDir, collection))
      .map((file) => ({ file, slug: courseSlug(file), data: matter.read(file).data as FrontMatter & { publicado?: boolean } }))
      .filter(({ data }) => data.publicado === true);

  /** Textos candidatos da regra: o campo do idioma da rota, e nunca o PT na rota EN (Decisão 6). */
  const courseCandidates = (data: FrontMatter, locale: Loc) =>
    locale === 'en' ? [data.en?.descricao, data.en?.ementa] : [data.descricao, data.ementa];
  const postCandidates = (data: FrontMatter, locale: Loc) => [
    locale === 'en' ? data.en?.corpo : data.corpo,
  ];

  const readMeta = (route: string) =>
    descriptionsOf(readFileSync(join(distDir, route, 'index.html'), 'utf-8'));

  it('toda disciplina publicada tem, nos dois idiomas, a description da regra', () => {
    let checked = 0;
    for (const { slug, data } of publishedOf('disciplinas')) {
      for (const locale of locales) {
        const expected = metaDescription(
          courseCandidates(data, locale),
          strings(locale).teaching.description,
        );
        expect(readMeta(coursePath(slug, locale)), `${locale} ${slug}`).toEqual([expected]);
        checked += 1;
      }
    }
    expect(checked, 'nenhuma disciplina conferida').toBeGreaterThan(0);
  });

  it('todo item de Extensão publicado tem, nos dois idiomas, a description da regra', () => {
    let checked = 0;
    for (const { slug, data } of publishedOf('extensao')) {
      for (const locale of locales) {
        const expected = metaDescription(
          postCandidates(data, locale),
          strings(locale).outreach.description,
        );
        expect(readMeta(postPath(slug, locale)), `${locale} ${slug}`).toEqual([expected]);
        checked += 1;
      }
    }
    expect(checked, 'nenhum item de Extensão conferido').toBeGreaterThan(0);
  });

  it('rota EN sem o campo `en` usa o texto em inglês da página-mãe, nunca o início do PT do item', () => {
    let checkedCourses = 0;
    let checkedPosts = 0;
    const enTeaching = strings('en').teaching.description;
    const enOutreach = strings('en').outreach.description;
    const startOf = (text: string) => metaDescription([text], '').slice(0, 40);

    for (const { slug, data } of publishedOf('disciplinas')) {
      const found = readMeta(coursePath(slug, 'en'));
      expect(found.length, `en ${slug}`).toBe(1);
      for (const pt of [data.descricao, data.ementa]) {
        if (typeof pt === 'string' && pt.trim() !== '') {
          expect(found[0], `en ${slug}: texto PT`).not.toContain(startOf(pt));
        }
      }
      if (!data.en?.descricao?.trim() && !data.en?.ementa?.trim()) {
        expect(found[0], `en ${slug}`).toBe(enTeaching);
      }
      checkedCourses += 1;
    }
    for (const { slug, data } of publishedOf('extensao')) {
      const found = readMeta(postPath(slug, 'en'));
      expect(found.length, `en ${slug}`).toBe(1);
      if (typeof data.corpo === 'string' && data.corpo.trim() !== '') {
        expect(found[0], `en ${slug}: texto PT`).not.toContain(startOf(data.corpo));
      }
      if (!data.en?.corpo?.trim()) expect(found[0], `en ${slug}`).toBe(enOutreach);
      checkedPosts += 1;
    }
    expect(checkedCourses, 'nenhuma rota EN de disciplina conferida').toBeGreaterThan(0);
    expect(checkedPosts, 'nenhuma rota EN de Extensão conferida').toBeGreaterThan(0);
  });
});

describe('Open Graph e Twitter card (RF-30, Decisões 1 e 9)', () => {
  const files = listSiteHtmlFiles();
  const is404 = (file: string) => file.replace(/\\/g, '/').endsWith('/404.html');

  /** Valores (decodificados) do `content` das `<meta>` cuja chave é `key`, por `property` ou `name`. */
  const metaValues = (html: string, key: string) =>
    [...html.matchAll(/<meta\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((tag) => tag.includes(`property="${key}"`) || tag.includes(`name="${key}"`))
      .map((tag) => decodeAttr(/content="([^"]*)"/.exec(tag)?.[1] ?? ''));

  /** Texto decodificado do `<title>`. */
  const titleOf = (html: string) => decodeAttr(/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '');

  it('toda página fora de admin/ tem exatamente uma de cada tag', () => {
    expect(files.length, 'nenhuma página em dist/').toBeGreaterThan(0);
    for (const file of files) {
      const html = readFileSync(file, 'utf-8');
      for (const key of ['og:title', 'og:type', 'og:description', 'og:image', 'twitter:card']) {
        expect(metaValues(html, key).length, `${file.replace(distDir, '')}: ${key}`).toBe(1);
      }
    }
  });

  it('og:title e og:description espelham <title> e a description; og:type e twitter:card são fixos', () => {
    for (const file of files) {
      const html = readFileSync(file, 'utf-8');
      const route = file.replace(distDir, '');
      expect(metaValues(html, 'og:title'), `${route}: og:title`).toEqual([titleOf(html)]);
      expect(metaValues(html, 'og:description'), `${route}: og:description`).toEqual(
        metaValues(html, 'description'),
      );
      expect(metaValues(html, 'og:type'), `${route}: og:type`).toEqual(['website']);
      expect(metaValues(html, 'twitter:card'), `${route}: twitter:card`).toEqual([
        'summary_large_image',
      ]);
    }
  });

  it('og:image é a URL absoluta de /og.png em toda página', () => {
    const expected = new URL('/og.png', siteConfig.siteUrl).href;
    for (const file of files) {
      expect(metaValues(readFileSync(file, 'utf-8'), 'og:image'), file.replace(distDir, '')).toEqual([
        expected,
      ]);
    }
  });

  it('og:url é igual ao canonical fora das 404 e não existe nas duas 404', () => {
    let withUrl = 0;
    let without = 0;
    for (const file of files) {
      const html = readFileSync(file, 'utf-8');
      const route = file.replace(distDir, '');
      const urls = metaValues(html, 'og:url');
      if (is404(file)) {
        expect(urls.length, `${route}: og:url na 404`).toBe(0);
        without += 1;
      } else {
        const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
        expect(canonical, `${route}: canonical`).toBeDefined();
        expect(urls, `${route}: og:url`).toEqual([decodeAttr(canonical as string)]);
        withUrl += 1;
      }
    }
    expect(without, 'as duas 404').toBe(2);
    expect(withUrl, 'nenhuma página com og:url').toBeGreaterThan(0);
  });

  it('dist/og.png é um PNG de 1200x630', () => {
    const path = join(distDir, 'og.png');
    expect(existsSync(path), 'dist/og.png ausente').toBe(true);
    const bytes = readFileSync(path);
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(bytes.subarray(12, 16).toString('latin1')).toBe('IHDR');
    expect(bytes.readUInt32BE(16), 'largura').toBe(1200);
    expect(bytes.readUInt32BE(20), 'altura').toBe(630);
  });
});

describe('imagens de /uploads (RNF-01, Decisão 3)', () => {
  const portraitSrc = '/uploads/profile.jpg';
  const portraitPages = ['index.html', 'sobre/index.html', 'en/index.html', 'en/about/index.html'];

  /** Valor (decodificado) do atributo `name` de uma tag, ou `undefined` se ela não o tem. */
  const attrOf = (tag: string, name: string) => {
    const raw = new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
    return raw === undefined ? undefined : decodeAttr(raw);
  };

  it('o retrato tem width/height do original e srcset com variantes existentes e o original por último', async () => {
    // O esperado vem do `sharp` sobre o original em `public/`, não do `dist/`.
    const { autoOrient } = await sharp(join(repoRoot, 'public', portraitSrc)).metadata();
    let checkedVariants = 0;
    for (const page of portraitPages) {
      const html = readFileSync(join(distDir, page), 'utf-8');
      const tag = [...html.matchAll(/<img\b[^>]*>/g)]
        .map((m) => m[0])
        .find((candidate) => attrOf(candidate, 'src') === portraitSrc);
      expect(tag, `${page}: <img> do retrato`).toBeDefined();
      expect(attrOf(tag as string, 'width'), `${page}: width`).toBe(String(autoOrient.width));
      expect(attrOf(tag as string, 'height'), `${page}: height`).toBe(String(autoOrient.height));
      expect(attrOf(tag as string, 'sizes'), `${page}: sizes`).toBeDefined();
      const srcset = attrOf(tag as string, 'srcset');
      expect(srcset, `${page}: srcset`).toBeTruthy();
      const entries = (srcset as string)
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item !== '');
      // O original fecha o srcset, com a largura `autoOrient`; as outras entradas são variantes.
      expect(entries.at(-1), `${page}: último candidato do srcset`).toBe(
        `${portraitSrc} ${autoOrient.width}w`,
      );
      const variants = entries.slice(0, -1);
      expect(variants.length, `${page}: nenhuma variante no srcset`).toBeGreaterThan(0);
      for (const entry of variants) {
        const [url, descriptor] = entry.split(' ');
        const declared = Number(descriptor.replace('w', ''));
        const file = join(distDir, url);
        expect(existsSync(file), `${page}: ${url} ausente em dist/`).toBe(true);
        expect((await sharp(file).metadata()).width, `${page}: largura de ${url}`).toBe(declared);
        checkedVariants += 1;
      }
    }
    expect(checkedVariants, 'nenhuma variante conferida').toBeGreaterThan(0);
  });

  it('o original continua em dist/ e public/uploads/_webp não existe', () => {
    expect(existsSync(join(distDir, 'uploads', 'profile.jpg')), 'dist/uploads/profile.jpg').toBe(
      true,
    );
    expect(existsSync(join(repoRoot, 'public', 'uploads', '_webp')), 'public/uploads/_webp').toBe(
      false,
    );
  });
});

describe('foto da postagem na proporção dela (plano 088, RF-15)', () => {
  type Photo = { imagem: string };
  const locales = ['pt', 'en'] as const;

  /** Itens publicados de `extensao`, com as fotos do front matter. */
  const published = listMarkdownFiles(join(contentDir, 'extensao'))
    .map((file) => ({ slug: courseSlug(file), data: matter.read(file).data }))
    .filter(({ data }) => data.publicado === true)
    .map(({ slug, data }) => ({
      slug,
      photos: (data.fotos ?? []) as Photo[],
      enTitle: data.en?.titulo as string | undefined,
      enBody: data.en?.corpo as string | undefined,
    }));

  /**
   * Proporções esperadas, pelas dimensões `autoOrient` do `sharp` sobre `public/`, não do `dist/`: a de
   * cada foto, a da mais larga (largura da moldura) e a da mais alta (altura da moldura). Não passa por
   * `frameRatios`: se passasse, um defeito dela mudaria esperado e obtido juntos e o teste não o veria.
   */
  const expectedRatios = async (photos: Photo[]) => {
    const round = (ratio: number) => Math.round(ratio * 1e4) / 1e4;
    const each = await Promise.all(
      photos.map(async ({ imagem }) => {
        const { autoOrient } = await sharp(join(repoRoot, 'public', imagem)).metadata();
        return autoOrient.width / autoOrient.height;
      }),
    );
    return {
      each: each.map(round),
      widest: round(Math.max(...each)),
      tallest: round(Math.min(...each)),
    };
  };

  /** Valor (decodificado) do atributo `name` de uma tag, ou `undefined` se ela não o tem. */
  const attrOf = (tag: string, name: string) => {
    const raw = new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
    return raw === undefined ? undefined : decodeAttr(raw);
  };

  /** A tag de abertura da dobra: o `<div>` com a classe inteira `dobra` (do `PostView`). */
  const dobraTag = /<div\b[^>]*\sclass="(?:[^"]*\s)?dobra[\s"][^>]*>/;

  const htmlOf = (slug: string, locale: (typeof locales)[number]) =>
    readFileSync(join(distDir, postPath(slug, locale), 'index.html'), 'utf-8');

  it('o carrossel tem --proporcao e --proporcao-alta iguais às da foto mais larga e da mais alta', async () => {
    let checked = 0;
    for (const { slug, photos } of published.filter((item) => item.photos.length > 0)) {
      const { widest, tallest } = await expectedRatios(photos);
      for (const locale of locales) {
        const tag = /<[^>]*\sdata-carrossel[\s>][^>]*>/.exec(htmlOf(slug, locale))?.[0];
        expect(tag, `${locale} ${slug}: [data-carrossel]`).toBeDefined();
        expect(attrOf(tag as string, 'style'), `${locale} ${slug}`).toBe(
          `--proporcao: ${widest}; --proporcao-alta: ${tallest}`,
        );
        checked += 1;
      }
    }
    expect(checked, 'nenhuma postagem com fotos conferida').toBeGreaterThan(0);
  });

  it('cada slide tem --proporcao-foto da sua foto, e a faixa, --proporcao-final da última (2026-12-03)', async () => {
    let checked = 0;
    for (const { slug, photos } of published.filter((item) => item.photos.length > 0)) {
      const { each } = await expectedRatios(photos);
      for (const locale of locales) {
        const html = htmlOf(slug, locale);
        const track = /<ul\b[^>]*\sdata-trilho[\s>][^>]*>/.exec(html)?.[0];
        expect(track, `${locale} ${slug}: [data-trilho]`).toBeDefined();
        expect(attrOf(track as string, 'style'), `${locale} ${slug}: faixa`).toBe(
          `--proporcao-final: ${each[each.length - 1]}`,
        );
        const slides = [...html.matchAll(/<li\b[^>]*\sdata-slide[\s>][^>]*>/g)].map((m) => m[0]);
        expect(slides.length, `${locale} ${slug}: slides`).toBe(photos.length);
        for (const [index, tag] of slides.entries()) {
          expect(attrOf(tag, 'style'), `${locale} ${slug} #${index + 1}`).toBe(
            `--proporcao-foto: ${each[index]}`,
          );
          checked += 1;
        }
      }
    }
    expect(checked, 'nenhum slide conferido').toBeGreaterThan(0);
  });

  it('nenhum slide tem bg-papel nem aspect-[3/2]; todo slide tem a classe foto', () => {
    let slides = 0;
    for (const { slug, photos } of published.filter((item) => item.photos.length > 0)) {
      for (const locale of locales) {
        const tags = [...htmlOf(slug, locale).matchAll(/<li\b[^>]*\sdata-slide[\s>][^>]*>/g)].map(
          (m) => m[0],
        );
        expect(tags.length, `${locale} ${slug}: slides`).toBe(photos.length);
        for (const tag of tags) {
          const classes = (attrOf(tag, 'class') ?? '').split(/\s+/);
          expect(classes, `${locale} ${slug}: foto`).toContain('foto');
          expect(classes, `${locale} ${slug}: bg-papel`).not.toContain('bg-papel');
          expect(classes, `${locale} ${slug}: aspect`).not.toContain('aspect-[3/2]');
          slides += 1;
        }
      }
    }
    expect(slides, 'nenhum slide conferido').toBeGreaterThan(0);
  });

  it('cada <img> da foto grande tem width/height do original, srcset (original > 480 px) e sizes', async () => {
    let checked = 0;
    for (const { slug, photos } of published.filter((item) => item.photos.length > 0)) {
      const { widest } = await expectedRatios(photos);
      for (const locale of locales) {
        const slides = [...htmlOf(slug, locale).matchAll(/<li\b[^>]*\sdata-slide[\s>][\s\S]*?<\/li>/g)];
        expect(slides.length, `${locale} ${slug}: slides`).toBe(photos.length);
        for (const [index, slide] of slides.entries()) {
          const tag = /<img\b[^>]*>/.exec(slide[0])?.[0];
          expect(tag, `${locale} ${slug}: <img> do slide ${index + 1}`).toBeDefined();
          const { autoOrient } = await sharp(
            join(repoRoot, 'public', photos[index].imagem),
          ).metadata();
          const where = `${locale} ${slug} #${index + 1}`;
          expect(attrOf(tag as string, 'width'), `${where}: width`).toBe(String(autoOrient.width));
          expect(attrOf(tag as string, 'height'), `${where}: height`).toBe(
            String(autoOrient.height),
          );
          expect(attrOf(tag as string, 'sizes'), `${where}: sizes`).toBe(
            `(min-width: 64rem) min(calc(100vw - 22rem), calc(${widest} * 100vh)), min(100vw, calc(${widest} * 70vh))`,
          );
          // Original até 480 px não ganha variante, logo não tem srcset (plano 080).
          if (autoOrient.width > 480) {
            expect(attrOf(tag as string, 'srcset'), `${where}: srcset`).toBeTruthy();
          }
          checked += 1;
        }
      }
    }
    expect(checked, 'nenhuma foto conferida').toBeGreaterThan(0);
  });

  it('o contêiner da dobra não é a grade de 12 colunas', () => {
    let checked = 0;
    for (const { slug } of published.filter((item) => item.photos.length > 0)) {
      for (const locale of locales) {
        const tag = dobraTag.exec(htmlOf(slug, locale))?.[0];
        expect(tag, `${locale} ${slug}: contêiner da dobra`).toBeDefined();
        expect(attrOf(tag as string, 'class'), `${locale} ${slug}`).not.toContain('lg:grid-cols-12');
        checked += 1;
      }
    }
    expect(checked, 'nenhum contêiner conferido').toBeGreaterThan(0);
  });

  it('o aviso de idioma, quando existe, é o <p> irmão imediatamente anterior da dobra (regra de CSS)', () => {
    let withNotice = 0;
    for (const { slug, enTitle, enBody } of published.filter((i) => i.photos.length > 0)) {
      for (const locale of locales) {
        const html = htmlOf(slug, locale);
        const start = html.search(dobraTag);
        expect(start, `${locale} ${slug}: dobra`).toBeGreaterThan(0);
        const before = html.slice(0, start);
        // O aviso liga quando título ou texto caem no PT na rota EN (RN-06, F-07).
        const expectNotice = locale === 'en' && (!enTitle?.trim() || !enBody?.trim());
        expect(before.endsWith('</p>'), `${locale} ${slug}: <p> antes da dobra`).toBe(expectNotice);
        if (expectNotice) withNotice += 1;
      }
    }
    expect(withNotice, 'nenhuma rota EN com aviso conferida').toBeGreaterThan(0);
  });

  it('o carrossel tem a classe com-miniaturas só quando há mais de uma foto (plano 088)', () => {
    // Com uma foto não há miniaturas nem a coluna delas ao lado da foto.
    let single = 0;
    for (const { slug, photos } of published.filter((item) => item.photos.length > 0)) {
      for (const locale of locales) {
        const tag = /<[a-z]+\b[^>]*\sdata-carrossel[\s>=][^>]*>/.exec(htmlOf(slug, locale))?.[0];
        expect(tag, `${locale} ${slug}: [data-carrossel]`).toBeDefined();
        const classes = (attrOf(tag as string, 'class') ?? '').split(/\s+/);
        // Hoje só há postagens de uma foto; o ramo de várias vale quando existir uma (plano 088).
        expect(classes.includes('com-miniaturas'), `${locale} ${slug}: com-miniaturas`).toBe(
          photos.length > 1,
        );
        if (photos.length === 1) single += 1;
      }
    }
    expect(single, 'nenhuma postagem de uma foto conferida').toBeGreaterThan(0);
  });

  it('cada foto grande é um link para o próprio arquivo, com a contagem "N de M" do modal (2026-12-03)', () => {
    // Sem JS o link abre o arquivo (RNF-02); com JS o script abre o modal e mostra a contagem.
    const count = { pt: (n: number, t: number) => `${n} de ${t}`, en: (n: number, t: number) => `${n} of ${t}` };
    let checked = 0;
    for (const { slug, photos } of published.filter((item) => item.photos.length > 0)) {
      for (const locale of locales) {
        const slides = [...htmlOf(slug, locale).matchAll(/<li\b[^>]*\sdata-slide[\s>][\s\S]*?<\/li>/g)];
        expect(slides.length, `${locale} ${slug}: slides`).toBe(photos.length);
        for (const [index, slide] of slides.entries()) {
          const link = /<a\b[^>]*\sdata-ampliar[\s>][^>]*>/.exec(slide[0])?.[0];
          const where = `${locale} ${slug} #${index + 1}`;
          expect(link, `${where}: <a data-ampliar>`).toBeDefined();
          expect(attrOf(link as string, 'href'), `${where}: href`).toBe(photos[index].imagem);
          expect(attrOf(link as string, 'data-contagem'), `${where}: contagem`).toBe(
            count[locale](index + 1, photos.length),
          );
          checked += 1;
        }
      }
    }
    expect(checked, 'nenhuma foto conferida').toBeGreaterThan(0);
  });

  it('o modal da foto ampliada tem "Fechar"/"Close" e as setas só com mais de uma foto (2026-12-03)', () => {
    const close = { pt: 'Fechar', en: 'Close' };
    let checked = 0;
    for (const { slug, photos } of published.filter((item) => item.photos.length > 0)) {
      for (const locale of locales) {
        const dialog = /<dialog\b[^>]*\sdata-ampliacao[\s>][\s\S]*?<\/dialog>/.exec(
          htmlOf(slug, locale),
        )?.[0];
        expect(dialog, `${locale} ${slug}: <dialog data-ampliacao>`).toBeDefined();
        const closeButton = /<button\b[^>]*\sdata-fechar[\s>][^>]*>([\s\S]*?)<\/button>/.exec(
          dialog as string,
        );
        expect(closeButton?.[1].trim(), `${locale} ${slug}: Fechar`).toBe(close[locale]);
        // Hoje só há postagens de uma foto; o ramo das setas vale quando existir uma de várias.
        expect(/\sdata-anterior[\s>]/.test(dialog as string), `${locale} ${slug}: setas`).toBe(
          photos.length > 1,
        );
        checked += 1;
      }
    }
    expect(checked, 'nenhum modal conferido').toBeGreaterThan(0);
  });

  describe('postagem sem fotos não tem carrossel (F-08)', () => {
    /** O elemento com o atributo `data-carrossel`, não o texto `[data-carrossel]` do script embutido. */
    const carouselElement = /<[a-z]+\b[^>]*\sdata-carrossel[\s>=]/;

    it('o padrão acha o elemento e ignora o texto do script', () => {
      expect(carouselElement.test('<script>document.querySelector("[data-carrossel]")</script>')).toBe(
        false,
      );
      expect(carouselElement.test('<div class="carrossel" data-carrossel role="region">')).toBe(true);
    });

    const withoutPhotos = published.filter((item) => item.photos.length === 0);

    // Sem postagem publicada sem fotos em `content/` não há o que conferir: o teste aparece como
    // "skipped", não como "passed" sobre um laço vazio.
    it.skipIf(withoutPhotos.length === 0)(
      'nenhuma rota de postagem publicada sem fotos tem o elemento',
      () => {
        for (const { slug } of withoutPhotos) {
          for (const locale of locales) {
            expect(carouselElement.test(htmlOf(slug, locale)), `${locale} ${slug}`).toBe(false);
          }
        }
      },
    );
  });
});
