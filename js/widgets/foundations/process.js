// Process-level widgets: V-model, Beizer maturity ladder, test-case anatomy.
import { h, clear, frame, btn, store, defineWidget } from './util.js';

// ------------------------------------------------------------------ V-model
const V_LEVELS = [
  { id: 'acceptance', dev: 'Requirements analysis', test: 'Acceptance testing', against: 'the requirements — what users actually need',
    who: 'Users or people with strong domain knowledge.', fault: 'The software works “correctly” but solves the wrong problem: a misunderstood need, a missing feature, an unusable workflow.',
    example: 'A clinic’s booking system that never lets a patient book for a family member — a perfectly coded misunderstanding.' },
  { id: 'system', dev: 'Architectural design', test: 'System testing', against: 'the architectural design and system specification',
    who: 'Usually a separate test team, not the programmers.', fault: 'Design and specification problems that only appear when the whole assembled system runs. A very expensive place to hunt low-level faults.',
    example: 'Ariane 5 (1996): a reused guidance function, correct for Ariane 4’s flight path, hit an unhandled conversion exception on Ariane 5’s trajectory. The system tests that would have revealed it were hard to run and were skipped.' },
  { id: 'integration', dev: 'Subsystem design', test: 'Integration testing', against: 'the subsystem design: do module interfaces agree?',
    who: 'Usually the development team.', fault: 'Two modules that each work, but make inconsistent assumptions about the data they exchange.',
    example: 'NASA’s 1999 Mars mission: one module produced thruster data in English units, the receiving module expected metric. A classic integration fault.' },
  { id: 'module', dev: 'Detailed design', test: 'Module testing', against: 'the detailed design of one module (a class, file or package), in isolation',
    who: 'Usually the programmer.', fault: 'Units inside a module that disagree with each other or corrupt the module’s shared data structures.',
    example: 'A Stack class whose push and pop each work alone, but pop forgets to decrement the size field that isEmpty relies on.' },
  { id: 'unit', dev: 'Implementation', test: 'Unit testing', against: 'the implementation of one unit (a method / function)',
    who: 'The programmer, often with a tool such as JUnit.', fault: 'Low-level coding faults: wrong loop bounds, wrong operator, wrong initial value.',
    example: 'The 1994 Pentium division bug: a loop stopped too early and left 5 entries of a 1,066-entry table empty. Almost any unit-level coverage criterion would have caught it; millions of system-level tests did not.' },
];

function mountV(el, config, ctx) {
  const root = frame(el, 'v', config.try || 'click a level of the V. Each development step on the left is paired with the test level on the right that checks it — and each level is good at catching a different kind of fault.', ctx);
  let sel = V_LEVELS.some((l) => l.id === config.select) ? config.select : null;
  const grid = h('div', { class: 'w-fnd-vgrid', role: 'list' });
  const info = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  root.append(grid, info);
  function render() {
    clear(grid); clear(info);
    V_LEVELS.forEach((l, i) => {
      const row = h('button', {
        type: 'button', role: 'listitem', class: 'w-fnd-vrow' + (sel === l.id ? ' w-fnd-vsel' : ''),
        style: { '--i': String(i) }, 'aria-pressed': sel === l.id ? 'true' : 'false',
        on: { click: () => { sel = l.id; render(); } },
      }, h('span', { class: 'w-fnd-vdev', text: l.dev }), h('span', { class: 'w-fnd-vlink', 'aria-hidden': 'true', text: '⟷' }), h('span', { class: 'w-fnd-vtest', text: l.test }));
      grid.append(row);
    });
    const l = V_LEVELS.find((x) => x.id === sel);
    if (!l) { info.append(h('p', { class: 'w-fnd-muted', text: 'Time flows down the left arm (building) and up the right arm (testing). Tests for every level can be designed as soon as its left-hand artifact exists.' })); return; }
    info.append(
      h('p', { html: `<b>${l.test}</b> assesses the software against <b>${l.against}</b>.` }),
      h('p', { html: `<b>Who:</b> ${l.who}` }),
      h('p', { html: `<b>Typical faults found:</b> ${l.fault}` }),
      h('p', { class: 'w-fnd-note', html: `<b>Example:</b> ${l.example}` }),
    );
  }
  render();
  return { destroy() { clear(el); } };
}

