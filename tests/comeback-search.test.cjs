const { test } = require('node:test');
const assert = require('node:assert/strict');
const { grid, createRace, raceTier, dt } = require('../engine.js');

function tier(setup) {
  const search = raceTier(setup);
  let sample;
  do { sample = search.next(); } while (!sample.done);
  return sample.value;
}

test('a sustained late pass outranks a tight finish in a two-person race', () => {
  assert.equal(tier(grid(2, 1, 1)), 0);
  // This chaser only takes the lead at the last checkpoint.
  assert.equal(tier(grid(2, 19, 4)), 3);
});

test('five-person races distinguish full and partial climbs', () => {
  assert.equal(tier(grid(5, 17, 2)), 0);
  assert.equal(tier(grid(5, 7, 2)), 1);
  assert.equal(tier(grid(5, 2, 2)), 2);
  assert.equal(tier(grid(5, 1, 1)), 4);
});

test('a real lower-half racer drafts into the front five on a full grid', () => {
  const setup = grid(50, 1, 1);
  assert.equal(tier(setup), 0);
  const race = createRace(setup);
  const chaser = race.field[4];
  const checkpoints = [250, 300, 450, 475];
  const ranks = [];
  let sawDraft = false, sawHighlight = false;
  while (!race.done && race.time < 600) {
    race.step();
    if (chaser.draftUsed && !sawDraft) {
      assert.ok(chaser.draftFromRank > 25);
      assert.ok(chaser.oldX >= 200 && chaser.oldX < 250);
      assert.ok(Math.abs(chaser.draftUntil - (race.time - dt) - 12) < 1e-8);
      sawDraft = true;
    }
    const highlight = race.highlight;
    const order = race.field.slice().sort((a, b) => a.time - b.time || b.x - a.x || a.tie - b.tie);
    if (highlight) {
      const driver = race.field[highlight.id];
      assert.ok(driver.draftFromRank - highlight.rank >= 5);
      assert.ok(driver.draftUntil > race.time && !Number.isFinite(driver.time));
      assert.equal(order[highlight.rank - 1].id, driver.id);
      sawHighlight = true;
    }
    if (ranks.length < checkpoints.length && order[0].x >= checkpoints[ranks.length]) {
      ranks.push(order.indexOf(chaser) + 1);
    }
  }
  assert.ok(race.done && sawDraft && sawHighlight);
  assert.equal(ranks.length, 4);
  assert.ok(ranks.slice(0, 2).every(rank => rank > 25));
  assert.ok(ranks.slice(2).every(rank => rank <= 5));
});
