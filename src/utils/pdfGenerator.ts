import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import crestImg from '../assets/images/jamia_crest_emblem_1797150206754.jpg';
import type {
  CompiledResult,
  Course,
  GeneratedPaper,
  Language,
  MarkEntry,
  Student,
} from '../types';

const CREST_URL = crestImg;

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function renderHtmlToPdf(html: string, filename: string, isRtl: boolean) {
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = '794px';
  container.style.backgroundColor = '#ffffff';
  container.style.color = '#112A26';
  container.style.padding = '36px';
  container.style.direction = isRtl ? 'rtl' : 'ltr';
  container.style.fontFamily = isRtl
    ? "'Noto Nastaliq Urdu', 'Plus Jakarta Sans', serif"
    : "'Plus Jakarta Sans', system-ui, sans-serif";
  container.innerHTML = html;
  document.body.appendChild(container);

  try {
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      await document.fonts.ready;
    }
    const imgs = Array.from(container.querySelectorAll('img'));
    await Promise.all(
      imgs.map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) {
              resolve();
              return;
            }
            img.onload = () => resolve();
            img.onerror = () => resolve();
          })
      )
    );
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
    });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    const pageHeight = pdf.internal.pageSize.getHeight();

    let heightLeft = pdfHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - pdfHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(filename);
  } finally {
    document.body.removeChild(container);
  }
}