// ------------------------------------------------------------------ Beizer maturity ladder
const LEVELS = [
  { n: 0, goal: 'There is no difference between testing and debugging.', q: '“Does it run on the inputs I tried?”', problem: 'Doesn’t separate wrong behaviour (failure) from the mistake inside the code (fault). Gives almost no help toward reliable or safe software.' },
  { n: 1, goal: 'Testing shows that the software works.', q: '“Can I show it’s correct?”', problem: 'Correctness is practically impossible to demonstrate. If no test fails — good software or bad tests? No stopping rule; the test manager cannot say how much testing remains.' },
  { n: 2, goal: 'Testing shows that the software does not work.', q: '“Can I make it fail?”', problem: 'A negative goal that sets testers against developers. And if nothing fails, are we done, or just weak?' },
  { n: 3, goal: 'Testing reduces the risk of using the software.', q: '“How much risk is left, and is it acceptable?”', problem: 'Accepts that testing shows presence, not absence, of failures. Testers and developers now share one goal: lower risk.' },
  { n: 4, goal: 'Testing is a mental discipline that helps all IT professionals build higher-quality software.', q: '“How do we build quality in?”', problem: 'Testers become quality leaders who train developers — like a spell-checker whose real value is that you learn to spell.' },
];
const STATEMENTS = [
  { s: 'It compiled and printed the right answer for the instructor’s sample input, so it’s tested.', n: 0 },
  { s: 'When something goes wrong I just poke at the code until it stops going wrong — that’s my testing.', n: 0 },
  { s: 'All 300 tests pass, which proves the release is correct.', n: 1 },
  { s: 'I measure my week by how many defects I found in the developers’ code.', n: 2 },
  { s: 'We test the payment path hardest because a failure there would cost us the most.', n: 3 },
  { s: 'Our test leads run workshops so developers write code that is easier to test and less fault-prone.', n: 4 },
];

function mountLadder(el, config, ctx) {
  const st = store(ctx);
  const root = frame(el, 'ladder', config.try || 'click a rung to see its mindset, then classify the statements below. Which level is your team at?', ctx);
  let sel = Number.isInteger(config.select) ? config.select : null;
  const ladder = h('div', { class: 'w-fnd-ladder' });
  const info = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  const quiz = h('div', { class: 'w-fnd-quiz' });
  root.append(ladder, info);
  if (config.quiz !== false) root.append(quiz);
  function renderLadder() {
    clear(ladder); clear(info);
    [...LEVELS].reverse().forEach((l) => {
      ladder.append(h('button', {
        type: 'button', class: 'w-fnd-rung' + (sel === l.n ? ' w-fnd-vsel' : ''), 'aria-pressed': sel === l.n ? 'true' : 'false',
        style: { '--i': String(l.n) }, on: { click: () => { sel = l.n; renderLadder(); } },
      }, h('b', { text: `Level ${l.n}` }), ' ', l.goal));
    });
    const l = LEVELS.find((x) => x.n === sel);
    if (l) info.append(h('p', { html: `<b>Question this level asks:</b> ${l.q}` }), h('p', { html: l.problem }));
  }
  let idx = st.get('idx', 0) % STATEMENTS.length;
  let score = st.get('score', 0);
  function renderQuiz() {
    clear(quiz);
    const item = STATEMENTS[idx];
    const fb = h('p', { class: 'w-fnd-summary', 'aria-live': 'polite' });
    quiz.append(h('p', { html: `<b>Which level?</b> “${item.s}”` }));
    const row = h('div', { class: 'w-fnd-row' });
    LEVELS.forEach((l) => row.append(btn(String(l.n), () => {
      const right = l.n === item.n;
      if (right) { score++; st.set('score', score); }
      fb.innerHTML = right ? `<span class="w-fnd-ok-text">Yes — level ${item.n}.</span> ${LEVELS[item.n].goal}` : `<span class="w-fnd-bad-text">Not quite.</span> This sounds like level ${item.n}: ${LEVELS[item.n].goal}`;
      sel = item.n; renderLadder();
    }, 'w-fnd-chip')));
    row.append(btn('Next statement ▶', () => { idx = (idx + 1) % STATEMENTS.length; st.set('idx', idx); renderQuiz(); }));
    quiz.append(row, fb, h('p', { class: 'w-fnd-muted', text: `Statement ${idx + 1} of ${STATEMENTS.length} · correct so far: ${score}` }));
  }
  renderLadder();
  if (config.quiz !== false) renderQuiz();
  return { destroy() { clear(el); } };
}

