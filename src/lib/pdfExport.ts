import { jsPDF } from 'jspdf';
import type { SavedStoryRecord } from '../types/story';
import { getThemeMeta } from '../data/themes';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [217, 119, 6];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [Number.isNaN(r) ? 217 : r, Number.isNaN(g) ? 119 : g, Number.isNaN(b) ? 6 : b];
}

function hasNonLatinScript(text: string): boolean {
  // Detects Arabic or Bengali script characters where browser print preserves native font shaping best
  return /[\u0600-\u06FF\u0980-\u09FF]/.test(text);
}

export function storyContainsBilingualScript(record: SavedStoryRecord): boolean {
  const { story_json } = record;
  return (
    hasNonLatinScript(story_json.title) ||
    story_json.pages.some((p) => hasNonLatinScript(p.text) || hasNonLatinScript(p.heading))
  );
}

/**
 * Generates a crisp, print-ready landscape A4 PDF storybook using jsPDF
 * containing Cover Page, Dedication Page, and all 12 illustrated story pages.
 */
export function downloadStoryPdf(record: SavedStoryRecord): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth(); // 297mm
  const pageH = doc.internal.pageSize.getHeight(); // 210mm
  const { story_json: book } = record;
  const themeMeta = getThemeMeta(record.theme);
  const [accentR, accentG, accentB] = hexToRgb(themeMeta.palette.secondary);

  // 1. COVER PAGE
  doc.setFillColor(30, 27, 75); // Deep midnight indigo #1E1B4B
  doc.rect(0, 0, pageW, pageH, 'F');

  // Warm gold outer frame
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(1.2);
  doc.rect(14, 14, pageW - 28, pageH - 28);
  doc.setLineWidth(0.4);
  doc.rect(18, 18, pageW - 36, pageH - 36);

  // Decorative faceless crescent moon emblem on cover
  doc.setFillColor(251, 191, 36);
  doc.circle(pageW / 2, 52, 14, 'F');
  doc.setFillColor(30, 27, 75);
  doc.circle(pageW / 2 + 5, 49, 12, 'F');

  doc.setTextColor(253, 230, 138);
  doc.setFont('times', 'normal');
  doc.setFontSize(12);
  doc.text('NOORTALES  ·  100% HALAL PERSONALIZED STORYBOOK', pageW / 2, 82, {
    align: 'center',
  });

  doc.setTextColor(255, 251, 242);
  doc.setFont('times', 'bold');
  doc.setFontSize(28);
  const titleLines = doc.splitTextToSize(book.title, pageW - 76);
  doc.text(titleLines, pageW / 2, 102, { align: 'center' });

  doc.setTextColor(226, 232, 240);
  doc.setFont('times', 'italic');
  doc.setFontSize(14);
  const subLines = doc.splitTextToSize(book.subtitle, pageW - 90);
  doc.text(subLines, pageW / 2, 128, { align: 'center' });

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    `Written for ${record.child_name} (Age ${record.age})  ·  ${themeMeta.label}`,
    pageW / 2,
    166,
    { align: 'center' }
  );

  doc.setTextColor(199, 210, 254);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Faceless Watercolor Edition · Safe Halal Values · Bedtime Read-Aloud', pageW / 2, 180, {
    align: 'center',
  });

  // 2. DEDICATION PAGE
  doc.addPage();
  doc.setFillColor(255, 251, 242); // Soft cream #FFFBF2
  doc.rect(0, 0, pageW, pageH, 'F');

  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.5);
  doc.rect(18, 18, pageW - 36, pageH - 36);

  doc.setTextColor(217, 119, 6);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('DEDICATION & MORAL LESSON', pageW / 2, 48, { align: 'center' });

  doc.setTextColor(30, 27, 75);
  doc.setFont('times', 'italic');
  doc.setFontSize(19);
  const dedicationLines = doc.splitTextToSize(`"${book.dedication}"`, pageW - 92);
  doc.text(dedicationLines, pageW / 2, 74, { align: 'center', lineHeightFactor: 1.5 });

  doc.setDrawColor(5, 150, 105);
  doc.setLineWidth(0.5);
  doc.line(pageW / 2 - 40, 126, pageW / 2 + 40, 126);

  doc.setTextColor(5, 150, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('HEART OF THE STORY', pageW / 2, 140, { align: 'center' });

  doc.setTextColor(30, 27, 75);
  doc.setFont('times', 'normal');
  doc.setFontSize(14);
  const moralLines = doc.splitTextToSize(book.moralLesson, pageW - 96);
  doc.text(moralLines, pageW / 2, 154, { align: 'center', lineHeightFactor: 1.45 });

  // 3. STORY PAGES (1 - 12)
  book.pages.forEach((page) => {
    doc.addPage();
    doc.setFillColor(255, 251, 242);
    doc.rect(0, 0, pageW, pageH, 'F');

    const [pR, pG, pB] = hexToRgb(page.accentColor || themeMeta.palette.secondary);

    // Subtle book border
    doc.setDrawColor(232, 224, 206);
    doc.setLineWidth(0.6);
    doc.rect(14, 14, pageW - 28, pageH - 28);

    // Left Half: Faceless Scenic Geometric Illustration Panel
    const panelX = 24;
    const panelY = 26;
    const panelW = 115;
    const panelH = 152;

    const isNight =
      page.sceneTheme.includes('rocket') ||
      page.sceneTheme.includes('crescent') ||
      page.sceneTheme.includes('planet') ||
      page.sceneTheme.includes('lantern') ||
      page.sceneTheme.includes('eid') ||
      page.sceneTheme.includes('desert');

    if (isNight) {
      doc.setFillColor(30, 27, 75);
    } else if (
      page.sceneTheme.includes('coral') ||
      page.sceneTheme.includes('submarine') ||
      page.sceneTheme.includes('kelp')
    ) {
      doc.setFillColor(19, 78, 94);
    } else {
      doc.setFillColor(246, 239, 224);
    }
    doc.roundedRect(panelX, panelY, panelW, panelH, 4, 4, 'F');

    // Scenic horizon wave & crescent/sun emblem inside illustration panel
    doc.setFillColor(pR, pG, pB);
    doc.circle(panelX + panelW - 26, panelY + 30, 12, 'F');
    if (isNight) {
      doc.setFillColor(30, 27, 75);
      doc.circle(panelX + panelW - 21, panelY + 27, 10, 'F');
    }

    doc.setFillColor(accentR, accentG, accentB);
    doc.roundedRect(panelX + 14, panelY + panelH - 36, panelW - 28, 20, 3, 3, 'F');

    doc.setTextColor(isNight ? 253 : 30, isNight ? 230 : 27, isNight ? 138 : 75);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(
      `FACELESS SCENE · ${page.sceneTheme.replace(/-/g, ' ').toUpperCase()}`,
      panelX + panelW / 2,
      panelY + panelH - 6,
      { align: 'center' }
    );

    // Right Half: Story Typography
    const textX = 154;
    const textMaxW = 118;

    doc.setTextColor(pR, pG, pB);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`PAGE ${page.pageNumber} OF ${book.pages.length}`, textX, 42);

    doc.setTextColor(30, 27, 75);
    doc.setFont('times', 'bold');
    doc.setFontSize(20);
    const headingLines = doc.splitTextToSize(page.heading, textMaxW);
    doc.text(headingLines, textX, 56);

    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.5);
    doc.line(textX, 72, textX + 32, 72);

    doc.setTextColor(45, 42, 85);
    doc.setFont('times', 'normal');
    doc.setFontSize(13.5);
    const bodyLines = doc.splitTextToSize(page.text, textMaxW);
    doc.text(bodyLines, textX, 86, { lineHeightFactor: 1.55 });

    // Footer
    doc.setTextColor(120, 113, 108);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`${book.title}  ·  NoorTales`, pageW - 24, pageH - 20, { align: 'right' });
  });

  const safeFileName = `${record.child_name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-noortales-storybook.pdf`;
  doc.save(safeFileName);
}
