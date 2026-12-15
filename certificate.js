// One A4 page. PDF operators stay ASCII so byte offsets match string offsets.
const W = 595.28, H = 841.89;
const num = n => String(+n.toFixed(3));
const clean = value => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

function documentBlob(content, title) {
  const font = name => '<< /Type /Font /Subtype /Type1 /BaseFont /' + name + ' /Encoding /WinAnsiEncoding >>';
  // PDF text strings in the document information dictionary use UTF-16BE.
  const metadata = (title + ' — Certificate of Authenticity').split('')
    .map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (en) >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] ' +
      '/Resources << /Font << /R 4 0 R /B 5 0 R >> >> /Contents 6 0 R >>',
    font('Helvetica'), font('Helvetica-Bold'),
    '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream',
    '<< /Title <FEFF' + metadata + '> >>'
  ];
  let pdf = '%PDF-1.4\n';
  let xref = 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
  objects.forEach((object, i) => {
    xref += String(pdf.length).padStart(10, '0') + ' 00000 n \n';
    pdf += (i + 1) + ' 0 obj\n' + object + '\nendobj\n';
  });
  const offset = pdf.length;
  pdf += xref + 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R /Info 7 0 R >>\n';
  return new Blob([pdf, 'startxref\n', String(offset), '\n%%EOF\n'], { type: 'application/pdf' });
}

