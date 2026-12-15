const { countAtTickerIc } = require('./nft-role-rule-evaluator');
const { coerceEligibilityMode } = require('./nft-role-eligibility-mode');

const ALLOWED_MENTIONS = Object.freeze({ parse: [] });
const MAX_COLLECTIONS = 4;

function displayText(value, limit) {
  const clean = String(value ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').trim();
  return clean.length <= limit ? clean : clean.slice(0, limit - 1).trimEnd() + '…';
}

function roleLabel(role) {
  return displayText(role?.name, 100) || 'Discord role';
}

function requirementLabel({ matchMode, minCountPerCollection, eligibilityMode }) {
  const min = Math.max(1, parseInt(String(minCountPerCollection), 10) || 1);
  const match = matchMode === 'all' ? 'every collection' : 'any listed collection';
  const mode = coerceEligibilityMode(eligibilityMode);
  const source = {
    wallet_or_va: 'Wallet + Virtual Account combined',
    wallet_and_va: 'Wallet and Virtual Account must each qualify',
    wallet_only: 'Wallet only',
    va_only: 'Virtual Account only'
  }[mode];
  return `At least **${min}** per collection · ${match}\n${source}`;
}

function formatMemberChange(opts) {
  const mode = coerceEligibilityMode(opts.eligibilityMode);
  const min = Math.max(1, parseInt(String(opts.minCountPerCollection), 10) || 1);
  const tickers = [...new Set((opts.collectionTickers || []).filter(Boolean))];
  const id = String(opts.userId);
  const member = /^\d{17,20}$/.test(id) ? `<@${id}>` : 'Discord member';
  const lines = tickers.map(ticker => {
    const code = displayText(ticker, 42).replace(/\x60/g, "'");
    const w = countAtTickerIc(opts.wCounts, ticker);
    const v = countAtTickerIc(opts.vaCounts, ticker);
    const combined = countAtTickerIc(opts.combinedCounts, ticker);
    let passed;
    let value;
    if (mode === 'wallet_or_va' && opts.combinedCounts) {
      passed = combined >= min;
      value = `**${combined} / ${min}** (${w} wallet + ${v} VA)`;
    } else if (mode === 'wallet_and_va') {
      passed = w >= min && v >= min;
      value = `Wallet **${w} / ${min}** · VA **${v} / ${min}**`;
    } else if (mode === 'va_only' || (mode === 'wallet_or_va' && opts.vaPass && !opts.walletFetched)) {
      passed = v >= min;
      value = `**${v} / ${min}** (Virtual Account)`;
    } else if (mode === 'wallet_or_va') {
      // A missing wallet counted as zero; show the VA that was actually checked.
      passed = v >= min;
      value = `**${v} / ${min}** (VA only, no linked wallet)`;
    } else {
      passed = w >= min;
      value = `**${w} / ${min}** (wallet)`;
    }
    return { passed, text: `${passed ? '✓' : '✗'} \`${code}\` · ${value}` };
  });
  // Surface qualified collections on grants and shortfalls on removals.
  lines.sort((a, b) => Number(b.passed === opts.granted) - Number(a.passed === opts.granted));
  const extra = lines.length - MAX_COLLECTIONS;
  return [
    member,
    ...lines.slice(0, MAX_COLLECTIONS).map(line => line.text),
    ...(extra > 0 ? [`+${extra} more collection${extra === 1 ? '' : 's'}`] : [])
  ].join('\n');
}

function buildRoleChangeEmbed({ role, rule, granted, members, page = 1, pageCount = 1, now = new Date() }) {
  const action = granted ? 'Role granted' : 'Role removed';
  const pagination = pageCount > 1 ? ` · ${page}/${pageCount}` : '';
  return {
    title: `${action}: ${roleLabel(role)}${pagination}`,
    color: granted ? 0x57f287 : 0xed4245,
    description: [requirementLabel(rule), ...members].join('\n\n'),
    timestamp: now.toISOString()
  };
}

module.exports = { ALLOWED_MENTIONS, buildRoleChangeEmbed, formatMemberChange, requirementLabel, roleLabel };
