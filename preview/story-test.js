// Run with: node tools/shot.mjs http://localhost:5199/preview/story.html out.png 900 600 preview/story-test.js
(async () => {
  const { me, you, story, rig, step, run, goTo, until, PLACE } = T;
  const out = [];
  const check = (name, ok, note = '') => out.push(`${ok ? 'ok  ' : 'FAIL'} ${name}${note === '' ? '' : ` (${note})`}`);
  const fresh = async () => { rig.ui.again = null; story.begin(); await run(0.3); };
  const finite = () => Number.isFinite(me.x) && Number.isFinite(you.x);
  const flop = async () => { for (let i = 0; i < 6000 && you.stance !== 'flop'; i++) await step(0, i % 40 === 0); return you.stance === 'flop'; };
  const ending = async (sec = 25) => { for (let i = 0; i < sec * 60 && !rig.ui.again; i++) await step(); return !!rig.ui.again; };

  const cat = async () => {
    await fresh(); await goTo(530); await step(0, true); await run(2.5);
    const before = rig.street.petted;
    await step(1); await run(0.1);
    check('walking off mid-pet lets go of the cat', before && !rig.street.petted);
    await goTo(620); await step(0, true); await run(2.5);
    check('coming from the far side, steps round to its tail', rig.street.petted && me.x < 578 && me.facing === 1, me.x.toFixed(0));
    check('nobody stands between the hand and the cat', Math.abs(you.x - 578) > 80, you.x.toFixed(0));
    await fresh(); await goTo(500);
    for (let i = 0; i < 30; i++) await step(1, i === 20);
    await run(2.5);
    check('a press while still walking counts', rig.street.petted);
    story.begin(); await run(0.3);
    check('starting again mid-pet lets go too', !rig.street.petted && me.x === PLACE.start);
  };

  const evening = async (tag) => {
    check(`${tag}: starts at the beginning`, me.x === PLACE.start && you.wrap === null && rig.ui.text.startsWith('hold the arrow'));
    await goTo(530);
    check(`${tag}: offers the cat`, rig.ui.text.startsWith('pet the cat'), rig.ui.text);
    await step(0, true); await run(2.5);
    check(`${tag}: hand on the cat`, rig.street.petted && me.at !== null && Math.abs(me.at[0] - 569) < 15);
    await run(5);
    check(`${tag}: cat left to sleep, hands together again`, !rig.street.petted && me.at !== null && you.at !== null);
    await goTo(PLACE.kahwa);
    check(`${tag}: holding hands on arrival`, me.at !== null && you.at !== null);
    await step(0, true); await run(4);
    check(`${tag}: both have cups`, me.item === 'cup' && you.item === 'cup');
    await run(12);
    check(`${tag}: cups away, may ask again`, !me.item && !you.item && rig.ui.text === rig.stalls.kahwa.prompt);
    await goTo(PLACE.chestnut); await step(0, true); await run(3);
    check(`${tag}: one cone between them`, me.item === 'cone' && !you.item);
    await run(12);
    await goTo(PLACE.shawl); await step(0, true); await run(7);
    check(`${tag}: shawl on`, you.wrap !== null);
    await goTo(PLACE.snowman); await step(0, true);
    check(`${tag}: base rolled`, await until('set it down', 1)); await step(0, true); await run(1.2);
    for (const n of ['middle', 'head']) {
      await step(0, true); await run(0.7);
      await until('roll it back to the others', -1);
      check(`${tag}: ${n} rolled back`, await until('lift it into place', 1));
      await step(0, true); await run(1.6);
    }
    for (const h of ['give it a face', 'find it some arms', 'lend it a cap']) {
      check(`${tag}: ${h}`, rig.ui.text === h, rig.ui.text); await step(0, true); await run(6);
    }
    check(`${tag}: snowman finished`, rig.ui.text === null && you.wrap !== null);
    await goTo(PLACE.fight - 20); await until('throw one back', 0);
    check(`${tag}: ends in a flop`, await flop());
    check(`${tag}: help them up`, rig.ui.text === (Math.abs(me.x - you.x) < 74 ? 'help them up' : 'go over to them'), rig.ui.text);
    for (let i = 0; i < 600 && Math.abs(me.x - you.x) > 66; i++) await step(1);
    await step(0, true); await run(6);
    check(`${tag}: up, hands held`, you.stance === 'stand' && me.at !== null && Math.abs(me.x - you.x) < 60);
    await goTo(PLACE.homeDoor - 10);
    check(`${tag}: go in`, rig.ui.text === 'go in'); await step(0, true);
    check(`${tag}: reaches the ending`, await ending());
    check(`${tag}: both inside, door shut`, me.view.alpha === 0 && you.view.alpha === 0 && rig.street.opened === 0);
  };
  await fresh(); await cat(); await fresh();
  await evening('first evening');
  const stale = rig.ui.again; rig.ui.again = null; stale(); await step();
  check('walk again resets everything', me.view.alpha === 1 && me.snow === 0 && !story.view.children.some((c) => c.children.some((s) => s.visible)));
  await evening('second evening');
  rig.ui.again = null;
  await fresh(); await goTo(500); stale(); check('an old button does nothing', me.x > 480);

  // Pressing act all the time, at several rhythms.
  for (const every of [1, 7, 45]) {
    await fresh();
    for (let i = 0; i < 60 * 150 && !rig.ui.again; i++) await step(1, i % every === 0);
    check(`act every ${every} frames while walking home`, finite() && !!rig.ui.again, `x ${Math.round(me.x)}`);
  }

  // Walking away part way through things.
  await fresh(); await goTo(PLACE.kahwa); const n = rig.serves;
  await step(0, true); await run(0.4); await goTo(PLACE.kahwa + 200); await run(4);
  check('leaving mid-serve: empty hands', !me.item && !you.item);
  await goTo(PLACE.kahwa); await step(0, true); await run(0.2); await run(0.3, 0, true); await run(4);
  check('coming back is served once more', me.item === 'cup' && rig.serves === n + 2, rig.serves - n);
  await goTo(PLACE.kahwa + 200); check('cups put away on leaving', !me.item && !you.item);
  await goTo(PLACE.snowman); await step(0, true); await run(1.5, 1);
  await run(12, 1); await run(1);
  check('mid-roll: can walk on past', me.stance === 'stand' && me.x > 3700, Math.round(me.x));
  await goTo(3500); await run(2); let found = false;
  for (let i = 0; i < 900 && !found; i++) { await step(-1); found = rig.ui.text === 'roll the snowball'; }
  await step(0, true); await run(1); check('the ball waits and can be taken up again', found && rig.ui.text === 'set it down' && me.stance === 'push', `${found} ${Math.round(me.x)} ${Math.round(story.view.children[2].children[5].x)} ${me.stance} ${rig.ui.text}`);

  await fresh(); await goTo(PLACE.fight - 20); await until('throw one back', 0); await step(0, true); await run(0.6); await goTo(3300); await run(4);
  check('leaving mid-fight', !me.item && !you.item && Math.abs(me.x - you.x) < 50 && you.stance === 'stand', Math.round(you.x));
  await goTo(PLACE.fight - 20); check('coming back later plays again', await until('throw one back', 0));
  await flop(); await goTo(4500); await run(2);
  check('walking home past the flop', you.stance === 'stand' && Math.abs(me.x - you.x) < 50);
  await fresh(); await goTo(4700); await run(3); check('walking straight through everything', Math.abs(me.x - you.x) < 50 && !me.item && !you.item);

  // Standing still is standing still.
  let worst = 0; let settle = 0;
  await fresh();
  for (const x of [420, 1000, 1640, 2000, 2280, 2700, 3180, 3500, 4500, 4850]) {
    const dir = Math.sign(x - me.x);
    for (let i = 0; i < 4000 && (x - me.x) * dir > 0; i++) await step(dir);
    let s = 0; let last = 0; let a = me.x; let b = you.x;
    for (; s < 90; s++) { await step(); if (me.x !== a || you.x !== b) last = s + 1; a = me.x; b = you.x; }
    if (x !== 4500) settle = Math.max(settle, last / 60);
    a = me.x; b = you.x; await run(60, 0, false, 1 / 30);
    worst = Math.max(worst, Math.abs(me.x - a), Math.abs(you.x - b));
  }
  check('a minute idle in ten places: nobody moves', worst === 0, worst);
  check('at rest soon after letting go', settle <= 0.55, `${settle.toFixed(2)} s`);

  // Ten minutes of nonsense at uneven frame rates.
  let seed = 9; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  await fresh(); let bad = ''; let endings = 0; let far = 0;
  for (let t = 0, w = 0, left = 0; t < 600 && !bad;) {
    const dt = 0.008 + r() * 0.042; t += dt; left -= dt;
    if (left < 0) { left = r() * 4; w = r() < 0.5 ? 1 : r() < 0.6 ? -1 : 0; }
    await step(w, r() < 0.04, dt);
    if (!finite() || me.x < PLACE.start - 181 || me.x > PLACE.homeDoor + 31) bad = `x ${me.x} ${you.x}`;
    far = Math.max(far, Math.abs(me.x - you.x));
    if (rig.ui.again) { endings++; const g = rig.ui.again; rig.ui.again = null; g(); }
  }
  check('ten minutes of random input', !bad && far < 520, bad || `endings ${endings}, furthest apart ${Math.round(far)}`);
  await fresh(); await goTo(700); check('still well afterwards', Math.abs(me.x - you.x) < 50);
  return out.join('\n');
})()
