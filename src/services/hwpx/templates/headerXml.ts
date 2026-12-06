/**
 * Generates Contents/header.xml conforming to KS X 6101 (OWPML).
 *
 * Character property IDs (charPrIDRef):
 *   0: 본문 기본 (10.5pt, #111827)
 *   1: 본문 굵게 (10.5pt bold, #111827)
 *   2: 공문 대제목 (16pt bold, #0F172A)
 *   3: 항목 대제목 1. / 2. (12pt bold, #1E3A8A)
 *   4: 표 헤더 (9.5pt bold, #0F172A)
 *   5: 표 본문 (9.5pt, #1F2937)
 *   6: 각주·출처 (8.5pt, #475569)
 *   7: 가정통신문 학교명/강조 (11pt bold, #1E3A8A)
 *
 * Paragraph property IDs (paraPrIDRef):
 *   0: 기본 본문 (좌측정렬, 줄간격 160%)
 *   1: 가운데 정렬 (제목/절취선)
 *   2: 우측 정렬 (날짜/서명란)
 *   3: 1수준 항목 (1. 목적 등, 위여백 800, 아래여백 300)
 *   4: 2수준 항목 (가. 등, 좌여백 600, 내어쓰기 -600)
 *   5: 3수준 항목 (1) 등, 좌여백 1200, 내어쓰기 -600)
 *   6: 개조식 설명 (○ 등, 좌여백 800, 내어쓰기 -500)
 *   7: 표 셀 가운데 정렬 (줄간격 135%)
 *   8: 표 셀 좌측 정렬 (줄간격 135%)
 *   9: 표 셀 우측 정렬 (금액/수량, 줄간격 135%)
 *
 * BorderFill IDs (borderFillIDRef):
 *   1: 테두리 없음 (기본)
 *   2: 표 본문 셀 (실선 0.12mm #475569, 배경 없음)
 *   3: 표 헤더 셀 (실선 0.12mm #475569, 연회색 음영 #EDF2F7)
 *   4: 요약/합계 강조 셀 (실선 0.12mm #334155, 옅은 청색 음영 #EFF6FF)
 *   5: 상단 강조 박스/제목 테두리 (하단 0.4mm #1E3A8A)
 */

const FONT_LANGS = ["HANGUL", "LATIN", "HANJA", "JAPANESE", "OTHER", "SYMBOL", "USER"] as const;

function buildFontFaces(): string {
  return FONT_LANGS.map(
    (lang) => `      <hh:fontface lang="${lang}" fontCnt="2">
        <hh:font id="0" face="맑은 고딕" type="TTF" isEmbedded="0">
          <hh:typeInfo familyType="FCAT_GOTHIC" weight="6" proportion="4" contrast="0" strokeVariation="1" armStyle="1" letterform="1" midline="1" xHeight="1"/>
        </hh:font>
        <hh:font id="1" face="함초롬바탕" type="TTF" isEmbedded="0">
          <hh:typeInfo familyType="FCAT_MYUNGJO" weight="6" proportion="4" contrast="0" strokeVariation="1" armStyle="1" letterform="1" midline="1" xHeight="1"/>
        </hh:font>
      </hh:fontface>`
  ).join("\n");
}

function charPrXml(
  id: number,
  height: number,
  color: string,
  bold: boolean,
  fontId = 0
): string {
  const boldTag = bold ? "\n        <hh:bold/>" : "";
  return `      <hh:charPr id="${id}" height="${height}" textColor="${color}" shadeColor="none" useFontSpace="0" useKerning="0" symMark="NONE" borderFillIDRef="1">
        <hh:fontRef hangul="${fontId}" latin="${fontId}" hanja="${fontId}" japanese="${fontId}" other="${fontId}" symbol="${fontId}" user="${fontId}"/>
        <hh:ratio hangul="100" latin="100" hanja="100" japanese="100" other="100" symbol="100" user="100"/>
        <hh:spacing hangul="0" latin="0" hanja="0" japanese="0" other="0" symbol="0" user="0"/>
        <hh:relSz hangul="100" latin="100" hanja="100" japanese="100" other="100" symbol="100" user="100"/>
        <hh:offset hangul="0" latin="0" hanja="0" japanese="0" other="0" symbol="0" user="0"/>${boldTag}
        <hh:underline type="NONE" shape="SOLID" color="#000000"/>
        <hh:strikeout shape="NONE" color="#000000"/>
        <hh:outline type="NONE"/>
        <hh:shadow type="NONE" color="#C0C0C0" offsetX="10" offsetY="10"/>
      </hh:charPr>`;
}

