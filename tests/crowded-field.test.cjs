const { test } = require('node:test');
const assert = require('node:assert/strict');
const { grid, createRace, types } = require('../engine.js');

test('all five vehicle types can reach the front of a crowded race', () => {
  const races = 30;
  const topFive = Array(types.length).fill(0);
  let visibleKinds = 0;

  for (let i = 0; i < races; i++) {
    const seed = Math.imul(97043 + i, 2654435761) >>> 0;
    const race = createRace(grid(50, seed, i % types.length));
    let lead;
    do {
      for (let tick = 0; tick < 15; tick++) race.step();
      lead = Math.max(...race.field.map(driver => driver.x));
      assert.ok(race.time < 600, 'the field must reach the checkpoint');
    } while (lead < 326);

    // At this point the automatic camera shows about 55 m behind its subject.
    const visible = race.field.filter(driver => lead - driver.x <= 55);
    visibleKinds += new Set(visible.map(driver => driver.kind)).size;
    const front = [...race.field].sort((a, b) => b.x - a.x || a.tie - b.tie);
    for (const driver of front.slice(0, 5)) topFive[driver.kind]++;
  }

  assert.ok(visibleKinds / races >= 3, 'the leading pack should show several kinds');
  for (const [kind, slots] of topFive.entries()) {
    assert.ok(slots >= 3, types[kind] + ' should regularly reach the front five');
  }
});
