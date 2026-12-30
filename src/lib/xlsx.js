// Heel kleine Excel-schrijver (zonder pakket): een xlsx is een zip met XML-bestanden
const encoder = new TextEncoder();
const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (bytes) => (bytes.reduce((c, b) => crcTable[(c ^ b) & 0xff] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

// Zip zonder compressie
function zip(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  const header = (size, values) => {
    const view = new DataView(new ArrayBuffer(size));
    let at = 0;
    for (const [bytes, value] of values) {
      if (bytes === 2) view.setUint16(at, value, true);
      else view.setUint32(at, value, true);
      at += bytes;
    }
    return new Uint8Array(view.buffer);
  };

  for (const [name, text] of files) {
    const data = encoder.encode(text);
    const path = encoder.encode(name);
    const shared = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc32(data)], [4, data.length], [4, data.length], [2, path.length], [2, 0]];
    parts.push(header(30, [[4, 0x04034b50], ...shared]), path, data);
    central.push(header(46, [[4, 0x02014b50], [2, 20], ...shared, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), path);
    offset += 30 + path.length + data.length;
  }

  const size = central.reduce((sum, part) => sum + part.length, 0);
  const end = header(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]]);
  const all = [...parts, ...central, end];
  const result = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
  all.reduce((at, part) => (result.set(part, at), at + part.length), 0);
  return result;
}

// Stijlen: 0 gewoon, 1 titel, 2 kop, 3 vak, 4 invulvak; "End" heeft een dikke onderlijn (einde wedstrijd)
export const STYLE = { title: 1, head: 2, cell: 3, input: 4, cellEnd: 5, inputEnd: 6, merged: 7, center: 8, centerEnd: 9 };

const STYLES = `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5E7F5"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF6CC"/></patternFill></fill></fills>
<borders count="3"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="medium"/></border></borders>
<cellStyleXfs count="1"><xf/></cellStyleXfs>
<cellXfs count="10"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/><xf borderId="1" applyBorder="1"/><xf fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf borderId="2" applyBorder="1"/><xf fillId="3" borderId="2" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf borderId="2" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf borderId="2" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs>
<dxfs count="1"><dxf><font><b/></font><fill><patternFill><bgColor rgb="FFDCE1FD"/></patternFill></fill></dxf></dxfs>
</styleSheet>`;

const column = (i) => (i >= 26 ? column(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));

// cel = tekst, getal, null, of { v, f (formule), s (stijl) }
function cellXml(cell, ref) {
  if (cell === null || cell === undefined) return "";
  const { v, f, s = 0 } = typeof cell === "object" ? cell : { v: cell };
  const style = s ? ` s="${s}"` : "";
  if (f) return `<c r="${ref}"${style}><f>${esc(f)}</f></c>`;
  if (typeof v === "number") return `<c r="${ref}"${style}><v>${v}</v></c>`;
  if (v === undefined || v === null || v === "") return `<c r="${ref}"${style}/>`;
  return `<c r="${ref}"${style} t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
}

function sheetXml({ rows, widths = [], merges = [], hidden = [], highlight }) {
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"${hidden.includes(i) ? ' hidden="1"' : ""}/>`).join("");
  const data = rows.map((row, r) => `<row r="${r + 1}">${row.map((cell, c) => cellXml(cell, column(c) + (r + 1))).join("")}</row>`).join("");
  const merged = merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : "";
  // highlight = { ref, formula }: vet en gekleurd als de formule klopt
  const marked = highlight ? `<conditionalFormatting sqref="${highlight.ref}"><cfRule type="expression" dxfId="0" priority="1"><formula>${esc(highlight.formula)}</formula></cfRule></conditionalFormatting>` : "";
  return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>${cols}</cols><sheetData>${data}</sheetData>${merged}${marked}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0" footer="0"/><pageSetup paperSize="9" orientation="portrait" fitToHeight="0"/></worksheet>`;
}

// Bladnaam: max. 31 tekens, zonder []:*?/\ en uniek
export function sheetName(name, used) {
  const clean = name.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, 28) || "Blad";
  let result = clean;
  for (let i = 2; used.has(result.toLowerCase()); i++) result = `${clean} ${i}`;
  used.add(result.toLowerCase());
  return result;
}

export function workbook(sheets) {
  const main = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const used = new Set();
  const names = sheets.map((sheet) => sheetName(sheet.name, used));

  return zip([
    ["[Content_Types].xml", `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${main}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${main}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${main}.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${xml}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", xml + STYLES],
    ...sheets.map((sheet, i) => [`xl/worksheets/sheet${i + 1}.xml`, xml + sheetXml(sheet)]),
  ]);
}
