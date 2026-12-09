import { AnalysisResult, CategoryWeight, ClarificationEntry } from '../types/brief';
import { analyzeProjectRequest } from './analyzer';
import { enforceEvidenceIntegrity } from './evidence';

export interface RequirementProviderAdapter {
  readonly id: 'deterministic' | 'optional_ai';
  readonly name: string;
  readonly requiresNetwork: boolean;
  analyze(
    rawRequest: string,
    clarifications?: ClarificationEntry[],
    weights?: CategoryWeight[]
  ): Promise<AnalysisResult>;
}

/**
 * Default zero-dependency deterministic NLP and rule-based requirement analyzer.
 * Runs 100% locally in the browser with no API keys or external network calls.
 */
export class DeterministicProviderAdapter implements RequirementProviderAdapter {
  readonly id = 'deterministic' as const;
  readonly name = 'Local Deterministic Engine';
  readonly requiresNetwork = false;

  async analyze(
    rawRequest: string,
    clarifications: ClarificationEntry[] = [],
    weights?: CategoryWeight[]
  ): Promise<AnalysisResult> {
    return analyzeProjectRequest(rawRequest, clarifications, weights);
  }
}

export interface OptionalAIConfig {
  enabled: boolean;
  endpointUrl?: string;
}

/**
 * Optional AI Provider Adapter pattern.
 * Strictly opt-in: if not explicitly enabled and configured by the user,
 * falls back cleanly to the deterministic engine without transmitting any data.
 * Any external candidates returned by an AI endpoint are ALWAYS verified
 * against exact source offsets via `enforceEvidenceIntegrity`.
 */
export class OptionalAIProviderAdapter implements RequirementProviderAdapter {
  readonly id = 'optional_ai' as const;
  readonly name = 'Optional External AI Adapter (Opt-In)';
  readonly requiresNetwork = true;
  private config: OptionalAIConfig;
  private fallback = new DeterministicProviderAdapter();

  constructor(config: OptionalAIConfig = { enabled: false }) {
    this.config = config;
  }

  async analyze(
    rawRequest: string,
    clarifications: ClarificationEntry[] = [],
    weights?: CategoryWeight[]
  ): Promise<AnalysisResult> {
    const baseResult = await this.fallback.analyze(rawRequest, clarifications, weights);

    if (!this.config.enabled || !this.config.endpointUrl) {
      return {
        ...baseResult,
        warnings: [
          ...baseResult.warnings,
          'Optional AI Adapter is disabled; analysis ran strictly on the local deterministic engine.',
        ],
      };
    }

    try {
      const response = await fetch(this.config.endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawRequest }),
      });
      if (!response.ok) {
        throw new Error(`Adapter HTTP ${response.status}`);
      }
      const data = await response.json();
      if (Array.isArray(data?.requirements)) {
        const sourceTexts: Record<string, string> = {
          original: baseResult.sanitizedRequest,
        };
        const guarded = enforceEvidenceIntegrity(data.requirements, sourceTexts);
        return {
          ...baseResult,
          requirements: guarded,
        };
      }
      return baseResult;
    } catch {
      return {
        ...baseResult,
        warnings: [
          ...baseResult.warnings,
          'Optional AI endpoint was unreachable; deterministic local analysis was used instead.',
        ],
      };
    }
  }
}

export function getProviderAdapter(
  mode: 'deterministic' | 'optional_ai',
  config?: OptionalAIConfig
): RequirementProviderAdapter {
  if (mode === 'optional_ai' && config?.enabled) {
    return new OptionalAIProviderAdapter(config);
  }
  return new DeterministicProviderAdapter();
}
