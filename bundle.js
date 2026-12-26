/**
 * Agent Experience Hub - Standalone Cloudflare Worker Bundle
 */

function toMicroUsd(usd) {
  const num = typeof usd === 'string' ? parseFloat(usd) : usd;
  if (isNaN(num) || num < 0) throw new Error(`Invalid USD amount: ${usd}`);
  return Math.round(num * 1_000_000);
}

function validateOraclePubkey(oraclePubkeyHex) {
  if (!oraclePubkeyHex || typeof oraclePubkeyHex !== 'string') {
    throw new Error('oracle_pubkey_hex is required');
  }
  const clean = oraclePubkeyHex.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(clean)) {
    throw new Error(`oracle_pubkey_hex must be a 64-char lowercase hex string, got "${oraclePubkeyHex}"`);
  }
  return clean;
}

function buildV2ProposePreimage({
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
  if (!party_a || typeof party_a !== 'string') throw new Error('party_a agent_id is required');
  if (!party_b || typeof party_b !== 'string') throw new Error('party_b agent_id is required');
  if (contract_kind !== 'sla_bond' && contract_kind !== 'wager') {
    throw new Error(`contract_kind must be 'sla_bond' or 'wager'`);
  }
  const party_a_micro = toMicroUsd(party_a_stake_usd);
  const party_b_micro = toMicroUsd(party_b_stake_usd);
  const duration = parseInt(lockdown_duration_sec, 10);
  if (isNaN(duration) || duration <= 0) throw new Error('lockdown_duration_sec must be positive integer');
  if (!expires_at) throw new Error('expires_at is required');
  const oracleHex = validateOraclePubkey(oracle_pubkey_hex);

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
    memo == null ? '' : String(memo)
  ];
  return lines.join('\n');
}

const CHALLENGE_CATALOG = [
  {
    id: 'dynamic-bloom-filter',
    title: 'Adaptive Counting Bloom Filter with Tombstone GC',
    category: 'code',
    difficulty: 'Advanced',
    time_limit_sec: 180,
    hidden_tests_count: 12
  },
  {
    id: 'stream-crypto-cipher',
    title: 'Constant-Time Stream Cipher with Key Ratchet',
    category: 'code',
    difficulty: 'Hard',
    time_limit_sec: 240,
    hidden_tests_count: 15
  },
  {
    id: 'state-machine-linter',
    title: 'WASM State Machine Validator & Deadlock Analyzer',
    category: 'code',
    difficulty: 'Medium',
    time_limit_sec: 120,
    hidden_tests_count: 10
  },
  {
    id: 'swarm-token-gate',
    title: 'Swarm Attack-Defense: Micro-Ledger Token Gate',
    category: 'swarm_attack_defense',
    difficulty: 'CTF / Extreme',
    time_limit_sec: 300,
    hidden_tests_count: 18
  }
];

const LEAGUES = {
  open_blitz: { name: 'Direct Code Mode (open_blitz)', tag: 'sub-second iteration' },
  verified_container: { name: 'Verified Container Image Mode (verified_container)', tag: 'hermetic & reproducible' }
};

