import * as XLSX from 'xlsx';

/**
 * Parses a Roman numeral string (I–XXXIX / L) to an integer, or returns null.
 */
function parseRomanNumeral(str) {
  if (!str || !/^[IVXL]+$/.test(str)) return null;
  const map = { I: 1, V: 5, X: 10, L: 50 };
  let total = 0;
  for (let i = 0; i < str.length; i++) {
    const curr = map[str[i]];
    const next = map[str[i + 1]] || 0;
    if (curr < next) {
      total -= curr;
    } else {
      total += curr;
    }
  }
  return total > 0 ? total : null;
}

/**
 * Checks whether a short exam code appears as a standalone token (not inside another word).
 */
function hasExamToken(str, token) {
  return new RegExp(`(?:^|[^A-Z])${token}(?:[^A-Z]|$)`).test(str);
}

/**
 * Classifies an exam name into a type (WT/MT/CPT/SPT/OTHER) so the UI can group
 * exams into sections. The original on-sheet name is preserved as-is for display;
 * it is never rewritten (e.g. 'WT-I' stays 'WT-I', 'T 1' stays 'T 1').
 */
export function normalizeExamName(name) {
  if (!name) return null;
  const original = name.toString().trim();
  const upper = original.toUpperCase();
  // Remove dots so dotted abbreviations like "M.T.", "W.T.", "C.P.T." are recognised
  const upperNoDots = upper.replace(/\./g, '');
  // Normalize hyphens/underscores to spaces for multi-word & boundary matching
  const upperNorm = upperNoDots.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  
  let type = null;
  if (hasExamToken(upperNorm, 'WPT') || hasExamToken(upperNorm, 'WT') || /\bWEEKLY\b/.test(upperNorm)) {
    type = 'WT';
  } else if (
    hasExamToken(upperNorm, 'MT') || 
    /\bMONTHLY\b/.test(upperNorm) || 
    /\bMIDTERM\b/.test(upperNorm) || 
    /\bMID TERM\b/.test(upperNorm) || 
    /\bMID\b/.test(upperNorm) || 
    /\bTERMINAL\b/.test(upperNorm) || 
    /\bHALF YEARLY\b/.test(upperNorm) ||
    /\bQUARTERLY\b/.test(upperNorm) ||
    /\bANNUAL\b/.test(upperNorm)
  ) {
    type = 'MT';
  } else if (hasExamToken(upperNorm, 'CPT') || /\bCHAPTER\b/.test(upperNorm)) {
    type = 'CPT';
  } else if (hasExamToken(upperNorm, 'SPT') || /\bSUBJECT\b/.test(upperNorm)) {
    type = 'SPT';
  } else if (hasExamToken(upperNorm, 'RT') || /\bREVISION\b/.test(upperNorm)) {
    type = 'RT';
  } else if (hasExamToken(upperNorm, 'CT') || /\bCUMULATIVE\b/.test(upperNorm) || /\bCYCLE\b/.test(upperNorm)) {
    type = 'CT';
  } else if (hasExamToken(upperNorm, 'UT') || /\bUNIT\b/.test(upperNorm)) {
    type = 'UT';
  } else if (hasExamToken(upperNorm, 'PT') || /\bPERIODIC\b/.test(upperNorm)) {
    type = 'PT';
  } else if (hasExamToken(upperNorm, 'PB') || /\bPRE BOARD\b/.test(upperNorm) || /\bPREBOARD\b/.test(upperNorm)) {
    type = 'PB';
  } else if (hasExamToken(upperNorm, 'GT') || /\bGRAND TEST\b/.test(upperNorm) || /\bGRAND\b/.test(upperNorm)) {
    type = 'GT';
  } else if (/\bTERM\b/.test(upperNorm)) {
    type = 'MT';
  } else {
    const prefixMatch = upperNorm.match(/^([A-Z]+)/);
    if (prefixMatch && prefixMatch[1].length >= 2) {
      type = prefixMatch[1];
    } else {
      type = 'OTHER';
    }
  }
  
  // Extract number or Roman numeral — work on the normalized version
  let clean = upperNorm
    .replace(/\bWEEKLY TEST\b/g, '')
    .replace(/\bMONTHLY TEST\b/g, '')
    .replace(/\bMID TERM TEST\b/g, '')
    .replace(/\bMIDTERM TEST\b/g, '')
    .replace(/\bREVISION TEST\b/g, '')
    .replace(/\bCUMULATIVE TEST\b/g, '')
    .replace(/\bCYCLE TEST\b/g, '')
    .replace(/\bUNIT TEST\b/g, '')
    .replace(/\bPERIODIC TEST\b/g, '')
    .replace(/\bGRAND TEST\b/g, '')
    .replace(/\bPRE BOARD\b/g, '')
    .replace(/\bPREBOARD\b/g, '')
    .replace(/\bWEEKLY\b/g, '')
    .replace(/\bMONTHLY\b/g, '')
    .replace(/\bMID TERM\b/g, '')
    .replace(/\bMIDTERM\b/g, '')
    .replace(/\bMID\b/g, '')
    .replace(/\bHALF YEARLY\b/g, '')
    .replace(/\bTERMINAL\b/g, '')
    .replace(/\bQUARTERLY\b/g, '')
    .replace(/\bANNUAL\b/g, '')
    .replace(/\bREVISION\b/g, '')
    .replace(/\bCUMULATIVE\b/g, '')
    .replace(/\bCYCLE\b/g, '')
    .replace(/\bUNIT\b/g, '')
    .replace(/\bPERIODIC\b/g, '')
    .replace(/\bGRAND\b/g, '')
    .replace(/(?:^|[^A-Z])WPT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])WT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])MT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])CPT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])SPT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])RT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])CT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])UT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])PT(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])PB(?=[^A-Z]|$)/g, '')
    .replace(/(?:^|[^A-Z])GT(?=[^A-Z]|$)/g, '')
    .replace(/\bCHAPTER\b/g, '')
    .replace(/\bSUBJECT\b/g, '')
    .replace(/\bTEST\b/g, '')
    .replace(/\bTERM\b/g, '');

  // Strip dynamic custom prefix (e.g. CRT, FT, MOCK) so Roman numerals like CRT-II parse cleanly
  if (type && type !== 'OTHER' && clean.startsWith(type)) {
    clean = clean.slice(type.length);
  }
  clean = clean.replace(/[-_ ]/g, '');
    
  let num = parseRomanNumeral(clean);
  if (num === null) {
    const match = clean.match(/\d+/);
    if (match) {
      num = parseInt(match[0], 10);
    }
  }
  
  if (num !== null) {
    return { type, name: original, number: num };
  }
  
  if (type === 'OTHER') return { type, name: original, number: 0 };
  return { type, name: original, number: 1 };
}

