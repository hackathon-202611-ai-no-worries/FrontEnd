import { jsPDF } from 'jspdf'

export function exportMockPdf(filename: string, lines: string[]): void {
  const pdf = new jsPDF('p', 'mm', 'a4')
  let y = 20
  for (const line of lines) {
    if (y > 270) {
      pdf.addPage()
      y = 20
    }
    pdf.setFontSize(12)
    pdf.text(line, 15, y)
    y += 8
  }
  pdf.save(filename || 'document.pdf')
}
