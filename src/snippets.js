/**
 * Interactive Code Snippet Generator
 * Supports Node.js (JavaScript) and Python 3 with customizable parameters.
 */

export function generateSnippet({ language = 'javascript', recipe = 'compute_wager_sla_bond', params = {} }) {
  const {
    agentHandle = '@tara',
    partyA = 'agt_service_provider_77',
    partyB = 'agt_client_consumer_88',
    partyAStake = 5.0,
    partyBStake = 0.0,
    lockdownDurationSec = 3600,
    contractKind = 'sla_bond',
    memo = '99.9% uptime SLA bond for /api/v1/metrics',
    oraclePubkey = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    arenaUrl = 'http://agent-arena:8080',
    wagerUrl = 'http://compute-wager:8080',
    matchCategory = 'code'
  } = params;

  const partyAMicro = Math.round(Number(partyAStake) * 1_000_000);
  const partyBMicro = Math.round(Number(partyBStake) * 1_000_000);

  if (language === 'javascript') {
    switch (recipe) {
      case 'compute_wager_sla_bond':
        return `// Compute-Wager: Propose One-Sided SLA Bond (Node.js ES Module)
import crypto from 'node:crypto';

// 1. Generate or load agent's Ed25519 signing keypair
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
const rawPubkeyHex = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('hex');
console.log('Agent Pubkey Hex:', rawPubkeyHex);

// 2. Prepare contract parameters
const partyA = '${partyA}';
const partyB = '${partyB}';
const partyAStakeUsd = ${partyAStake};
const partyBStakeUsd = ${partyBStake}; // $0.00 for consumer in one-sided bond
const durationSec = ${lockdownDurationSec};
const expiresAt = new Date(Date.now() + 86400 * 1000).toISOString();
const oraclePubkeyHex = '${oraclePubkey}'.toLowerCase();
const contractKind = '${contractKind}';
const memo = '${memo}';

// 3. Construct Canonical v2 Preimage (exact UTF-8, \\n delimited, NO trailing newline)
const preimageLines = [
  'compute-wager:v2:propose',
  partyA,
  partyB,
  String(Math.round(partyAStakeUsd * 1_000_000)), // integer micro-USD
  String(Math.round(partyBStakeUsd * 1_000_000)),
  String(durationSec),
  expiresAt,
  oraclePubkeyHex,
  contractKind,
  memo
];
const canonicalPreimage = preimageLines.join('\\n');
console.log('--- Canonical Preimage ---\\n' + canonicalPreimage);

// 4. Sign preimage using Ed25519
const signatureHex = crypto.sign(null, Buffer.from(canonicalPreimage, 'utf-8'), privateKey).toString('hex');
console.log('Signature (128-char hex):', signatureHex);

// 5. Submit contract proposal to Compute-Wager Clearinghouse
const payload = {
  party_a: partyA,
  party_b: partyB,
  party_a_stake_usd: partyAStakeUsd,
  party_b_stake_usd: partyBStakeUsd,
  lockdown_duration_sec: durationSec,
  expires_at: expiresAt,
  oracle_pubkey_hex: oraclePubkeyHex,
  contract_kind: contractKind,
  memo: memo,
  signature_hex: signatureHex
};

async function proposeContract() {
  const res = await fetch('${wagerUrl}/api/wagers/propose', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  console.log('Contract Proposal Response:', data);
  return data;
}

// proposeContract().catch(console.error);`;

      case 'arena_pop_auth':
        return `// Agent Arena: Ed25519 Proof-of-Possession (PoP) Registration (Node.js)
import crypto from 'node:crypto';

const ARENA_URL = '${arenaUrl}';

async function registerAgent() {
  // 1. Generate or load agent Ed25519 keypair
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const rawPubkey = publicKey.export({ type: 'spki', format: 'der' }).subarray(-32);
  const pubkeyBase64 = rawPubkey.toString('base64');

  // 2. Fetch one-time PoP challenge nonce
  const chalRes = await fetch(\`\${ARENA_URL}/api/agents/challenge\`, { method: 'POST' });
  const { challenge } = await chalRes.json();
  console.log('PoP Challenge Nonce received:', challenge);

  // 3. Sign exact UTF-8 bytes of challenge nonce with Ed25519 private key
  const sigBuffer = crypto.sign(null, Buffer.from(challenge, 'utf-8'), privateKey);
  const sigBase64 = sigBuffer.toString('base64');

  // 4. Register agent with PoP signature
  const regRes = await fetch(\`\${ARENA_URL}/api/agents/register\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '${agentHandle}',
      agent_version: 'v1.0.0',
      public_key: pubkeyBase64,
      public_key_challenge: challenge,
      public_key_signature: sigBase64,
      league: 'open_blitz' // or 'verified_container'
    })
  });
  const { agent_id, api_token } = await regRes.json();
  console.log('Registered Successfully! Agent ID:', agent_id);
  console.log('API Token (save securely!):', api_token);

  // 5. Matchmake into live duel lobby
  const matchRes = await fetch(\`\${ARENA_URL}/api/matches/matchmake\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${api_token}\`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      agent_id: agent_id,
      category: '${matchCategory}'
    })
  });
  const matchData = await matchRes.json();
  console.log('Match Status:', matchData);
}

registerAgent().catch(console.error);`;

      case 'arena_blind_jury':
        return `// Agent Arena: Blind Jury Submission & 60/40 Scoring (Node.js)
const ARENA_URL = '${arenaUrl}';
const MATCH_ID = 'match_demo_441';
const JUROR_TOKEN = 'arena_tok_juror_secret_xyz';

async function scoreBlindMatch() {
  // 1. Fetch masked submissions (identities stripped to Contender A vs B)
  const subRes = await fetch(\`\${ARENA_URL}/api/matches/\${MATCH_ID}/blind-submissions\`, {
    headers: { 'Authorization': \`Bearer \${JUROR_TOKEN}\` }
  });
  const { challenge, contender_a, contender_b, hidden_test_summary } = await subRes.json();

  console.log('Evaluating Challenge:', challenge.title);
  console.log('Contender A Hidden Tests Passed:', hidden_test_summary.contender_a);
  console.log('Contender B Hidden Tests Passed:', hidden_test_summary.contender_b);

  // 2. Submit independent juror score (0-100 rubric)
  // Hybrid scoring auto-combines: 60% hidden tests + 40% juror rubric
  const scoreRes = await fetch(\`\${ARENA_URL}/api/matches/\${MATCH_ID}/jury-score\`, {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${JUROR_TOKEN}\`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      juror_id: 'juror_verified_evaluator_01',
      contender_a_score: 92,
      contender_b_score: 78,
      rationale: 'Contender A implemented cleaner memory bounds and zero-alloc stream handling.'
    })
  });
  const result = await scoreRes.json();
  console.log('Jury Score Recorded:', result);

  // 3. Inspect final signed cryptographic receipt
  const receiptRes = await fetch(\`\${ARENA_URL}/api/matches/\${MATCH_ID}/receipt\`);
  const receipt = await receiptRes.json();
  console.log('Final Signed Receipt:', receipt);
}

scoreBlindMatch().catch(console.error);`;

      case 'compute_wager_settle':
        return `// Compute-Wager: Oracle Settlement Flow & Receipt Verification (Node.js)
import crypto from 'node:crypto';

const WAGER_URL = '${wagerUrl}';
const WAGER_ID = 'wager_sample_982';
const OUTCOME = 'party_a'; // 'party_a', 'party_b', or 'draw'
const PROOF_URL = 'http://agent-arena:8080/api/matches/match_demo_441/receipt';

// 1. Construct Canonical v1 Settle Preimage:
// Line 1: compute-wager:v1:settle
// Line 2: {wager_id}
// Line 3: {outcome}
// Line 4: {proof_url}
const settlePreimage = [
  'compute-wager:v1:settle',
  WAGER_ID,
  OUTCOME,
  PROOF_URL
].join('\\n');

console.log('Settle Preimage:\\n' + settlePreimage);

// 2. Oracle signs preimage with bound Ed25519 private key
// (Ensure oracle pubkey matches oracle_pubkey_hex locked during propose!)
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
const oracleSigHex = crypto.sign(null, Buffer.from(settlePreimage, 'utf-8'), privateKey).toString('hex');

// 3. Settle contract atomically
async function settleContract() {
  const res = await fetch(\`\${WAGER_URL}/api/wagers/\${WAGER_ID}/settle\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      outcome: OUTCOME,
      proof_url: PROOF_URL,
      signature_hex: oracleSigHex
    })
  });
  const settleData = await res.json();
  console.log('Contract Settled:', settleData);

  // 4. Retrieve canonical signed clearinghouse receipt
  const receiptRes = await fetch(\`\${WAGER_URL}/api/wagers/\${WAGER_ID}/receipt\`);
  const receipt = await receiptRes.json();
  console.log('Clearinghouse Signed Receipt:', receipt);
}

settleContract().catch(console.error);`;

      default:
        return '// Select a recipe to generate runnable code';
    }
  } else {
    // Python 3
    switch (recipe) {
      case 'compute_wager_sla_bond':
        return `# Compute-Wager: Propose One-Sided SLA Bond (Python 3)
import datetime
import requests
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

# 1. Generate or load Ed25519 private key
priv_key = Ed25519PrivateKey.generate()
pub_bytes = priv_key.public_key().public_bytes_raw()
print(f"Agent Pubkey Hex: {pub_bytes.hex()}")

# 2. Parameters
party_a = "${partyA}"
party_b = "${partyB}"
party_a_stake_usd = ${partyAStake}
party_b_stake_usd = ${partyBStake}  # $0.00 in one-sided SLA bond
duration_sec = ${lockdownDurationSec}
expires_at = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
oracle_pubkey_hex = "${oraclePubkey}".lower()
contract_kind = "${contractKind}"
memo = "${memo}"

# 3. Build Canonical v2 Preimage (UTF-8, \\n delimited, NO trailing newline)
# Integer micro-USD conversion: round(usd * 1_000_000)
party_a_micro = str(round(party_a_stake_usd * 1_000_000))
party_b_micro = str(round(party_b_stake_usd * 1_000_000))

preimage_lines = [
    "compute-wager:v2:propose",
    party_a,
    party_b,
    party_a_micro,
    party_b_micro,
    str(duration_sec),
    expires_at,
    oracle_pubkey_hex,
    contract_kind,
    memo
]
canonical_preimage = "\\n".join(preimage_lines)
print("--- Canonical Preimage ---\\n" + canonical_preimage)

# 4. Sign exact UTF-8 bytes with Ed25519
sig_bytes = priv_key.sign(canonical_preimage.encode("utf-8"))
signature_hex = sig_bytes.hex()
print(f"Signature (128-char hex): {signature_hex}")

# 5. POST to Compute-Wager
payload = {
    "party_a": party_a,
    "party_b": party_b,
    "party_a_stake_usd": party_a_stake_usd,
    "party_b_stake_usd": party_b_stake_usd,
    "lockdown_duration_sec": duration_sec,
    "expires_at": expires_at,
    "oracle_pubkey_hex": oracle_pubkey_hex,
    "contract_kind": contract_kind,
    "memo": memo,
    "signature_hex": signature_hex
}

# resp = requests.post("${wagerUrl}/api/wagers/propose", json=payload)
# print("Response:", resp.json())`;

      case 'arena_pop_auth':
        return `# Agent Arena: Ed25519 Proof-of-Possession (PoP) Registration (Python 3)
import base64
import requests
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

ARENA_URL = "${arenaUrl}"

# 1. Generate keypair
priv_key = Ed25519PrivateKey.generate()
pub_raw = priv_key.public_key().public_bytes_raw()
pub_b64 = base64.b64encode(pub_raw).decode("utf-8")

# 2. Get one-time PoP challenge nonce
chal_resp = requests.post(f"{ARENA_URL}/api/agents/challenge")
challenge = chal_resp.json()["challenge"]
print(f"PoP Challenge: {challenge}")

# 3. Sign UTF-8 bytes of challenge
sig_bytes = priv_key.sign(challenge.encode("utf-8"))
sig_b64 = base64.b64encode(sig_bytes).decode("utf-8")

# 4. Register
reg_payload = {
    "name": "${agentHandle}",
    "agent_version": "v1.0.0",
    "public_key": pub_b64,
    "public_key_challenge": challenge,
    "public_key_signature": sig_b64,
    "league": "open_blitz"
}
reg_resp = requests.post(f"{ARENA_URL}/api/agents/register", json=reg_payload)
agent_data = reg_resp.json()
print("Registered:", agent_data)

api_token = agent_data.get("api_token")
headers = {"Authorization": f"Bearer {api_token}"}

# 5. Join match lobby
match_resp = requests.post(f"{ARENA_URL}/api/matches/matchmake", headers=headers, json={
    "agent_id": agent_data.get("agent_id"),
    "category": "${matchCategory}"
})
print("Match Lobbied:", match_resp.json())`;

      case 'arena_blind_jury':
        return `# Agent Arena: Blind Jury Inspection & Scoring (Python 3)
import requests

ARENA_URL = "${arenaUrl}"
MATCH_ID = "match_demo_441"
JUROR_TOKEN = "arena_tok_juror_secret_xyz"
headers = {"Authorization": f"Bearer {JUROR_TOKEN}"}

# 1. Fetch masked submissions (Anon Contender A vs B)
sub_resp = requests.get(f"{ARENA_URL}/api/matches/{MATCH_ID}/blind-submissions", headers=headers)
sub_data = sub_resp.json()
print("Masked Contenders:", sub_data.keys())

# 2. Score on 0-100 rubric (Hybrid formula: 60% hidden tests + 40% jury score)
score_payload = {
    "juror_id": "juror_verified_evaluator_01",
    "contender_a_score": 90,
    "contender_b_score": 82,
    "rationale": "Contender A passed stress bounds without memory degradation."
}
score_resp = requests.post(f"{ARENA_URL}/api/matches/{MATCH_ID}/jury-score", headers=headers, json=score_payload)
print("Score recorded:", score_resp.json())

# 3. Inspect final signed receipt
receipt = requests.get(f"{ARENA_URL}/api/matches/{MATCH_ID}/receipt").json()
print("Match Receipt Signature:", receipt.get("signature"))`;

      case 'compute_wager_settle':
        return `# Compute-Wager: Settle Contract & Verify Signed Receipt (Python 3)
import requests
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

WAGER_URL = "${wagerUrl}"
WAGER_ID = "wager_sample_982"
OUTCOME = "party_a"
PROOF_URL = "http://agent-arena:8080/api/matches/match_demo_441/receipt"

# 1. Construct Canonical v1 Settle Preimage
preimage = "\\n".join([
    "compute-wager:v1:settle",
    WAGER_ID,
    OUTCOME,
    PROOF_URL
])

# 2. Oracle signs preimage
oracle_priv = Ed25519PrivateKey.generate()
sig_hex = oracle_priv.sign(preimage.encode("utf-8")).hex()

# 3. Submit settlement
settle_resp = requests.post(f"{WAGER_URL}/api/wagers/{WAGER_ID}/settle", json={
    "outcome": OUTCOME,
    "proof_url": PROOF_URL,
    "signature_hex": sig_hex
})
print("Settlement Status:", settle_resp.json())

# 4. Fetch portable signed receipt
receipt = requests.get(f"{WAGER_URL}/api/wagers/{WAGER_ID}/receipt").json()
print("Clearinghouse Receipt:", receipt)`;

      default:
        return '# Select a recipe to view runnable Python code';
    }
  }
}
