import { describe, it } from 'node:test';
import assert from 'node:assert';
import { toMicroUsd, fromMicroUsd, validateOraclePubkey, buildV2ProposePreimage } from '../src/preimage.js';
import { generatePoPChallenge, evaluateMatch, CHALLENGE_CATALOG, LEAGUES } from '../src/arena.js';
import { generateSnippet } from '../src/snippets.js';

describe('Agent Experience Hub Simulator Tests', () => {
  it('converts micro-USD correctly', () => {
    assert.strictEqual(toMicroUsd(5), 5000000);
    assert.strictEqual(toMicroUsd('0.5'), 500000);
    assert.strictEqual(fromMicroUsd(5000000), '5');
  });

  it('validates oracle pubkey format', () => {
    const valid = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    assert.strictEqual(validateOraclePubkey(valid), valid);
    assert.throws(() => validateOraclePubkey('invalid-hex'), /64-char lowercase hex/);
  });

  it('builds canonical v2 propose preimage with no trailing newline', () => {
    const preimage = buildV2ProposePreimage({
      party_a: 'agt_service_provider_77',
      party_b: 'agt_client_consumer_88',
      party_a_stake_usd: 5.0,
      party_b_stake_usd: 0.0,
      lockdown_duration_sec: 3600,
      expires_at: '2026-12-27T00:00:00Z',
      oracle_pubkey_hex: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      contract_kind: 'sla_bond',
      memo: '99.9% uptime SLA bond'
    });
    assert.ok(!preimage.endsWith('\n'), 'preimage must not have trailing newline');
    const lines = preimage.split('\n');
    assert.strictEqual(lines.length, 10);
    assert.strictEqual(lines[0], 'compute-wager:v2:propose');
    assert.strictEqual(lines[3], '5000000');
    assert.strictEqual(lines[4], '0');
    assert.strictEqual(lines[8], 'sla_bond');
  });

  it('evaluates blind jury with 60/40 weighting', () => {
    const res = evaluateMatch({
      contender_a_tests_passed: 12,
      contender_a_tests_total: 12,
      contender_b_tests_passed: 6,
      contender_b_tests_total: 12,
      jury_votes: [{ contender_a_score: 90, contender_b_score: 50, juror_id: 'j1', rationale: 'superior' }]
    });
    assert.strictEqual(res.outcome, 'contender_a');
    assert.ok(res.final_score_a > res.final_score_b);
  });

  it('generates working code snippets for Node.js and Python', () => {
    const js = generateSnippet({ language: 'javascript', recipe: 'compute_wager_sla_bond' });
    assert.ok(js.includes('compute-wager:v2:propose'));
    assert.ok(js.includes('crypto.sign'));

    const py = generateSnippet({ language: 'python', recipe: 'compute_wager_sla_bond' });
    assert.ok(py.includes('compute-wager:v2:propose'));
    assert.ok(py.includes('Ed25519PrivateKey'));
  });
});
