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

const SHORT_SUBJECT_MAP = {
  ENGLISH: 'ENG', ENG: 'ENG',
  LANGUAGE: 'LAN', LAN: 'LAN',
  TAMIL: 'TAM', TAM: 'TAM',
  HINDI: 'HIN', HIN: 'HIN',
  PHYSICS: 'PHY', PHY: 'PHY',
  CHEMISTRY: 'CHE', CHE: 'CHE', CHEM: 'CHE',
  MATHEMATICS: 'MAT', MATHS: 'MAT', MATH: 'MAT', MAT: 'MAT',
  BIOLOGY: 'BIO', BIO: 'BIO',
  BOTANY: 'BOT', BOT: 'BOT',
  ZOOLOGY: 'ZOO', ZOO: 'ZOO',
  'COMPUTER SCIENCE': 'CS', COMPUTER: 'CS', 'COMP SCI': 'CS', COMPSCI: 'CS', CS: 'CS', 'C.S': 'CS',
  SCIENCE: 'SCI', SCI: 'SCI',
  SOCIAL: 'SOC', 'SOCIAL SCIENCE': 'SOC', SOCI: 'SOC', SOC: 'SOC',
  ACCOUNTANCY: 'ACC', ACCOUNTS: 'ACC', ACC: 'ACC',
  ECONOMICS: 'ECO', ECO: 'ECO',
  'BUSINESS STUDIES': 'BST', 'B.STD': 'BST', BST: 'BST',
  COMMERCE: 'COM', COM: 'COM',
  INFORMATICS: 'IP', IP: 'IP',
};

const getShortSubjectLabel = (sub) => {
  const upper = (sub || '').toString().trim().toUpperCase();
  if (SHORT_SUBJECT_MAP[upper]) return SHORT_SUBJECT_MAP[upper];
  return upper.length > 5 ? upper.slice(0, 4) : upper;
};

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

