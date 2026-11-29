const PROMPT_VERSION = 'sourced-research-brief-v1';

function isHttpUrl(value) {
  return /^https?:\/\//i.test(String(value || ''));
}

function fixtureBrief(account, evidence) {
  const usable = evidence.filter((row) => isHttpUrl(row.source_url));
  if (!usable.length) throw new Error('no_sourced_evidence');
  return {
    summary: 'Sourced brief for ' + account.name + ': ' + usable.length + ' verified claim(s). Human approval required before use.',
    claims: usable.map((row) => ({
      claim: row.claim,
      source_url: row.source_url,
      artifact_ref: row.artifact_ref || null
    })),
    provider: 'fixture',
    prompt_version: PROMPT_VERSION,
    cost: 0
  };
}

async function modelBrief(account, evidence, apiKey) {
  const usable = evidence.filter((row) => isHttpUrl(row.source_url));
  if (!usable.length) throw new Error('no_sourced_evidence');
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + apiKey,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'Return JSON with keys summary and claims. claims must be an array of objects with claim, source_url, artifact_ref. Use only the supplied evidence. Never invent a source or a factual claim.'
        },
        {
          role: 'user',
          content: JSON.stringify({ account: account.name, evidence: usable })
        }
      ]
    })
  });
  if (!response.ok) throw new Error('model_unavailable');
  const payload = await response.json();
  const parsed = JSON.parse(payload.choices[0].message.content);
  const allowed = new Set(usable.map((row) => row.source_url));
  const claims = Array.isArray(parsed.claims)
    ? parsed.claims.filter((row) => row && isHttpUrl(row.source_url) && allowed.has(row.source_url))
    : [];
  if (!claims.length) throw new Error('no_sourced_evidence');
  return {
    summary: String(parsed.summary || '').slice(0, 800) || fixtureBrief(account, usable).summary,
    claims,
    provider: 'openai',
    prompt_version: PROMPT_VERSION,
    cost: Number(process.env.ZOF_LLM_COST_ESTIMATE || 0.01)
  };
}

export async function generateBrief({ account, evidence, provider, apiKey }) {
  if (provider === 'openai' && apiKey) return modelBrief(account, evidence, apiKey);
  return fixtureBrief(account, evidence);
}
