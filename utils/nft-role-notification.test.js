const assert = require('node:assert/strict');
const test = require('node:test');
const { EmbedBuilder } = require('discord.js');
const {
  ALLOWED_MENTIONS, buildRoleChangeEmbed, formatMemberChange, requirementLabel
} = require('./nft-role-notification');

const role = { id: '123456789012345678', name: 'Collector' };
const rule = {
  id: 'internal-rule-uuid',
  matchMode: 'any',
  minCountPerCollection: 50,
  eligibilityMode: 'wallet_or_va'
};
const userId = '234567890123456789';
const collectionTickers = ['EMP-897b49'];

function notice(granted, w, v) {
  const member = formatMemberChange({
    ...rule, userId, granted, collectionTickers, walletFetched: true,
    wCounts: { 'emp-897b49': w }, vaCounts: { 'EMP-897b49': v },
    combinedCounts: { 'EMP-897b49': w + v },
    walletAddress: 'erd1-not-for-notifications',
    guildSnowflakeId: '345678901234567890'
  });
  return new EmbedBuilder(buildRoleChangeEmbed({
    role, rule, granted, members: [member]
  })).toJSON();
}

test('grants show the role, member, threshold, and combined holdings', () => {
  const embed = notice(true, 37, 13);
  assert.equal(embed.title, 'Role granted: Collector');
  assert.equal(embed.color, 0x57f287);
  assert.match(embed.description, /<@234567890123456789>/);
  assert.match(embed.description, /✓ `EMP-897b49` · \*\*50 \/ 50\*\* \(37 wallet \+ 13 VA\)/);
  assert.doesNotMatch(JSON.stringify(embed), /internal-rule-uuid|123456789012345678|erd1-|345678901234567890|OOX|Supabase/);
  assert.deepEqual(ALLOWED_MENTIONS, { parse: [] });
});

test('removals clearly show the shortfall', () => {
  const embed = notice(false, 36, 13);
  assert.equal(embed.title, 'Role removed: Collector');
  assert.equal(embed.color, 0xed4245);
  assert.match(embed.description, /✗ `EMP-897b49` · \*\*49 \/ 50\*\* \(36 wallet \+ 13 VA\)/);
});

test('a VA-qualified member does not show an unverified wallet as zero', () => {
  const message = formatMemberChange({
    ...rule, granted: true, userId, collectionTickers, vaPass: true, walletFetched: false,
    vaCounts: { 'EMP-897b49': 55 }
  });
  assert.match(message, /55 \/ 50.*Virtual Account/);
  assert.doesNotMatch(message, /wallet/i);
});

test('wallet-only and both-required rules label the holdings correctly', () => {
  const opts = {
    ...rule, granted: false, userId, collectionTickers, matchMode: 'all',
    wCounts: { 'EMP-897b49': 51 }, vaCounts: { 'EMP-897b49': 49 }
  };
  assert.match(formatMemberChange({ ...opts, eligibilityMode: 'wallet_only' }), /51 \/ 50.*wallet/);
  assert.match(formatMemberChange({ ...opts, eligibilityMode: 'wallet_and_va' }), /✗.*Wallet.*51 \/ 50.*VA.*49 \/ 50/);
  assert.match(requirementLabel(opts), /every collection/);
});

test('long rules prioritize useful collections and respect embed limits', () => {
  const rows = Array.from({ length: 100 }, (_, i) => 'Very-long-collection-' + String(i).repeat(35));
  const member = formatMemberChange({
    ...rule, granted: true, eligibilityMode: 'va_only', userId, collectionTickers: rows,
    vaCounts: { [rows.at(-1)]: 50 }
  });
  const embed = new EmbedBuilder(buildRoleChangeEmbed({
    role: { name: 'x'.repeat(400) }, rule, granted: true,
    members: [member, member, member], page: 2, pageCount: 8
  })).toJSON();
  assert.match(member.split('\n')[1], /^✓/);
  assert.match(member, /\+96 more collections/);
  assert.ok(embed.title.endsWith('2/8'));
  assert.ok(embed.title.length <= 256);
  assert.ok(embed.description.length <= 4096);
});
