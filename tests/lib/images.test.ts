/**
 * ============================================================================
 *  Arquivo      : images.test.ts
 *  Projeto      : Site Pessoal Acadêmico — Prof. Haroldo
 *  Descrição    : Testes de `src/lib/images.ts` (plano 080; RNF-01; sabatina "Lacunas da auditoria
 *                 de qualidade", Decisão 3): caminho da variante, larguras filtradas, orientação
 *                 EXIF, formatos fora da lista, imagem animada e geração das variantes citadas.
 *  Autor        : Desenvolvedor
 *  Criado em    : 2026-12-02
 *  Atualizado em: 2026-12-02
 *  Versão       : 0.1.0
 *
 *  Dependências : vitest, sharp, node:fs, node:os, node:path, src/lib/images.ts
 *  Entradas     : imagens criadas pelo próprio `sharp` num diretório de `os.tmpdir()`
 *  Saídas       : nenhuma (arquivo de teste)
 *  Uso          : npx vitest run tests/lib/images.test.ts
 * ============================================================================
 */
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  generateUploadVariants,
  originalFromVariant,
  renderVariant,
  responsiveImage,
  variantPath,
} from '../../src/lib/images';

let publicDir: string;

/** Grava em `publicDir/uploads/<name>` uma imagem `width` x `height` e devolve o caminho `/uploads/<name>`. */
async function makeImage(name: string, width: number, height: number): Promise<string> {
  const image = sharp({
    create: { width, height, channels: 3, background: { r: 200, g: 30, b: 30 } },
  });
  const target = join(publicDir, 'uploads', name);
  if (name.endsWith('.png')) await image.png().toFile(target);
  else if (name.endsWith('.webp')) await image.webp().toFile(target);
  else await image.jpeg().toFile(target);
  return `/uploads/${name}`;
}

beforeAll(() => {
  // O libvips mantém o arquivo aberto em cache; no Windows isso impede o `rmSync` do diretório temporário.
  sharp.cache(false);
  publicDir = mkdtempSync(join(tmpdir(), 'images-test-'));
  mkdirSync(join(publicDir, 'uploads'));
});

afterAll(() => {
  rmSync(publicDir, { recursive: true, force: true });
});

describe('variantPath e originalFromVariant', () => {
  it('são inversas', () => {
    expect(variantPath('/uploads/profile.jpg', 480)).toBe('/uploads/_webp/profile.jpg.w480.webp');
    expect(variantPath('/uploads/a/b.png', 1600)).toBe('/uploads/_webp/a/b.png.w1600.webp');
    for (const src of ['/uploads/profile.jpg', '/uploads/a/b.png']) {
      expect(originalFromVariant(variantPath(src, 960))).toBe(src);
    }
  });

  it('devolve null para o que não é URL de variante', () => {
    expect(originalFromVariant('/uploads/profile.jpg')).toBeNull();
    expect(originalFromVariant('/uploads/_webp/profile.jpg')).toBeNull();
  });
});

describe('responsiveImage: larguras', () => {
  it.each([
    [2000, [480, 960, 1600]],
    [1000, [480, 960]],
    [960, [480]],
  ])('original de %i px: variantes %j e o original por último', async (width, variants) => {
    const src = await makeImage(`w${width}.jpg`, width, 100);
    const image = await responsiveImage(src, publicDir);
    expect(image.width).toBe(width);
    expect(image.height).toBe(100);
    expect(image.srcset).toBe(
      [...variants.map((w) => `${variantPath(src, w)} ${w}w`), `${src} ${width}w`].join(', '),
    );
  });

  it('original de 300 px: sem srcset, só src, width e height', async () => {
    const src = await makeImage('w300.jpg', 300, 100);
    expect(await responsiveImage(src, publicDir)).toEqual({ src, width: 300, height: 100 });
  });

  it('com a extensão em maiúsculas', async () => {
    const src = await makeImage('Foto.JPG', 1000, 100);
    expect((await responsiveImage(src, publicDir)).srcset).toBeDefined();
  });
});

