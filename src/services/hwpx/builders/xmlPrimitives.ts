import type { ApprovalLineConfig } from "../../../types/fieldTrip";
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
 * First paragraph carrying A4 page geometry, section properties (<hp:secPr>),
 * and an automatic centered page-number footer ("- 1 -").
 */
export function buildSecPrParagraph(
  ids: XmlIdGenerator,
  titleText: string,
  charPrId = 2,
  paraPrId = 1,
  includePageFooter = true
): string {
  const safe = escapeXml(titleText);
  const footerCtrl = includePageFooter
    ? `
      <hp:ctrl>
        <hp:footer id="${ids.nextTableId()}" applyPageType="BOTH">
          <hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="CENTER" linkListIDRef="0" linkListNextIDRef="0" textWidth="${BODY_WIDTH}" textHeight="1500" hasTextRef="0" hasNumRef="0">
            <hp:p id="${ids.nextParaId()}" paraPrIDRef="1" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">
              <hp:run charPrIDRef="6"><hp:t>- </hp:t></hp:run>
              <hp:run charPrIDRef="6"><hp:ctrl><hp:autoNum num="1" numType="PAGE"><hp:autoNumFormat type="DIGIT" userChar="" prefixChar="" suffixChar="" supscript="0"/></hp:autoNum></hp:ctrl><hp:t/></hp:run>
              <hp:run charPrIDRef="6"><hp:t> -</hp:t></hp:run>
            </hp:p>
          </hp:subList>
        </hp:footer>
      </hp:ctrl>`
    : "";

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
      </hp:ctrl>${footerCtrl}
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
  rowSpan?: number;
}

export interface TableRowSpec {
  isHeader?: boolean;
  rowHeight?: number;
  cells: TableCellSpec[];
}

/**
 * Estimates a safe HWPUNIT row height from the longest wrapped cell in the row
 * so Hancom Hangul renders clean non-clipped rows on initial open.
 */
export function estimateRowHeight(
  row: TableRowSpec,
  colWidths: number[]
): number {
  if (typeof row.rowHeight === "number" && row.rowHeight > 0) {
    return row.rowHeight;
  }

  let maxLines = 1;
  let colCursor = 0;

  for (const cell of row.cells) {
    const colSpan = Math.max(1, cell.colSpan ?? 1);
    const spanWidth = colWidths
      .slice(colCursor, colCursor + colSpan)
      .reduce((acc, w) => acc + w, 0);
    colCursor += colSpan;

    // Usable cell text width minus horizontal cell margins (440 HWPUNIT)
    // Approximate 1 Korean glyph (~9.5pt) ≈ 950 HWPUNIT width
    const charsPerLine = Math.max(4, Math.floor((spanWidth - 440) / 920));
    const lines = splitLines(cell.text);
    let cellVisualLines = 0;
    for (const line of lines) {
      cellVisualLines += Math.max(1, Math.ceil(line.length / charsPerLine));
    }
    if (cellVisualLines > maxLines) {
      maxLines = cellVisualLines;
    }
  }

  // Base 1800 HWPUNIT for single line, +920 HWPUNIT per additional line
  return Math.max(1800, 900 + maxLines * 920);
}

/**
 * Builds an exact-width OWPML table whose column widths always sum to BODY_WIDTH (48190).
 */
export function buildTable(
  ids: XmlIdGenerator,
  colRatios: number[],
  rows: TableRowSpec[],
  options?: {
    tableBorderFillId?: number;
    repeatHeader?: boolean;
  }
): string {
  const colCnt = colRatios.length;
  const rowCnt = rows.length;
  const ratioSum = colRatios.reduce((acc, r) => acc + r, 0) || 1;

  const colWidths = colRatios.map((r) => Math.floor((BODY_WIDTH * r) / ratioSum));
  const widthRemainder = BODY_WIDTH - colWidths.reduce((acc, w) => acc + w, 0);
  if (colWidths.length > 0) {
    colWidths[colWidths.length - 1] += widthRemainder;
  }

  const rowHeights = rows.map((r) => estimateRowHeight(r, colWidths));
  const totalHeight = rowHeights.reduce((sum, h) => sum + h, 0);
  const tableId = ids.nextTableId();
  const tableBorderFillId = options?.tableBorderFillId ?? 2;
  const repeatHeader = options?.repeatHeader === false ? "0" : "1";

  const trXml = rows
    .map((row, rowIdx) => {
      const thisRowHeight = rowHeights[rowIdx];
      let colCursor = 0;
      const tcXml = row.cells
        .map((cell) => {
          const colSpan = Math.max(1, cell.colSpan ?? 1);
          const rowSpan = Math.max(1, cell.rowSpan ?? 1);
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
          <hp:cellSpan colSpan="${colSpan}" rowSpan="${rowSpan}"/>
          <hp:cellSz width="${spanWidth}" height="${thisRowHeight * rowSpan}"/>
          <hp:cellMargin left="220" right="220" top="140" bottom="140"/>
        </hp:tc>`;
        })
        .join("\n");

      return `      <hp:tr>\n${tcXml}\n      </hp:tr>`;
    })
    .join("\n");

  return `  <hp:p id="${ids.nextParaId()}" paraPrIDRef="0" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">
    <hp:run charPrIDRef="0">
      <hp:tbl id="${tableId}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="${repeatHeader}" rowCnt="${rowCnt}" colCnt="${colCnt}" cellSpacing="0" borderFillIDRef="${tableBorderFillId}" noAdjust="0">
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

/**
 * Builds a right-aligned Korean official school approval box table (결재란)
 * using an invisible left spacer column so total width strictly equals BODY_WIDTH (48190).
 */
export function buildApprovalBoxTable(
  ids: XmlIdGenerator,
  approvalLine: ApprovalLineConfig | undefined,
  leftCaption = ""
): string | null {
  if (approvalLine === "none") return null;

  const roles =
    approvalLine === "3step"
      ? ["담당", "교감", "교장"]
      : ["담당", "부장", "교감", "교장"];

  // Left spacer + "결재" label + role columns
  const roleRatio = 12;
  const labelRatio = 7;
  const spacerRatio = 100 - labelRatio - roleRatio * roles.length;
  const colRatios = [spacerRatio, labelRatio, ...roles.map(() => roleRatio)];

  const rows: TableRowSpec[] = [
    {
      rowHeight: 1400,
      cells: [
        {
          text: leftCaption,
          borderFillId: 1,
          charPrId: 6,
          paraPrId: 8,
        },
        {
          text: "결 재",
          borderFillId: 3,
          charPrId: 4,
          paraPrId: 7,
        },
        ...roles.map((r) => ({
          text: r,
          borderFillId: 3,
          charPrId: 4,
          paraPrId: 7,
        })),
      ],
    },
    {
      rowHeight: 2800,
      cells: [
        {
          text: "",
          borderFillId: 1,
          charPrId: 6,
          paraPrId: 8,
        },
        {
          text: "서 명",
          borderFillId: 3,
          charPrId: 6,
          paraPrId: 7,
        },
        ...roles.map(() => ({
          text: "",
          borderFillId: 2,
          charPrId: 5,
          paraPrId: 7,
        })),
      ],
    },
  ];

  return buildTable(ids, colRatios, rows, {
    tableBorderFillId: 1,
    repeatHeader: false,
  });
}