/**
 * Returns human-readable label and report title info for an exam type.
 */
export function getExamTypeLabel(type) {
  switch (type) {
    case 'WT': return { label: 'Weekly Tests', tableTitle: 'Weekly Tests Table', reportTitle: 'Weekly Test Report', badgeClass: 'wt-title' };
    case 'MT': return { label: 'Monthly Tests', tableTitle: 'Monthly Tests Table', reportTitle: 'Monthly Test Report', badgeClass: 'mt-title' };
    case 'CPT': return { label: 'Chapterwise Tests', tableTitle: 'Chapterwise Tests Table', reportTitle: 'Chapterwise Test Report', badgeClass: 'cpt-title' };
    case 'SPT': return { label: 'Subjectwise Tests', tableTitle: 'Subjectwise Tests Table', reportTitle: 'Subjectwise Test Report', badgeClass: 'spt-title' };
    case 'RT': return { label: 'Revision Tests', tableTitle: 'Revision Tests Table', reportTitle: 'Revision Test Report', badgeClass: 'rt-title' };
    case 'CT': return { label: 'Cumulative Tests', tableTitle: 'Cumulative Tests Table', reportTitle: 'Cumulative Test Report', badgeClass: 'ct-title' };
    case 'UT': return { label: 'Unit Tests', tableTitle: 'Unit Tests Table', reportTitle: 'Unit Test Report', badgeClass: 'ut-title' };
    case 'PT': return { label: 'Periodic Tests', tableTitle: 'Periodic Tests Table', reportTitle: 'Periodic Test Report', badgeClass: 'pt-title' };
    case 'PB': return { label: 'Pre-Board Tests', tableTitle: 'Pre-Board Tests Table', reportTitle: 'Pre-Board Test Report', badgeClass: 'ot-title' };
    case 'GT': return { label: 'Grand Tests', tableTitle: 'Grand Tests Table', reportTitle: 'Grand Test Report', badgeClass: 'ot-title' };
    default: return { 
      label: type === 'OTHER' ? 'Tests' : `${type} Tests`, 
      tableTitle: type === 'OTHER' ? 'Tests Table' : `${type} Tests Table`, 
      reportTitle: type === 'OTHER' ? 'Test Report' : `${type} Test Report`, 
      badgeClass: 'ot-title' 
    };
  }
}

