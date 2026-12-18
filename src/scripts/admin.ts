// Área administrativa: lê e grava o catálogo na planilha do Google via Apps Script.
type Tipo = 'parafuso' | 'barra' | 'porca' | 'arruela';
type Produto = {
  id: string;
  productType: Tipo;
  name: string;
  baseCode: string;
  image: string;
  shortDescription: string;
  longDescription: string;
  configurableOptions: { diameters: string[]; lengths: string[] | null; finishes: string[] };
  technicalInfo: { label: string; value: string }[];
  applicationsList: string[];
  relatedProducts: string[];
  active?: boolean;
};
type Contatos = Record<'whatsapp' | 'telefone' | 'email' | 'instagram' | 'horario', string>;

const DADOS = JSON.parse(document.getElementById('admin-data')!.textContent!) as {
  apiUrl: string;
  padrao: Produto[];
  miniaturas: Record<string, string>;
  linhas: { tipo: Tipo; nome: string; singular: string }[];
  contatos: Contatos;
};

const K_TOKEN = 'fortifica:admin:token';
const K_API = 'fortifica:admin:api';
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o));

let api = DADOS.apiUrl || localStorage.getItem(K_API) || '';
let token = sessionStorage.getItem(K_TOKEN) || '';
let produtos: Produto[] = [];
let contatos: Contatos = { ...DADOS.contatos };
let sujo = false;
let filtro: Tipo | 'todos' = 'todos';
let busca = '';

// ------------------------------------------------------------ utilidades

function toast(msg: string) {
  const t = $('[data-adm-toast]');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout((t as any)._t);
  (t as any)._t = setTimeout(() => t.classList.remove('show'), 3200);
}

function marcarSujo(v = true) {
  sujo = v;
  const s = $('[data-status]');
  s.textContent = v ? '● Alterações não salvas' : '';
  s.classList.toggle('sujo', v);
}
window.addEventListener('beforeunload', (e) => {
  if (sujo) e.preventDefault();
});

function urlImagem(img: string) {
  if (!img) return '';
  if (/^https?:\/\//.test(img)) return img;
  return DADOS.miniaturas[img] || '';
}

async function post(body: Record<string, unknown>) {
  const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (j.status !== 'sucesso') {
    if (/Sessão expirada/i.test(j.mensagem || '')) sair(true);
    throw new Error(j.mensagem || 'Erro desconhecido.');
  }
  return j;
}

// ------------------------------------------------------------ entrada

const formLogin = $<HTMLFormElement>('[data-login]');
if (!DADOS.apiUrl) $('[data-api-field]').hidden = false;
($<HTMLInputElement>('#api')).value = api;

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  const erro = $('[data-login-erro]');
  erro.textContent = '';
  const fd = new FormData(formLogin);
  if (!DADOS.apiUrl) {
    api = String(fd.get('api') || '').trim();
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(api)) {
      erro.textContent = 'Cole o endereço do App da Web, que começa com https://script.google.com/';
      return;
    }
    localStorage.setItem(K_API, api);
  }
  const btn = $<HTMLButtonElement>('button[type=submit]', formLogin);
  btn.disabled = true;
  btn.textContent = 'Entrando…';
  try {
    const j = await post({ action: 'login', senha: fd.get('senha') });
    token = j.token;
    sessionStorage.setItem(K_TOKEN, token);
    await abrirPainel();
  } catch (err) {
    erro.textContent = (err as Error).message.includes('Failed to fetch')
      ? 'Não consegui falar com a planilha. Confira o endereço do App da Web.'
      : (err as Error).message;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Entrar';
  }
});

function sair(expirou = false) {
  if (token && !expirou) post({ action: 'logout', token }).catch(() => {});
  token = '';
  sessionStorage.removeItem(K_TOKEN);
  $('[data-view=app]').hidden = true;
  $('[data-view=login]').hidden = false;
  if (expirou) $('[data-login-erro]').textContent = 'Sua sessão expirou. Entre de novo (as alterações continuam nesta aba).';
}
$('[data-sair]').addEventListener('click', () => {
  if (sujo && !confirm('Há alterações não salvas. Sair mesmo assim?')) return;
  marcarSujo(false);
  sair();
});

