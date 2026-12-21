import test from 'node:test';
import assert from 'node:assert/strict';
import { GradesProvider } from '../src/core/providers/gradesProvider.js';
import { courseLookupKeys } from '../src/core/danielsCourseMap.js';
import { courseMatchesRmpClass } from '../src/core/courseRmpFilter.js';
import { departmentHintsFromCourse } from '../src/core/matching.js';

const grades = new GradesProvider();

test('DSB 25500 resolves historical MGMT 25500 GPA', async () => {
  const live = await grades.lookup({ rawName: 'Putman', course: 'DSB 25500', school: 'purdue' });
  const legacy = await grades.lookup({ rawName: 'Putman', course: 'MGMT 25500', school: 'purdue' });

  assert.equal(legacy.status, 'ok');
  assert.equal(legacy.gpa, 3.57);
  assert.equal(legacy.gpaSampleSize, 4);
  assert.equal(live.status, 'ok');
  assert.equal(live.gpa, legacy.gpa);
  assert.equal(live.gpaSampleSize, legacy.gpaSampleSize);
});

test('DSB 29500 resolves historical MGMT 29500 GPA', async () => {
  const live = await grades.lookup({ rawName: 'Pedley', course: 'DSB 29500', school: 'purdue' });
  assert.equal(live.status, 'ok');
  assert.equal(live.gpa, 3.67);
  assert.equal(live.gpaSampleSize, 11);
});

test('IBE 29110 resolves historical MGMT 29110 GPA', async () => {
  const live = await grades.lookup({ rawName: 'Randich', course: 'IBE 29110', school: 'purdue' });
  const legacy = await grades.lookup({ rawName: 'Randich', course: 'MGMT 29110', school: 'purdue' });
  assert.equal(legacy.status, 'ok');
  assert.equal(live.status, 'ok');
  assert.equal(live.gpa, 3.64);
  assert.equal(live.gpa, legacy.gpa);
});

test('unrelated courses keep exact-key GPA lookup', async () => {
  const ma = await grades.lookup({ rawName: 'Chan', course: 'MA 26100', school: 'purdue' });
  assert.equal(ma.status, 'ok');
  assert.equal(typeof ma.gpa, 'number');

  const unknown = await grades.lookup({ rawName: 'Nobody', course: 'DSB 25500', school: 'purdue' });
  assert.equal(unknown.status, 'no_match');

  const wrongNumber = await grades.lookup({ rawName: 'Putman', course: 'DSB 10101', school: 'purdue' });
  assert.equal(wrongNumber.status, 'no_match');
});

test('DSB/IBE lookup keys include historical MGMT numbers', () => {
  assert.deepEqual(courseLookupKeys('DSB 25500'), ['DSB 25500', 'MGMT 25500']);
  assert.deepEqual(courseLookupKeys('IBE 29110'), ['IBE 29110', 'MGMT 29110']);
  assert.deepEqual(courseLookupKeys('MGMT 25500'), ['MGMT 25500']);
  assert.deepEqual(courseLookupKeys('MA 26100'), ['MA 26100']);
});

test('course-scoped RMP tags match renamed DSB/IBE courses', () => {
  assert.equal(courseMatchesRmpClass('DSB 25500', 'mgmt255'), true);
  assert.equal(courseMatchesRmpClass('DSB 25500', 'MGMT 25500'), true);
  assert.equal(courseMatchesRmpClass('IBE 29110', 'MGMT29110'), true);
  assert.equal(courseMatchesRmpClass('DSB 25500', 'MA26100'), false);
});

test('DSB/IBE courses expose management department hints', () => {
  assert.deepEqual(departmentHintsFromCourse('DSB 25500'), ['management', 'mgmt', 'business']);
  assert.deepEqual(departmentHintsFromCourse('IBE 29110'), ['management', 'mgmt', 'business']);
});