// ------------------------------------------------------------------ Test-case anatomy
const ROLES = [
  { id: 'prefix', label: 'Prefix values', tip: 'put the software into the state where it can accept the test' },
  { id: 'values', label: 'Test case values', tip: 'the inputs that actually exercise the behaviour under test' },
  { id: 'expected', label: 'Expected result', tip: 'what a correct program would produce' },
  { id: 'verify', label: 'Verification values', tip: 'postfix inputs needed to see the result' },
  { id: 'exit', label: 'Exit commands', tip: 'postfix inputs that end the test / restore a stable state' },
];
const SCENARIOS = {
  lock: {
    title: 'Testing “a smart door lock opens with the right PIN”',
    lines: [
      { code: 'lock.powerOn();', role: 'prefix', why: 'The lock must be awake before it will accept a PIN.' },
      { code: 'lock.setPin("4321");', role: 'prefix', why: 'Configures the state the test needs: a known PIN.' },
      { code: 'lock.enter("4321");', role: 'values', why: 'This is the input whose effect we are testing.' },
      { code: 'String shown = lock.status();', role: 'verify', why: 'Entering a PIN prints nothing; we must ask the lock for its status to observe the result.' },
      { code: '"UNLOCKED"', role: 'expected', why: 'What a correct lock reports after the right PIN.' },
      { code: 'lock.relock(); lock.powerOff();', role: 'exit', why: 'Returns the device to a stable state so the next test starts clean.' },
    ],
    junit: (r) => `@Test\npublic void rightPinUnlocks() {\n  SmartLock lock = new SmartLock();\n  ${r.prefix.join('\n  ')}          // prefix values\n  ${r.values.join('\n  ')}              // test case values\n  ${r.verify.join('\n  ')}    // verification value\n  assertEquals(${r.expected.join(', ')}, shown); // expected result\n  ${r.exit.join('\n  ')}  // exit commands\n}`,
  },
  stack: {
    title: 'Testing “pop returns the most recently pushed item” on a bounded stack',
    lines: [
      { code: 'BoundedStack s = new BoundedStack(3);', role: 'prefix', why: 'Creates the object under test.' },
      { code: 's.push("a");', role: 'prefix', why: 'Puts the stack into a non-empty state, so that the interesting behaviour is reachable.' },
      { code: 's.push("b");', role: 'values', why: 'The pushes whose ordering effect we are checking (one could argue push("a") is also a test value — prefixes and values blur at the edges).' },
      { code: 'String top = s.pop();', role: 'verify', why: 'pop is how we observe what the stack holds.' },
      { code: '"b"', role: 'expected', why: 'Last in, first out.' },
      { code: 's.clear();', role: 'exit', why: 'Leaves the object in a clean state (matters when objects are shared between tests).' },
    ],
    junit: (r) => `@Test\npublic void popReturnsLastPushed() {\n  ${r.prefix.join('\n  ')}   // prefix values\n  ${r.values.join('\n  ')}                         // test case values\n  ${r.verify.join('\n  ')}              // verification value\n  assertEquals(${r.expected.join(', ')}, top);         // expected result\n  ${r.exit.join('\n  ')}                         // exit command\n}`,
  },
};

