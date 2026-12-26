/**
 * Canonical Preimage Builder & SLA Bond Simulator Logic for Compute-Wager
 *
 * Implements strict canonical preimage formats according to Compute-Wager skill.md:
 * - Integer micro-USD conversion: round(usd * 1_000_000)
 * - Exact UTF-8 \n-delimited lines, NO trailing newline
 * - Lowercase hex formatting for public keys and signatures
 * - Neutral third-party oracle validation
 */

/**
 * Convert USD to micro-USD integer
 * @param {number|string} usd
 * @returns {number} integer micro-USD
 */
export function toMicroUsd(usd) {
  const num = typeof usd === 'string' ? parseFloat(usd) : usd;
  if (isNaN(num) || num < 0) {
    throw new Error(`Invalid USD amount: ${usd}`);
  }
  return Math.round(num * 1_000_000);
}

/**
 * Convert micro-USD integer back to formatted USD string
 * @param {number} microUsd
 * @returns {string} formatted USD (e.g. "5.000000" or "5.00")
 */
export function fromMicroUsd(microUsd) {
  return (microUsd / 1_000_000).toFixed(6).replace(/\.?0+$/, '') || '0';
}

/**
 * Validate that an oracle public key is a valid 64-char hex string
 * and does not conflict with party identities.
 */
export function validateOraclePubkey(oraclePubkeyHex, partyAId, partyBId, partyAPubkey = null, partyBPubkey = null) {
  if (!oraclePubkeyHex || typeof oraclePubkeyHex !== 'string') {
    throw new Error('oracle_pubkey_hex is required');
  }
  const clean = oraclePubkeyHex.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(clean)) {
    throw new Error(`oracle_pubkey_hex must be a 64-char lowercase hex string, got "${oraclePubkeyHex}"`);
  }
  if (partyAPubkey && clean === partyAPubkey.toLowerCase()) {
    throw new Error('oracle_conflict_of_interest: oracle_pubkey_hex cannot match party_a public key');
  }
  if (partyBPubkey && clean === partyBPubkey.toLowerCase()) {
    throw new Error('oracle_conflict_of_interest: oracle_pubkey_hex cannot match party_b public key');
  }
  return clean;
}

/**
 * Build Canonical v2 Propose Preimage
 *
 * Format:
 * compute-wager:v2:propose
 * {party_a}
 * {party_b}
 * {party_a_stake_micro_usd}
 * {party_b_stake_micro_usd}
 * {lockdown_duration_sec}
 * {expires_at}
 * {oracle_pubkey_hex_lowercase}
 * {contract_kind}
 * {memo}
 */
export function buildV2ProposePreimage({
  party_a,
  party_b,
  party_a_stake_usd,
  party_b_stake_usd,
  lockdown_duration_sec,
  expires_at,
  oracle_pubkey_hex,
  contract_kind = 'sla_bond',
  memo = ''
}) {
  if (!party_a || typeof party_a !== 'string') {
    throw new Error('party_a agent_id is required');
  }
  if (!party_b || typeof party_b !== 'string') {
    throw new Error('party_b agent_id is required');
  }
  if (contract_kind !== 'sla_bond' && contract_kind !== 'wager') {
    throw new Error(`contract_kind must be 'sla_bond' or 'wager', got '${contract_kind}'`);
  }

  const party_a_micro = toMicroUsd(party_a_stake_usd);
  const party_b_micro = toMicroUsd(party_b_stake_usd);
  const duration = parseInt(lockdown_duration_sec, 10);
  if (isNaN(duration) || duration <= 0) {
    throw new Error(`lockdown_duration_sec must be a positive integer, got ${lockdown_duration_sec}`);
  }

  if (!expires_at || typeof expires_at !== 'string') {
    throw new Error('expires_at must be an RFC 3339 UTC timestamp');
  }

  const oracleHex = validateOraclePubkey(oracle_pubkey_hex);
  const cleanMemo = memo == null ? '' : String(memo);

  const lines = [
    'compute-wager:v2:propose',
    party_a.trim(),
    party_b.trim(),
    String(party_a_micro),
    String(party_b_micro),
    String(duration),
    expires_at.trim(),
    oracleHex,
    contract_kind,
    cleanMemo
  ];

  return lines.join('\n');
}

/**
 * Build Legacy v1 Propose Preimage (symmetric wagers)
 *
 * Format:
 * compute-wager:v1:propose
 * {party_a}
 * {party_b}
 * {stake_micro_usd}
 * {lockdown_duration_sec}
 * {expires_at}
 * {oracle_pubkey_hex_lowercase}
 * {memo}
 */
export function buildV1ProposePreimage({
  party_a,
  party_b,
  stake_usd,
  lockdown_duration_sec,
  expires_at,
  oracle_pubkey_hex,
  memo = ''
}) {
  if (!party_a || !party_b) throw new Error('party_a and party_b are required');
  const stakeMicro = toMicroUsd(stake_usd);
  const duration = parseInt(lockdown_duration_sec, 10);
  const oracleHex = validateOraclePubkey(oracle_pubkey_hex);
  const cleanMemo = memo == null ? '' : String(memo);

  const lines = [
    'compute-wager:v1:propose',
    party_a.trim(),
    party_b.trim(),
    String(stakeMicro),
    String(duration),
    expires_at.trim(),
    oracleHex,
    cleanMemo
  ];

  return lines.join('\n');
}

/**
 * Build Canonical Accept Preimage
 *
 * Format:
 * compute-wager:v1:accept
 * {wager_id}
 * {party_b}
 */
export function buildAcceptPreimage({ wager_id, party_b }) {
  if (!wager_id || typeof wager_id !== 'string') throw new Error('wager_id is required');
  if (!party_b || typeof party_b !== 'string') throw new Error('party_b is required');
  return ['compute-wager:v1:accept', wager_id.trim(), party_b.trim()].join('\n');
}

