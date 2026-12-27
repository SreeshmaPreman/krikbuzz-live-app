export async function llm(system, user, timeout = 4000, maxTokens = 600) {
  const key = process.env.GROQ_API_KEY;
  const model = process.env.LLM_MODEL || 'openai/gpt-oss-20b';
  if (!key) return null;
  try {
    const res = await fetch(process.env.LLM_URL || 'https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: AbortSignal.timeout(timeout),
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model,
        max_completion_tokens: maxTokens,
        ...(model.includes('gpt-oss') && { reasoning_effort: 'low' }),
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user }
        ]
      })
    });
    if (!res.ok) { console.warn('LLM error', res.status); return null; }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  } catch (e) {
    console.warn('LLM failed', e?.name || e);
    return null;
  }
}