describe('responsiveImage: orientação EXIF', () => {
  it('orientação 6 troca largura e altura', async () => {
    const target = join(publicDir, 'uploads', 'girada.jpg');
    await sharp({
      create: { width: 600, height: 400, channels: 3, background: { r: 0, g: 0, b: 200 } },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toFile(target);
    const image = await responsiveImage('/uploads/girada.jpg', publicDir);
    expect(image.width).toBe(400);
    expect(image.height).toBe(600);
  });
});

describe('responsiveImage: devolve só { src }', () => {
  it('caminho fora de /uploads/, .svg, .gif, arquivo ausente e variante', async () => {
    writeFileSync(join(publicDir, 'uploads', 'v.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    await sharp({
      create: { width: 50, height: 50, channels: 3, background: { r: 1, g: 2, b: 3 } },
    })
      .gif()
      .toFile(join(publicDir, 'uploads', 'g.gif'));
    mkdirSync(join(publicDir, 'outro'), { recursive: true });
    await sharp({
      create: { width: 50, height: 50, channels: 3, background: { r: 1, g: 2, b: 3 } },
    })
      .jpeg()
      .toFile(join(publicDir, 'outro', 'x.jpg'));
    for (const src of [
      '/outro/x.jpg',
      '/uploads/v.svg',
      '/uploads/g.gif',
      '/uploads/ausente.jpg',
      '/uploads/_webp/w300.jpg.w300.webp',
      '/uploads/../outro/x.jpg',
      'https://exemplo.org/uploads/x.jpg',
    ]) {
      expect(await responsiveImage(src, publicDir), src).toEqual({ src });
    }
  });

  it('WebP animado de dois quadros devolve só { src }; o estático ganha srcset', async () => {
    const frame = (r: number) =>
      sharp({ create: { width: 600, height: 40, channels: 3, background: { r, g: 0, b: 0 } } })
        .png()
        .toBuffer();
    const frames = [await frame(255), await frame(0)];
    await sharp(frames, { join: { animated: true } })
      .webp()
      .toFile(join(publicDir, 'uploads', 'anim.webp'));
    expect((await sharp(join(publicDir, 'uploads', 'anim.webp')).metadata()).pages).toBe(2);
    expect(await responsiveImage('/uploads/anim.webp', publicDir)).toEqual({
      src: '/uploads/anim.webp',
    });

    await sharp(frames[0])
      .webp()
      .toFile(join(publicDir, 'uploads', 'estatico.webp'));
    const still = await responsiveImage('/uploads/estatico.webp', publicDir);
    expect(still.srcset).toBe(
      `${variantPath('/uploads/estatico.webp', 480)} 480w, /uploads/estatico.webp 600w`,
    );
  });
});

describe('responsiveImage: arquivo ilegível', () => {
  it('devolve só { src } e avisa no log com o caminho e o motivo', async () => {
    writeFileSync(join(publicDir, 'uploads', 'quebrada.jpg'), 'isto não é uma imagem');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(await responsiveImage('/uploads/quebrada.jpg', publicDir)).toEqual({
        src: '/uploads/quebrada.jpg',
      });
      expect(warn).toHaveBeenCalledOnce();
      expect(String(warn.mock.calls[0][0])).toContain('/uploads/quebrada.jpg');
    } finally {
      warn.mockRestore();
    }
  });
});

describe('renderVariant', () => {
  it('gera uma variante WebP válida na largura pedida', async () => {
    const src = await makeImage('render.jpg', 1000, 500);
    const body = await renderVariant(publicDir, variantPath(src, 480));
    expect(body).toBeDefined();
    const meta = await sharp(body).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.width).toBe(480);
  });

  it('devolve undefined sem original, fora do padrão e com ..', async () => {
    expect(await renderVariant(publicDir, '/uploads/_webp/ausente.jpg.w480.webp')).toBeUndefined();
    expect(await renderVariant(publicDir, '/uploads/profile.jpg')).toBeUndefined();
    expect(await renderVariant(publicDir, '/uploads/_webp/../x.jpg.w480.webp')).toBeUndefined();
  });

  it('não sai de uploads/ com .., barra invertida nem prefixo parecido', async () => {
    // Arquivos reais fora de `uploads/`: sem a contenção, a variante seria gerada.
    await sharp({
      create: { width: 600, height: 100, channels: 3, background: { r: 9, g: 9, b: 9 } },
    })
      .jpeg()
      .toFile(join(publicDir, 'x.jpg'));
    mkdirSync(join(publicDir, 'uploads-x'), { recursive: true });
    await sharp({
      create: { width: 600, height: 100, channels: 3, background: { r: 9, g: 9, b: 9 } },
    })
      .jpeg()
      .toFile(join(publicDir, 'uploads-x', 'y.jpg'));
    for (const path of [
      '/uploads/_webp/..\\x.jpg.w480.webp',
      '/uploads/_webp/../x.jpg.w480.webp',
      '/uploads/_webp/../uploads-x/y.jpg.w480.webp',
    ]) {
      expect(await renderVariant(publicDir, path), path).toBeUndefined();
    }
    expect(await responsiveImage('/uploads/..\\x.jpg', publicDir)).toEqual({
      src: '/uploads/..\\x.jpg',
    });
  });
});

