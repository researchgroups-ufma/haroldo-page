/**
 * ============================================================================
 *  Arquivo      : text.ts
 *  Projeto      : Site Pessoal Acadêmico — Prof. Haroldo
 *  Descrição    : Divide texto corrido digitado pelo professor em parágrafos,
 *                 e formata números com dois dígitos, sem interpretar
 *                 Markdown nem HTML, e prepara a meta description (RF-30).
 *  Autor        : Desenvolvedor
 *  Criado em    : 2026-09-16
 *  Atualizado em: 2026-12-02
 *  Versão       : 0.2.0
 *
 *  Dependências : nenhuma
 *  Entradas     : texto livre (campos `textarea` do Tina: bio, corpo, ementa,
 *                 resumo, descricao) e inteiros não negativos (número da aula)
 *  Saídas       : array de parágrafos (string[]) e string com dois dígitos
 *  Uso          : const paragrafos = toParagraphs(perfil.bio)
 *
 *  Notas        : texto simples, não Markdown (decisão 2 do README da fase 3)
 * ============================================================================
 */

/**
 * Divide texto corrido em parágrafos, separados por uma ou mais linhas em
 * branco (inclusive linhas só com espaços).
 *
 * Não transforma quebra de linha simples: ela permanece no parágrafo e o
 * HTML a colapsa em espaço. Não escapa nem interpreta nada — Markdown e HTML
 * ficam literais. O resultado **nunca** deve ser passado para `set:html`;
 * a interpolação `{p}` do Astro faz o escape.
 *
 * @param text Texto livre digitado no `textarea` do Tina, ou `undefined`.
 * @returns Lista de parágrafos com espaço nas pontas removido; `[]` se o
 *   texto for `undefined`, vazio ou só espaço.
 */
export function toParagraphs(text: string | undefined): string[] {
  if (text === undefined) return [];
  const normalized = text.replace(/\r\n/g, '\n');
  return normalized
    .split(/\n[ \t]*\n/)
    .map((part) => part.trim())
    .filter((part) => part !== '');
}

/**
 * Formata um inteiro não negativo com dois dígitos — hoje, o número da aula na linha
 * `01 · 10/08/2026` da página de disciplina (§6.5 da identidade visual).
 *
 * @param n Inteiro não negativo (o `numero` da aula).
 * @returns `n` como string com pelo menos dois dígitos.
 */
export function padCount(n: number): string {
  return String(n).padStart(2, '0');
}

/** Limite de caracteres (`String.length`) da meta description, reticências incluídas (Decisão 9). */
export const MAX_DESCRIPTION_LENGTH = 160;

/**
 * Escolhe e prepara a meta description de uma página a partir do conteúdo do professor
 * (RF-30; sabatina "Lacunas da auditoria de qualidade", Decisões 6 e 9).
 *
 * Vale o primeiro candidato com algo além de espaço; sem nenhum, `fallback`. O escolhido tem
 * toda sequência de espaço em branco (inclui quebra de linha e parágrafos) trocada por um espaço e
 * as pontas aparadas. Não remove nem interpreta Markdown ou HTML: o campo é texto simples. Acima de
 * `MAX_DESCRIPTION_LENGTH` o texto é cortado em fim de palavra e termina em `…` (U+2026), de modo
 * que o resultado, reticências incluídas, nunca passa do limite; palavra única sem espaço é cortada
 * no caractere.
 *
 * @param candidates Textos em ordem de preferência; `undefined` e só espaço são pulados.
 * @param fallback Texto usado se nenhum candidato servir; passa pela mesma normalização e corte.
 * @returns A description, com no máximo `MAX_DESCRIPTION_LENGTH` caracteres.
 */
export function metaDescription(
  candidates: readonly (string | undefined)[],
  fallback: string,
): string {
  const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
  const chosen = candidates.find((text) => text !== undefined && normalize(text) !== '');
  const text = normalize(chosen ?? fallback);
  if (text.length <= MAX_DESCRIPTION_LENGTH) return text;

  const room = text.slice(0, MAX_DESCRIPTION_LENGTH - 1);
  const base =
    text.charAt(MAX_DESCRIPTION_LENGTH - 1) === ' ' || !room.includes(' ')
      ? room
      : room.slice(0, room.lastIndexOf(' '));
  return `${base.trimEnd()}…`;
}
