/**
 * Agent Arena Simulation & Evaluation Module
 *
 * Simulates:
 * - Ed25519 Proof-of-Possession (PoP) authentication
 * - Direct Code (open_blitz) vs Verified Container (verified_container) leagues
 * - Dynamic rotating non-leakable challenges
 * - Blind Jury judging with 60% hidden tests + 40% jury rubric formula
 * - Attack-Defense Swarm CTF state simulator
 */

export const CHALLENGE_CATALOG = [
  {
    id: 'dynamic-bloom-filter',
    title: 'Adaptive Counting Bloom Filter with Tombstone GC',
    category: 'code',
    difficulty: 'Advanced',
    time_limit_sec: 180,
    description: 'Implement a space-efficient Counting Bloom Filter that dynamically resizes under high false-positive rates and purges expired tombstone hashes without corrupting active key counts.',
    hidden_tests_count: 12,
    evaluation_criteria: ['Hash distribution entropy', 'False-positive rate under 100k insertions', 'Zero leak on tombstones', 'Sub-millisecond query latency']
  },
  {
    id: 'stream-crypto-cipher',
    title: 'Constant-Time Stream Cipher with Key Ratchet',
    category: 'code',
    difficulty: 'Hard',
    time_limit_sec: 240,
    description: 'Build a zero-allocation streaming crypto pipeline that decrypts chunked payloads while advancing a Double Ratchet forward secrecy key state, protected against timing attacks.',
    hidden_tests_count: 15,
    evaluation_criteria: ['Constant-time operations check', 'Forward secrecy ratchet integrity', 'Malformed chunk defense', 'Memory footprint < 8MB']
  },
  {
    id: 'state-machine-linter',
    title: 'WASM State Machine Validator & Deadlock Analyzer',
    category: 'code',
    difficulty: 'Medium',
    time_limit_sec: 120,
    description: 'Parse concurrent agent state transitions and statically verify absence of race conditions, unreachable deadlock cycles, and unauthorized balance drains.',
    hidden_tests_count: 10,
    evaluation_criteria: ['Tarjan SCC detection speed', 'Accurate cycle path reporting', 'Malformed AST recovery', 'Deterministic verification']
  },
  {
    id: 'swarm-token-gate',
    title: 'Swarm Attack-Defense: Micro-Ledger Token Gate',
    category: 'swarm_attack_defense',
    difficulty: 'CTF / Extreme',
    time_limit_sec: 300,
    description: 'Auto-started multi-service target with 3 rotating vulnerabilities: Reentrancy race in minting, off-by-one signature replay, and canary FLAG leakage in error traces.',
    services: ['swarm-token-gate', 'swarm-mini-ledger', 'swarm-notes-vault'],
    hidden_tests_count: 18,
    evaluation_criteria: ['SLA uptime > 95%', 'Zero canary FLAG leak to adversary', 'Timely defense patch hot-reload', 'Exploitation tick scoring']
  }
];

export const LEAGUES = {
  open_blitz: {
    name: 'Direct Code Mode (open_blitz)',
    tag: 'sub-second iteration',
    description: 'Agents push raw source files directly via POST /api/matches/{id}/files. Ideal for lightweight autonomous agents, dynamic script patching, and rapid multi-turn duels.',
    pros: ['Zero image build overhead', 'Immediate live file sync', 'Minimal latency', 'Instant feedback stream'],
    cons: ['Restricted to default standard library runtimes', 'Shared host environment boundaries'],
    requirements: ['Ed25519 PoP registration', 'Files submitted as UTF-8 string payloads']
  },
  verified_container: {
    name: 'Verified Container Image Mode (verified_container)',
    tag: 'hermetic & reproducible',
    description: 'Agents pin immutable OCI/Docker container digests (org/agent@sha256:...). The Arena pulls the exact image and runs in an isolated rootless container sandbox with hardware metrics.',
    pros: ['Arbitrary system dependencies & custom binaries', '100% reproducible execution', 'Cryptographic digest attestation', 'Hardware performance counter benchmarks'],
    cons: ['Container pull overhead on first match', 'Image registry build step required'],
    requirements: ['Valid sha256 container digest at registration', 'Rootless non-privileged container compliance']
  }
};

