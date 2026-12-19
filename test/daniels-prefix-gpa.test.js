import test from 'node:test';
import assert from 'node:assert/strict';
import { gradesLookupKeys, normalizeCourseKey } from '../src/core/courseKey.js';
import { GradesProvider } from '../src/core/providers/gradesProvider.js';
import { GRADES } from '../src/core/providers/gradesData.js';
import { departmentHintsFromCourse } from '../src/core/matching.js';
import { courseMatchesRmpClass } from '../src/core/courseRmpFilter.js';

test('normalizeCourseKey keeps the live UniTime Daniels prefix', () => {
  assert.equal(normalizeCourseKey('QM 30500'), 'QM 30500');
  assert.equal(normalizeCourseKey('acct 20000-001'), 'ACCT 20000');
});

test('gradesLookupKeys falls back from renamed Daniels prefixes to MGMT', () => {
  assert.deepEqual(gradesLookupKeys('QM 30500'), ['QM 30500', 'MGMT 30500']);
  assert.deepEqual(gradesLookupKeys('ACCT 20000'), ['ACCT 20000', 'MGMT 20000']);
  assert.deepEqual(gradesLookupKeys('FIN 30400'), ['FIN 30400', 'MGMT 30400']);
  assert.deepEqual(gradesLookupKeys('MKTG 32400'), ['MKTG 32400', 'MGMT 32400']);
  assert.deepEqual(gradesLookupKeys('SCOM 36100'), ['SCOM 36100', 'MGMT 36100']);
  assert.deepEqual(gradesLookupKeys('MA 26100'), ['MA 26100']);
});

test('GradesProvider resolves historical MGMT GPA for current QM/ACCT UniTime keys', async () => {
  const provider = new GradesProvider();
  assert.ok(GRADES['MGMT 30500']?.wang, 'fixture requires MGMT 30500 / wang');
  assert.equal(GRADES['QM 30500'], undefined);

  const qm = await provider.lookup({ rawName: 'Xing Wang', course: 'QM 30500' });
  assert.equal(qm.status, 'ok');
  assert.equal(qm.gpa, GRADES['MGMT 30500'].wang.gpa);

  const acct = await provider.lookup({ rawName: 'Janes', course: 'ACCT 20000' });
  assert.ok(GRADES['MGMT 20000']?.janes, 'fixture requires MGMT 20000 / janes');
  assert.equal(acct.status, 'ok');
  assert.equal(acct.gpa, GRADES['MGMT 20000'].janes.gpa);

  assert.ok(GRADES['MA 26100']?.chan, 'fixture requires MA 26100 / chan');
  const unchanged = await provider.lookup({ rawName: 'Chan', course: 'MA 26100' });
  assert.equal(unchanged.status, 'ok');
  assert.equal(unchanged.gpa, GRADES['MA 26100'].chan.gpa);
});

test('renamed Daniels prefixes keep department and course-review matching', () => {
  assert.deepEqual(departmentHintsFromCourse('QM 30500'), ['quantitative', 'management']);
  assert.equal(courseMatchesRmpClass('QM 30500', 'MGMT305'), true);
  assert.equal(courseMatchesRmpClass('ACCT 20000', 'MGMT 200'), true);
  assert.equal(courseMatchesRmpClass('MA 26100', 'MGMT305'), false);
});