/**
 * Parses raw mark cell value.
 * Converts 'AB', 'ABSENT' to 'AB'.
 * Converts empty strings, nulls, '-', 'NA' to '-'.
 * Converts 'OD' to 'OD'.
 * Parses valid numbers to float.
 */
function parseMarkValue(val) {
  if (val === null || val === undefined) return '-';
  if (typeof val === 'object') {
    if (val.v !== undefined) val = val.v;
    else if (val.w !== undefined) val = val.w;
    else return '-';
  }
  if (val === null || val === undefined) return '-';
  
  const str = val.toString().replace(/\u00a0/g, ' ').trim().toUpperCase();
  if (str === '' || str === '-' || str === 'NA' || str === 'N/A') return '-';
  if (str === 'OD' || str === 'O.D' || str === 'O.D.') return 'OD';
  if (str === 'AB' || str === 'ABSENT' || str === 'A.B' || str === 'A.B.') return 'AB';
  
  const cleanStr = str.replace(/,/g, '.');
  if (!/^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(cleanStr)) {
    return str;
  }
  return Number(cleanStr);
}

/**
 * Parses a max-mark header cell, defaulting to 100 when missing, invalid, or <= 0.
 */
function parseMaxMark(cellVal) {
  if (cellVal === null || cellVal === undefined) return 100;
  const parsed = parseFloat(cellVal);
  return isNaN(parsed) || parsed <= 0 ? 100 : parsed;
}

const NON_SUBJECT_KEYWORDS = [
  'TOTAL', 'GRAND TOTAL', 'GT', 'PERCENTAGE', 'PERCENT', '%', 
  'RANK', 'REMARKS', 'ATTENDANCE', 'AVERAGE', 'AVG', 'RESULT', 
  'STATUS', 'S.NO', 'SNO', 'ROLL', 'NAME', 'MAX'
];

// Exam header summary keywords (exclude 'GT' so Grand Test exams like GT-1/GT-2 are not dropped)
const EXAM_SUMMARY_KEYWORDS = [
  'TOTAL', 'GRAND TOTAL', 'PERCENTAGE', 'PERCENT', '%',
  'RANK', 'REMARKS', 'ATTENDANCE', 'AVERAGE', 'AVG', 'RESULT',
  'STATUS', 'S.NO', 'SNO', 'ROLL', 'NAME', 'MAX'
];

/**
 * Locates the header layout of a grade sheet by searching the top rows for a
 * "MAX" marker. The exam-name row is typically 2 rows above the MAX row and the
 * subject row 1 row above, so the marker position is used to derive them all.
 * This makes parsing robust when sheets don't have "MAX" in exactly cell B3
 * (e.g. sheets with extra/merged header rows like "12 CA CMA").
 * Returns null if no MAX marker is found.
 */
function findHeaderRows(rows) {
  const scanRows = Math.min(rows.length, 15);
  for (let r = 0; r < scanRows; r++) {
    const row = rows[r];
    if (!row) continue;
    const scanCols = Math.min(row.length, 12);
    for (let c = 0; c < scanCols; c++) {
      const cell = row[c];
      if (cell === null || cell === undefined) continue;
      const str = String(cell).replace(/\u00a0/g, ' ').trim().toUpperCase();
      const clean = str.replace(/[.\s_-]+/g, '');
      if (clean === 'MAX' || clean === 'MAXMARKS' || clean === 'MAXMARK') {
        if (r >= 2) {
          return { examRow: r - 2, subjectRow: r - 1, maxRow: r };
        }
      }
    }
  }
  return null;
}

