/**
 * ============================================================================
 *  Arquivo      : carousel.ts
 *  Projeto      : Site Pessoal Acadêmico — Prof. Haroldo
 *  Descrição    : Carrossel de fotos da postagem de extensão: as miniaturas
 *                 rolam a faixa até a foto escolhida e marcam a foto visível
 *                 com `aria-current`; a fileira de miniaturas, quando rola (de cima
 *                 para baixo na coluna à direita da foto, a partir de `lg`, plano 088),
 *                 acompanha a miniatura marcada, e as miniaturas encostam na borda da
 *                 foto à vista (`--recuo-x`/`--recuo-y`). O clique na foto abre o modal
 *                 da foto ampliada (`<dialog>`), com setas entre as fotos.
 *  Autor        : Desenvolvedor
 *  Criado em    : 2026-10-07
 *  Atualizado em: 2026-12-03
 *  Versão       : 0.2.0
 *
 *  Dependências : nenhuma
 *  Entradas     : DOM de `PostView`: `[data-carrossel]` > `[data-trilho]` >
 *                 `[data-slide]`* > `[data-ampliar]` (link da foto); miniaturas
 *                 `[data-marca="<índice>"]`; o modal `[data-ampliacao]`, com
 *                 `[data-ampliada]`, `[data-contador]`, `[data-fechar]`,
 *                 `[data-anterior]` e `[data-proxima]`
 *  Saídas       : efeito colateral no DOM; nenhuma exportação
 *  Uso          : <script>import '../scripts/carousel';</script> em `PostView`
 *
 *  Notas        : melhoria progressiva (RNF-02) — sem JS a faixa tem
 *                 `scroll-snap` e rola com o dedo ou a roda, cada miniatura é um
 *                 link para a âncora da foto e cada foto, para o arquivo. Com JS, o clique
 *                 rola só a faixa (a âncora rolaria também a página) e a classe
 *                 `pronto` esconde a barra de rolagem nativa da faixa. A fileira de
 *                 miniaturas rola só ela mesma até a ativa (`scrollTo` na fileira,
 *                 nunca `scrollIntoView`, que rolaria também o `#conteudo`).
 * ============================================================================
 */
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
// O breakpoint `lg` (64rem) do CSS: daí para cima as miniaturas ficam à direita da foto.
const wide = matchMedia('(min-width: 64rem)');

/**
 * Liga um carrossel: clique nas miniaturas, marcação da foto visível, recorte da faixa e posição das
 * miniaturas na borda da foto à vista, centragem do par (a partir de `lg`), foco por Tab nas fotos e
 * o modal da foto ampliada.
 *
 * @param root Elemento `[data-carrossel]`.
 */
