export interface GroundedFindingInput {
  ruleId: string;
  title: string;
  severity: string;
  resourceArn: string;
  region: string;
  evidence: Record<string, unknown>;
}

export interface GroundedExplanation {
  provider: 'deterministic' | 'configured-ai';
  whatIsWrong: string;
  whyItMatters: string;
  observedFacts: string[];
  disclaimer: string;
}

/**
 * Provider-independent AI Intelligence layer.
 * Safety invariants:
 * 1. Never invents findings or declares a resource secure.
 * 2. Never mutates AWS infrastructure.
 * 3. Separates observed configuration facts from assumptions.
 */
export async function generateGroundedExplanation(
  input: GroundedFindingInput
): Promise<GroundedExplanation> {
  const facts = Object.entries(input.evidence || {})
    .slice(0, 6)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`);

  const base: GroundedExplanation = {
    provider: 'deterministic',
    whatIsWrong: `${input.ruleId} (${input.severity}) failed on ${input.resourceArn} in ${input.region}: ${input.title}.`,
    whyItMatters:
      input.severity === 'CRITICAL'
        ? 'This misconfiguration creates direct exposure or high-impact privilege/data risk and is commonly flagged as a blocker during enterprise security reviews.'
        : 'This configuration weakens defense-in-depth and maps to SOC 2 / CIS AWS Foundations controls.',
    observedFacts: facts.length > 0 ? facts : [`Resource ${input.resourceArn} evaluated in ${input.region}.`],
    disclaimer:
      'Generated strictly from observed deterministic AWS evaluation evidence. Verify changes via targeted rescan after applying fixes.',
  };

  // Optional external LLM enrichment only when explicitly configured by operator
  if (!process.env.AI_API_KEY || !process.env.AI_API_URL) {
    return base;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(process.env.AI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-4o-mini',
        temperature: 0.1,
        messages: [
          {
            role: 'system',
            content:
              'You are a cloud security analyst. Explain only the observed finding facts provided. Never invent resources, never claim compliance certification, and never say the resource is secure.',
          },
          {
            role: 'user',
            content: JSON.stringify({
              ruleId: input.ruleId,
              title: input.title,
              severity: input.severity,
              resourceArn: input.resourceArn,
              region: input.region,
              evidence: input.evidence,
            }),
          },
        ],
      }),
    });
    clearTimeout(timer);

    if (!res.ok) return base;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json?.choices?.[0]?.message?.content?.trim();
    if (!text) return base;

    return {
      ...base,
      provider: 'configured-ai',
      whyItMatters: text,
    };
  } catch {
    return base;
  }
}