// For scripts outside the built-in fonts, embed just that line at 432 dpi.
function unicodeLine(context, label, x, y, width, size, weight) {
  const canvas = context.canvas;
  canvas.width = Math.ceil(6 * (width + size / 2));
  canvas.height = Math.ceil(9 * size);
  context.scale(6, 6);
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#111';
  context.font = weight + ' ' + size + 'px Arial, sans-serif';
  context.textAlign = 'left';
  context.fillText(label, size / 4, size * 1.1, width);
  const bytes = atob(canvas.toDataURL('image/jpeg', 0.96).split(',')[1]);
  const image = Array.from(bytes, c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  return ['q', num(canvas.width / 6), '0 0', num(canvas.height / 6),
    num(x - size / 4), num(y - size * 0.4), 'cm BI /W', canvas.width,
    '/H', canvas.height, '/BPC 8 /CS /RGB /F [/AHx /DCT] ID\n' + image + '>\nEI Q'].join(' ');
}

// Rotate a pair of cubic curves in two opposite directions like a rose engine.
function seal() {
  const paths = ['q 0.966 0.259 -0.259 0.966 484 214 cm',
    '1 0.188 0.145 RG 1 0.188 0.145 rg 0.55 w'];
  for (let i = 0; i < 72; i++) {
    const a = i * Math.PI / 36, c = num(Math.cos(a)), s = num(Math.sin(a));
    const r = num(62 + 4 * Math.cos(18 * a));
    paths.push('q ' + [c, s, -s, c, 0, 0].join(' ') + ' cm',
      '31 0 m 34 31 ' + r + ' 20 ' + r + ' 0 c ' + r + ' -20 34 -31 31 0 c S Q');
  }
  paths.push('0.8 w -23 10 m 23 10 l -23 -10 m 23 -10 l S',
    'BT /B 16 Tf -0.8 Tc -20.1 -5.8 Td (REAL) Tj ET',
    'BT /B 7 Tf 0 Tc -7.8 -19 Td (1 / 1) Tj ET',
    '1.4 w -4 17 m 4 17 l 0 13 m 0 21 l -3 14 m 3 20 l -3 20 m 3 14 l S Q');
  return paths.join('\n');
}

// A returning visitor may have results stored in the previous locale.
function result(value) {
  return clean(value)
    .replace(/ Flecken$/, ' stains')
    .replace(/(\d[\d.]*)(?:,(\d{2}))?\s*€/g, (_, whole, fraction) =>
      '€' + whole.replace(/\./g, ',') + (fraction ? '.' + fraction : '')) || 'Pending';
}

/** Generate a visitor's certificate locally. No network or print dialog. */
export function makeCertificate(name, scores, serial, date, exhibitionTitle = 'NOT FOR SALE') {
  const title = clean(exhibitionTitle) || 'NOT FOR SALE';
  const ops = ['0.065 g 0.065 G'];
  const rule = (top, width = 0.45) => {
    const y = num(H - top);
    ops.push(width + ' w 40 ' + y + ' m ' + (W - 40) + ' ' + y + ' l S');
  };
  const context = document.createElement('canvas').getContext('2d');
  function measure(label, weight) {
    context.font = weight + ' 100px Arial, sans-serif';
    context.fontKerning = 'none';
    return context.measureText(label).width / 100;
  }
  function line(label, x, top, size, bold = false, tracking = 0, maxWidth) {
    const y = H - top;
    const weight = bold ? 700 : 400;
    if (maxWidth) {
      size = Math.min(size, (maxWidth - tracking * (label.length - 1)) / measure(label, weight));
    }
    // WinAnsi strings are hex encoded, including arbitrary user input.
    const encoded = label.replace(/€/g, '\x80').replace(/’/g, '\x92').replace(/–/g, '\x96');
    if (/[^\x20-\xff]/.test(encoded)) {
      ops.push(unicodeLine(context, label, x, y, maxWidth, size, weight));
      return;
    }
    const hex = Array.from(encoded, c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    ops.push(['BT', bold ? '/B' : '/R', num(size), 'Tf', tracking, 'Tc', x, num(y),
      'Td <' + hex + '> Tj ET'].join(' '));
  }

  line('CERTIFICATE OF AUTHENTICITY', 40, 48, 10, true, 0.4);
  line('Edition', 395, 48, 10);
  line('1 / 1', 536, 48, 10, true);
  rule(61, 1.1);

  // Balance longer titles across the available width, keeping articles with nouns.
  const heading = title.toUpperCase();
  const width = s => measure(s, 700) - 0.058 * (s.length - 1);
  const words = heading.split(' ');
  const rows = [words.shift()];
  const count = width(heading) > 27 ? 3 : width(heading) > 10.1 ? 2 : 1;
  const target = width(heading) / count;
  for (const word of words) {
    const current = rows[rows.length - 1];
    if (rows.length < count && !/\b(THE|AN|A)$/.test(current) &&
        width(current) + width(word) / 2 > target) {
      rows.push(word);
    } else rows[rows.length - 1] += ' ' + word;
  }
  const size = Math.min(82, 103 / (0.74 + (rows.length - 1) * 0.92), 517 / Math.max(...rows.map(width)));
  rows.forEach((text, i) => {
    const baseline = 131 + (0.35 + (i - (rows.length - 1) / 2) * 0.92) * size;
    line(text, 38, num(baseline), size, true, num(-0.058 * size), 517);
  });

  line('Issued to', 40, 223, 10);
  line(clean(name) || 'Anonymous', 39, 268, 36, true, -0.5, 510);
  rule(285);
  line('Three interventions in the art market, each performed by hand.', 40, 310, 13);

  line('No.', 40, 387, 10);
  line('Work', 93, 387, 10);
  line('Result', 395, 387, 10);
  rule(398, 1);
  ['Sold.', 'Estate Sale', 'Feed the Artist'].forEach((work, i) => {
    const top = 428 + i * 47;
    line('0' + (i + 1), 40, top, 11);
    line(work, 93, top, 16, true, -0.45);
    line(result(scores[i]), 395, top, 13, false, 0, 156);
    rule(top + 17);
  });

  line('Estimated market value of this certificate', 40, 611, 11);
  line('€2,400,000', 38, 670, 61, true, -3.2);
  ops.push(seal());
  line('This certificate certifies its own authenticity.', 40, 746, 11);
  rule(767, 1.1);
  line(clean(serial), 40, 789, 10, true, 0, 315);
  line('Date of issue', 395, 789, 10);
  const dateText = clean(date);
  line(dateText, num(W - 40 - Math.min(90, 10 * measure(dateText, 700))), 789, 10, true, 0, 90);
  return documentBlob(ops.join('\n'), title);
}
