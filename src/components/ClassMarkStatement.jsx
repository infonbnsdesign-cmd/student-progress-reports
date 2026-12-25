import React, { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const isNumeric = (val) => typeof val === 'number' && !Number.isNaN(val);

const formatCell = (val) => {
  if (val === null || val === undefined || val === '-' || val === '' || val === 'NA' || val === 'N/A') {
    return '-';
  }
  if (val === 'AB') return 'AB';
  if (val === 'OD') return 'OD';
  if (isNumeric(val)) return Math.round(val);
  return String(val);
};

const getMarkCellClass = (val) => {
  if (val === 'AB') return 'cms-td-mark cms-mark-ab';
  if (val === 'OD') return 'cms-td-mark cms-mark-od';
  if (val === null || val === undefined || val === '-' || val === '' || val === 'NA' || val === 'N/A') {
    return 'cms-td-mark cms-mark-empty';
  }
  return 'cms-td-mark';
};

const createBarLabelPlugin = (suffix = '') => ({
  id: `cmsBarLabels_${suffix || 'num'}`,
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    chart.data.datasets.forEach((dataset, datasetIndex) => {
      const meta = chart.getDatasetMeta(datasetIndex);
      if (meta.hidden) return;
      meta.data.forEach((bar, index) => {
        const val = dataset.data[index];
        if (val === null || val === undefined || Number.isNaN(val)) return;
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${Math.round(val)}${suffix}`, bar.x, bar.y - 2);
        ctx.restore();
      });
    });
  },
});

const avgBarLabelPlugin = createBarLabelPlugin('');
const pctBarLabelPlugin = createBarLabelPlugin('%');

export default function ClassMarkStatement({
  classData,
  examName,
  schoolName = 'NAVA BHARATH NATIONAL SCHOOL',
  logoUrl,
  academicYear = '2026-27',
  subjectTeachers = {},
  showSubjectTeachers = true,
}) {
  const {
    className = '',
    subjects = [],
    students = [],
    exams = {},
  } = classData || {};

  const activeSubjects = useMemo(() => {
    if (!subjects || subjects.length === 0) return [];
    const examSubjects = exams?.[examName]?.subjects || {};
    const filtered = subjects.filter((sub) => {
      if (examSubjects[sub] !== undefined) return true;
      return students.some((st) => {
        const v = st.marks?.[examName]?.[sub];
        return isNumeric(v) || v === 'AB' || v === 'OD';
      });
    });
    return filtered.length > 0 ? filtered : subjects;
  }, [subjects, exams, examName, students]);

  const getMaxMark = (sub) => exams?.[examName]?.subjects?.[sub] || 100;

  const isNeet = (className || '').toLowerCase().includes('neet');
  const effectiveSubjectCount = activeSubjects.length > 5 ? 5 : activeSubjects.length;
  const totalMax = isNeet
    ? activeSubjects.reduce((sum, sub) => sum + getMaxMark(sub), 0) || 720
    : activeSubjects.slice(0, effectiveSubjectCount).reduce((sum, sub) => sum + getMaxMark(sub), 0);

  const studentRows = useMemo(() => {
    const computed = (students || []).map((student) => {
      let obtainedSum = 0;
      let presentMaxSum = 0;
      let numericCount = 0;
      let hasAbOrOd = false;

      activeSubjects.forEach((sub) => {
        const val = student.marks?.[examName]?.[sub];
        if (isNumeric(val)) {
          obtainedSum += val;
          presentMaxSum += getMaxMark(sub);
          numericCount += 1;
        } else if (val === 'AB' || val === 'OD') {
          hasAbOrOd = true;
        }
      });

      const hasNumeric = numericCount > 0;
      const pct = hasNumeric && presentMaxSum > 0 ? (obtainedSum / presentMaxSum) * 100 : null;

      return {
        student,
        obtainedSum,
        hasNumeric,
        hasAbOrOd,
        pct,
        totalDisplay: hasNumeric ? Math.round(obtainedSum) : hasAbOrOd ? 0 : '-',
        pctDisplay: pct !== null ? `${Math.round(pct)}%` : hasAbOrOd ? '0%' : '-',
      };
    });

    return computed.sort((a, b) => {
      if (a.hasNumeric !== b.hasNumeric) return a.hasNumeric ? -1 : 1;
      if (a.hasNumeric && b.hasNumeric) {
        if (b.obtainedSum !== a.obtainedSum) return b.obtainedSum - a.obtainedSum;
        if ((b.pct ?? -1) !== (a.pct ?? -1)) return (b.pct ?? -1) - (a.pct ?? -1);
      } else if (a.hasAbOrOd !== b.hasAbOrOd) {
        return a.hasAbOrOd ? -1 : 1;
      }
      return (a.student.name || '').localeCompare(b.student.name || '');
    });
  }, [students, activeSubjects, examName, exams]);

  const subjectStats = useMemo(() => {
    return activeSubjects.map((sub) => {
      const maxMark = getMaxMark(sub);
      const passMark = maxMark * 0.4;
      const t80 = maxMark * 0.8;
      const t60 = maxMark * 0.6;
      const t40 = maxMark * 0.4;

      const numericMarks = [];
      let band80 = 0;
      let band60 = 0;
      let band40 = 0;
      let bandBelow40 = 0;
      let passed = 0;
      let failed = 0;

      (students || []).forEach((student) => {
        const val = student.marks?.[examName]?.[sub];
        if (!isNumeric(val)) return;

        numericMarks.push(val);
        if (val >= t80) band80 += 1;
        else if (val >= t60) band60 += 1;
        else if (val >= t40) band40 += 1;
        else bandBelow40 += 1;

        if (val >= passMark) passed += 1;
        else failed += 1;
      });

      const presentCount = numericMarks.length;
      const sum = numericMarks.reduce((acc, v) => acc + v, 0);
      const avg = presentCount > 0 ? sum / presentCount : null;
      const avgPct = avg !== null && maxMark > 0 ? (avg / maxMark) * 100 : null;
      const passPct = presentCount > 0 ? (passed / presentCount) * 100 : null;
      const highest = presentCount > 0 ? Math.max(...numericMarks) : null;
      const lowest = presentCount > 0 ? Math.min(...numericMarks) : null;

      return {
        sub,
        maxMark,
        presentCount,
        avg,
        avgPct,
        band80,
        band60,
        band40,
        bandBelow40,
        passed,
        failed,
        passPct,
        highest,
        lowest,
      };
    });
  }, [activeSubjects, students, examName, exams]);

  const overallClassAvgPct = useMemo(() => {
    const valid = studentRows.filter((r) => r.pct !== null).map((r) => r.pct);
    if (valid.length === 0) return '-';
    const avg = valid.reduce((s, v) => s + v, 0) / valid.length;
    return `${Math.round(avg)}%`;
  }, [studentRows]);

  const uniqueMaxMarks = useMemo(
    () => [...new Set(activeSubjects.map((sub) => getMaxMark(sub)))],
    [activeSubjects, exams, examName]
  );
  const isUniformMax = uniqueMaxMarks.length === 1;
  const uniformMax = isUniformMax ? uniqueMaxMarks[0] : null;

  const bandLabels = useMemo(() => {
    if (isUniformMax && uniformMax) {
      const t80 = Math.round(uniformMax * 0.8);
      const t60 = Math.round(uniformMax * 0.6);
      const t40 = Math.round(uniformMax * 0.4);
      return [`${t80} & Above`, `${t60} & Above`, `${t40} & Above`, `Below ${t40}`];
    }
    return ['≥ 80%', '60% – 79%', '40% – 59%', '< 40%'];
  }, [isUniformMax, uniformMax]);

  const passMarkNote = isUniformMax && uniformMax
    ? `Pass Mark ${Math.round(uniformMax * 0.4)} Out of ${uniformMax} (40%)`
    : 'Pass Mark: 40%';

  const avgChartData = useMemo(() => ({
    labels: activeSubjects,
    datasets: [
      {
        label: 'Subject Average',
        data: subjectStats.map((s) => (s.avg !== null ? Math.round(s.avg) : 0)),
        backgroundColor: '#475569',
        borderColor: '#1e293b',
        borderWidth: 1,
        barPercentage: 0.55,
      },
    ],
  }), [activeSubjects, subjectStats]);

  const avgChartMax = useMemo(() => {
    const maxVal = Math.max(...subjectStats.map((s) => (s.avg !== null ? s.avg : 0)), 10);
    const refMax = isUniformMax && uniformMax ? uniformMax : maxVal * 1.2;
    return Math.ceil(Math.max(maxVal * 1.2, refMax * 0.5) / 10) * 10;
  }, [subjectStats, isUniformMax, uniformMax]);

  const avgChartOptions = useMemo(() => ({
    animation: false,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 9, weight: 'bold' }, color: '#1e293b' },
      },
      y: {
        beginAtZero: true,
        suggestedMax: avgChartMax,
        ticks: { font: { size: 8 }, color: '#334155' },
        grid: { color: '#e2e8f0' },
      },
    },
  }), [avgChartMax]);

  const passChartData = useMemo(() => ({
    labels: activeSubjects,
    datasets: [
      {
        label: 'Pass Percentage',
        data: subjectStats.map((s) => (s.passPct !== null ? Math.round(s.passPct) : 0)),
        backgroundColor: '#334155',
        borderColor: '#0f172a',
        borderWidth: 1,
        barPercentage: 0.55,
      },
    ],
  }), [activeSubjects, subjectStats]);

  const passChartOptions = useMemo(() => ({
    animation: false,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: true },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 9, weight: 'bold' }, color: '#1e293b' },
      },
      y: {
        min: 0,
        max: 120,
        ticks: {
          stepSize: 25,
          font: { size: 8 },
          color: '#334155',
          callback: (value) => (value <= 100 ? `${value}%` : ''),
        },
        grid: { color: '#e2e8f0' },
      },
    },
  }), []);

  if (!classData || !examName) {
    return (
      <div className="cms-a4-container">
        <div className="cms-a4-page">
          <div style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
            Select a class and exam to view the Class Mark Statement &amp; Analysis.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cms-a4-container">
      <div className="cms-a4-page">
        {/* Header */}
        <header className="cms-header">
          <div className="cms-side-class-tag">{className}</div>
          <div className="cms-header-center">
            <div className="cms-school-name">{schoolName}</div>
            <div className="cms-exam-name">{(examName || '').toUpperCase()}</div>
            <div className="cms-report-title">MARK STATEMENT OF GRADE - {className}</div>
          </div>
          <div className="cms-header-logo">
            {logoUrl ? (
              <img src={logoUrl} alt="School Logo" className="cms-logo-img" />
            ) : (
              <div className="cms-logo-fallback" aria-label="School Icon">🏫</div>
            )}
          </div>
        </header>

        {/* Body with Left Academic Year Strip */}
        <div className="cms-body-with-strip">
          <div className="cms-year-strip">
            <span>&gt;&gt;&gt; Academic Year - {academicYear} &lt;&lt;&lt;</span>
          </div>

          <div className="cms-main-content">
            {/* Main Mark Table */}
            <table className="cms-mark-table">
              <thead>
                <tr>
                  <th className="cms-th-no">No.</th>
                  <th className="cms-th-name">Name of the Student</th>
                  {activeSubjects.map((sub) => (
                    <th key={sub} className="cms-th-sub">
                      <div>{sub}</div>
                      <div>({getMaxMark(sub)})</div>
                    </th>
                  ))}
                  <th className="cms-th-total">
                    <div>Total</div>
                    <div>[{totalMax}]</div>
                  </th>
                  <th className="cms-th-pct">
                    <div>%</div>
                    <div>(100)</div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {studentRows.map((row, idx) => (
                  <tr key={row.student.rollNo || row.student.name || idx}>
                    <td className="cms-td-no">{idx + 1}</td>
                    <td className="cms-td-name">{row.student.name}</td>
                    {activeSubjects.map((sub) => {
                      const raw = row.student.marks?.[examName]?.[sub];
                      return (
                        <td key={sub} className={getMarkCellClass(raw)}>
                          {formatCell(raw)}
                        </td>
                      );
                    })}
                    <td className="cms-td-total">{row.totalDisplay}</td>
                    <td className="cms-td-pct">{row.pctDisplay}</td>
                  </tr>
                ))}

                {/* Subject Average Row */}
                <tr className="cms-row-summary">
                  <td colSpan={2} className="cms-summary-label">Subject Average</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-summary-val">
                      {st.avg !== null ? Math.round(st.avg) : '-'}
                    </td>
                  ))}
                  <td rowSpan={2} className="cms-summary-val"></td>
                  <td rowSpan={2} className="cms-summary-val cms-overall-pct">
                    {overallClassAvgPct}
                  </td>
                </tr>

                {/* Percentage (100%) Row */}
                <tr className="cms-row-summary">
                  <td colSpan={2} className="cms-summary-label">Percentage (100%)</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-summary-val">
                      {st.avgPct !== null ? `${Math.round(st.avgPct)}%` : '-'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>

            {/* Mark Range Distribution Table */}
            <table className="cms-dist-table">
              <tbody>
                <tr>
                  <td className="cms-dist-label">{bandLabels[0]}</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-dist-val">{st.band80}</td>
                  ))}
                  <td rowSpan={5} className="cms-dist-strength-box">
                    <div>TOTAL</div>
                    <div>STRENGTH: {students.length}</div>
                  </td>
                </tr>
                <tr>
                  <td className="cms-dist-label">{bandLabels[1]}</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-dist-val">{st.band60}</td>
                  ))}
                </tr>
                <tr>
                  <td className="cms-dist-label">{bandLabels[2]}</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-dist-val">{st.band40}</td>
                  ))}
                </tr>
                <tr>
                  <td className="cms-dist-label">{bandLabels[3]}</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-dist-val">{st.bandBelow40}</td>
                  ))}
                </tr>
                <tr className="cms-dist-total-row">
                  <td className="cms-dist-label">TOTAL STRENGTH</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-dist-val">{st.presentCount}</td>
                  ))}
                </tr>
              </tbody>
            </table>

            {/* Results & Analysis Table */}
            <table className="cms-analysis-table">
              <thead>
                <tr>
                  <th colSpan={activeSubjects.length + 3} className="cms-section-banner">
                    &gt;&gt; Results &amp; Analysis &lt;&lt;
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td rowSpan={6} className="cms-analysis-side-label">
                    <span>Results &amp; Analysis</span>
                  </td>
                  <td className="cms-analysis-metric cms-analysis-head"></td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-analysis-val cms-analysis-head">
                      {st.sub}
                    </td>
                  ))}
                  <td rowSpan={6} className="cms-analysis-pass-box">
                    {passMarkNote}
                  </td>
                </tr>
                <tr>
                  <td className="cms-analysis-metric">Pass Percentage</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-analysis-val">
                      {st.passPct !== null ? `${Math.round(st.passPct)}%` : '-'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="cms-analysis-metric">Class Highest Mark</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-analysis-val">
                      {st.highest !== null ? Math.round(st.highest) : '-'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="cms-analysis-metric">Class Lowest Mark</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-analysis-val">
                      {st.lowest !== null ? Math.round(st.lowest) : '-'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="cms-analysis-metric">No. of Students Passed</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-analysis-val">
                      {st.presentCount > 0 ? st.passed : '-'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="cms-analysis-metric">No. of Students Failed</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-analysis-val">
                      {st.presentCount > 0 ? st.failed : '-'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>

            {/* Two Side-by-Side Bar Charts */}
            <div className="cms-charts-grid">
              <div className="cms-chart-card">
                <div className="cms-chart-title">Subject Average Comparison</div>
                <div className="cms-chart-canvas-wrap">
                  <Bar
                    data={avgChartData}
                    options={avgChartOptions}
                    plugins={[avgBarLabelPlugin]}
                  />
                </div>
              </div>
              <div className="cms-chart-card">
                <div className="cms-chart-title">Pass Percentage Comparison</div>
                <div className="cms-chart-canvas-wrap">
                  <Bar
                    data={passChartData}
                    options={passChartOptions}
                    plugins={[pctBarLabelPlugin]}
                  />
                </div>
              </div>
            </div>

            {/* Subject Teachers Table */}
            {showSubjectTeachers && (
              <table className="cms-teachers-table">
                <thead>
                  <tr>
                    <th colSpan={2} className="cms-teachers-header">
                      &gt;&gt; Subject Teachers &lt;&lt;
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {activeSubjects.map((sub) => (
                    <tr key={sub}>
                      <td className="cms-teacher-sub">{sub}</td>
                      <td className="cms-teacher-name">{subjectTeachers?.[sub] || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
