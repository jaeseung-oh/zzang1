export const detailPaperStyles = `
        .certificate-flow-measure { position: fixed; left: -12000px; top: 0; pointer-events: none; }
        .certificate-flow-paper, .certificate-paper.certificate-flow-paper {
          box-sizing: border-box;
          position: relative;
          width: 210mm !important;
          min-width: 210mm !important;
          max-width: 210mm !important;
          height: 297mm !important;
          min-height: 297mm !important;
          padding: 5mm !important;
          margin: 0 auto;
          background: #fff;
          color: #202630;
          font-size: 11pt;
          text-align: left;
          -webkit-text-size-adjust: 100%;
          text-size-adjust: 100%;
        }
        .certificate-flow-paper > .certificate-flow-frame {
          position: relative;
          box-sizing: border-box;
          height: 100% !important;
          min-height: 0 !important;
          padding: 4.74mm 7.74mm 0 !important;
          border: .75pt solid #b9a671 !important;
          overflow: hidden;
        }
        .certificate-flow-watermark {
          position: absolute;
          width: 88mm;
          height: 88mm;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          object-fit: contain;
          opacity: .038;
          pointer-events: none;
        }
        .certificate-flow-content { position: relative; display: flex; flex-direction: column; height: 100%; }
        .certificate-flow-number-row {
          display: grid;
          grid-template-columns: minmax(0, 40%) minmax(0, 1fr);
          align-items: start;
          gap: 4mm;
          min-height: 8mm;
          color: #324154;
          font-size: 9.5pt;
          font-weight: 600;
          line-height: 1.42;
          overflow-wrap: anywhere;
        }
        .certificate-flow-number-row p { margin: 0; }
        .certificate-flow-course { text-align: right; word-break: keep-all; }
        .certificate-flow-title {
          margin: 2mm 0 5mm;
          color: #182536;
          text-align: center;
          font-size: 25pt;
          font-weight: 800;
          line-height: 1.25;
          letter-spacing: 1.2pt;
        }
        .certificate-flow-section + .certificate-flow-section { margin-top: 5mm; }
        .certificate-flow-section-title {
          margin: 0 0 2.5mm;
          color: #60481f;
          font-size: 13pt;
          font-weight: 700;
          line-height: 1.4;
        }
        .certificate-flow-section-number {
          display: inline-block;
          width: 6mm;
          height: 6mm;
          margin-inline-end: 2.5mm;
          vertical-align: middle;
        }
        .certificate-flow-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 11pt; line-height: 1.42; }
        .certificate-flow-table tr { height: 9mm; }
        .certificate-flow-table th, .certificate-flow-table td { padding: 2mm 3mm; border: .5pt solid #cfbe94; text-align: left; vertical-align: middle; word-break: keep-all; overflow-wrap: anywhere; }
        .certificate-flow-table th { width: 22%; background: #f9f6ed; color: #60481f; font-weight: 700; }
        .certificate-flow-table td { background: #fff; font-weight: 500; }
        .certificate-flow-detail { display: flex; flex: 1; min-height: 0; flex-direction: column; }
        .certificate-flow-body { flex-shrink: 0; min-height: 0; padding: 3mm; border: .5pt solid #cfbe94; }
        .certificate-flow-measure-body { flex: 1; }
        .certificate-flow-block {
          position: relative;
          margin: 0;
          padding: 0 0 2mm;
          font-size: 11pt;
          font-weight: 400;
          line-height: 1.72;
          word-break: keep-all;
          overflow-wrap: anywhere;
        }
        .certificate-flow-heading { padding-top: 2mm; padding-bottom: 1.7mm; color: #60481f; font-size: 12pt; font-weight: 700; line-height: 1.45; }
        .certificate-flow-bullet, .certificate-flow-bullet-continuation { padding-left: 4mm; }
        .certificate-flow-bullet::before { position: absolute; left: 0; content: "·"; color: #705725; }
        .certificate-flow-sign { flex-shrink: 0; padding-top: 5mm; }
        .certificate-flow-measure-sign { position: absolute; top: 0; width: 100%; }
        .certificate-flow-confirmation { border: .75pt solid #cfbe94; background: #f9f6ed; padding: 3mm; font-size: 11pt; font-weight: 500; line-height: 1.6; }
        .certificate-flow-confirmation p { display: flex; align-items: baseline; gap: 3mm; margin: 0; }
        .certificate-flow-confirmation strong { color: #60481f; font-weight: 700; }
        .certificate-flow-signature { margin-top: 8mm; text-align: center; }
        .certificate-flow-date { margin: 0; font-size: 13pt; font-weight: 600; line-height: 1.4; }
        .certificate-flow-issuer { display: flex; align-items: center; justify-content: center; gap: 3mm; margin-top: 4mm; font-size: 19pt; letter-spacing: .6pt; }
        .certificate-flow-issuer img { width: 23mm !important; height: 23mm !important; object-fit: contain; }
        .certificate-flow-contact { margin: 2mm 0 0; font-size: 9pt; line-height: 1.4; overflow-wrap: anywhere; }
        .certificate-flow-number { display: grid; place-items: center; flex: 0 0 10mm; margin: 0; color: #5b6572; font-size: 9pt; line-height: 1; }

`;