describe('generateUploadVariants', () => {
  it('gera só as variantes citadas, na largura certa, e ignora admin/', async () => {
    const src = await makeImage('gen.jpg', 1000, 500);
    await makeImage('so-admin.jpg', 1000, 500);
    await makeImage('nao-citada.jpg', 1000, 500);
    const nested = await makeImage('so-aninhada.jpg', 1000, 500);
    const dist = mkdtempSync(join(tmpdir(), 'images-dist-'));
    try {
      mkdirSync(join(dist, 'admin'));
      mkdirSync(join(dist, 'sobre'));
      writeFileSync(join(dist, 'sobre', 'index.html'), `<img src="${variantPath(nested, 480)}">`);
      writeFileSync(
        join(dist, 'index.html'),
        `<img src="${src}" srcset="${variantPath(src, 480)} 480w, ${variantPath(src, 960)} 960w">` +
          `<a href="${variantPath(src, 480)}">repetida</a>`,
      );
      writeFileSync(
        join(dist, 'admin', 'index.html'),
        `<img src="${variantPath('/uploads/so-admin.jpg', 480)}">`,
      );
      expect(await generateUploadVariants(dist, publicDir)).toBe(3);
      expect(existsSync(join(dist, variantPath(nested, 480))), 'variante só do html aninhado').toBe(
        true,
      );
      for (const width of [480, 960]) {
        const meta = await sharp(join(dist, variantPath(src, width))).metadata();
        expect(meta.format).toBe('webp');
        expect(meta.width).toBe(width);
      }
      expect(existsSync(join(dist, variantPath(src, 1600)))).toBe(false);
      expect(existsSync(join(dist, variantPath('/uploads/so-admin.jpg', 480)))).toBe(false);
      expect(existsSync(join(dist, variantPath('/uploads/nao-citada.jpg', 480)))).toBe(false);
    } finally {
      rmSync(dist, { recursive: true, force: true });
    }
  });

  it('lança quando a variante cita um original de formato não suportado', async () => {
    writeFileSync(
      join(publicDir, 'uploads', 'logo.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"/>',
    );
    const dist = mkdtempSync(join(tmpdir(), 'images-dist-'));
    try {
      writeFileSync(join(dist, 'index.html'), `<img src="/uploads/_webp/logo.svg.w480.webp">`);
      await expect(generateUploadVariants(dist, publicDir)).rejects.toThrow(
        /logo.svg.*não é suportado/,
      );
    } finally {
      rmSync(dist, { recursive: true, force: true });
    }
  });

  it('lança, nomeando os dois caminhos, quando a variante não tem original', async () => {
    const dist = mkdtempSync(join(tmpdir(), 'images-dist-'));
    try {
      writeFileSync(
        join(dist, 'index.html'),
        `<img src="${variantPath('/uploads/fantasma.jpg', 480)}">`,
      );
      await expect(generateUploadVariants(dist, publicDir)).rejects.toThrow(
        /fantasma\.jpg\.w480\.webp.*fantasma\.jpg/,
      );
    } finally {
      rmSync(dist, { recursive: true, force: true });
    }
  });
});