const getMarkCellClass = (val, maxMark) => {
  if (val === 'AB') return 'cms-td-mark cms-mark-ab';
  if (val === 'OD') return 'cms-td-mark cms-mark-od';
  if (val === null || val === undefined || val === '-' || val === '' || val === 'NA' || val === 'N/A') {
    return 'cms-td-mark cms-mark-empty';
  }
  if (typeof val === 'number' && maxMark > 0) {
    if (val < maxMark * 0.4) return 'cms-td-mark cms-mark-fail';
    if (val / maxMark >= 0.9) return 'cms-td-mark cms-mark-excellent';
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
  schoolName = 'Nava Bharath National School',
  logoUrl,
  academicYear = '2026-27',
  reportDate = new Date().toLocaleDateString('en-GB'),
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

  const shortSubjectLabels = useMemo(
    () => activeSubjects.map(getShortSubjectLabel),
    [activeSubjects]
  );

  const avgChartData = useMemo(() => ({
    labels: shortSubjectLabels,
    datasets: [
      {
        label: 'Subject Average',
        data: subjectStats.map((s) => (s.avg !== null ? Math.round(s.avg) : 0)),
        backgroundColor: '#3b82f6',
        borderColor: '#2563eb',
        borderWidth: 1,
        borderRadius: 4,
        barPercentage: 0.55,
      },
    ],
  }), [shortSubjectLabels, subjectStats]);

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
        ticks: {
          font: { size: 8.5, weight: 'bold' },
          color: '#1e293b',
          maxRotation: 0,
          minRotation: 0,
          autoSkip: false,
        },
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
    labels: shortSubjectLabels,
    datasets: [
      {
        label: 'Pass Percentage',
        data: subjectStats.map((s) => (s.passPct !== null ? Math.round(s.passPct) : 0)),
        backgroundColor: '#10b981',
        borderColor: '#059669',
        borderWidth: 1,
        borderRadius: 4,
        barPercentage: 0.55,
      },
    ],
  }), [shortSubjectLabels, subjectStats]);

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
        ticks: {
          font: { size: 8.5, weight: 'bold' },
          color: '#1e293b',
          maxRotation: 0,
          minRotation: 0,
          autoSkip: false,
        },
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

  const densityStyle = useMemo(() => {
    const n = studentRows.length;
    if (n <= 20) {
      return {
        '--cms-font': '8.8pt',
        '--cms-pad': '2.8px 4px',
        '--cms-gap': '5px',
      };
    }
    if (n <= 26) {
      return {
        '--cms-font': '8pt',
        '--cms-pad': '2.1px 3.5px',
        '--cms-gap': '4px',
      };
    }
    if (n <= 30) {
      return {
        '--cms-font': '7.4pt',
        '--cms-pad': '1.6px 3px',
        '--cms-gap': '3.5px',
      };
    }
    if (n <= 33) {
      return {
        '--cms-font': '7pt',
        '--cms-pad': '1.3px 2.8px',
        '--cms-gap': '3px',
      };
    }
    return {
      '--cms-font': '6.4pt',
      '--cms-pad': '1px 2.5px',
      '--cms-gap': '2.5px',
    };
  }, [studentRows.length]);

  const teacherMid = Math.ceil(activeSubjects.length / 2);
  const leftTeacherSubjects = activeSubjects.slice(0, teacherMid);
  const rightTeacherSubjects = activeSubjects.slice(teacherMid);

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
      <div className="cms-a4-page" style={densityStyle}>
        {/* TOP COLOUR BAND (matches ReportCard) */}
        <div className="cms-top-band" />

        {/* SCHOOL HEADER (exact ReportCard format: framed logo left, right-aligned school info) */}
        <div className="cms-report-header">
          <div className="school-logo-container">
            <div className="school-logo-inner-frame">
              {logoUrl ? (
                <img src={logoUrl} alt="School Logo" className="school-logo" />
              ) : (
                <div className="default-logo-placeholder">🏫</div>
              )}
            </div>
          </div>

          <div className="school-info">
            <h2>{schoolName}</h2>
            <p className="report-subtitle">
              Class Mark Statement &amp; Analysis <span className="subtitle-pipe">|</span>{' '}
              <span className="subtitle-year">{academicYear}</span>
            </p>
            <p className="report-date">Report Generated Date: {reportDate}</p>
          </div>
        </div>

        {/* META BIO BAR (exact ReportCard pill bar: CLASS on left, EXAM center, STUDENTS on right) */}
        <div className="cms-bio-bar">
          <div className="bio-item">
            <span className="bio-label">CLASS:</span>
            <span className="bio-value">{className}</span>
          </div>
          <div className="bio-item">
            <span className="bio-label">EXAM:</span>
            <span className="bio-value">{(examName || '').toUpperCase()}</span>
          </div>
          <div className="bio-item">
            <span className="bio-label">STUDENTS:</span>
            <span className="bio-value">{students.length}</span>
          </div>
        </div>

        <div className="cms-main-content">
          {/* Main Mark Table */}
          <table className="cms-mark-table">
            <colgroup>
              <col style={{ width: '24px' }} />
              <col style={{ width: '156px' }} />
              {activeSubjects.map((sub) => (
                <col key={`col-m-${sub}`} />
              ))}
              <col style={{ width: '40px' }} />
              <col style={{ width: '38px' }} />
            </colgroup>
            <thead>
              <tr>
                <th className="cms-th-no">No.</th>
                <th className="cms-th-name">Name of the Student</th>
                {activeSubjects.map((sub) => (
                  <th key={sub} className="cms-th-sub">
                    <div>{sub}</div>
                    <div className="cms-th-max">({getMaxMark(sub)})</div>
                  </th>
                ))}
                <th className="cms-th-total">
                  <div>Total</div>
                  <div className="cms-th-max">[{totalMax}]</div>
                </th>
                <th className="cms-th-pct">
                  <div>%</div>
                  <div className="cms-th-max">(100)</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {studentRows.map((row, idx) => (
                <tr key={row.student.rollNo || row.student.name || idx} className={idx % 2 === 0 ? 'cms-row-even' : 'cms-row-odd'}>
                  <td className="cms-td-no">{idx + 1}</td>
                  <td className="cms-td-name">{row.student.name}</td>
                  {activeSubjects.map((sub) => {
                    const raw = row.student.marks?.[examName]?.[sub];
                    return (
                      <td key={sub} className={getMarkCellClass(raw, getMaxMark(sub))}>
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

            {/* Mark Range Distribution Table (columns aligned straight under subjects) */}
            <table className="cms-dist-table">
              <colgroup>
                <col style={{ width: '180px' }} />
                {activeSubjects.map((sub) => (
                  <col key={`col-d-${sub}`} />
                ))}
                <col style={{ width: '78px' }} />
              </colgroup>
              <tbody>
                <tr>
                  <td className="cms-dist-label">{bandLabels[0]}</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-dist-val">{st.band80}</td>
                  ))}
                  <td rowSpan={5} className="cms-col-spacer" />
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
                  <td className="cms-dist-label">TOTAL APPEARED</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-dist-val">{st.presentCount}</td>
                  ))}
                </tr>
              </tbody>
            </table>

            {/* Results & Analysis Table (columns aligned straight under subjects) */}
            <table className="cms-analysis-table">
              <colgroup>
                <col style={{ width: '180px' }} />
                {activeSubjects.map((sub) => (
                  <col key={`col-a-${sub}`} />
                ))}
                <col style={{ width: '78px' }} />
              </colgroup>
              <thead>
                <tr>
                  <th colSpan={activeSubjects.length + 1} className="cms-section-banner">
                    <div className="cms-banner-inner">
                      <span>Results &amp; Analysis</span>
                      <span className="cms-pass-pill">{passMarkNote}</span>
                    </div>
                  </th>
                  <th className="cms-col-spacer" />
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="cms-analysis-metric cms-analysis-head">Metric</td>
                  {subjectStats.map((st) => (
                    <td key={st.sub} className="cms-analysis-val cms-analysis-head">
                      {st.sub}
                    </td>
                  ))}
                  <td rowSpan={6} className="cms-col-spacer" />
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
                  <div className="cms-chart-inner">
                    <Bar
                      data={avgChartData}
                      options={avgChartOptions}
                      plugins={[avgBarLabelPlugin]}
                    />
                  </div>
                </div>
              </div>
              <div className="cms-chart-card">
                <div className="cms-chart-title">Pass Percentage Comparison</div>
                <div className="cms-chart-canvas-wrap">
                  <div className="cms-chart-inner">
                    <Bar
                      data={passChartData}
                      options={passChartOptions}
                      plugins={[pctBarLabelPlugin]}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Subject Teachers Tables (2 side-by-side to save vertical space) */}
            {showSubjectTeachers && (
              <div className="cms-teachers-section">
                <div className="cms-teachers-banner">Subject Teachers</div>
                <div className="cms-teachers-grid">
                  <table className="cms-teachers-table">
                    <tbody>
                      {leftTeacherSubjects.map((sub) => (
                        <tr key={sub}>
                          <td className="cms-teacher-sub">{sub}</td>
                          <td className="cms-teacher-name">{subjectTeachers?.[sub] || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rightTeacherSubjects.length > 0 && (
                    <table className="cms-teachers-table">
                      <tbody>
                        {rightTeacherSubjects.map((sub) => (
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
            )}
        </div>

        {/* BOTTOM COLOUR BAND (matches ClassConsolidatedReport) */}
        <div className="cms-bottom-band" />
      </div>
    </div>
  );
}
