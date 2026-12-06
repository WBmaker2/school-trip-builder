import { escapeXml, splitLines } from "../xmlEscape";

/**
 * Standard Korean official document usable body width on A4 portrait:
 * Page width = 59528 HWPUNIT (210mm), Left margin = 5669 (20mm), Right margin = 5669 (20mm)
 * Body width = 59528 - 5669 - 5669 = 48190 HWPUNIT.
 */
export const PAGE_WIDTH = 59528;
export const PAGE_HEIGHT = 84188;
export const MARGIN_LEFT = 5669;
export const MARGIN_RIGHT = 5669;
export const MARGIN_TOP = 4252;
export const MARGIN_BOTTOM = 4252;
export const BODY_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 48190

export interface XmlIdGenerator {
  nextParaId(): string;
  nextTableId(): string;
}

export function createXmlIdGenerator(): XmlIdGenerator {
  let paraCounter = 1000;
  let tableCounter = 200000;
  return {
    nextParaId() {
      paraCounter += 1;
      return String(paraCounter);
    },
    nextTableId() {
      tableCounter += 1;
      return String(tableCounter);
    },
  };
}

export function buildSectionOpenTag(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>
<hs:sec xmlns:ha="http://www.hancom.co.kr/hwpml/2011/app" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hp10="http://www.hancom.co.kr/hwpml/2016/paragraph" xmlns:hs="http://www.hancom.co.kr/hwpml/2011/section" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core" xmlns:hh="http://www.hancom.co.kr/hwpml/2011/head" xmlns:hhs="http://www.hancom.co.kr/hwpml/2011/history" xmlns:hm="http://www.hancom.co.kr/hwpml/2011/master-page" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf/" xmlns:ooxmlchart="http://www.hancom.co.kr/hwpml/2016/ooxmlchart" xmlns:hwpunitchar="http://www.hancom.co.kr/hwpml/2016/HwpUnitChar" xmlns:epub="http://www.idpf.org/2007/ops" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0">`;
}

export function buildSectionCloseTag(): string {
  return `</hs:sec>`;
}

/**
 * First paragraph carrying A4 page geometry & section properties (<hp:secPr>).
 */
export function buildSecPrParagraph(
  ids: XmlIdGenerator,
  titleText: string,
  charPrId = 2,
  paraPrId = 1
): string {
  const safe = escapeXml(titleText);
  return `  <hp:p id="${ids.nextParaId()}" paraPrIDRef="${paraPrId}" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">
    <hp:run charPrIDRef="${charPrId}">
      <hp:secPr id="" textDirection="HORIZONTAL" spaceColumns="1134" tabStop="8000" outlineShapeIDRef="1" memoShapeIDRef="0" textVerticalWidthHead="0" masterPageCnt="0">
        <hp:grid lineGrid="0" charGrid="0" wonggojiFormat="0"/>
        <hp:startNum pageStartsOn="BOTH" page="0" pic="0" tbl="0" equation="0"/>
        <hp:visibility hideFirstHeader="0" hideFirstFooter="0" hideFirstMasterPage="0" border="SHOW_ALL" fill="SHOW_ALL" hideFirstPageNum="0" hideFirstEmptyLine="0" showLineNumber="0"/>
        <hp:lineNumberShape restartType="0" countBy="0" distance="0" startNumber="0"/>
        <hp:pagePr landscape="WIDELY" width="${PAGE_WIDTH}" height="${PAGE_HEIGHT}" gutterType="LEFT_ONLY">
          <hp:margin header="2834" footer="2834" gutter="0" left="${MARGIN_LEFT}" right="${MARGIN_RIGHT}" top="${MARGIN_TOP}" bottom="${MARGIN_BOTTOM}"/>
        </hp:pagePr>
        <hp:footNotePr>
          <hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar=")" supscript="0"/>
          <hp:noteLine length="-1" type="SOLID" width="0.12 mm" color="#000000"/>
          <hp:noteSpacing betweenNotes="283" belowLine="567" aboveLine="850"/>
          <hp:numbering type="CONTINUOUS" newNum="1"/>
          <hp:placement place="EACH_COLUMN" beneathText="0"/>
        </hp:footNotePr>
        <hp:endNotePr>
          <hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar=")" supscript="0"/>
          <hp:noteLine length="14692344" type="SOLID" width="0.12 mm" color="#000000"/>
          <hp:noteSpacing betweenNotes="0" belowLine="567" aboveLine="850"/>
          <hp:numbering type="CONTINUOUS" newNum="1"/>
          <hp:placement place="END_OF_DOCUMENT" beneathText="0"/>
        </hp:endNotePr>
        <hp:pageBorderFill type="BOTH" borderFillIDRef="1" textBorder="PAPER" headerInside="0" footerInside="0" fillArea="PAPER">
          <hp:offset left="1417" right="1417" top="1417" bottom="1417"/>
        </hp:pageBorderFill>
      </hp:secPr>
      <hp:ctrl>
        <hp:colPr id="" type="NEWSPAPER" layout="LEFT" colCount="1" sameSz="1" sameGap="0"/>
      </hp:ctrl>
      <hp:t>${safe}</hp:t>
    </hp:run>
  </hp:p>`;
}