function paraPrXml(
  id: number,
  align: "JUSTIFY" | "LEFT" | "CENTER" | "RIGHT",
  lineSpacing: number,
  options?: {
    left?: number;
    indent?: number;
    prev?: number;
    next?: number;
  }
): string {
  const left = options?.left ?? 0;
  const indent = options?.indent ?? 0;
  const prev = options?.prev ?? 0;
  const next = options?.next ?? 200;

  return `      <hh:paraPr id="${id}" tabPrIDRef="0" condense="0" fontLineHeight="0" snapToGrid="1" suppressLineNumbers="0" checked="0">
        <hh:align horizontal="${align}" vertical="BASELINE"/>
        <hh:heading type="NONE" idRef="0" level="0"/>
        <hh:breakSetting breakLatinWord="KEEP_WORD" breakNonLatinWord="KEEP_WORD" widowOrphan="0" keepWithNext="0" keepLines="0" pageBreakBefore="0" lineWrap="BREAK"/>
        <hh:autoSpacing eAsianEng="0" eAsianNum="0"/>
        <hh:margin>
          <hc:intent value="${indent}" unit="HWPUNIT"/>
          <hc:left value="${left}" unit="HWPUNIT"/>
          <hc:right value="0" unit="HWPUNIT"/>
          <hc:prev value="${prev}" unit="HWPUNIT"/>
          <hc:next value="${next}" unit="HWPUNIT"/>
        </hh:margin>
        <hh:lineSpacing type="PERCENT" value="${lineSpacing}" unit="HWPUNIT"/>
        <hh:border borderFillIDRef="1" offsetLeft="0" offsetRight="0" offsetTop="0" offsetBottom="0" connect="0" ignoreMargin="0"/>
      </hh:paraPr>`;
}