// ------------------------------------------------------------ painel

async function abrirPainel() {
  $('[data-view=login]').hidden = true;
  $('[data-view=app]').hidden = false;
  if (produtos.length) return render();
  const aviso = $('[data-aviso]');
  $('[data-lista]').innerHTML = '<li class="muted">Carregando o catálogo…</li>';
  try {
    const r = await fetch(api, { cache: 'no-store' });
    const j = await r.json();
    if (j.status !== 'sucesso') throw new Error(j.mensagem);
    contatos = { ...DADOS.contatos, ...(j.configuracoes || {}) };
    if (j.produtos?.length) {
      produtos = j.produtos;
      aviso.hidden = true;
    } else {
      produtos = clone(DADOS.padrao).map((p) => ({ ...p, active: true }));
      aviso.hidden = false;
      aviso.innerHTML =
        '<strong>A planilha ainda está vazia.</strong> Carregamos os produtos que estão hoje no site. Clique em <strong>Salvar e publicar</strong> para gravar na planilha.';
      marcarSujo();
    }
  } catch (err) {
    aviso.hidden = false;
    aviso.textContent = `Não consegui ler a planilha: ${(err as Error).message}`;
    produtos = clone(DADOS.padrao);
  }
  preencherContatos();
  render();
}

// abas
$$('[data-tab]').forEach((b) =>
  b.addEventListener('click', () => {
    $$('[data-tab]').forEach((x) => {
      x.classList.toggle('active', x === b);
      x.setAttribute('aria-selected', String(x === b));
    });
    $$('[data-painel]').forEach((p) => (p.hidden = p.dataset.painel !== b.dataset.tab));
  }),
);

// filtros
const nomeLinha = (t: Tipo) => DADOS.linhas.find((l) => l.tipo === t)?.nome ?? t;
function renderFiltros() {
  const cont = (t: string) => produtos.filter((p) => t === 'todos' || p.productType === t).length;
  $('[data-filtros]').innerHTML = [['todos', 'Todos'], ...DADOS.linhas.map((l) => [l.tipo, l.nome])]
    .map(([t, n]) => `<button data-f="${t}" class="${filtro === t ? 'active' : ''}">${esc(n)} ${cont(t)}</button>`)
    .join('');
}
$('[data-filtros]').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-f]');
  if (!b) return;
  filtro = b.dataset.f as typeof filtro;
  render();
});
$<HTMLInputElement>('[data-busca]').addEventListener('input', (e) => {
  busca = (e.target as HTMLInputElement).value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  render();
});

const norma = (p: Produto) => p.technicalInfo?.find((t) => t.label === 'Norma Principal')?.value ?? '';

