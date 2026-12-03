import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addToComparison,
  clearStaleBestHighlights,
  setEntryResult,
} from '../src/content/comparator.js';

function classList() {
  const set = new Set();
  return {
    contains: (c) => set.has(c),
    add: (c) => set.add(c),
    remove: (c) => set.delete(c),
  };
}

function makeCell() {
  const cell = {
    isConnected: true,
    children: [],
    badge: { className: 'rmp-badge-host' },
    appendChild(child) {
      this.children.push(child);
      child.parent = this;
    },
    querySelector(sel) {
      if (sel === '.rmp-badge-host') return this.badge;
      if (sel === '.rmp-best-chip') {
        return this.children.find((c) => c.className === 'rmp-best-chip') || null;
      }
      return null;
    },
  };
  return cell;
}

function makeRow(cell) {
  return {
    isConnected: true,
    style: {},
    dataset: {},
    classList: classList(),
    cell,
    querySelector(sel) {
      if (sel === '.rmp-badge-host') return cell.querySelector(sel);
      if (sel === '.rmp-best-chip') return cell.querySelector(sel);
      return null;
    },
  };
}

function section(course, overall) {
  const cell = makeCell();
  const row = makeRow(cell);
  const entry = { rowElement: row, instructorCell: cell, blocked: false };
  addToComparison(course, entry);
  setEntryResult(entry, { status: 'ok', overall });
  return { row, cell, entry };
}

function installDocument(rows) {
  globalThis.document = {
    createElement() {
      return {
        className: '',
        textContent: '',
        title: '',
        style: {},
        remove() {
          if (!this.parent) return;
          this.parent.children = this.parent.children.filter((c) => c !== this);
        },
      };
    },
    querySelectorAll(sel) {
      if (sel !== 'tr[data-rmp-best="1"]') return [];
      return rows.filter((row) => row.dataset.rmpBest === '1');
    },
  };
}

// WebTable.setData: setStyleName replaces the class, setWidget drops the badge,
// inline highlight stays on the reused <tr>.
function reuseRow(row) {
  row.classList.remove('rmp-best-row');
  row.cell.badge = null;
  row.cell.children = [];
}

test('a schedule refresh does not leave the Best bar on the next class', () => {
  const rows = [];
  installDocument(rows);

  const smith = section('MA 26100', 4.8);
  const jones = section('MA 26100', 3.1);
  rows.push(smith.row, jones.row);

  assert.equal(smith.row.style.background, 'rgba(22, 163, 74, 0.10)');
  assert.equal(smith.row.dataset.rmpBest, '1');
  assert.equal(jones.row.style.background, undefined);

  reuseRow(smith.row);
  // In-flight lookup for the surviving section completes before the next scan.
  setEntryResult(jones.entry, { status: 'ok', overall: 3.1 });

  assert.equal(smith.row.style.background, '');
  assert.equal(smith.row.style.boxShadow, '');
  assert.equal(smith.row.dataset.rmpBest, undefined);
  assert.equal(smith.row.classList.contains('rmp-best-row'), false);
  assert.equal(jones.row.style.background || '', '');
});

test('scan clears a Best bar when no later lookup runs', () => {
  const rows = [];
  installDocument(rows);

  const smith = section('PHYS 17200', 4.2);
  const jones = section('PHYS 17200', 2.9);
  rows.push(smith.row, jones.row);
  assert.equal(smith.row.dataset.rmpBest, '1');

  reuseRow(smith.row);
  reuseRow(jones.row);
  clearStaleBestHighlights();

  assert.equal(smith.row.style.background, '');
  assert.equal(smith.row.style.boxShadow, '');
  assert.equal(smith.row.dataset.rmpBest, undefined);
  assert.equal(jones.row.style.background || '', '');
});

test('a live Best row is kept while the schedule is unchanged', () => {
  const rows = [];
  installDocument(rows);

  const smith = section('CS 18000', 4.6);
  const jones = section('CS 18000', 3.4);
  rows.push(smith.row, jones.row);

  clearStaleBestHighlights();

  assert.equal(smith.row.dataset.rmpBest, '1');
  assert.equal(smith.row.style.background, 'rgba(22, 163, 74, 0.10)');
  assert.equal(smith.row.style.boxShadow, 'inset 3px 0 0 0 #16a34a');
  assert.ok(smith.cell.querySelector('.rmp-best-chip'));
});
