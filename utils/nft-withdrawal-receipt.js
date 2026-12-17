'use strict';

const { canonicalTokenIdentifier } = require('./esdt-transfer-outcome');

const HASH = /^[0-9a-f]{64}$/i;
const NFT = /^[a-z0-9]+-[0-9a-f]{6}-[0-9a-f]+$/i;

function assetKey(identifier, amount) {
  if (!NFT.test(String(identifier || '')) || !/^[0-9]+$/.test(String(amount || ''))) return null;
  const quantity = BigInt(amount);
  if (quantity <= 0n) return null;
  return canonicalTokenIdentifier(identifier) + ':' + quantity.toString();
}

function expectedAssets(record) {
  const assets = record.effectPayload && record.effectPayload.assets;
  const rows = String(record.tokenIdentifier).startsWith('bulk:')
    ? (Array.isArray(assets) ? assets : [])
    : [{ tokenIdentifier: record.tokenIdentifier, quantity: record.amountRaw }];
  const keys = rows.map(row => assetKey(row.tokenIdentifier || row.identifier, row.quantity));
  if (!keys.length || keys.some(key => key == null)) return null;
  const total = rows.reduce((sum, row) => sum + BigInt(row.quantity), 0n);
  if (total.toString() !== String(record.amountRaw)) return null;
  return keys.sort();
}

function addressEqual(a, b) {
  return typeof a === 'string' && typeof b === 'string' && a.length > 0 && a.toLowerCase() === b.toLowerCase();
}

function exactList(expected, actual) {
  return actual.length === expected.length && actual.sort().every((key, index) => key === expected[index]);
}

// A transaction's top-level receiver is the sender for ESDTNFTTransfer.
// The actual beneficiary and transferred assets must be verified from
// the decoded action AND successful transfer operations.
function verifyNftReceipt(record, hash, tx) {
  if (!HASH.test(hash) || !tx || tx.txHash !== hash || !['success', 'fail', 'invalid'].includes(tx.status) ||
      !addressEqual(tx.sender, record.senderWallet)) return null;
  const dispatchedMs = Date.parse(record.dispatchedAt);
  const timestampMs = Number(tx.timestampMs || Number(tx.timestamp) * 1000);
  // Prevent an older, otherwise identical transfer being used as this receipt.
  // Chain timestamps have second-level precision and minor clock skew.
  if (!Number.isFinite(dispatchedMs) || !Number.isFinite(timestampMs) || timestampMs < dispatchedMs - 5000) return null;
  const expected = expectedAssets(record);
  const action = tx.action && tx.action.arguments;
  if (!expected || !action || !addressEqual(action.receiver, record.recipientWallet) ||
      !Array.isArray(action.transfers) || !exactList(expected, action.transfers.map(item => assetKey(item.identifier, item.value)))) return null;
  if (tx.status !== 'success') {
    return { outcome: 'failed', authoritativeNonPayment: true, ownedTxHash: hash,
      errorCode: 'NFT_EXECUTION_FAILED', errorMessage: 'The original NFT transaction failed on-chain.' };
  }
  const operations = Array.isArray(tx.operations) ? tx.operations : [];
  if (operations.some(item => item.action === 'signalError' || item.identifier === 'signalError')) return null;
  const transfers = operations.filter(item => item.action === 'transfer' && item.type === 'nft');
  if (transfers.some(item => !addressEqual(item.sender, record.senderWallet) || !addressEqual(item.receiver, record.recipientWallet)) ||
      !exactList(expected, transfers.map(item => assetKey(item.identifier, item.value)))) return null;
  return { outcome: 'confirmed', ownedTxHash: hash, nonce: tx.nonce == null ? null : String(tx.nonce) };
}

async function verifyNftChainReceipt(record, hash, fetchImpl = globalThis.fetch) {
  if (!HASH.test(String(hash || '')) || typeof fetchImpl !== 'function') return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetchImpl('https://api.multiversx.com/transactions/' + hash + '?withResults=true', { signal: controller.signal });
    if (!response.ok) return null;
    return verifyNftReceipt(record, hash, await response.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { verifyNftReceipt, verifyNftChainReceipt };
