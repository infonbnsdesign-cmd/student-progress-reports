import fs from 'fs';
import assert from 'assert';
import * as XLSX from 'xlsx';
import { parseExcelWorkbook, normalizeExamName, getExamTypeLabel } from './src/utils/excelParser.js';

const fileBuffer = fs.readFileSync('./sample.xlsx');
const parsed = parseExcelWorkbook(fileBuffer);

console.log("Parsed classes:", Object.keys(parsed.classes));
const class10A = parsed.classes['10-A'];
console.log("Exams in 10-A:", Object.keys(class10A.exams));
console.log("Subjects in 10-A:", class10A.subjects);

const student1 = class10A.students[0];
console.log("First student:", student1.name);
console.log("Student marks keys:", Object.keys(student1.marks));
console.log("MT-I marks:", student1.marks['MT-I']);
console.log("MT-II marks:", student1.marks['MT-II']);
console.log("MT-III marks:", student1.marks['MT-III']);

assert.ok(student1.marks['MT-I'], 'MT-I marks should be present');
assert.ok(student1.marks['MT-II'], 'MT-II marks should be present');
assert.ok(student1.marks['MT-III'], 'MT-III marks should be present');

// Unit checks for normalizeExamName edge cases
assert.deepStrictEqual(normalizeExamName('WT-X'), { type: 'WT', name: 'WT-X', number: 10 });
assert.deepStrictEqual(normalizeExamName('WT-XII'), { type: 'WT', name: 'WT-XII', number: 12 });
assert.deepStrictEqual(normalizeExamName('HALF-YEARLY'), { type: 'MT', name: 'HALF-YEARLY', number: 1 });
assert.deepStrictEqual(normalizeExamName('PRACTICE TEST').type, 'PRACTICE');
assert.deepStrictEqual(normalizeExamName('T 1'), { type: 'OTHER', name: 'T 1', number: 1 });
assert.deepStrictEqual(normalizeExamName('CT-2'), { type: 'CT', name: 'CT-2', number: 2 });
assert.deepStrictEqual(normalizeExamName('CUMULATIVE TEST-1'), { type: 'CT', name: 'CUMULATIVE TEST-1', number: 1 });
assert.deepStrictEqual(normalizeExamName('CUMULATIVE 3'), { type: 'CT', name: 'CUMULATIVE 3', number: 3 });
assert.strictEqual(getExamTypeLabel('CT').label, 'Cumulative Tests');
assert.strictEqual(getExamTypeLabel('CT').reportTitle, 'Cumulative Test Report');
assert.deepStrictEqual(normalizeExamName('PB-1'), { type: 'PB', name: 'PB-1', number: 1 });
assert.deepStrictEqual(normalizeExamName('PRE-BOARD-2'), { type: 'PB', name: 'PRE-BOARD-2', number: 2 });
assert.deepStrictEqual(normalizeExamName('PREBOARD 3'), { type: 'PB', name: 'PREBOARD 3', number: 3 });
assert.strictEqual(getExamTypeLabel('PB').label, 'Pre-Board Tests');
assert.deepStrictEqual(normalizeExamName('GT-1'), { type: 'GT', name: 'GT-1', number: 1 });
assert.deepStrictEqual(normalizeExamName('GRAND TEST-2'), { type: 'GT', name: 'GRAND TEST-2', number: 2 });
assert.strictEqual(getExamTypeLabel('GT').label, 'Grand Tests');
assert.deepStrictEqual(normalizeExamName('CRT-1'), { type: 'CRT', name: 'CRT-1', number: 1 });
assert.deepStrictEqual(normalizeExamName('CRT-II'), { type: 'CRT', name: 'CRT-II', number: 2 });
assert.strictEqual(getExamTypeLabel('CRT').label, 'CRT Tests');
assert.deepStrictEqual(normalizeExamName('MOCK-1'), { type: 'MOCK', name: 'MOCK-1', number: 1 });
assert.deepStrictEqual(normalizeExamName('FT-3'), { type: 'FT', name: 'FT-3', number: 3 });
assert.strictEqual(getExamTypeLabel('FT').label, 'FT Tests');

// Unit check for 12 NEET/JEE workbook with PT-1..PT-10, CRT-1, GT-1, and custom FT-1
const neetWb = XLSX.utils.book_new();
const neetWs = XLSX.utils.aoa_to_sheet([
  ['S.No', 'Name', 'PT-1', null, null, 'PT-10', null, null, 'CRT-1', null, null, 'GT-1', null, null, 'FT-1', null, null],
  [null, null, 'PHY', 'CHE', 'BIO', 'PHY', 'CHE', 'BIO', 'PHY', 'CHE', 'BIO', 'PHY', 'CHE', 'BIO', 'PHY', 'CHE', 'BIO'],
  [null, 'MAX', 180, 180, 360, 180, 180, 360, 180, 180, 360, 180, 180, 360, 180, 180, 360],
  [1, 'STUDENT A', 120, 130, 300, 140, 150, 310, 135, 145, 305, 155, 160, 320, 145, 150, 315]
]);
XLSX.utils.book_append_sheet(neetWb, neetWs, '12 NEET');
const neetBuf = XLSX.write(neetWb, { type: 'buffer', bookType: 'xlsx' });
const neetParsed = parseExcelWorkbook(neetBuf);
const neetCls = neetParsed.classes['12 NEET'];
assert.deepStrictEqual(
  Object.keys(neetCls.exams),
  ['PT-1', 'PT-10', 'GT-1', 'CRT-1', 'FT-1'],
  'GT-1, CRT-1, PT-1..PT-10, and custom FT-1 must all be parsed and preserved'
);
assert.strictEqual(neetCls.exams['GT-1'].type, 'GT');
assert.strictEqual(neetCls.exams['CRT-1'].type, 'CRT');
assert.strictEqual(neetCls.exams['FT-1'].type, 'FT');
assert.strictEqual(neetCls.students[0].marks['GT-1'].BIO, 320);

// Unit check for synthetic workbook edge cases (MAXWELL student, 0/alphanumeric sno, 0 maxMark, "10/25" mark)
const wb = XLSX.utils.book_new();
const ws = XLSX.utils.aoa_to_sheet([
  ['S.No', 'Name', 'WT-I', null, 'WT-X'],
  [null, null, 'ENG', 'MAT', 'ENG'],
  [null, 'MAX', 0, 25, 25],
  [0, 'MAXWELL', 20, '10/25', 22],
  ['S01', 'ALICE', 24, 'AB', 20]
]);
XLSX.utils.book_append_sheet(wb, ws, 'TEST-CLS');
const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
const testParsed = parseExcelWorkbook(buf);
const testCls = testParsed.classes['TEST-CLS'];
assert.strictEqual(testCls.students.length, 2, 'MAXWELL should not be treated as MAX header row');
const maxwell = testCls.students.find(s => s.name === 'MAXWELL');
const alice = testCls.students.find(s => s.name === 'ALICE');
assert.strictEqual(maxwell.sno, 0, 'Numeric 0 sno should be preserved');
assert.strictEqual(alice.sno, 'S01', 'Alphanumeric sno should be preserved as string');
assert.strictEqual(maxwell.marks['WT-I'].MAT, '10/25', 'Fraction string should not be truncated by parseFloat');
assert.strictEqual(testCls.exams['WT-I'].subjects.ENG, 100, 'Fallback header row 0 maxMark should default to 100, not 0');

console.log("All parser assertions passed!");
