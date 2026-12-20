import test from 'node:test';
import assert from 'node:assert/strict';
import { GradesProvider } from '../src/core/providers/gradesProvider.js';
import { courseLookupKeys } from '../src/core/cceCourseMap.js';
import { courseMatchesRmpClass } from '../src/core/courseRmpFilter.js';
import { departmentHintsFromCourse } from '../src/core/matching.js';

const grades = new GradesProvider();

test('CCE 20300 resolves historical CE 20300 GPA', async () => {
  const live = await grades.lookup({ rawName: 'Habib', course: 'CCE 20300', school: 'purdue' });
  const legacy = await grades.lookup({ rawName: 'Habib', course: 'CE 20300', school: 'purdue' });

  assert.equal(legacy.status, 'ok');
  assert.equal(legacy.gpa, 3.35);
  assert.equal(live.status, 'ok');
  assert.equal(live.gpa, legacy.gpa);
  assert.equal(live.gpaSampleSize, legacy.gpaSampleSize);
});

test('CCE 36100 resolves historical CE 36100 GPA', async () => {
  const live = await grades.lookup({ rawName: 'Bullock', course: 'CCE 36100', school: 'purdue' });
  assert.equal(live.status, 'ok');
  assert.equal(live.gpa, 3.31);
  assert.equal(live.gpaSampleSize, 3);
});

test('renumbered CCE 50700 resolves historical CE 50701 GPA', async () => {
  const live = await grades.lookup({ rawName: 'Shan', course: 'CCE 50700', school: 'purdue' });
  const legacy = await grades.lookup({ rawName: 'Shan', course: 'CE 50701', school: 'purdue' });
  assert.equal(legacy.status, 'ok');
  assert.equal(live.status, 'ok');
  assert.equal(live.gpa, 3.42);
  assert.equal(live.gpa, legacy.gpa);
});

test('renumbered CCE 21100 resolves historical CE 21101 GPA', async () => {
  const live = await grades.lookup({ rawName: 'Qu', course: 'CCE 21100', school: 'purdue' });
  assert.equal(live.status, 'ok');
  assert.equal(live.gpa, 2.96);
});

test('unrelated courses keep exact-key GPA lookup', async () => {
  const ma = await grades.lookup({ rawName: 'Chan', course: 'MA 26100', school: 'purdue' });
  assert.equal(ma.status, 'ok');
  assert.equal(typeof ma.gpa, 'number');

  const unknown = await grades.lookup({ rawName: 'Nobody', course: 'CCE 20300', school: 'purdue' });
  assert.equal(unknown.status, 'no_match');

  const wrongNumber = await grades.lookup({ rawName: 'Habib', course: 'CCE 10101', school: 'purdue' });
  assert.equal(wrongNumber.status, 'no_match');
});

test('CCE lookup keys include official CE/CEM predecessors', () => {
  assert.deepEqual(courseLookupKeys('CCE 20300'), ['CCE 20300', 'CE 20300']);
  assert.deepEqual(courseLookupKeys('CCE 50700'), ['CCE 50700', 'CE 50701']);
  assert.deepEqual(courseLookupKeys('CE 20300'), ['CE 20300']);
  assert.deepEqual(courseLookupKeys('MA 26100'), ['MA 26100']);
});

test('course-scoped RMP tags match renamed CCE courses', () => {
  assert.equal(courseMatchesRmpClass('CCE 36100', 'CE36100'), true);
  assert.equal(courseMatchesRmpClass('CCE 36100', 'CE 361'), true);
  assert.equal(courseMatchesRmpClass('CCE 50700', 'CE50701'), true);
  assert.equal(courseMatchesRmpClass('CCE 20300', 'MA26100'), false);
});

test('CCE courses expose civil/construction department hints', () => {
  assert.deepEqual(departmentHintsFromCourse('CCE 20300'), ['civil', 'construction', 'cce']);
});