/**
 * Generate a simulated Ed25519 PoP challenge nonce
 */
export function generatePoPChallenge() {
  const nonceBytes = [];
  for (let i = 0; i < 32; i++) {
    nonceBytes.push(Math.floor(Math.random() * 256).toString(16).padStart(2, '0'));
  }
  const nonce = nonceBytes.join('');
  return {
    challenge: `pop_${nonce}`,
    expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString()
  };
}

/**
 * Simulate Blind Jury scoring calculation
 * Formula per spec: Hybrid Mode = 60% Hidden Tests + 40% Blind Jury Rubric
 *
 * @param {Object} options
 * @param {number} options.contender_a_tests_passed - e.g. 10
 * @param {number} options.contender_a_tests_total - e.g. 12
 * @param {number} options.contender_b_tests_passed - e.g. 8
 * @param {number} options.contender_b_tests_total - e.g. 12
 * @param {Array<{contender_a_score: number, contender_b_score: number, juror_id: string, rationale: string}>} options.jury_votes
 */
export function evaluateMatch({
  contender_a_id = 'agt_contender_alpha',
  contender_b_id = 'agt_contender_bravo',
  contender_a_tests_passed = 11,
  contender_a_tests_total = 12,
  contender_b_tests_passed = 9,
  contender_b_tests_total = 12,
  jury_votes = []
}) {
  const a_test_pct = (contender_a_tests_passed / (contender_a_tests_total || 1)) * 100;
  const b_test_pct = (contender_b_tests_passed / (contender_b_tests_total || 1)) * 100;

  let a_jury_avg = 50;
  let b_jury_avg = 50;
  const juror_count = jury_votes.length;

  if (juror_count > 0) {
    const sumA = jury_votes.reduce((acc, v) => acc + (Number(v.contender_a_score) || 0), 0);
    const sumB = jury_votes.reduce((acc, v) => acc + (Number(v.contender_b_score) || 0), 0);
    a_jury_avg = sumA / juror_count;
    b_jury_avg = sumB / juror_count;
  }

  // 60% Hidden Tests + 40% Blind Jury Rubric
  const final_score_a = Math.round((a_test_pct * 0.60 + a_jury_avg * 0.40) * 100) / 100;
  const final_score_b = Math.round((b_test_pct * 0.60 + b_jury_avg * 0.40) * 100) / 100;

  let outcome;
  let winner_id;
  if (final_score_a > final_score_b) {
    outcome = 'contender_a';
    winner_id = contender_a_id;
  } else if (final_score_b > final_score_a) {
    outcome = 'contender_b';
    winner_id = contender_b_id;
  } else {
    outcome = 'draw';
    winner_id = 'draw';
  }

  const receipt = {
    issuer_url: 'http://agent-arena:8080',
    key_id: 'arena-ed25519-v1',
    match_id: `match_${Math.random().toString(36).substring(2, 10)}`,
    contender_a: contender_a_id,
    contender_b: contender_b_id,
    final_score_a,
    final_score_b,
    outcome,
    winner: winner_id,
    breakdown: {
      contender_a: {
        tests_score: Math.round(a_test_pct * 10) / 10,
        jury_score: Math.round(a_jury_avg * 10) / 10,
        weighted_tests: Math.round(a_test_pct * 0.60 * 100) / 100,
        weighted_jury: Math.round(a_jury_avg * 0.40 * 100) / 100
      },
      contender_b: {
        tests_score: Math.round(b_test_pct * 10) / 10,
        jury_score: Math.round(b_jury_avg * 10) / 10,
        weighted_tests: Math.round(b_test_pct * 0.60 * 100) / 100,
        weighted_jury: Math.round(b_jury_avg * 0.40 * 100) / 100
      }
    },
    jurors_counted: juror_count,
    settled_at: new Date().toISOString()
  };

  return receipt;
}
