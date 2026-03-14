type CodingSuggestionInput = {
  encounterId: string;
  encounterNumber: string;
  encounterStatus: string;
  patientName: string | null;
  providerName: string | null;
  encounterNote: string | null;
  placeOfService: string | null;
  currentDiagnoses: { code: string; description: string; isPrimary: boolean }[];
  currentProcedures: {
    code: string;
    description: string;
    codeSystem: string;
    modifierCodes: string[];
    units: number;
    diagnosisPointers: number[];
  }[];
  diagnosisCatalog: { code: string; description: string }[];
  procedureCatalog: { code: string; description: string; codeSystem: string }[];
};

export type CodingSuggestionResult = {
  suggested_diagnosis_codes: { code: string; reason: string; confidence: number }[];
  suggested_procedure_codes: { code: string; reason: string; confidence: number }[];
  modifier_suggestions: { code: string; target_procedure_code?: string; reason: string }[];
  rationale: string;
  confidence: number;
};

type CodingSuggestionResponse = {
  suggestion: CodingSuggestionResult;
  modelName: string;
  tokenUsage: Record<string, unknown>;
  usedOpenAI: boolean;
};

const MODEL_NAME = process.env.OPENAI_CODING_MODEL || "gpt-4o-mini";

const jsonSchema = {
  name: "coding_suggestions",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      suggested_diagnosis_codes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            code: { type: "string" },
            reason: { type: "string" },
            confidence: { type: "number", minimum: 0, maximum: 1 },
          },
          required: ["code", "reason", "confidence"],
        },
        maxItems: 5,
      },
      suggested_procedure_codes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            code: { type: "string" },
            reason: { type: "string" },
            confidence: { type: "number", minimum: 0, maximum: 1 },
          },
          required: ["code", "reason", "confidence"],
        },
        maxItems: 5,
      },
      modifier_suggestions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            code: { type: "string" },
            target_procedure_code: { type: "string" },
            reason: { type: "string" },
          },
          required: ["code", "reason", "target_procedure_code"],
        },
        maxItems: 5,
      },
      rationale: { type: "string" },
      confidence: { type: "number", minimum: 0, maximum: 1 },
    },
    required: [
      "suggested_diagnosis_codes",
      "suggested_procedure_codes",
      "modifier_suggestions",
      "rationale",
      "confidence",
    ],
  },
} as const;

function normalizeSuggestion(result: CodingSuggestionResult): CodingSuggestionResult {
  return {
    suggested_diagnosis_codes: (result.suggested_diagnosis_codes ?? []).slice(0, 5),
    suggested_procedure_codes: (result.suggested_procedure_codes ?? []).slice(0, 5),
    modifier_suggestions: (result.modifier_suggestions ?? []).slice(0, 5),
    rationale: result.rationale ?? "Coding suggestions generated from encounter context.",
    confidence: Math.max(0, Math.min(1, Number(result.confidence ?? 0.5))),
  };
}

function fallbackSuggestion(input: CodingSuggestionInput): CodingSuggestionResult {
  const note = (input.encounterNote ?? "").toLowerCase();
  const diagnosisSuggestions: CodingSuggestionResult["suggested_diagnosis_codes"] = [];
  const procedureSuggestions: CodingSuggestionResult["suggested_procedure_codes"] = [];
  const modifierSuggestions: CodingSuggestionResult["modifier_suggestions"] = [];

  const addDiagnosisIfAvailable = (codes: string[], reason: string, confidence: number) => {
    for (const code of codes) {
      const match = input.diagnosisCatalog.find((item) => item.code === code);
      if (match && !diagnosisSuggestions.some((item) => item.code === code)) {
        diagnosisSuggestions.push({ code, reason, confidence });
      }
    }
  };

  const addProcedureIfAvailable = (codes: string[], reason: string, confidence: number) => {
    for (const code of codes) {
      const match = input.procedureCatalog.find((item) => item.code === code);
      if (match && !procedureSuggestions.some((item) => item.code === code)) {
        procedureSuggestions.push({ code, reason, confidence });
      }
    }
  };

  if (note.includes("cough") || note.includes("respiratory") || note.includes("uri")) {
    addDiagnosisIfAvailable(["J06.9"], "Encounter note suggests an upper respiratory complaint.", 0.74);
    addProcedureIfAvailable(["99213"], "Follow-up respiratory visits often map to an established office visit.", 0.67);
  }

  if (note.includes("diabetes") || note.includes("a1c") || note.includes("glucose")) {
    addDiagnosisIfAvailable(["E11.9"], "Encounter note references diabetes follow-up context.", 0.8);
    addProcedureIfAvailable(["83036"], "Diabetes documentation often includes A1C testing or related follow-up coding.", 0.58);
  }

  if (input.currentProcedures.some((procedure) => procedure.code === "99213")) {
    modifierSuggestions.push({
      code: "25",
      target_procedure_code: "99213",
      reason: "Review whether a separately identifiable E/M modifier is appropriate with same-day additional services.",
    });
  }

  if (!diagnosisSuggestions.length) {
    const firstDiagnosis = input.diagnosisCatalog[0];
    if (firstDiagnosis) {
      diagnosisSuggestions.push({
        code: firstDiagnosis.code,
        reason: "Fallback matched the first active diagnosis from the catalog for manual review.",
        confidence: 0.32,
      });
    }
  }

  if (!procedureSuggestions.length) {
    const firstProcedure = input.procedureCatalog[0];
    if (firstProcedure) {
      procedureSuggestions.push({
        code: firstProcedure.code,
        reason: "Fallback matched the first active procedure from the catalog for manual review.",
        confidence: 0.28,
      });
    }
  }

  return normalizeSuggestion({
    suggested_diagnosis_codes: diagnosisSuggestions,
    suggested_procedure_codes: procedureSuggestions,
    modifier_suggestions: modifierSuggestions,
    rationale:
      "Fallback coding suggestions were generated from keyword matches in the encounter note and current procedure context.",
    confidence:
      diagnosisSuggestions.length || procedureSuggestions.length ? 0.58 : 0.3,
  });
}

export async function generateCodingSuggestions(
  input: CodingSuggestionInput,
  promptTemplate: string | null,
): Promise<CodingSuggestionResponse> {
  const apiKey = process.env.OPENAI_API_KEY;
  const fallback = fallbackSuggestion(input);

  if (!apiKey) {
    return {
      suggestion: fallback,
      modelName: "heuristic-fallback",
      tokenUsage: {},
      usedOpenAI: false,
    };
  }

  const systemPrompt =
    promptTemplate ||
    "You are a medical billing coding assistant. Suggest ICD-10 and CPT/HCPCS codes using only the provided internal catalogs. Recommend modifier review only as billing decision support. Return structured JSON only.";

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL_NAME,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Suggest coding from this JSON payload:\n${JSON.stringify(input)}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: jsonSchema,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI request failed: ${errorText}`);
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string | null } }[];
    usage?: Record<string, unknown>;
    model?: string;
  };

  const content = payload.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenAI returned empty coding suggestions.");
  }

  return {
    suggestion: normalizeSuggestion(JSON.parse(content) as CodingSuggestionResult),
    modelName: payload.model || MODEL_NAME,
    tokenUsage: payload.usage ?? {},
    usedOpenAI: true,
  };
}
