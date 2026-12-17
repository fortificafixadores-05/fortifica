// Lista suspensa própria para os <select class="select" data-lista>: abre sempre para baixo,
// com altura menor e rolagem. O <select> original continua no formulário (valor e evento "change").
export function lista(sel: HTMLSelectElement) {
  if (sel.dataset.pronta) return;
  sel.dataset.pronta = '1';
  const caixa = document.createElement('div');
  caixa.className = 'lista';
  sel.parentElement!.insertBefore(caixa, sel);
  caixa.appendChild(sel);
  sel.classList.add('lista-nativa');
  sel.tabIndex = -1;
  sel.setAttribute('aria-hidden', 'true');

  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'select lista-botao';
  botao.setAttribute('aria-haspopup', 'listbox');
  botao.setAttribute('aria-expanded', 'false');
  const rotulo = sel.id ? document.querySelector<HTMLLabelElement>(`label[for="${sel.id}"]`) : null;
  if (rotulo) {
    botao.id = sel.id + '-botao';
    rotulo.htmlFor = botao.id;
  } else if (sel.getAttribute('aria-label')) {
    // sem <label>: o botão leva o nome do campo (leitor de tela e Google), mesmo antes de ter opções
    botao.setAttribute('aria-label', sel.getAttribute('aria-label')!);
  }
  const ul = document.createElement('ul');
  ul.className = 'lista-opcoes';
  ul.setAttribute('role', 'listbox');
  ul.tabIndex = -1;
  ul.setAttribute('data-lenis-prevent', ''); // a roda do mouse rola a lista, não a página
  caixa.append(botao, ul);

  let ativo = sel.selectedIndex;
  const desenhar = () => {
    botao.textContent = sel.options[sel.selectedIndex]?.text ?? '';
    ul.innerHTML = '';
    [...sel.options].forEach((o, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.textContent = o.text;
      if (o.hidden || o.disabled) li.hidden = true; // opção de outro sistema (polegada x mm)
      li.setAttribute('aria-selected', String(i === sel.selectedIndex));
      if (i === ativo) li.classList.add('ativo');
      li.addEventListener('pointerdown', (e) => e.preventDefault());
      li.addEventListener('click', () => escolher(i));
      ul.appendChild(li);
    });
  };
  const aberto = () => caixa.classList.contains('aberta');
  const abrir = () => {
    ativo = sel.selectedIndex;
    desenhar();
    caixa.classList.add('aberta');
    botao.setAttribute('aria-expanded', 'true');
    const li = ul.children[ativo] as HTMLElement | undefined;
    if (li) ul.scrollTop = li.offsetTop - ul.clientHeight / 2 + li.offsetHeight / 2;
  };
  const fechar = () => {
    caixa.classList.remove('aberta');
    botao.setAttribute('aria-expanded', 'false');
  };
  const escolher = (i: number) => {
    if (i !== sel.selectedIndex) {
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    desenhar();
    fechar();
    botao.focus();
  };
  const marcar = (i: number) => {
    const passo = i < ativo ? -1 : 1;
    while (i >= 0 && i < sel.options.length && sel.options[i].disabled) i += passo;
    if (i < 0 || i >= sel.options.length) return;
    ativo = i;
    [...ul.children].forEach((li, k) => li.classList.toggle('ativo', k === ativo));
    (ul.children[ativo] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' });
  };
  botao.addEventListener('click', () => (aberto() ? fechar() : abrir()));
  botao.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!aberto()) abrir();
      else marcar(ativo + (e.key === 'ArrowDown' ? 1 : -1));
    } else if ((e.key === 'Enter' || e.key === ' ') && aberto()) {
      e.preventDefault();
      escolher(ativo);
    } else if (e.key === 'Escape') fechar();
    else if (e.key === 'Tab') fechar();
  });
  document.addEventListener('click', (e) => {
    if (!caixa.contains(e.target as Node)) fechar();
  });
  sel.addEventListener('change', desenhar);
  sel.addEventListener('lista:atualizar', desenhar); // opções trocadas por código
  desenhar();
}

document.querySelectorAll<HTMLSelectElement>('select[data-lista]').forEach(lista);