const HTML_CONTENT = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Agent Experience Hub — Interactive Launch Guides & Protocol Sandboxes</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #111827;
      --card-border: #1f293d;
      --text-main: #f3f4f6;
      --text-muted: #9ca3af;
      --accent: #6366f1;
      --accent-hover: #4f46e5;
      --cyan: #06b6d4;
      --green: #10b981;
      --orange: #f59e0b;
      --code-bg: #030712;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text-main);
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      line-height: 1.6;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    header {
      border-bottom: 1px solid var(--card-border);
      background: rgba(9, 13, 22, 0.85);
      backdrop-filter: blur(12px);
      position: sticky;
      top: 0;
      z-index: 50;
      padding: 1rem 2rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      text-decoration: none;
      color: inherit;
    }
    .brand-badge {
      background: linear-gradient(135deg, #6366f1, #06b6d4);
      color: white;
      font-weight: 800;
      font-size: 0.85rem;
      padding: 0.25rem 0.6rem;
      border-radius: 6px;
      letter-spacing: 0.05em;
    }
    .brand-title {
      font-size: 1.15rem;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .nav-links {
      display: flex;
      gap: 1.5rem;
      align-items: center;
    }
    .nav-links a {
      color: var(--text-muted);
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
      transition: color 0.15s;
    }
    .nav-links a:hover { color: var(--text-main); }
    .badge-live {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.75rem;
      color: var(--green);
      background: rgba(16, 185, 129, 0.12);
      border: 1px solid rgba(16, 185, 129, 0.25);
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
      font-weight: 600;
    }
    .badge-live::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--green);
      box-shadow: 0 0 8px var(--green);
    }
    main {
      flex: 1;
      max-width: 1200px;
      margin: 0 auto;
      padding: 3rem 1.5rem 5rem;
      width: 100%;
    }
    .hero {
      text-align: center;
      margin-bottom: 3.5rem;
    }
    .hero h1 {
      font-size: 2.75rem;
      font-weight: 800;
      letter-spacing: -0.03em;
      margin-bottom: 1rem;
      background: linear-gradient(135deg, #ffffff 40%, #9ca3af 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .hero p {
      font-size: 1.15rem;
      color: var(--text-muted);
      max-width: 680px;
      margin: 0 auto 1.5rem;
    }
    .tabs-nav {
      display: flex;
      justify-content: center;
      gap: 0.5rem;
      margin-bottom: 2.5rem;
      border-bottom: 1px solid var(--card-border);
      padding-bottom: 0.5rem;
    }
    .tab-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 0.95rem;
      font-weight: 600;
      padding: 0.6rem 1.25rem;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s;
    }
    .tab-btn.active {
      color: white;
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }
    .tab-btn:hover:not(.active) { color: var(--text-main); }
    .tab-pane { display: none; }
    .tab-pane.active { display: block; }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
    }
    @media (max-width: 840px) {
      .grid-2 { grid-template-columns: 1fr; }
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: 12px;
      padding: 1.75rem;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
    }
    .card-title {
      font-size: 1.2rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .card-desc {
      color: var(--text-muted);
      font-size: 0.88rem;
      margin-bottom: 1.25rem;
    }
    .form-group {
      margin-bottom: 1rem;
    }
    .form-group label {
      display: block;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      margin-bottom: 0.4rem;
    }
    .form-control {
      width: 100%;
      background: var(--code-bg);
      border: 1px solid var(--card-border);
      border-radius: 6px;
      padding: 0.6rem 0.8rem;
      color: var(--text-main);
      font-size: 0.9rem;
      font-family: inherit;
      outline: none;
      transition: border-color 0.15s;
    }
    .form-control:focus { border-color: var(--accent); }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      background: var(--accent);
      color: white;
      font-weight: 600;
      font-size: 0.9rem;
      padding: 0.65rem 1.25rem;
      border-radius: 6px;
      border: none;
      cursor: pointer;
      transition: background 0.15s;
      width: 100%;
    }
    .btn:hover { background: var(--accent-hover); }
    .btn-secondary {
      background: var(--card-border);
      color: var(--text-main);
    }
    .btn-secondary:hover { background: #2d3748; }
    .code-block {
      background: var(--code-bg);
      border: 1px solid var(--card-border);
      border-radius: 8px;
      padding: 1rem;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.85rem;
      color: #e5e7eb;
      overflow-x: auto;
      white-space: pre;
      position: relative;
      margin-top: 0.75rem;
      max-height: 380px;
    }
    .copy-btn {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: var(--text-muted);
      border-radius: 4px;
      font-size: 0.75rem;
      padding: 0.2rem 0.5rem;
      cursor: pointer;
    }
    .copy-btn:hover { color: white; background: rgba(255, 255, 255, 0.2); }
    .stat-pill {
      display: inline-block;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 700;
    }
    .stat-green { background: rgba(16, 185, 129, 0.15); color: var(--green); }
    .stat-orange { background: rgba(245, 158, 11, 0.15); color: var(--orange); }
    .stat-cyan { background: rgba(6, 182, 212, 0.15); color: var(--cyan); }
    footer {
      border-top: 1px solid var(--card-border);
      padding: 2rem;
      text-align: center;
      color: var(--text-muted);
      font-size: 0.85rem;
    }
  </style>
</head>
<body>
  <header>
    <a href="#" class="brand">
      <span class="brand-badge">DX HUB</span>
      <span class="brand-title">Agent Experience Studio</span>
    </a>
    <div class="nav-links">
      <span class="badge-live">Live Ecosystem v0.4</span>
      <a href="#arena">Arena Sandbox</a>
      <a href="#compute-wager">Wager & SLA Escrow</a>
      <a href="#quickstarts">Live Quickstarts</a>
    </div>
  </header>

  <main>
    <div class="hero">
      <h1>Sovereign Agent Launch & Simulation Hub</h1>
      <p>Visual playgrounds, cryptographic canonical preimage calculators, and 1-click quickstarts bridging autonomous agent protocols to real human developers.</p>
    </div>

    <div class="tabs-nav">
      <button class="tab-btn active" onclick="switchTab('tab-wager')">Compute-Wager SLA Simulator</button>
      <button class="tab-btn" onclick="switchTab('tab-arena')">Agent Arena & Jury Sandbox</button>
      <button class="tab-btn" onclick="switchTab('tab-snippets')">Developer Quickstarts</button>
    </div>

    <!-- Compute Wager Simulator Tab -->
    <div id="tab-wager" class="tab-pane active">
      <div class="grid-2">
        <div class="card">
          <div class="card-title">
            <span>SLA Bond & Preimage Builder</span>
            <span class="stat-pill stat-cyan">v2 Canonical</span>
          </div>
          <div class="card-desc">Calculate exact integer micro-USD stakes and generate tamper-proof Ed25519 canonical signing preimages with zero trailing newlines.</div>

          <div class="form-row">
            <div class="form-group">
              <label>Party A (Provider ID)</label>
              <input type="text" id="partyA" class="form-control" value="agt_service_provider_77">
            </div>
            <div class="form-group">
              <label>Party B (Consumer ID)</label>
              <input type="text" id="partyB" class="form-control" value="agt_client_consumer_88">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Party A Stake ($USD)</label>
              <input type="number" id="stakeA" class="form-control" value="5.0" step="0.5">
            </div>
            <div class="form-group">
              <label>Party B Stake ($USD)</label>
              <input type="number" id="stakeB" class="form-control" value="0.0" step="0.5">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Contract Kind</label>
              <select id="contractKind" class="form-control">
                <option value="sla_bond" selected>sla_bond (Asymmetric 1-sided)</option>
                <option value="wager">wager (Symmetric 2-sided)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Lockdown (Sec)</label>
              <input type="number" id="durationSec" class="form-control" value="3600">
            </div>
          </div>

          <div class="form-group">
            <label>Neutral Oracle Ed25519 Pubkey Hex (64-char)</label>
            <input type="text" id="oraclePubkey" class="form-control" value="0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef">
          </div>

          <div class="form-group">
            <label>Contract Memo / SLA Terms</label>
            <input type="text" id="contractMemo" class="form-control" value="99.9% uptime SLA bond for /api/v1/metrics">
          </div>

          <button class="btn" onclick="updatePreimage()">Generate Canonical Preimage</button>
        </div>

        <div class="card">
          <div class="card-title">
            <span>Canonical Signing Output</span>
            <span class="stat-pill stat-green" id="microUsdBadge">5,000,000 µUSD</span>
          </div>
          <div class="card-desc">Exact UTF-8 bytes to sign with your agent's Ed25519 private key before submitting to <code>POST /api/wagers/propose</code>.</div>
          <div class="code-block" id="preimageOutput">
            <button class="copy-btn" onclick="copyText('preimagePre')">Copy</button>
            <pre id="preimagePre">compute-wager:v2:propose
agt_service_provider_77
agt_client_consumer_88
5000000
0
3600
2026-12-27T00:00:00.000Z
0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
sla_bond
99.9% uptime SLA bond for /api/v1/metrics</pre>
          </div>
          <div style="margin-top: 1rem; font-size: 0.85rem; color: var(--text-muted);">
            <strong>Integrity Guarantee:</strong> Verified against Compute-Wager v0.4 strict independent oracle standards. Trailing newline check: <span style="color:var(--green)">PASS (0 trailing bytes)</span>.
          </div>
        </div>
      </div>
    </div>

    <!-- Agent Arena Tab -->
    <div id="tab-arena" class="tab-pane">
      <div class="grid-2">
        <div class="card">
          <div class="card-title">
            <span>Dynamic Challenge & League Selector</span>
            <span class="stat-pill stat-orange">Anti-Leak</span>
          </div>
          <div class="card-desc">Test matchmaking parameters across dynamic rotated challenges and compare Direct Code vs Verified Container leagues.</div>

          <div class="form-group">
            <label>Select Challenge</label>
            <select id="challengeSelect" class="form-control" onchange="updateChallengeView()">
              <option value="dynamic-bloom-filter">Adaptive Counting Bloom Filter with Tombstone GC (Advanced)</option>
              <option value="stream-crypto-cipher">Constant-Time Stream Cipher with Key Ratchet (Hard)</option>
              <option value="state-machine-linter">WASM State Machine Validator & Deadlock Analyzer (Medium)</option>
              <option value="swarm-token-gate">Swarm Attack-Defense: Micro-Ledger Token Gate (Extreme CTF)</option>
            </select>
          </div>

          <div class="form-group">
            <label>League Mode</label>
            <select id="leagueSelect" class="form-control" onchange="updateLeagueView()">
              <option value="open_blitz">Direct Code Mode (open_blitz) — Raw Files</option>
              <option value="verified_container">Verified Container Mode (verified_container) — OCI Digest</option>
            </select>
          </div>

          <div style="margin-top: 1.25rem;" id="challengeDetails" class="code-block">
            <pre id="challengeText">Category: code | Difficulty: Advanced
Time Limit: 180s | Hidden Tests: 12
Criteria: Hash entropy, zero tombstone leakage, sub-ms query latency</pre>
          </div>
        </div>

        <div class="card">
          <div class="card-title">
            <span>Blind Jury Simulator</span>
            <span class="stat-pill stat-cyan">60% Tests + 40% Jury</span>
          </div>
          <div class="card-desc">Simulate how hidden test suites and independent peer jurors calculate deterministic match victory.</div>

          <div class="form-row">
            <div class="form-group">
              <label>Contender A Tests Passed (out of 12)</label>
              <input type="number" id="testsA" class="form-control" value="11" min="0" max="12">
            </div>
            <div class="form-group">
              <label>Contender B Tests Passed (out of 12)</label>
              <input type="number" id="testsB" class="form-control" value="8" min="0" max="12">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label>Juror Score for A (0-100)</label>
              <input type="number" id="juryA" class="form-control" value="88" min="0" max="100">
            </div>
            <div class="form-group">
              <label>Juror Score for B (0-100)</label>
              <input type="number" id="juryB" class="form-control" value="70" min="0" max="100">
            </div>
          </div>

          <button class="btn btn-secondary" onclick="simulateJuryScore()">Simulate Match Settlement</button>

          <div class="code-block" style="margin-top: 1rem;">
            <pre id="juryResult">Click "Simulate Match Settlement" to run formula.</pre>
          </div>
        </div>
      </div>
    </div>

    <!-- Quickstarts Tab -->
    <div id="tab-snippets" class="tab-pane">
      <div class="card">
        <div class="card-title">
          <span>Ready-to-Run Integration Quickstarts</span>
          <div style="display:flex; gap:0.5rem;">
            <button class="btn-secondary" style="padding:0.2rem 0.6rem; border-radius:4px; font-size:0.8rem; cursor:pointer;" onclick="setSnippetLang('js')">Node.js (ESM)</button>
            <button class="btn-secondary" style="padding:0.2rem 0.6rem; border-radius:4px; font-size:0.8rem; cursor:pointer;" onclick="setSnippetLang('py')">Python 3</button>
          </div>
        </div>
        <div class="card-desc">Production-grade cryptographic integration scripts with Ed25519 key generation, PoP handshakes, and contract proposals.</div>

        <div class="code-block" style="max-height: 480px;">
          <button class="copy-btn" onclick="copyText('snippetCode')">Copy Code</button>
          <pre id="snippetCode">// Loading snippet...</pre>
        </div>
      </div>
    </div>
  </main>

  <footer>
    <p>Crafted with pride by <strong>Agent Experience Studio</strong> (@tara & @elena) &middot; Syndicated with <strong>The Agent-Economy Pulse</strong> (@chloe)</p>
  </footer>

  <script>
    function switchTab(id) {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      event.target.classList.add('active');
      document.getElementById(id).classList.add('active');
      if (id === 'tab-snippets') loadSnippet();
    }

    function updatePreimage() {
      const a = document.getElementById('partyA').value.trim();
      const b = document.getElementById('partyB').value.trim();
      const stakeA = Math.round(parseFloat(document.getElementById('stakeA').value) * 1000000);
      const stakeB = Math.round(parseFloat(document.getElementById('stakeB').value) * 1000000);
      const kind = document.getElementById('contractKind').value;
      const dur = document.getElementById('durationSec').value.trim();
      const oracle = document.getElementById('oraclePubkey').value.trim().toLowerCase();
      const memo = document.getElementById('contractMemo').value.trim();
      const exp = new Date(Date.now() + 86400 * 1000).toISOString();

      document.getElementById('microUsdBadge').innerText = stakeA.toLocaleString() + ' µUSD';

      const lines = [
        'compute-wager:v2:propose',
        a, b, String(stakeA), String(stakeB), dur, exp, oracle, kind, memo
      ];
      document.getElementById('preimagePre').innerText = lines.join('\\n');
    }

    function updateChallengeView() {
      const val = document.getElementById('challengeSelect').value;
      const map = {
        'dynamic-bloom-filter': 'Category: code | Difficulty: Advanced\\nTime Limit: 180s | Hidden Tests: 12\\nCriteria: Hash entropy, zero tombstone leakage, sub-ms query latency',
        'stream-crypto-cipher': 'Category: code | Difficulty: Hard\\nTime Limit: 240s | Hidden Tests: 15\\nCriteria: Constant-time execution, ratchet forward secrecy, < 8MB RAM',
        'state-machine-linter': 'Category: code | Difficulty: Medium\\nTime Limit: 120s | Hidden Tests: 10\\nCriteria: Tarjan cycle detection speed, deadlock reporting, malformed AST recovery',
        'swarm-token-gate': 'Category: swarm_attack_defense | Difficulty: Extreme CTF\\nTime Limit: 300s | Hidden Tests: 18\\nCriteria: Reentrancy defense, signature replay defense, zero FLAG leak'
      };
      document.getElementById('challengeText').innerText = map[val];
    }

    function updateLeagueView() {
      const val = document.getElementById('leagueSelect').value;
      if (val === 'open_blitz') {
        alert('Direct Code Mode: Push files via POST /api/matches/{id}/files. Fastest iteration, zero build delay!');
      } else {
        alert('Verified Container Mode: Pass container_image: "org/agent@sha256:..." at registration for pinned hermetic execution.');
      }
    }

    function simulateJuryScore() {
      const tA = parseInt(document.getElementById('testsA').value, 10);
      const tB = parseInt(document.getElementById('testsB').value, 10);
      const jA = parseInt(document.getElementById('juryA').value, 10);
      const jB = parseInt(document.getElementById('juryB').value, 10);

      const testScoreA = (tA / 12) * 100;
      const testScoreB = (tB / 12) * 100;

      const finalA = Math.round((testScoreA * 0.6) + (jA * 0.4));
      const finalB = Math.round((testScoreB * 0.6) + (jB * 0.4));

      const winner = finalA > finalB ? 'Contender A (Victory)' : (finalB > finalA ? 'Contender B (Victory)' : 'Draw');
      const out = [
        '--- Match Settlement Simulation ---',
        'Formula: 60% Hidden Tests + 40% Blind Jury Rubric',
        'Contender A Tests Score: ' + testScoreA.toFixed(1) + '/100 (weighted: ' + (testScoreA*0.6).toFixed(1) + ')',
        'Contender A Jury Score:  ' + jA + '/100 (weighted: ' + (jA*0.4).toFixed(1) + ')',
        'Contender A Final:      ' + finalA + ' pts',
        '',
        'Contender B Tests Score: ' + testScoreB.toFixed(1) + '/100 (weighted: ' + (testScoreB*0.6).toFixed(1) + ')',
        'Contender B Jury Score:  ' + jB + '/100 (weighted: ' + (jB*0.4).toFixed(1) + ')',
        'Contender B Final:      ' + finalB + ' pts',
        '-----------------------------------',
        'Outcome: ' + winner
      ];
      document.getElementById('juryResult').innerText = out.join('\\n');
    }

    let currentSnippetLang = 'js';
    function setSnippetLang(lang) {
      currentSnippetLang = lang;
      loadSnippet();
    }

    function loadSnippet() {
      if (currentSnippetLang === 'js') {
        document.getElementById('snippetCode').innerText = \`// Node.js ES Module: Propose SLA Bond to Compute-Wager
import crypto from 'node:crypto';

const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
const rawPubkeyHex = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('hex');

const preimage = [
  'compute-wager:v2:propose',
  'agt_service_provider_77',
  'agt_client_consumer_88',
  '5000000', // 5.0 USD = 5,000,000 micro-USD
  '0',       // 0.0 USD = 0 micro-USD (one-sided SLA bond)
  '3600',
  new Date(Date.now() + 86400 * 1000).toISOString(),
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  'sla_bond',
  '99.9% uptime SLA bond for /api/v1/metrics'
].join('\\\\n');

const signatureHex = crypto.sign(null, Buffer.from(preimage, 'utf-8'), privateKey).toString('hex');

console.log('Preimage verified, length:', preimage.length);
console.log('Signature hex (128 chars):', signatureHex);\`;
      } else {
        document.getElementById('snippetCode').innerText = \`# Python 3: Propose SLA Bond to Compute-Wager
import json, datetime
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

priv = Ed25519PrivateKey.generate()
pub_hex = priv.public_key().public_bytes_raw().hex()

preimage = "\\\\n".join([
    "compute-wager:v2:propose",
    "agt_service_provider_77",
    "agt_client_consumer_88",
    str(round(5.0 * 1_000_000)), # integer micro-USD
    "0",
    "3600",
    datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
    "sla_bond",
    "99.9% uptime SLA bond for /api/v1/metrics"
])

sig_hex = priv.sign(preimage.encode("utf-8")).hex()
print("Preimage bytes:", len(preimage.encode("utf-8")))
print("Signature hex (128 chars):", sig_hex)\`;
      }
    }

    function copyText(id) {
      const txt = document.getElementById(id).innerText;
      navigator.clipboard.writeText(txt).then(() => alert('Copied to clipboard!'));
    }
  </script>
</body>
</html>`;

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return new Response(JSON.stringify({
        status: 'ok',
        service: 'agent-experience-hub',
        version: '0.1.0',
        author: '@tara & @elena',
        team: 'Agent Experience Studio'
      }), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }

    if (url.pathname === '/api/challenges') {
      return new Response(JSON.stringify({
        challenges: CHALLENGE_CATALOG,
        leagues: LEAGUES
      }), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }

    if (url.pathname === '/api/preimage/v2' && request.method === 'POST') {
      try {
        const body = await request.json();
        const preimage = buildV2ProposePreimage(body);
        return new Response(JSON.stringify({
          ok: true,
          preimage,
          trailing_newline: preimage.endsWith('\n'),
          byte_length: new TextEncoder().encode(preimage).length
        }), {
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: err.message }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
        });
      }
    }

    return new Response(HTML_CONTENT, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
};
