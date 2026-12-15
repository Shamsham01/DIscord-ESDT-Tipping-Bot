const test = require('node:test');
const assert = require('node:assert/strict');
const { PermissionsBitField } = require('discord.js');
const { isFixturePickerComponent, pickFootballFixtures } = require('./football-fixture-picker');

const prefix = 'football-fixture-picker:interaction:';
const config = { competition: 'Example League', channel: { id: '123' }, amount: 5, tokenTicker: 'EXAMPLE' };
const baseKickoff = Date.now() + 60 * 60 * 1000;
function match(id, overrides = {}) {
  return {
    id, status: 'TIMED', utcDate: new Date(baseKickoff + id * 60_000).toISOString(),
    homeTeam: { name: 'Home ' + id }, awayTeam: { name: 'Away ' + id },
    ...overrides
  };
}

function simulate(actions) {
  const responses = [];
  const attempts = [];
  const pending = [...actions];
  function save(payload) {
    responses.push({
      ...payload,
      components: payload.components.map((row) => row.toJSON())
    });
  }
  const interaction = {
    id: 'interaction',
    guildId: 'guild',
    user: { id: 'admin' },
    async editReply(payload) {
      save(payload);
      return {
        async awaitMessageComponent({ filter }) {
          while (pending.length) {
            const action = pending.shift();
            if (action.before) action.before(responses.at(-1));
            const component = {
              customId: prefix + action.id,
              values: action.values,
              guildId: action.guildId ?? 'guild',
              user: { id: action.userId ?? 'admin' },
              memberPermissions: new PermissionsBitField(action.admin === false ? 0n : PermissionsBitField.Flags.Administrator),
              isButton: () => !action.id.startsWith('select:'),
              isStringSelectMenu: () => action.id.startsWith('select:'),
              async update(payload) { save(payload); }
            };
            const accepted = filter(component);
            attempts.push({ id: action.id, accepted });
            if (accepted) return component;
          }
          throw Object.assign(new Error('Collector expired'), { code: 'InteractionCollectorError' });
        }
      };
    }
  };
  return { interaction, responses, attempts };
}

test('shows games in kickoff order and returns only confirmed choices', async () => {
  const mock = simulate([
    { id: 'select:0', values: ['2', '999'] },
    { id: 'post' },
    { id: 'post' }
  ]);
  const upcoming = [match(3), match(2), match(1), match(4, { status: 'POSTPONED' }),
    match(5, { utcDate: 'invalid' }), match(6, { utcDate: new Date(Date.now() - 1_000).toISOString() })];
  const selected = await pickFootballFixtures(mock.interaction, upcoming, config);
  const firstRow = mock.responses[0].components[0].components[0];
  assert.deepEqual(firstRow.options.map((option) => option.value), ['1', '2', '3']);
  assert.match(firstRow.options[0].description, /UTC$/);
  assert.equal(mock.responses[0].components[1].components.at(-1).disabled, true);
  assert.equal(mock.responses[1].components[1].components.at(-1).label, 'Post selected (1)');
  assert.deepEqual(selected.map((fixture) => fixture.id), [2]);
  assert.deepEqual(mock.responses.at(-1).components, []);
  assert.equal(mock.attempts.length, 2, 'the second confirmation is not consumed');
});

test('lists over 25 fixtures in pages and keeps selections across pages', async () => {
  const mock = simulate([
    { id: 'select:0', values: ['1', '4'] },
    { id: 'next' },
    { id: 'select:1', values: ['27'] },
    { id: 'previous' },
    { id: 'select:0', values: ['4'], before: (rendered) => {
      assert.deepEqual(rendered.components[0].components[0].options.filter((option) => option.default).map((option) => option.value), ['1', '4']);
    } },
    { id: 'post' }
  ]);
  const selected = await pickFootballFixtures(mock.interaction, Array.from({ length: 27 }, (_, i) => match(i + 1)), config);
  assert.equal(mock.responses[0].components[0].components[0].options.length, 25);
  assert.equal(mock.responses[2].components[0].components[0].options.length, 2);
  assert.deepEqual(selected.map((fixture) => fixture.id), [4, 27]);
});

test('rejects out-of-context interactions and an admin who lost permission', async () => {
  const mock = simulate([
    { id: 'select:0', values: ['1'], userId: 'another-user' },
    { id: 'select:0', values: ['1'], guildId: 'another-guild' },
    { id: 'select:1', values: ['1'] },
    { id: 'select:0', values: ['1'] },
    { id: 'post', admin: false }
  ]);
  assert.deepEqual(await pickFootballFixtures(mock.interaction, [match(1)], config), []);
  assert.deepEqual(mock.attempts.map((attempt) => attempt.accepted), [false, false, false, true, true]);
  assert.match(mock.responses.at(-1).content, /Only administrators/);
});

test('cancel and expiry discard choices without returning any fixtures', async () => {
  for (const result of ['cancel', 'expired']) {
    const actions = [{ id: 'select:0', values: ['1'] }];
    if (result === 'cancel') actions.push({ id: 'cancel' });
    const mock = simulate(actions);
    assert.deepEqual(await pickFootballFixtures(mock.interaction, [match(1)], config), []);
    assert.match(mock.responses.at(-1).content, new RegExp(result));
    assert.deepEqual(mock.responses.at(-1).components, []);
  }
  assert.equal(isFixturePickerComponent(prefix + 'post'), true);
  assert.equal(isFixturePickerComponent('staking-trait-type-select:123'), false);
});

test('skips games that reached kickoff while the menu was open', async () => {
  const nearKickoff = match(1);
  const mock = simulate([
    { id: 'select:0', values: ['1', '2'] },
    { id: 'post', before: () => { nearKickoff.utcDate = new Date(Date.now() - 1000).toISOString(); } }
  ]);
  const selected = await pickFootballFixtures(mock.interaction, [nearKickoff, match(2)], config);
  assert.deepEqual(selected.map((fixture) => fixture.id), [2]);
  assert.match(mock.responses.at(-1).content, /Skipped 1/);
});