function mountAnatomy(el, config, ctx) {
  const sc = SCENARIOS[config.scenario || 'lock'];
  if (!sc) throw new Error(`Unknown scenario "${config.scenario}" (use ${Object.keys(SCENARIOS).join(' / ')})`);
  const root = frame(el, 'anat', config.try || 'for each line, choose which part of the test case it is. Then press <b>Check</b> and read the explanations.', ctx);
  const picks = {};
  root.append(h('p', { html: `<b>${sc.title}</b>` }));
  const legend = h('ul', { class: 'w-fnd-legend' }, ROLES.map((r) => h('li', {}, h('span', { class: `w-fnd-role w-fnd-role-${r.id}`, text: r.label }), ' — ', r.tip)));
  const list = h('div', { class: 'w-fnd-anatlist' });
  const result = h('div', { class: 'w-fnd-info', 'aria-live': 'polite' });
  root.append(legend, list, h('div', { class: 'w-fnd-row' }, btn('Check', check, 'w-fnd-primary'), btn('Show answer', () => { sc.lines.forEach((l, i) => { picks[i] = l.role; }); renderList(); check(); }), btn('Reset', () => { Object.keys(picks).forEach((k) => delete picks[k]); clear(result); renderList(); })), result);
  function renderList() {
    clear(list);
    sc.lines.forEach((l, i) => {
      const sel = h('select', { class: 'w-fnd-select', 'aria-label': `Role of ${l.code}`, on: { change: (e) => { picks[i] = e.target.value; renderList(); } } },
        h('option', { value: '', text: '— choose —' }), ROLES.map((r) => h('option', { value: r.id, text: r.label, selected: picks[i] === r.id })));
      list.append(h('div', { class: 'w-fnd-anatrow' + (picks[i] ? ` w-fnd-role-bg-${picks[i]}` : '') }, h('code', { text: l.code }), sel));
    });
  }
  function check() {
    clear(result);
    let right = 0;
    const ul = h('ul', { class: 'w-fnd-checklist' });
    sc.lines.forEach((l, i) => {
      const ok = picks[i] === l.role;
      if (ok) right++;
      ul.append(h('li', { class: ok ? 'w-fnd-done' : 'w-fnd-wrong' }, h('span', { class: 'w-fnd-check', text: ok ? '✓' : '✗' }), ' ', h('code', { text: l.code }), ` → ${ROLES.find((r) => r.id === l.role).label}. `, h('span', { class: 'w-fnd-muted', text: l.why })));
    });
    result.append(h('p', { html: `<b>${right} / ${sc.lines.length}</b> correct.` }), ul);
    if (right === sc.lines.length) {
      const r = {}; ROLES.forEach((x) => { r[x.id] = sc.lines.filter((l) => l.role === x.id).map((l) => l.code); });
      result.append(h('p', { text: 'Assembled as an executable test script (JUnit):' }), h('pre', { class: 'w-fnd-pre w-fnd-small', text: sc.junit(r) }));
    }
  }
  renderList();
  return { destroy() { clear(el); } };
}

export const vModel = defineWidget({ type: 'fnd-v-model', title: 'V-model: testing levels', demo: { select: 'unit' }, mount: mountV });
export const maturity = defineWidget({ type: 'fnd-maturity-ladder', title: 'Beizer’s test-process maturity ladder', demo: {}, mount: mountLadder });
export const anatomy = defineWidget({ type: 'fnd-test-anatomy', title: 'Anatomy of a test case', demo: { scenario: 'lock' }, mount: mountAnatomy });