export function buildParagraph(
  ids: XmlIdGenerator,
  text: string,
  options?: {
    charPrId?: number;
    paraPrId?: number;
    pageBreak?: boolean;
  }
): string {
  const charPrId = options?.charPrId ?? 0;
  const paraPrId = options?.paraPrId ?? 0;
  const pageBreak = options?.pageBreak ? "1" : "0";
  const safe = escapeXml(text);

  return `  <hp:p id="${ids.nextParaId()}" paraPrIDRef="${paraPrId}" styleIDRef="0" pageBreak="${pageBreak}" columnBreak="0" merged="0">
    <hp:run charPrIDRef="${charPrId}"><hp:t>${safe}</hp:t></hp:run>
  </hp:p>`;
}

/**
 * Splits text containing newlines into separate valid <hp:p> paragraphs.
 */
export function buildMultilineParagraphs(
  ids: XmlIdGenerator,
  text: string,
  options?: {
    charPrId?: number;
    paraPrId?: number;
    pageBreakFirst?: boolean;
  }
): string {
  const lines = splitLines(text);
  return lines
    .map((line, index) =>
      buildParagraph(ids, line, {
        charPrId: options?.charPrId,
        paraPrId: options?.paraPrId,
        pageBreak: index === 0 ? options?.pageBreakFirst : false,
      })
    )
    .join("\n");
}

export interface TableCellSpec {
  text: string;
  charPrId?: number;
  paraPrId?: number;
  borderFillId?: number;
  colSpan?: number;
}

export interface TableRowSpec {
  isHeader?: boolean;
  cells: TableCellSpec[];
}

/**
 * Builds an exact-width OWPML table whose column widths always sum to BODY_WIDTH (48190).
 */
export function buildTable(
  ids: XmlIdGenerator,
  colRatios: number[],
  rows: TableRowSpec[]
): string {
  const colCnt = colRatios.length;
  const rowCnt = rows.length;
  const ratioSum = colRatios.reduce((acc, r) => acc + r, 0) || 1;

  // Compute exact integer column widths whose sum strictly equals BODY_WIDTH
  const colWidths = colRatios.map((r) => Math.floor((BODY_WIDTH * r) / ratioSum));
  const widthRemainder = BODY_WIDTH - colWidths.reduce((acc, w) => acc + w, 0);
  if (colWidths.length > 0) {
    colWidths[colWidths.length - 1] += widthRemainder;
  }

  const rowHeight = 1800;
  const totalHeight = rowHeight * Math.max(1, rowCnt);
  const tableId = ids.nextTableId();

  const trXml = rows
    .map((row, rowIdx) => {
      let colCursor = 0;
      const tcXml = row.cells
        .map((cell) => {
          const colSpan = Math.max(1, cell.colSpan ?? 1);
          const spanWidth = colWidths
            .slice(colCursor, colCursor + colSpan)
            .reduce((acc, w) => acc + w, 0);
          const colAddr = colCursor;
          colCursor += colSpan;

          const borderFillId = cell.borderFillId ?? (row.isHeader ? 3 : 2);
          const charPrId = cell.charPrId ?? (row.isHeader ? 4 : 5);
          const paraPrId = cell.paraPrId ?? (row.isHeader ? 7 : 8);

          const cellLines = splitLines(cell.text);
          const cellParagraphs = cellLines
            .map(
              (line) =>
                `<hp:p id="${ids.nextParaId()}" paraPrIDRef="${paraPrId}" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="${charPrId}"><hp:t>${escapeXml(line)}</hp:t></hp:run></hp:p>`
            )
            .join("");

          return `        <hp:tc name="" header="${row.isHeader ? "1" : "0"}" hasMargin="1" protect="0" editable="0" dirty="0" borderFillIDRef="${borderFillId}">
          <hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">
            ${cellParagraphs}
          </hp:subList>
          <hp:cellAddr colAddr="${colAddr}" rowAddr="${rowIdx}"/>
          <hp:cellSpan colSpan="${colSpan}" rowSpan="1"/>
          <hp:cellSz width="${spanWidth}" height="${rowHeight}"/>
          <hp:cellMargin left="220" right="220" top="140" bottom="140"/>
        </hp:tc>`;
        })
        .join("\n");

      return `      <hp:tr>\n${tcXml}\n      </hp:tr>`;
    })
    .join("\n");

  return `  <hp:p id="${ids.nextParaId()}" paraPrIDRef="0" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">
    <hp:run charPrIDRef="0">
      <hp:tbl id="${tableId}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="1" rowCnt="${rowCnt}" colCnt="${colCnt}" cellSpacing="0" borderFillIDRef="2" noAdjust="0">
        <hp:sz width="${BODY_WIDTH}" widthRelTo="ABSOLUTE" height="${totalHeight}" heightRelTo="ABSOLUTE" protect="0"/>
        <hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>
        <hp:outMargin left="0" right="0" top="180" bottom="240"/>
        <hp:inMargin left="220" right="220" top="140" bottom="140"/>
${trXml}
      </hp:tbl>
      <hp:t/>
    </hp:run>
  </hp:p>`;
}