function setup(root: HTMLElement): void {
  const track = root.querySelector<HTMLElement>('[data-trilho]');
  if (!track) return;
  const slides = [...track.querySelectorAll<HTMLElement>('[data-slide]')];
  const marks = [...root.querySelectorAll<HTMLElement>('[data-marca]')];
  const row = marks[0]?.closest<HTMLElement>('ul');
  // A posição de cada foto é medida a partir do início da faixa, pelas caixas na tela: fracionária
  // (o `offsetLeft` arredonda) e imune ao `transform` da faixa, que a faz `offsetParent` das fotos.
  const offsetOf = (slide: HTMLElement) =>
    slide.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;

  const markVisible = (): void => {
    const x = track.scrollLeft;
    let current = 0;
    slides.forEach((slide, i) => {
      if (Math.abs(offsetOf(slide) - x) < Math.abs(offsetOf(slides[current]) - x)) current = i;
    });
    marks.forEach((mark) => {
      if (Number(mark.dataset.marca) === current) mark.setAttribute('aria-current', 'true');
      else mark.removeAttribute('aria-current');
    });
    revealMark(marks[current]);
  };

  /** Deslocamento que põe o trecho `[start, end]` inteiro na janela `[min, max]`; 0 se já está. */
  const shift = (start: number, end: number, min: number, max: number): number =>
    start < min ? start - min : end > max ? end - max : 0;

  /**
   * Rola só a fileira de miniaturas, se preciso, até `mark` ficar inteira à vista — de lado na
   * fileira, ou de cima para baixo na coluna à direita da foto (a partir de `lg`).
   */
  const revealMark = (mark: HTMLElement | undefined): void => {
    if (!row || !mark) return;
    const rowBox = row.getBoundingClientRect();
    const markBox = mark.getBoundingClientRect();
    const dx = shift(markBox.left, markBox.right, rowBox.left, rowBox.right);
    const dy = shift(markBox.top, markBox.bottom, rowBox.top, rowBox.bottom);
    if (dx !== 0 || dy !== 0) {
      row.scrollTo({
        left: row.scrollLeft + dx,
        top: row.scrollTop + dy,
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
    }
  };

  /**
   * Vazio que a foto deixa na moldura: à direita (`x`, a faixa é mais larga que a foto, que tem a
   * própria largura) e embaixo (`y`, a foto é mais baixa que a faixa), em px. A altura da foto vem da
   * proporção dos `width`/`height` do `<img>`; sem eles, nenhum vazio embaixo.
   */
  const emptySpace = (slide: HTMLElement): { x: number; y: number } => {
    const img = slide.querySelector('img');
    const ratio = Number(img?.getAttribute('width')) / Number(img?.getAttribute('height'));
    // Larguras fracionárias (`clientWidth` arredonda e deixaria uma lasca da foto vizinha).
    const box = slide.getBoundingClientRect();
    const x = Math.max(track.getBoundingClientRect().width - box.width, 0);
    if (!Number.isFinite(ratio) || ratio <= 0) return { x, y: 0 };
    return { x, y: Math.max(box.height - box.width / ratio, 0) };
  };

  /**
   * A partir de `lg`, o par à vista (foto e miniaturas) já fica centrado no carrossel pelo CSS; aqui ele
   * anda para a esquerda até metade do espaçamento entre o texto e o carrossel (`--centro`), para os
   * vazios dos dois lados ficarem iguais sem o par chegar mais perto do texto que esse espaçamento.
   *
   * @param right Vazio à direita da foto à vista, em px (`--recuo-x`).
   */
  const center = (right: number): void => {
    if (!wide.matches) {
      root.style.setProperty('--centro', '0px');
      return;
    }
    const gutter = parseFloat(getComputedStyle(root.parentElement ?? root).columnGap) || 0;
    const gap = row ? parseFloat(getComputedStyle(root).columnGap) || 0 : 0;
    const pair = track.clientWidth - right + (row ? row.offsetWidth + gap : 0);
    const free = Math.max(root.clientWidth - pair, 0);
    root.style.setProperty('--centro', `${-Math.min(gutter, free) / 2}px`);
  };

  /**
   * Encosta as miniaturas na borda da foto à vista (`--recuo-x` na coluna à direita, a partir de
   * `lg`; `--recuo-y` na fileira de baixo) e recorta a faixa nela, interpolando entre duas fotos pela
   * posição de cada uma enquanto a faixa rola (as fotos têm larguras diferentes).
   */
  const follow = (): void => {
    if (!row) {
      center(0);
      return;
    }
    const x = track.scrollLeft;
    // A rolagem anda em pixels do dispositivo (0,8 px a 125 % de zoom) e para até 1 px antes ou
    // depois da foto.
    const offsets = slides.map(offsetOf);
    let i = 0;
    while (i < slides.length - 1 && offsets[i + 1] - x < 1) i++;
    const a = emptySpace(slides[i]);
    const lead = x - offsets[i];
    let right: number;
    let bottom: number;
    if (lead < 1) {
      // Parada na foto `i`: o recorte segue a posição exata dela, para nenhum resto de pixel da
      // anterior (à esquerda) ou da seguinte (à direita) aparecer como uma linha fina.
      right = Math.max(a.x + lead, 0);
      bottom = a.y;
    } else {
      const j = Math.min(i + 1, slides.length - 1);
      const span = offsets[j] - offsets[i];
      const t = span > 0 ? Math.min(lead / span, 1) : 0;
      const b = emptySpace(slides[j]);
      right = a.x + (b.x - a.x) * t;
      bottom = a.y + (b.y - a.y) * t;
    }
    root.style.setProperty('--recuo-x', `${right}px`);
    root.style.setProperty('--recuo-y', `${bottom}px`);
    root.style.setProperty('--recuo-esquerda', `${Math.max(-lead, 0)}px`);
    center(right);
  };

  const update = (): void => {
    markVisible();
    follow();
  };

  marks.forEach((mark) => {
    mark.addEventListener('click', (event) => {
      event.preventDefault();
      track.scrollTo({
        left: offsetOf(slides[Number(mark.dataset.marca)]),
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
    });
  });
  const dialog = root.querySelector<HTMLDialogElement>('[data-ampliacao]');
  if (dialog) {
    setupZoom(dialog, slides, (i) => {
      track.scrollTo({ left: offsetOf(slides[i]), behavior: 'auto' });
      update();
    });
  }
  root.classList.add('pronto');
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  // A moldura muda de tamanho com a janela e enquanto a página assenta (fontes, layout), e o vazio
  // de cada foto muda junto.
  const resized = new ResizeObserver(follow);
  resized.observe(track);
  // A largura do carrossel muda sem a da faixa quando a moldura já está no teto: a centragem refaz.
  resized.observe(root);
  // Tab numa foto que cabe no scrollport mas está na parte recortada: o navegador não rola a faixa
  // (o `clip-path` não muda o scrollport), então a faixa vai até ela.
  track.addEventListener('focusin', () => {
    // No quadro seguinte: a rolagem do próprio foco, logo depois do `focusin`, cancelaria a animação.
    // A foto é a do foco *naquele* quadro: ao fechar o modal, o `<dialog>` foca a foto do clique e o
    // `close` passa o foco à foto final antes do quadro; seguir a do evento levaria a faixa de volta.
    requestAnimationFrame(() => {
      const slide = document.activeElement?.closest<HTMLElement>('[data-slide]');
      if (!slide || !track.contains(slide)) return;
      const left = offsetOf(slide);
      if (Math.abs(track.scrollLeft - left) >= 1) {
        track.scrollTo({ left, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      }
    });
  });
  update();
}

/**
 * Liga o modal da foto ampliada: o clique na foto abre o `<dialog>` nela; setas (botões e ← →)
 * passam de foto em volta; Esc, "Fechar" ou clique fora da foto fecham, e a faixa fica na foto
 * em que o modal parou.
 *
 * @param dialog Elemento `[data-ampliacao]` do carrossel.
 * @param slides Fotos da faixa, `[data-slide]`, cada uma com o link `[data-ampliar]`.
 * @param settle Rola a faixa, sem animação, até a foto de índice dado (chamado ao fechar).
 */
function setupZoom(
  dialog: HTMLDialogElement,
  slides: HTMLElement[],
  settle: (index: number) => void,
): void {
  const big = dialog.querySelector<HTMLImageElement>('[data-ampliada]');
  const counter = dialog.querySelector<HTMLElement>('[data-contador]');
  const links = slides.map((slide) => slide.querySelector<HTMLAnchorElement>('[data-ampliar]'));
  if (!big) return;
  let index = 0;

  const show = (i: number): void => {
    index = (i + slides.length) % slides.length;
    const source = slides[index].querySelector('img');
    if (!source) return;
    // Atributos copiados como estão: `width`/`height` do arquivo (as propriedades dariam o tamanho
    // renderizado), e `lang` só quando a foto o tem (na rota PT, `lang=""` diria idioma desconhecido).
    for (const name of ['srcset', 'width', 'height', 'src', 'lang']) {
      const value = source.getAttribute(name);
      if (value === null) big.removeAttribute(name);
      else big.setAttribute(name, value);
    }
    big.alt = source.alt;
    if (counter) counter.textContent = links[index]?.dataset.contagem ?? '';
  };

  links.forEach((link, i) => {
    link?.addEventListener('click', (event) => {
      event.preventDefault();
      show(i);
      dialog.showModal();
    });
  });
  dialog.querySelector('[data-fechar]')?.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-anterior]')?.addEventListener('click', () => show(index - 1));
  dialog.querySelector('[data-proxima]')?.addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (event) => {
    if (slides.length < 2) return;
    if (event.key === 'ArrowLeft') show(index - 1);
    else if (event.key === 'ArrowRight') show(index + 1);
  });
  // Clique fora da foto e dos botões (no fundo ou na sobra em volta da foto) fecha o modal.
  dialog.addEventListener('click', (event) => {
    const target = event.target as Element;
    if (target !== big && !target.closest('button, [data-contador]')) dialog.close();
  });
  // O `<dialog>` devolve o foco à foto clicada antes do evento `close`; aqui ele vai para a foto em
  // que o modal parou, que é a que a faixa passa a mostrar.
  dialog.addEventListener('close', () => {
    settle(index);
    links[index]?.focus({ preventScroll: true });
  });
}

document.querySelectorAll<HTMLElement>('[data-carrossel]').forEach(setup);