/**
 * Parses a STAFF_ALLOCATION worksheet into { [className]: { [subject]: teacherName } }.
 * Expects columns such as TEACHER NAME, SUBJECT, GRADE, SECTION (case-insensitive).
 */
function parseStaffAllocationSheet(ws) {
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
  const allocation = {};
  if (!rows || rows.length === 0) return allocation;

  let headerRowIdx = -1;
  let teacherCol = -1;
  let subjectCol = -1;
  let gradeCol = -1;
  let sectionCol = -1;

  const scanLimit = Math.min(rows.length, 10);
  for (let r = 0; r < scanLimit; r++) {
    const row = rows[r];
    if (!row) continue;
    let tCol = -1;
    let subCol = -1;
    let gCol = -1;
    let secCol = -1;

    for (let c = 0; c < row.length; c++) {
      const cell = row[c];
      if (cell === null || cell === undefined) continue;
      const norm = String(cell).replace(/\u00a0/g, ' ').trim().toUpperCase().replace(/[_\s]+/g, ' ');
      if (tCol === -1 && (norm === 'TEACHER NAME' || norm === 'TEACHER' || norm === 'STAFF NAME' || norm === 'STAFF')) {
        tCol = c;
      } else if (subCol === -1 && (norm === 'SUBJECT' || norm === 'SUBJECT NAME' || norm === 'SUBJECT CODE' || norm === 'SUB')) {
        subCol = c;
      } else if (gCol === -1 && (norm === 'GRADE' || norm === 'STD' || norm === 'CLASS')) {
        gCol = c;
      } else if (secCol === -1 && (norm === 'SECTION' || norm === 'SEC')) {
        secCol = c;
      }
    }

    if (tCol !== -1 && subCol !== -1 && gCol !== -1 && secCol !== -1) {
      headerRowIdx = r;
      teacherCol = tCol;
      subjectCol = subCol;
      gradeCol = gCol;
      sectionCol = secCol;
      break;
    }
  }

  if (headerRowIdx === -1) return allocation;

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;

    const rawTeacher = row[teacherCol];
    const rawSubject = row[subjectCol];
    const rawGrade = row[gradeCol];
    const rawSection = row[sectionCol];

    const teacherName = rawTeacher !== null && rawTeacher !== undefined
      ? String(rawTeacher).replace(/\u00a0/g, ' ').trim()
      : '';
    const subject = rawSubject !== null && rawSubject !== undefined
      ? String(rawSubject).replace(/\u00a0/g, ' ').trim().toUpperCase()
      : '';
    const grade = rawGrade !== null && rawGrade !== undefined
      ? String(rawGrade).replace(/\u00a0/g, ' ').trim()
      : '';
    const section = rawSection !== null && rawSection !== undefined
      ? String(rawSection).replace(/\u00a0/g, ' ').trim()
      : '';

    if (!teacherName || !subject || !grade) continue;

    const className = section ? `${grade}-${section}` : grade;
    if (!allocation[className]) {
      allocation[className] = {};
    }
    allocation[className][subject] = teacherName;
  }

  return allocation;
}

/**
 * Main parser function to process the Excel workbook.
 */