function render() {
  renderFiltros();
  const visiveis = produtos
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => filtro === 'todos' || p.productType === filtro)
    .filter(({ p }) =>
      !busca ||
      `${p.name} ${p.id} ${norma(p)}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(busca),
    );
  $('[data-conta]').textContent = `${visiveis.length} de ${produtos.length} produtos · ${produtos.filter((p) => p.active !== false).length} visíveis no site`;
  $('[data-lista]').innerHTML = visiveis
    .map(({ p, i }) => {
      const img = urlImagem(p.image);
      return `<li class="adm-item ${p.active === false ? 'inativo' : ''}" data-i="${i}">
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy" />` : '<div class="sem-foto"></div>'}
        <div>
          <h3>${esc(p.name)}</h3>
          <small>${esc(p.id)}</small>
          <div class="adm-meta">
            <span class="chip chip-neutral">${esc(nomeLinha(p.productType))}</span>
            ${norma(p) ? `<span class="chip">${esc(norma(p))}</span>` : ''}
            <span class="chip chip-neutral">${p.configurableOptions.diameters.length} bitolas</span>
          </div>
        </div>
        <label class="adm-switch" title="Visível no site"><input type="checkbox" data-a="ativo" ${p.active === false ? '' : 'checked'} /><span class="sr-only">Visível no site</span></label>
        <div class="adm-acoes">
          <button data-a="subir" title="Subir" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button data-a="descer" title="Descer" ${i === produtos.length - 1 ? 'disabled' : ''}>↓</button>
          <button data-a="editar" title="Editar">✎</button>
          <button data-a="duplicar" title="Duplicar">⧉</button>
          <button data-a="excluir" title="Excluir">🗑</button>
        </div>
      </li>`;
    })
    .join('') || '<li class="muted">Nenhum produto encontrado.</li>';
}

$('[data-lista]').addEventListener('click', (e) => {
  const alvo = e.target as HTMLElement;
  const a = alvo.closest<HTMLElement>('[data-a]')?.dataset.a;
  const li = alvo.closest<HTMLElement>('[data-i]');
  if (!a || !li) return;
  const i = Number(li.dataset.i);
  const p = produtos[i];
  if (a === 'ativo') {
    p.active = (alvo as HTMLInputElement).checked;
  } else if (a === 'subir' || a === 'descer') {
    const j = a === 'subir' ? i - 1 : i + 1;
    if (j < 0 || j >= produtos.length) return;
    [produtos[i], produtos[j]] = [produtos[j], produtos[i]];
  } else if (a === 'editar') {
    return abrirEditor(i);
  } else if (a === 'duplicar') {
    const c = clone(p);
    c.id = idUnico(`${p.id}-copia`);
    c.name = `${p.name} (cópia)`;
    c.active = false;
    produtos.splice(i + 1, 0, c);
    toast('Cópia criada (oculta até você ativar).');
  } else if (a === 'excluir') {
    if (!confirm(`Excluir "${p.name}"? Ele some do site depois de salvar.`)) return;
    produtos.splice(i, 1);
    produtos.forEach((x) => (x.relatedProducts = x.relatedProducts.filter((r) => r !== p.id)));
  }
  marcarSujo();
  render();
});

function idUnico(base: string, ignorar = -1) {
  let id = slug(base) || 'produto';
  let n = 2;
  const usado = (v: string) => produtos.some((p, k) => k !== ignorar && p.id === v);
  const raiz = id;
  while (usado(id)) id = `${raiz}-${n++}`;
  return id;
}

$('[data-novo]').addEventListener('click', () => {
  const tipo: Tipo = filtro === 'todos' ? 'parafuso' : filtro;
  produtos.unshift({
    id: idUnico('novo-produto'),
    productType: tipo,
    name: '',
    baseCode: '',
    image: '',
    shortDescription: '',
    longDescription: '',
    configurableOptions: { diameters: [], lengths: tipo === 'porca' || tipo === 'arruela' ? null : [], finishes: [] },
    technicalInfo: [
      { label: 'Material Base', value: '' },
      { label: 'Norma Principal', value: '' },
    ],
    applicationsList: [],
    relatedProducts: [],
    active: true,
  });
  abrirEditor(0, true);
});

// ------------------------------------------------------------ contatos

const formContatos = $<HTMLFormElement>('[data-contatos]');
function preencherContatos() {
  for (const [k, v] of Object.entries(contatos)) {
    const el = formContatos.elements.namedItem(k) as HTMLInputElement | null;
    if (el) el.value = v;
  }
}
formContatos.addEventListener('input', () => {
  const fd = new FormData(formContatos);
  contatos = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v)])) as Contatos;
  marcarSujo();
});

// ------------------------------------------------------------ editor

const dlg = $<HTMLDialogElement>('[data-editor]');
const form = $<HTMLFormElement>('[data-form]');
let editando = -1;
let novo = false;
let rascunho: Produto;

$<HTMLSelectElement>('[data-sel-linha]').innerHTML = DADOS.linhas
  .map((l) => `<option value="${l.tipo}">${esc(l.nome)}</option>`)
  .join('');

function campo(nome: string) {
  return form.elements.namedItem(nome) as HTMLInputElement;
}

function chips(chave: 'diameters' | 'lengths' | 'finishes') {
  const box = $(`[data-chips=${chave}]`, form);
  const valores = () => (rascunho.configurableOptions[chave] ?? []) as string[];
  const desenhar = () => {
    box.innerHTML =
      valores()
        .map((v, i) => `<span class="adm-chip" draggable="true" data-ci="${i}">${esc(v)}<button type="button" data-rm="${i}" aria-label="Remover ${esc(v)}">✕</button></span>`)
        .join('') + `<input type="text" placeholder="Digite e tecle Enter (cole vários separados por ;)" />`;
  };
  const add = (texto: string) => {
    const novos = texto.split(/[;\n]/).map((s) => s.trim()).filter(Boolean);
    if (!novos.length) return;
    const atual = valores();
    rascunho.configurableOptions[chave] = [...atual, ...novos.filter((n) => !atual.includes(n))];
    desenhar();
    $<HTMLInputElement>('input', box).focus();
  };
  box.onkeydown = (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.tagName !== 'INPUT') return;
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(inp.value);
    } else if (e.key === 'Backspace' && !inp.value && valores().length) {
      valores().pop();
      desenhar();
      $<HTMLInputElement>('input', box).focus();
    }
  };
  box.onpaste = (e) => {
    const t = e.clipboardData?.getData('text') ?? '';
    if (/[;\n]/.test(t)) {
      e.preventDefault();
      add(t);
    }
  };
  // propriedade (não addEventListener): chips() roda de novo a cada produto aberto e não pode acumular ouvintes
  (box as HTMLElement & { onfocusout: ((e: FocusEvent) => void) | null }).onfocusout = (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.tagName === 'INPUT' && inp.value.trim()) add(inp.value);
  };
  box.onclick = (e) => {
    const rm = (e.target as HTMLElement).closest<HTMLElement>('[data-rm]');
    if (rm) {
      valores().splice(Number(rm.dataset.rm), 1);
      desenhar();
    } else if (e.target === box) $<HTMLInputElement>('input', box).focus();
  };
  // arrastar para reordenar
  let de = -1;
  box.ondragstart = (e) => (de = Number((e.target as HTMLElement).dataset.ci));
  box.ondragover = (e) => e.preventDefault();
  box.ondrop = (e) => {
    const para = Number((e.target as HTMLElement).closest<HTMLElement>('[data-ci]')?.dataset.ci ?? -1);
    if (de < 0 || para < 0 || de === para) return;
    const v = valores();
    v.splice(para, 0, v.splice(de, 1)[0]);
    desenhar();
  };
  if (rascunho.configurableOptions[chave] == null) rascunho.configurableOptions[chave] = [];
  desenhar();
}

function desenharSpecs() {
  $('[data-specs]', form).innerHTML = rascunho.technicalInfo
    .map(
      (t, i) => `<div class="adm-spec" data-si="${i}">
      <input class="input" data-k="label" value="${esc(t.label)}" placeholder="Nome (ex.: Material Base)" />
      <input class="input" data-k="value" value="${esc(t.value)}" placeholder="Valor" />
      <button type="button" data-rm-spec aria-label="Remover linha">✕</button>
    </div>`,
    )
    .join('');
}
$('[data-specs]', form).addEventListener('input', (e) => {
  const inp = e.target as HTMLInputElement;
  const i = Number(inp.closest<HTMLElement>('[data-si]')!.dataset.si);
  rascunho.technicalInfo[i][inp.dataset.k as 'label' | 'value'] = inp.value;
});
$('[data-specs]', form).addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('[data-rm-spec]');
  if (!b) return;
  rascunho.technicalInfo.splice(Number(b.closest<HTMLElement>('[data-si]')!.dataset.si), 1);
  desenharSpecs();
});
$('[data-add-spec]', form).addEventListener('click', () => {
  rascunho.technicalInfo.push({ label: '', value: '' });
  desenharSpecs();
  $$<HTMLInputElement>('[data-specs] input[data-k=label]', form).at(-1)?.focus();
});

function desenharRelacionados() {
  $('[data-rel]', form).innerHTML = produtos
    .filter((_, k) => k !== editando)
    .map(
      (p) =>
        `<label><input type="checkbox" value="${esc(p.id)}" ${rascunho.relatedProducts.includes(p.id) ? 'checked' : ''}/> ${esc(p.name || p.id)}</label>`,
    )
    .join('');
}

function desenharFoto() {
  const url = urlImagem(rascunho.image);
  $('[data-foto-preview]', form).innerHTML = url ? `<img src="${esc(url)}" alt="" />` : '<span class="muted">Sem foto</span>';
}

function abrirEditor(i: number, ehNovo = false) {
  editando = i;
  novo = ehNovo;
  rascunho = clone(produtos[i]);
  $('[data-ed-titulo]').textContent = ehNovo ? 'Novo produto' : 'Editar produto';
  $('[data-ed-erro]').textContent = '';
  for (const k of ['name', 'id', 'baseCode', 'shortDescription', 'longDescription', 'image'] as const) campo(k).value = rascunho[k] ?? '';
  campo('productType').value = rascunho.productType;
  campo('active').checked = rascunho.active !== false;
  (form.elements.namedItem('applicationsList') as HTMLTextAreaElement).value = rascunho.applicationsList.join('\n');
  chips('diameters');
  chips('lengths');
  chips('finishes');
  desenharSpecs();
  desenharRelacionados();
  desenharFoto();
  $('[data-foto-status]', form).textContent = 'PNG com fundo transparente fica melhor. Até 8 MB.';
  dlg.showModal();
  campo('name').focus();
}

campo('name').addEventListener('input', () => {
  if (novo) campo('id').value = idUnico(campo('name').value, editando);
});
campo('image').addEventListener('change', () => {
  rascunho.image = campo('image').value.trim();
  desenharFoto();
});

function fecharEditor() {
  if (novo) produtos.splice(editando, 1);
  dlg.close();
  render();
}
$$('[data-fechar]', dlg).forEach((b) => b.addEventListener('click', fecharEditor));
dlg.addEventListener('cancel', (e) => {
  e.preventDefault();
  fecharEditor();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const erro = $('[data-ed-erro]');
  const id = slug(campo('id').value);
  const nome = campo('name').value.trim();
  if (!nome) return void (erro.textContent = 'Dê um nome ao produto.');
  if (!id) return void (erro.textContent = 'Preencha o ID.');
  if (produtos.some((p, k) => k !== editando && p.id === id)) return void (erro.textContent = `Já existe um produto com o ID "${id}".`);
  if (!rascunho.configurableOptions.diameters.length) return void (erro.textContent = 'Adicione pelo menos uma bitola.');

  const antigo = produtos[editando].id;
  const tipo = campo('productType').value as Tipo;
  const comps = rascunho.configurableOptions.lengths ?? [];
  const p: Produto = {
    ...rascunho,
    id,
    name: nome,
    productType: tipo,
    baseCode: campo('baseCode').value.trim(),
    shortDescription: campo('shortDescription').value.trim(),
    longDescription: campo('longDescription').value.trim(),
    image: campo('image').value.trim(),
    active: campo('active').checked,
    configurableOptions: { ...rascunho.configurableOptions, lengths: comps.length ? comps : null },
    technicalInfo: rascunho.technicalInfo.filter((t) => t.label.trim() && t.value.trim()),
    applicationsList: (form.elements.namedItem('applicationsList') as HTMLTextAreaElement).value
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    relatedProducts: $$<HTMLInputElement>('[data-rel] input:checked', form).map((c) => c.value),
  };
  produtos[editando] = p;
  if (antigo !== id)
    produtos.forEach((x) => (x.relatedProducts = x.relatedProducts.map((r) => (r === antigo ? id : r))));
  novo = false;
  dlg.close();
  marcarSujo();
  render();
  toast('Produto atualizado. Lembre de salvar e publicar.');
});

// ------------------------------------------------------------ foto

async function reduzir(arquivo: File): Promise<{ base64: string; mime: string }> {
  const bmp = await createImageBitmap(arquivo);
  const max = 1200;
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  let mime = 'image/webp';
  let url = c.toDataURL(mime, 0.88);
  if (!url.startsWith('data:image/webp')) {
    mime = 'image/png';
    url = c.toDataURL(mime);
  }
  return { base64: url.split(',')[1], mime };
}

$<HTMLInputElement>('[data-foto-arquivo]', form).addEventListener('change', async (e) => {
  const inp = e.target as HTMLInputElement;
  const arquivo = inp.files?.[0];
  inp.value = '';
  if (!arquivo) return;
  const status = $('[data-foto-status]', form);
  if (arquivo.size > 8 * 1024 * 1024) return void (status.textContent = 'Arquivo maior que 8 MB. Use uma imagem menor.');
  status.textContent = 'Preparando a imagem…';
  try {
    const { base64, mime } = await reduzir(arquivo);
    const preview = `data:${mime};base64,${base64}`;
    $('[data-foto-preview]', form).innerHTML = `<img src="${preview}" alt="" style="opacity:.5" />`;
    status.textContent = 'Enviando para o Google Drive…';
    const uploadId = crypto.randomUUID();
    const nome = `${slug(campo('name').value || campo('id').value || 'produto')}.${mime === 'image/png' ? 'png' : 'webp'}`;
    // Apps Script não responde CORS em envios grandes: envia "às cegas" e confere o resultado depois.
    await fetch(api, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'upload_product_image', token, uploadId, fileName: nome, mimeType: mime, base64 }),
    });
    const u = new URL(api);
    u.searchParams.set('action', 'upload_result');
    u.searchParams.set('uploadId', uploadId);
    for (let t = 0; t < 30; t++) {
      const j = await (await fetch(u, { cache: 'no-store' })).json();
      if (j.status === 'sucesso') {
        rascunho.image = j.imageUrl;
        campo('image').value = j.imageUrl;
        desenharFoto();
        status.textContent = 'Foto enviada.';
        return;
      }
      if (j.status === 'erro') throw new Error(j.mensagem);
      await new Promise((r) => setTimeout(r, 1500));
    }
    throw new Error('O envio demorou demais. Tente de novo.');
  } catch (err) {
    status.textContent = `Não foi possível enviar: ${(err as Error).message}`;
    desenharFoto();
  }
});

// ------------------------------------------------------------ salvar

$('[data-salvar]').addEventListener('click', async () => {
  const btn = $<HTMLButtonElement>('[data-salvar]');
  const semNome = produtos.find((p) => !p.name.trim());
  if (semNome) return toast(`O produto ${semNome.id} está sem nome.`);
  btn.disabled = true;
  btn.textContent = 'Salvando…';
  try {
    const j = await post({ action: 'salvar_catalogo', token, produtos, configuracoes: contatos });
    marcarSujo(false);
    const aviso = $('[data-aviso]');
    aviso.hidden = false;
    aviso.textContent = j.mensagem;
    toast(j.publicando ? 'Salvo! O site atualiza em 1 a 2 minutos.' : 'Salvo na planilha.');
  } catch (err) {
    toast(`Erro ao salvar: ${(err as Error).message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Salvar e publicar';
  }
});

// sessão aberta nesta aba
if (token && api) abrirPainel();