export async function exportReportCardPdf(params: {
  student: Student;
  className: string;
  yearLabel: string;
  result: CompiledResult;
  courseMarks: Array<{ course: Course; mark?: MarkEntry }>;
  language: Language;
}) {
  const isUr = params.language === 'ur';
  const title = isUr
    ? 'جامعہ سیدہ فاطمۃ الزہراء للبنات'
    : 'Jamia Sayeda Fatima Uz Zahra Lil Banat';
  const subtitle = isUr ? 'سرکاری تعلیمی رزلٹ کارڈ' : 'Official Academic Report Card';

  const rowsHtml = params.courseMarks
    .map(({ course, mark }) => {
      const cName = isUr ? course.nameUr : course.nameEn;
      const obt = mark ? mark.obtainedMarks : '-';
      const tot = mark ? mark.totalMarks : '-';
      const pct = mark ? `${mark.percentage}%` : '-';
      const status = mark ? (mark.passed ? (isUr ? 'کامیاب' : 'Pass') : (isUr ? 'ناکام' : 'Fail')) : '-';
      return `
        <tr>
          <td style="padding:8px;border:1px solid #D1DBD8;">${escapeHtml(cName)}</td>
          <td style="padding:8px;border:1px solid #D1DBD8;text-align:center;">${tot}</td>
          <td style="padding:8px;border:1px solid #D1DBD8;text-align:center;">${obt}</td>
          <td style="padding:8px;border:1px solid #D1DBD8;text-align:center;">${pct}</td>
          <td style="padding:8px;border:1px solid #D1DBD8;text-align:center;">${status}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <div style="border:2px solid #0D5C53;padding:24px;border-radius:8px;background:#FFFDF9;">
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0D5C53;padding-bottom:16px;margin-bottom:18px;">
        <div style="display:flex;align-items:center;gap:14px;">
          <img src="${CREST_URL}" style="width:68px;height:68px;object-fit:cover;border-radius:6px;border:1px solid #CBD5E1;" />
          <div>
            <h1 style="margin:0;font-size:20px;color:#0B4F4A;font-weight:700;">${title}</h1>
            <p style="margin:4px 0 0;font-size:13px;color:#475569;">${subtitle} · ${escapeHtml(params.yearLabel)}</p>
          </div>
        </div>
        <div style="text-align:${isUr ? 'left' : 'right'};font-size:12px;color:#334155;">
          <div><strong>${isUr ? 'منظوری:' : 'Approval:'}</strong> ${
            params.result.approvalStatus === 'published'
              ? isUr
                ? 'شائع شدہ'
                : 'Published'
              : params.result.approvalStatus === 'approved'
              ? isUr
                ? 'منظور شدہ'
                : 'Admin Approved'
              : isUr
              ? 'زیر التواء'
              : 'Pending'
          }</div>
          <div><strong>${isUr ? 'شناختی نمبر:' : 'Student ID:'}</strong> ${escapeHtml(params.student.studentCode)}</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#F3F7F6;padding:14px;border-radius:6px;margin-bottom:18px;font-size:13px;">
        <div><strong>${isUr ? 'طالبہ کا نام:' : 'Student Name:'}</strong> ${escapeHtml(params.student.name)}</div>
        <div><strong>${isUr ? 'والد / سرپرست:' : 'Guardian Name:'}</strong> ${escapeHtml(params.student.guardianName)}</div>
        <div><strong>${isUr ? 'درجہ:' : 'Class:'}</strong> ${escapeHtml(params.className)}</div>
        <div><strong>${isUr ? 'رول نمبر:' : 'Roll Number:'}</strong> ${params.student.rollNumber}</div>
        <div><strong>${isUr ? 'حاضری فیصد:' : 'Attendance %:'}</strong> ${params.result.attendancePercentage}%</div>
        <div><strong>${isUr ? 'درجہ پوزیشن:' : 'Class Position:'}</strong> #${params.result.classPosition}</div>
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px;">
        <thead>
          <tr style="background:#0D5C53;color:#FFFFFF;">
            <th style="padding:9px;border:1px solid #0D5C53;text-align:${isUr ? 'right' : 'left'};">${isUr ? 'مضمون' : 'Course'}</th>
            <th style="padding:9px;border:1px solid #0D5C53;">${isUr ? 'کل نمبر' : 'Total'}</th>
            <th style="padding:9px;border:1px solid #0D5C53;">${isUr ? 'حاصل کردہ' : 'Obtained'}</th>
            <th style="padding:9px;border:1px solid #0D5C53;">${isUr ? 'فیصد' : '%'}</th>
            <th style="padding:9px;border:1px solid #0D5C53;">${isUr ? 'نتیجہ' : 'Status'}</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:10px;margin-bottom:16px;font-size:12px;">
        <div style="border:1px solid #CBD5E1;padding:10px;border-radius:6px;text-align:center;">
          <div style="color:#64748B;">${isUr ? 'ہفتہ وار' : 'Weekly %'}</div>
          <div style="font-size:16px;font-weight:700;">${params.result.weeklyPercentage ?? 0}%</div>
        </div>
        <div style="border:1px solid #CBD5E1;padding:10px;border-radius:6px;text-align:center;">
          <div style="color:#64748B;">${isUr ? 'ششماہی' : 'Mid-Term %'}</div>
          <div style="font-size:16px;font-weight:700;">${params.result.midtermPercentage ?? 0}%</div>
        </div>
        <div style="border:1px solid #CBD5E1;padding:10px;border-radius:6px;text-align:center;">
          <div style="color:#64748B;">${isUr ? 'سالانہ' : 'Final %'}</div>
          <div style="font-size:16px;font-weight:700;">${params.result.finalPercentage ?? 0}%</div>
        </div>
        <div style="border:1px solid #0D5C53;background:#ECFDF5;padding:10px;border-radius:6px;text-align:center;">
          <div style="color:#065F46;">${isUr ? 'مجموعی فیصد / گریڈ' : 'Weighted / Grade'}</div>
          <div style="font-size:16px;font-weight:700;color:#065F46;">${params.result.weightedPercentage}% (${escapeHtml(params.result.grade)})</div>
        </div>
      </div>

      <div style="border-top:1px solid #CBD5E1;padding-top:12px;font-size:12px;display:flex;justify-content:space-between;align-items:flex-end;">
        <div>
          <div><strong>${isUr ? 'معلمہ کے تاثرات:' : 'Teacher Remarks:'}</strong> ${escapeHtml(params.result.teacherRemarks || (isUr ? 'عمدہ کارکردگی' : 'Consistent scholarly effort.'))}</div>
          <div style="margin-top:6px;color:#475569;"><strong>${isUr ? 'حتمی نتیجہ:' : 'Overall Result:'}</strong> ${params.result.passed ? (isUr ? 'کامیاب' : 'PASS') : (isUr ? 'مزید محنت درکار' : 'NEEDS IMPROVEMENT')} · ${params.result.totalObtained} / ${params.result.totalMax}</div>
        </div>
        <div style="text-align:center;min-width:160px;">
          <div style="border-bottom:1px solid #475569;height:26px;margin-bottom:4px;"></div>
          <span>${isUr ? 'دستخط مہتممہ' : 'Mohtamima Signature'}</span>
        </div>
      </div>
    </div>
  `;

  await renderHtmlToPdf(html, `ReportCard_${params.student.studentCode}_${params.language}.pdf`, isUr);
}

export async function exportExamPaperPdf(params: {
  paper: GeneratedPaper;
  className: string;
  courseName: string;
  includeAnswerKey: boolean;
}) {
  const isUr = params.paper.language === 'ur';
  const madrassaName = isUr
    ? 'جامعہ سیدہ فاطمۃ الزہراء للبنات'
    : 'Jamia Sayeda Fatima Uz Zahra Lil Banat';

  const questionsHtml = params.paper.questions
    .map((q, idx) => {
      const optionsHtml =
        q.options && q.options.length > 0
          ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;padding-${isUr ? 'right' : 'left'}:16px;font-size:12px;">
              ${q.options.map((opt, oi) => `<div>(${String.fromCharCode(65 + oi)}) ${escapeHtml(opt)}</div>`).join('')}
            </div>`
          : '';

      const keyHtml = params.includeAnswerKey
        ? `<div style="margin-top:8px;padding:8px;background:#ECFDF5;border:1px solid #A7F3D0;border-radius:4px;font-size:12px;">
            <div><strong>${isUr ? 'درست جواب:' : 'Answer Key:'}</strong> ${escapeHtml(q.correctAnswer)}</div>
            ${q.explanation ? `<div style="margin-top:3px;color:#065F46;"><strong>${isUr ? 'وضاحت:' : 'Marking Note:'}</strong> ${escapeHtml(q.explanation)}</div>` : ''}
          </div>`
        : '';

      return `
        <div style="margin-bottom:14px;padding-bottom:10px;border-bottom:1px dashed #E2E8F0;">
          <div style="display:flex;justify-content:space-between;gap:12px;font-size:13px;">
            <div><strong>${isUr ? `سوال ${idx + 1}:` : `Q${idx + 1}.`}</strong> ${escapeHtml(q.questionText)}</div>
            <div style="white-space:nowrap;font-weight:600;">[${q.marks} ${isUr ? 'نمبر' : 'Marks'}]</div>
          </div>
          ${optionsHtml}
          ${keyHtml}
        </div>
      `;
    })
    .join('');

  const html = `
    <div style="border:2px solid #0D5C53;padding:24px;">
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0D5C53;padding-bottom:12px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="${CREST_URL}" style="width:54px;height:54px;object-fit:cover;border-radius:6px;" />
          <div>
            <h1 style="margin:0;font-size:18px;color:#0B4F4A;">${madrassaName}</h1>
            <div style="font-size:13px;color:#334155;">${escapeHtml(isUr && params.paper.titleUr ? params.paper.titleUr : params.paper.titleEn)} ${params.includeAnswerKey ? (isUr ? '— جوابی کلید (صرف معلمات)' : '— OFFICIAL ANSWER KEY (TEACHERS ONLY)') : ''}</div>
          </div>
        </div>
        <div style="font-size:12px;text-align:${isUr ? 'left' : 'right'};">
          <div><strong>${isUr ? 'کل نمبر:' : 'Total Marks:'}</strong> ${params.paper.totalMarks}</div>
          <div><strong>${isUr ? 'وقت:' : 'Time Allowed:'}</strong> ${params.paper.durationMinutes} ${isUr ? 'منٹ' : 'min'}</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;background:#F8FAFC;padding:10px;margin-bottom:16px;border:1px solid #CBD5E1;">
        <div><strong>${isUr ? 'درجہ:' : 'Class:'}</strong> ${escapeHtml(params.className)}</div>
        <div><strong>${isUr ? 'مضمون:' : 'Course:'}</strong> ${escapeHtml(params.courseName)}</div>
        ${
          !params.includeAnswerKey
            ? `<div><strong>${isUr ? 'طالبہ کا نام:' : 'Student Name:'}</strong> _______________________</div>
               <div><strong>${isUr ? 'رول نمبر:' : 'Roll No:'}</strong> _______________</div>`
            : `<div><strong>${isUr ? 'کتاب / باب:' : 'Book / Topic:'}</strong> ${escapeHtml(params.paper.bookName || '')}</div>
               <div><strong>${isUr ? 'تاریخ:' : 'Date:'}</strong> ${new Date().toISOString().slice(0, 10)}</div>`
        }
      </div>

      <div>
        ${questionsHtml}
      </div>
    </div>
  `;

  const suffix = params.includeAnswerKey ? 'AnswerKey' : 'StudentPaper';
  await renderHtmlToPdf(html, `${params.courseName.replace(/\s+/g, '_')}_${suffix}.pdf`, isUr);
}