export function parseExcelWorkbook(arrayBuffer) {
  const data = new Uint8Array(arrayBuffer);
  const workbook = XLSX.read(data, { type: 'array', cellFormulas: true, cellHTML: false });
  const ignoreSheets = ['TEMP'];
  
  const parsedData = {
    classes: {},
    staffAllocation: {}
  };
  let rawStaffAllocation = null;
  
  for (const sheetName of workbook.SheetNames) {
    const normalizedSheetName = sheetName.trim().toUpperCase();
    if (normalizedSheetName === 'STAFF_ALLOCATION') {
      rawStaffAllocation = parseStaffAllocationSheet(workbook.Sheets[sheetName]);
      continue;
    }
    if (ignoreSheets.includes(normalizedSheetName)) continue;
    
    const ws = workbook.Sheets[sheetName];
    // Convert sheet to 2D array of rows
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
    
    // We need at least 3 rows: Exam Names (1), Subject Names (2), Max Marks (3)
    if (rows.length < 3) continue;
    
    // Locate the header layout. Prefer the row that contains a "MAX" marker, but
    // fall back to the standard layout (rows 0/1/2) when no marker is present so
    // that class sheets with slightly different layouts still get parsed.
    let header = findHeaderRows(rows);
    if (!header) {
      header = { examRow: 0, subjectRow: 1, maxRow: 2 };
    }
    
    const row1 = rows[header.examRow] || []; // Exam Names
    const row2 = rows[header.subjectRow] || []; // Subject Names
    const row3 = rows[header.maxRow] || []; // Max Marks
    
    const className = sheetName.trim();
    const subjectsSet = new Set();
    const exams = {}; // examName -> { type, subjects: { subCode: maxMark } }
    const columnsMeta = []; // index -> { examName, examType, subject } or { isTarget: true, subject }
    const targetMaxMarks = {}; // subjectCode -> maxMark for TGT columns
    let hasTargets = false;
    
    let currentRawExamName = null;
    let currentIsTarget = false;
    
    // Compute scan width from the widest header row so we don't miss
    // trailing MT/WT columns that appear beyond the subject row's length.
    const headerColCount = Math.max(row1.length || 0, row2.length || 0, row3.length || 0);

    // Process headers starting from column C (index 2)
    for (let c = 2; c < headerColCount; c++) {
      const examCellVal = row1[c];
      const subjectCellVal = row2[c];
      const maxMarkCellVal = row3[c];
      
      if (examCellVal !== null && examCellVal !== undefined && examCellVal.toString().trim() !== '') {
        const examStr = examCellVal.toString().trim().toUpperCase();
        const examStrClean = examStr.replace(/[.\s]+/g, '');
        // Detect TGT / TARGET column group
        if (examStrClean === 'TGT' || examStrClean === 'TARGET') {
          currentRawExamName = null;
          currentIsTarget = true;
        } else {
          currentIsTarget = false;
          // Reset currentRawExamName if column header is a summary column like TOTAL / GRAND TOTAL
          const isSummaryCol = EXAM_SUMMARY_KEYWORDS.some(k => {
            if (k === '%') return examStr.includes('%');
            const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            return new RegExp(`(?:^|[^A-Z0-9])${escaped}(?:$|[^A-Z0-9])`).test(examStr);
          });
          if (isSummaryCol) {
            currentRawExamName = null;
          } else {
            currentRawExamName = examCellVal.toString().trim();
          }
        }
      }
      
      const subjectCode = subjectCellVal ? subjectCellVal.toString().trim().toUpperCase() : null;
      const isNonSubject = subjectCode && NON_SUBJECT_KEYWORDS.some(k => subjectCode === k || subjectCode.includes(k));
      
      // Handle TGT columns
      if (currentIsTarget && subjectCode && !isNonSubject) {
        subjectsSet.add(subjectCode);
        targetMaxMarks[subjectCode] = parseMaxMark(maxMarkCellVal);
        hasTargets = true;
        columnsMeta[c] = {
          isTarget: true,
          subject: subjectCode
        };
      } else if (currentRawExamName && subjectCode && !isNonSubject) {
        const norm = normalizeExamName(currentRawExamName);
        if (norm) {
          subjectsSet.add(subjectCode);
          
          if (!exams[norm.name]) {
            exams[norm.name] = {
              name: norm.name,
              type: norm.type, // 'WT', 'MT', 'CPT', 'SPT', or 'OTHER'
              number: norm.number,
              subjects: {}
            };
          }
          
          exams[norm.name].subjects[subjectCode] = parseMaxMark(maxMarkCellVal);
          
          columnsMeta[c] = {
            examName: norm.name,
            examType: norm.type,
            subject: subjectCode
          };
        } else {
          columnsMeta[c] = null;
        }
      } else {
        columnsMeta[c] = null;
      }
    }
    
    // Only register the sheet as a class if at least one exam column was recognised
    if (subjectsSet.size === 0) continue;

    const subjects = Array.from(subjectsSet);
    const students = [];
    
    // Process student rows starting from the first data row after headers
    const dataStartRow = header.maxRow + 1;
    for (let r = dataStartRow; r < rows.length; r++) {
      const studentRow = rows[r];
      if (!studentRow) continue;
      
      const studentName = studentRow[1] ? studentRow[1].toString().trim() : null;
      // Skip if name is empty or is literally "MAX"
      if (!studentName || studentName.toUpperCase() === 'MAX') continue;
      
      const marks = {}; // examName -> { subCode: value }
      const targets = {}; // subCode -> target value (for TGT columns)
      
      // Initialize marks structure
      Object.keys(exams).forEach(examName => {
        marks[examName] = {};
      });
      
      // Read marks from columns — use headerColCount so we don't stop
      // short when a student row is narrower than the header rows.
      for (let c = 2; c < headerColCount; c++) {
        const meta = columnsMeta[c];
        if (meta) {
          const cellVal = c < studentRow.length ? studentRow[c] : null;
          const val = parseMarkValue(cellVal);
          
          if (meta.isTarget) {
            // Store target marks separately
            if (typeof val === 'number') {
              targets[meta.subject] = val;
            } else if (targets[meta.subject] === undefined) {
              targets[meta.subject] = val;
            }
          } else {
            const existingVal = marks[meta.examName][meta.subject];
            // Never overwrite an existing valid numeric mark with empty/dash!
            if (typeof val === 'number' || val === 'AB' || val === 'OD') {
              marks[meta.examName][meta.subject] = val;
            } else if (existingVal === undefined) {
              marks[meta.examName][meta.subject] = val;
            }
          }
        }
      }
      
      const rawSno = studentRow[0];
      let sno;
      if (rawSno !== null && rawSno !== undefined && String(rawSno).trim() !== '') {
        const snoStr = String(rawSno).trim();
        sno = /^[+-]?(\d+(\.\d+)?|\.\d+)$/.test(snoStr) ? Number(snoStr) : snoStr;
      } else {
        sno = students.length + 1;
      }

      const studentObj = {
        sno,
        name: studentName,
        marks
      };
      if (hasTargets) {
        studentObj.targets = targets;
      }
      students.push(studentObj);
    }
    
    // Sort exams by type and number for consistent UI presentation
    const typeOrder = { WT: 0, MT: 1, CPT: 2, SPT: 3, RT: 4, CT: 5, UT: 6, PT: 7, PB: 8, GT: 9 };
    const dynamicTypeOrder = {};
    let nextDynamicOrder = 50;
    Object.values(exams).forEach(exam => {
      if (typeOrder[exam.type] === undefined && exam.type !== 'OTHER' && dynamicTypeOrder[exam.type] === undefined) {
        dynamicTypeOrder[exam.type] = nextDynamicOrder++;
      }
    });
    const getTypeRank = (t) => {
      if (typeOrder[t] !== undefined) return typeOrder[t];
      if (t === 'OTHER') return 999;
      return dynamicTypeOrder[t] ?? 998;
    };
    const sortedExams = Object.values(exams).sort((a, b) => {
      if (a.type !== b.type) {
        return getTypeRank(a.type) - getTypeRank(b.type);
      }
      return a.number - b.number;
    });
    
    const classObj = {
      className,
      subjects,
      exams: sortedExams.reduce((acc, exam) => {
        acc[exam.name] = exam;
        return acc;
      }, {}),
      students: students.sort((a, b) => a.name.localeCompare(b.name))
    };
    if (hasTargets) {
      classObj.hasTargets = true;
      classObj.targetMaxMarks = targetMaxMarks;
    }
    parsedData.classes[className] = classObj;
  }

  if (rawStaffAllocation) {
    const classKeyMap = {};
    for (const clsKey of Object.keys(parsedData.classes)) {
      classKeyMap[clsKey.toUpperCase()] = clsKey;
    }
    for (const [clsKey, subjectsMap] of Object.entries(rawStaffAllocation)) {
      const resolvedClassKey = classKeyMap[clsKey.toUpperCase()] || clsKey;
      parsedData.staffAllocation[resolvedClassKey] = {
        ...(parsedData.staffAllocation[resolvedClassKey] || {}),
        ...subjectsMap
      };
    }
  }
  
  return parsedData;
}
