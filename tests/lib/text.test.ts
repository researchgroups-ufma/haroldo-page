import { describe, expect, it } from 'vitest';
import { metaDescription, padCount, toParagraphs } from '../../src/lib/text';

describe('toParagraphs', () => {
  it('devolve array vazio para undefined', () => {
    expect(toParagraphs(undefined)).toEqual([]);
  });

  it('devolve array vazio para string só de espaço', () => {
    expect(toParagraphs('  ')).toEqual([]);
  });

  it('devolve um parágrafo para uma linha só', () => {
    expect(toParagraphs('uma linha')).toEqual(['uma linha']);
  });

  it('divide em duas linhas em branco simples', () => {
    expect(toParagraphs('a\n\nb')).toEqual(['a', 'b']);
  });

  it('divide em linha em branco com espaços e linha extra', () => {
    expect(toParagraphs('a\n  \n\n b')).toEqual(['a', 'b']);
  });

  it('normaliza \\r\\n antes de dividir', () => {
    expect(toParagraphs('a\r\n\r\nb')).toEqual(['a', 'b']);
  });

  it('não transforma quebra de linha simples', () => {
    expect(toParagraphs('a\nb')).toEqual(['a\nb']);
  });

  it('não escapa nem interpreta HTML', () => {
    expect(toParagraphs('<b>x</b>')).toEqual(['<b>x</b>']);
  });

  it('texto real de ementa vira um único parágrafo', () => {
    const ementa =
      'Variedades e tensores; conexão e curvatura; equações de campo de Einstein; soluções de Schwarzschild e Kerr; ondas gravitacionais no regime linear.';
    expect(toParagraphs(ementa)).toEqual([ementa]);
  });
});

describe('padCount', () => {
  it('formata 0 com dois dígitos', () => {
    expect(padCount(0)).toBe('00');
  });

  it('formata 7 com dois dígitos', () => {
    expect(padCount(7)).toBe('07');
  });

  it('formata 12 com dois dígitos', () => {
    expect(padCount(12)).toBe('12');
  });

  it('não trunca 120 (três dígitos)', () => {
    expect(padCount(120)).toBe('120');
  });
});

describe('metaDescription (RF-30, Decisões 6 e 9)', () => {
  const fallback = 'Texto de reserva da página.';

  it('pula candidato undefined, vazio e só de espaço', () => {
    expect(metaDescription([undefined, '', ' \n\t ', 'terceiro'], fallback)).toBe('terceiro');
  });

  it('usa o fallback quando nenhum candidato tem texto', () => {
    expect(metaDescription([undefined, '  '], fallback)).toBe(fallback);
    expect(metaDescription([], fallback)).toBe(fallback);
  });

  it('quebra de linha e parágrafos viram um espaço', () => {
    expect(metaDescription(['  um\r\ndois\n\n\ntrês\t quatro  '], fallback)).toBe(
      'um dois três quatro',
    );
  });

  it('não remove nem interpreta Markdown nem HTML', () => {
    expect(metaDescription(['*a* #b [c](d) <i>e</i>'], fallback)).toBe('*a* #b [c](d) <i>e</i>');
  });

  it('160 caracteres exatos saem sem corte', () => {
    const text = 'a'.repeat(79) + ' ' + 'b'.repeat(80);
    expect(text).toHaveLength(160);
    expect(metaDescription([text], fallback)).toBe(text);
  });

  it('161 caracteres cortam em fim de palavra, terminam em reticências e têm no máximo 160', () => {
    const text = 'a'.repeat(150) + ' ' + 'b'.repeat(10);
    expect(text).toHaveLength(161);
    expect(text.charAt(159)).not.toBe(' ');
    const result = metaDescription([text], fallback);
    expect(result).toBe('a'.repeat(150) + '…');
    expect(result.length).toBeLessThanOrEqual(160);
  });

  it('palavra que termina no índice 158 (espaço no 159) fica inteira', () => {
    const text = 'a'.repeat(80) + ' ' + 'b'.repeat(78) + ' ' + 'c'.repeat(20);
    expect(text.charAt(159)).toBe(' ');
    const result = metaDescription([text], fallback);
    expect(result).toBe('a'.repeat(80) + ' ' + 'b'.repeat(78) + '…');
    expect(result).toHaveLength(160);
  });

  it('palavra única de 200 caracteres sai com 160, a última sendo a reticência', () => {
    const result = metaDescription(['x'.repeat(200)], fallback);
    expect(result).toBe('x'.repeat(159) + '…');
    expect(result).toHaveLength(160);
  });

  it('o fallback passa pela mesma normalização e corte', () => {
    const result = metaDescription([undefined], 'y'.repeat(200));
    expect(result).toBe('y'.repeat(159) + '…');
    expect(metaDescription([], '  a\nb  ')).toBe('a b');
  });
});