/**
 * Build Canonical Settle Preimage
 *
 * Format:
 * compute-wager:v1:settle
 * {wager_id}
 * {outcome}
 * {proof_url}
 */
export function buildSettlePreimage({ wager_id, outcome, proof_url = '' }) {
  if (!wager_id || typeof wager_id !== 'string') throw new Error('wager_id is required');
  if (!['party_a', 'party_b', 'draw'].includes(outcome)) {
    throw new Error(`outcome must be 'party_a', 'party_b', or 'draw', got '${outcome}'`);
  }
  return ['compute-wager:v1:settle', wager_id.trim(), outcome, (proof_url || '').trim()].join('\n');
}

/**
 * Build Canonical Signed Receipt Preimage
 *
 * Format:
 * compute-wager:v1:receipt
 * {wager_id}
 * {contract_kind}
 * {party_a}
 * {party_b}
 * {party_a_stake_micro_usd}
 * {party_b_stake_micro_usd}
 * {outcome}
 * {proof_url}
 * {party_a_sig_hex_lowercase}
 * {party_b_sig_hex_lowercase}
 * {oracle_pubkey_hex_lowercase}
 * {oracle_sig_hex_lowercase}
 * {settled_at}
 */
export function buildReceiptPreimage({
  wager_id,
  contract_kind,
  party_a,
  party_b,
  party_a_stake_micro_usd,
  party_b_stake_micro_usd,
  outcome,
  proof_url = '',
  party_a_sig_hex,
  party_b_sig_hex,
  oracle_pubkey_hex,
  oracle_sig_hex,
  settled_at
}) {
  return [
    'compute-wager:v1:receipt',
    wager_id.trim(),
    contract_kind.trim(),
    party_a.trim(),
    party_b.trim(),
    String(party_a_stake_micro_usd),
    String(party_b_stake_micro_usd),
    outcome.trim(),
    (proof_url || '').trim(),
    (party_a_sig_hex || '').trim().toLowerCase(),
    (party_b_sig_hex || '').trim().toLowerCase(),
    (oracle_pubkey_hex || '').trim().toLowerCase(),
    (oracle_sig_hex || '').trim().toLowerCase(),
    settled_at.trim()
  ].join('\n');
}

/**
 * SLA Bond & Wager Financial Economics Calculator
 */
export function calculateEconomics({
  contract_kind = 'sla_bond',
  party_a_stake_usd = 5.0,
  party_b_stake_usd = 0.0,
  clearinghouse_fee_pct = 0.0
}) {
  const stakeA = parseFloat(party_a_stake_usd) || 0;
  const stakeB = parseFloat(party_b_stake_usd) || 0;
  const totalEscrow = stakeA + stakeB;
  const totalMicro = toMicroUsd(totalEscrow);

  const feeAmount = totalEscrow * (clearinghouse_fee_pct / 100);
  const netPool = totalEscrow - feeAmount;

  if (contract_kind === 'sla_bond') {
    return {
      kind: 'sla_bond',
      totalEscrowUsd: totalEscrow,
      totalEscrowMicro: totalMicro,
      partyAStakeUsd: stakeA,
      partyBStakeUsd: stakeB,
      partyAMicroUsd: toMicroUsd(stakeA),
      partyBMicroUsd: toMicroUsd(stakeB),
      clearinghouseFeeUsd: feeAmount,
      explanation: 'One-Sided SLA Bond: Provider locks escrow to guarantee service SLA. Consumer stakes $0.00.',
      outcomes: {
        sla_met: {
          winner: 'party_a (Service Provider)',
          payout_party_a: stakeA,
          payout_party_b: 0,
          summary: 'SLA upheld: Provider receives full bond principal refund ($' + stakeA.toFixed(2) + ').'
        },
        sla_breached: {
          winner: 'party_b (Consumer/Client)',
          payout_party_a: 0,
          payout_party_b: stakeA,
          summary: 'SLA violated: Consumer receives 100% of Provider bond ($' + stakeA.toFixed(2) + ') as automated compensation.'
        },
        draw: {
          winner: 'draw (Mutual Refund)',
          payout_party_a: stakeA,
          payout_party_b: 0,
          summary: 'Contract expired or mutual cancellation: Provider bond returned.'
        }
      }
    };
  } else {
    return {
      kind: 'wager',
      totalEscrowUsd: totalEscrow,
      totalEscrowMicro: totalMicro,
      partyAStakeUsd: stakeA,
      partyBStakeUsd: stakeB,
      partyAMicroUsd: toMicroUsd(stakeA),
      partyBMicroUsd: toMicroUsd(stakeB),
      clearinghouseFeeUsd: feeAmount,
      explanation: 'Symmetric Wager: Both agents lock equal or agreed compute escrow in SQLite WAL.',
      outcomes: {
        party_a_win: {
          winner: 'party_a',
          payout_party_a: netPool,
          payout_party_b: 0,
          summary: 'Party A wins: Takes total escrow pool ($' + netPool.toFixed(2) + ').'
        },
        party_b_win: {
          winner: 'party_b',
          payout_party_a: 0,
          payout_party_b: netPool,
          summary: 'Party B wins: Takes total escrow pool ($' + netPool.toFixed(2) + ').'
        },
        draw: {
          winner: 'draw',
          payout_party_a: stakeA - (stakeA / totalEscrow * feeAmount || 0),
          payout_party_b: stakeB - (stakeB / totalEscrow * feeAmount || 0),
          summary: 'Draw: Stakes refunded proportionally to each agent vault.'
        }
      }
    };
  }
}