export function buildHeaderXml(): string {
  const charProperties = [
    charPrXml(0, 1050, "#111827", false, 0),
    charPrXml(1, 1050, "#111827", true, 0),
    charPrXml(2, 1600, "#0F172A", true, 0),
    charPrXml(3, 1200, "#1E3A8A", true, 0),
    charPrXml(4, 950, "#0F172A", true, 0),
    charPrXml(5, 950, "#1F2937", false, 0),
    charPrXml(6, 850, "#475569", false, 0),
    charPrXml(7, 1100, "#1E3A8A", true, 0),
  ].join("\n");

  const paraProperties = [
    paraPrXml(0, "LEFT", 160, { prev: 0, next: 240 }),
    paraPrXml(1, "CENTER", 150, { prev: 200, next: 300 }),
    paraPrXml(2, "RIGHT", 150, { prev: 100, next: 200 }),
    paraPrXml(3, "LEFT", 155, { prev: 800, next: 300 }),
    paraPrXml(4, "LEFT", 155, { left: 700, indent: -700, prev: 160, next: 180 }),
    paraPrXml(5, "LEFT", 155, { left: 1300, indent: -600, prev: 100, next: 140 }),
    paraPrXml(6, "LEFT", 155, { left: 900, indent: -500, prev: 80, next: 140 }),
    paraPrXml(7, "CENTER", 135, { prev: 40, next: 40 }),
    paraPrXml(8, "LEFT", 135, { prev: 40, next: 40 }),
    paraPrXml(9, "RIGHT", 135, { prev: 40, next: 40 }),
  ].join("\n");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>
<hh:head xmlns:ha="http://www.hancom.co.kr/hwpml/2011/app" xmlns:hp="http://www.hancom.co.kr/hwpml/2011/paragraph" xmlns:hp10="http://www.hancom.co.kr/hwpml/2016/paragraph" xmlns:hs="http://www.hancom.co.kr/hwpml/2011/section" xmlns:hc="http://www.hancom.co.kr/hwpml/2011/core" xmlns:hh="http://www.hancom.co.kr/hwpml/2011/head" xmlns:hhs="http://www.hancom.co.kr/hwpml/2011/history" xmlns:hm="http://www.hancom.co.kr/hwpml/2011/master-page" xmlns:hpf="http://www.hancom.co.kr/schema/2011/hpf" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf/" xmlns:ooxmlchart="http://www.hancom.co.kr/hwpml/2016/ooxmlchart" xmlns:hwpunitchar="http://www.hancom.co.kr/hwpml/2016/HwpUnitChar" xmlns:epub="http://www.idpf.org/2007/ops" xmlns:config="urn:oasis:names:tc:opendocument:xmlns:config:1.0" version="1.5" secCnt="1">
  <hh:beginNum page="1" footnote="1" endnote="1" pic="1" tbl="1" equation="1"/>
  <hh:refList>
    <hh:fontfaces itemCnt="7">
${buildFontFaces()}
    </hh:fontfaces>
    <hh:borderFills itemCnt="5">
      <hh:borderFill id="1" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">
        <hh:slash type="NONE" Crooked="0" isCounter="0"/>
        <hh:backSlash type="NONE" Crooked="0" isCounter="0"/>
        <hh:leftBorder type="NONE" width="0.1 mm" color="#000000"/>
        <hh:rightBorder type="NONE" width="0.1 mm" color="#000000"/>
        <hh:topBorder type="NONE" width="0.1 mm" color="#000000"/>
        <hh:bottomBorder type="NONE" width="0.1 mm" color="#000000"/>
        <hh:diagonal type="SOLID" width="0.1 mm" color="#000000"/>
      </hh:borderFill>
      <hh:borderFill id="2" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">
        <hh:slash type="NONE" Crooked="0" isCounter="0"/>
        <hh:backSlash type="NONE" Crooked="0" isCounter="0"/>
        <hh:leftBorder type="SOLID" width="0.12 mm" color="#475569"/>
        <hh:rightBorder type="SOLID" width="0.12 mm" color="#475569"/>
        <hh:topBorder type="SOLID" width="0.12 mm" color="#475569"/>
        <hh:bottomBorder type="SOLID" width="0.12 mm" color="#475569"/>
        <hh:diagonal type="SOLID" width="0.1 mm" color="#000000"/>
      </hh:borderFill>
      <hh:borderFill id="3" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">
        <hh:slash type="NONE" Crooked="0" isCounter="0"/>
        <hh:backSlash type="NONE" Crooked="0" isCounter="0"/>
        <hh:leftBorder type="SOLID" width="0.12 mm" color="#475569"/>
        <hh:rightBorder type="SOLID" width="0.12 mm" color="#475569"/>
        <hh:topBorder type="SOLID" width="0.2 mm" color="#1E3A8A"/>
        <hh:bottomBorder type="SOLID" width="0.15 mm" color="#334155"/>
        <hh:diagonal type="SOLID" width="0.1 mm" color="#000000"/>
        <hc:fillBrush>
          <hc:winBrush faceColor="#EDF2F7" hatchColor="#999999" alpha="0"/>
        </hc:fillBrush>
      </hh:borderFill>
      <hh:borderFill id="4" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">
        <hh:slash type="NONE" Crooked="0" isCounter="0"/>
        <hh:backSlash type="NONE" Crooked="0" isCounter="0"/>
        <hh:leftBorder type="SOLID" width="0.12 mm" color="#475569"/>
        <hh:rightBorder type="SOLID" width="0.12 mm" color="#475569"/>
        <hh:topBorder type="SOLID" width="0.15 mm" color="#1E3A8A"/>
        <hh:bottomBorder type="SOLID" width="0.15 mm" color="#1E3A8A"/>
        <hh:diagonal type="SOLID" width="0.1 mm" color="#000000"/>
        <hc:fillBrush>
          <hc:winBrush faceColor="#EFF6FF" hatchColor="#999999" alpha="0"/>
        </hc:fillBrush>
      </hh:borderFill>
      <hh:borderFill id="5" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">
        <hh:slash type="NONE" Crooked="0" isCounter="0"/>
        <hh:backSlash type="NONE" Crooked="0" isCounter="0"/>
        <hh:leftBorder type="NONE" width="0.1 mm" color="#000000"/>
        <hh:rightBorder type="NONE" width="0.1 mm" color="#000000"/>
        <hh:topBorder type="NONE" width="0.1 mm" color="#000000"/>
        <hh:bottomBorder type="SOLID" width="0.4 mm" color="#1E3A8A"/>
        <hh:diagonal type="SOLID" width="0.1 mm" color="#000000"/>
        <hc:fillBrush>
          <hc:winBrush faceColor="#F8FAFC" hatchColor="#999999" alpha="0"/>
        </hc:fillBrush>
      </hh:borderFill>
    </hh:borderFills>
    <hh:charProperties itemCnt="8">
${charProperties}
    </hh:charProperties>
    <hh:tabProperties itemCnt="1">
      <hh:tabPr id="0" autoTabLeft="0" autoTabRight="0"/>
    </hh:tabProperties>
    <hh:numberings itemCnt="1">
      <hh:numbering id="1" start="0">
        <hh:paraHead start="1" level="1" align="LEFT" useInstWidth="1" autoIndent="1" widthAdjust="0" textOffsetType="PERCENT" textOffset="50" numFormat="DIGIT" charPrIDRef="4294967295" checkable="0">^1.</hh:paraHead>
      </hh:numbering>
    </hh:numberings>
    <hh:paraProperties itemCnt="10">
${paraProperties}
    </hh:paraProperties>
    <hh:styles itemCnt="1">
      <hh:style id="0" type="PARA" name="바탕글" engName="Normal" paraPrIDRef="0" charPrIDRef="0" nextStyleIDRef="0" langID="1042" lockForm="0"/>
    </hh:styles>
  </hh:refList>
  <hh:compatibleDocument targetProgram="HWP201X">
    <hh:layoutCompatibility/>
  </hh:compatibleDocument>
  <hh:docOption>
    <hh:linkinfo path="" pageInherit="0" footnoteInherit="0"/>
  </hh:docOption>
  <hh:trackchageConfig flags="56"/>
</hh:head>`;
}
