// PDF do orçamento: carregado só quando a pessoa clica em "Baixar PDF".
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { SITE } from '../data/site';
import { abrevAcab, medida, pesoTotal, type Item } from './cart';
import { kgTexto } from '../data/peso';

const abrev = (n: string) =>
  n
    .replace(/Parafuso Sextavado/gi, 'Par. Sext.')
    .replace(/Rosca Total/gi, 'R.T.')
    .replace(/Rosca Parcial/gi, 'R.P.')
    .replace(/Rosca Inteira/gi, 'R.I.')
    .replace(/Barra Roscada/gi, 'Barra')
    .replace(/Porca Sextavada/gi, 'Porca Sext.')
    .replace(/Arruela Lisa/gi, 'Arr. Lisa')
    .replace(/\s[–-]\s/g, ' ');

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = fail;
    i.src = src;
  });

export async function gerarPdf(c: Record<string, string>, items: Item[], baixar = true) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 14;
  const orange: [number, number, number] = [242, 112, 2];

  try {
    const logo = await loadImg('/pdf-logo.png');
    const h = 14;
    doc.addImage(logo, 'PNG', M, 12, (logo.width / logo.height) * h, h);
  } catch {
    doc.setFont('helvetica', 'bold').setFontSize(16).text('FORTIFICA FIXADORES', M, 22);
  }
  const hoje = new Date().toLocaleDateString('pt-BR');
  doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...orange).text('ORÇAMENTO', W - M, 20, { align: 'right' });
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(90).text(`Data: ${hoje}`, W - M, 26, { align: 'right' });
  doc.setDrawColor(...orange).setLineWidth(0.8).line(M, 32, W - M, 32);

  doc.setTextColor(20).setFont('helvetica', 'bold').setFontSize(10).text('DADOS DO CLIENTE', M, 40);
  doc.setFont('helvetica', 'normal').setFontSize(9.5);
  const linhas = [
    ['Nome', c.nome],
    ['Empresa', c.empresa || '—'],
    ['CNPJ', c.cnpj || '—'],
    ['E-mail', c.email],
    ['Telefone', c.telefone],
    ['Endereço', c.endereco || '—'],
  ];
  linhas.forEach(([k, v], i) => {
    const col = i % 2,
      row = Math.floor(i / 2);
    const x = M + col * ((W - 2 * M) / 2),
      y = 47 + row * 6;
    doc.setFont('helvetica', 'bold').text(`${k}:`, x, y);
    doc.setFont('helvetica', 'normal').text(String(v), x + 20, y, { maxWidth: (W - 2 * M) / 2 - 22 });
  });

  autoTable(doc, {
    startY: 68,
    margin: { left: M, right: M },
    head: [['Código', 'Produto', 'Medida', 'Acabamento', 'Qtd.', 'Preço un.', 'Total']],
    body: items.map((i) => [i.codigo, abrev(i.nome) + (i.obs ? `\n${i.obs}` : ''), medida(i), abrevAcab(i.acabamento), String(i.qtd), '', '']),
    styles: { fontSize: 8.5, cellPadding: 2.4, lineColor: [210, 210, 210], lineWidth: 0.2, textColor: 30 },
    headStyles: { fillColor: [23, 23, 23], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [247, 247, 247] },
    columnStyles: { 0: { cellWidth: 'wrap', overflow: 'visible' }, 2: { cellWidth: 'auto', minCellWidth: 26 }, 3: { cellWidth: 'wrap' }, 4: { halign: 'center', fontStyle: 'bold', cellWidth: 14 }, 5: { cellWidth: 20 }, 6: { cellWidth: 20 } },
  });

  let y = (doc as any).lastAutoTable.finalY + 8;
  const peso = pesoTotal(items);
  if (peso.kg > 0) {
    doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(30).text(`Peso aproximado: ${kgTexto(peso.kg)}`, M, y);
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(110)
      .text(`Calculado pelas medidas da norma, aço sem acabamento${peso.sem ? `; ${peso.sem} item(ns) sem peso calculado` : ''}.`, M, y + 4.5);
    doc.setTextColor(30);
    y += 12;
  }
  if (c.obs) {
    doc.setFont('helvetica', 'bold').setFontSize(10).text('OBSERVAÇÕES', M, y);
    doc.setFont('helvetica', 'normal').setFontSize(9.5);
    const t = doc.splitTextToSize(c.obs, W - 2 * M);
    doc.text(t, M, y + 6);
    y += 8 + t.length * 4.5;
  }

  const H = doc.internal.pageSize.getHeight();
  doc.setDrawColor(220).setLineWidth(0.3).line(M, H - 18, W - M, H - 18);
  doc.setFontSize(8.5).setTextColor(110).text(`${SITE.nome} · ${SITE.telefone} · ${SITE.email} · fortificafixadores.com.br`, W / 2, H - 12, { align: 'center' });

  const nome = `orcamento-fortifica-${hoje.replace(/\//g, '-')}.pdf`;
  if (baixar) doc.save(nome);
  return { blob: doc.output('blob') as Blob, nome };
}
