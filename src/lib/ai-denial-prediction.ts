type ClaimPredictionInput = {
  claimId: string;
  claimNumber: string;
  status: string;
  totalChargeAmount: number;
  patientResponsibilityAmount: number;
  expectedPaymentAmount: number;
  payerName: string | null;
  patientName: string | null;
  encounterStatus: string | null;
  encounterNote: string | null;
  placeOfService: string | null;
  insuranceMemberId: string | null;
  subscriberRelationship: string | null;
  claimEdits: { severity: string; editCode: string; message: string }[];
  claimLines: {
    lineNumber: number;
    procedureCode: string;
    units: number;
    modifierCodes: string[];
    diagnosisPointers: number[];
    chargeAmount: number;
  }[];
  diagnosisSummary: { code: string; isPrimary: boolean; diagnosisOrder: number }[];
};

export type DenialPredictionResult = {
  risk_score: number;
  risk_level: "low" | "medium" | "high";
  confidence: number;
  top_reasons: string[];
  recommended_actions: string[];
  missing_fields: string[];
  rationale: string;
};

type DenialPredictionResponse = {
  prediction: DenialPredictionResult;
  modelName: string;
  tokenUsage: Record<string, unknown>;
  promptVersionName: string;
  usedOpenAI: boolean;
};

const MODEL_NAME = process.env.OPENAI_DENIAL_MODEL || "gpt-4o-mini";

const jsonSchema = {
  name: "denial_prediction",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      risk_score: { type: "integer", minimum: 0, maximum: 100 },
      risk_level: { type: "string", enum: ["low", "medium", "high"] },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      top_reasons: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        maxItems: 5,
      },
      recommended_actions: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        maxItems: 5,
      },
      missing_fields: {
        type: "array",
        items: { type: "string" },
        maxItems: 5,
      },
      rationale: { type: "string" },
    },
    required: [
      "risk_score",
      "risk_level",
      "confidence",
      "top_reasons",
      "recommended_actions",
      "missing_fields",
      "rationale",
    ],
  },
} as const;

function normalizePrediction(result: DenialPredictionResult): DenialPredictionResult {
  const score = Math.max(0, Math.min(100, Math.round(result.risk_score)));
  const level =
    score >= 70 ? "high" : score >= 40 ? "medium" : "low";

  return {
    risk_score: score,
    risk_level: result.risk_level ?? level,
    confidence: Math.max(0, Math.min(1, Number(result.confidence ?? 0.5))),
    top_reasons: (result.top_reasons ?? []).slice(0, 5),
    recommended_actions: (result.recommended_actions ?? []).slice(0, 5),
    missing_fields: result.missing_fields ?? [],
    rationale: result.rationale ?? "Prediction generated from claim context.",
  };
}

function heuristicPrediction(input: ClaimPredictionInput): DenialPredictionResult {
  let score = 12;
  const topReasons: string[] = [];
  const recommendedActions: string[] = [];
  const missingFields: string[] = [];

  if (!input.placeOfService) {
    score += 18;
    topReasons.push("Place of service is missing.");
    recommendedActions.push("Add a valid place of service before submission.");
    missingFields.push("place_of_service");
  }

  if (!input.insuranceMemberId) {
    score += 20;
    topReasons.push("Insurance member ID is missing.");
    recommendedActions.push("Verify the active insurance policy and member ID.");
    missingFields.push("member_id");
  }

  if (!input.encounterNote || input.encounterNote.trim().length < 20) {
    score += 14;
    topReasons.push("Encounter note is too thin for supporting documentation.");
    recommendedActions.push("Expand the encounter note with medical necessity details.");
    missingFields.push("encounter_note");
  }

  if (!input.diagnosisSummary.some((diagnosis) => diagnosis.isPrimary)) {
    score += 16;
    topReasons.push("No primary diagnosis is marked.");
    recommendedActions.push("Mark one diagnosis as primary before submission.");
    missingFields.push("primary_diagnosis");
  }

  const proceduresWithoutPointers = input.claimLines.filter(
    (line) => (line.diagnosisPointers ?? []).length === 0,
  );

  if (proceduresWithoutPointers.length > 0) {
    score += 16;
    topReasons.push("One or more procedure lines are missing diagnosis pointers.");
    recommendedActions.push("Attach diagnosis pointers to every claim line.");
    missingFields.push("diagnosis_pointers");
  }

  const proceduresWithoutModifiers = input.claimLines.filter(
    (line) => line.procedureCode.startsWith("99") && line.modifierCodes.length === 0,
  );

  if (proceduresWithoutModifiers.length > 0) {
    score += 8;
    topReasons.push("Evaluation and management lines may need modifier review.");
    recommendedActions.push("Validate whether an E/M modifier is required for submitted services.");
  }

  for (const edit of input.claimEdits) {
    score += edit.severity === "high" ? 18 : 8;
    topReasons.push(`${edit.editCode}: ${edit.message}`);
    recommendedActions.push("Resolve the existing scrubber edits before submission.");
  }

  const riskLevel = score >= 70 ? "high" : score >= 40 ? "medium" : "low";

  return normalizePrediction({
    risk_score: score,
    risk_level: riskLevel,
    confidence: riskLevel === "high" ? 0.82 : riskLevel === "medium" ? 0.68 : 0.58,
    top_reasons: topReasons.slice(0, 5).length ? topReasons.slice(0, 5) : ["No major denial drivers detected."],
    recommended_actions: recommendedActions.slice(0, 5).length
      ? recommendedActions.slice(0, 5)
      : ["Proceed with normal pre-submission review."],
    missing_fields: missingFields,
    rationale:
      "Heuristic fallback scored the claim using claim edits, documentation completeness, diagnosis linkage, and insurance coverage context.",
  });
}

export async function generateDenialPrediction(
  input: ClaimPredictionInput,
  promptTemplate: string | null,
  practiceId: string,
): Promise<DenialPredictionResponse> {
  const apiKey = process.env.OPENAI_API_KEY;
  const fallback = heuristicPrediction(input);

  if (!apiKey) {
    return {
      prediction: fallback,
      modelName: "heuristic-fallback",
      tokenUsage: {},
      promptVersionName: "fallback-heuristic",
      usedOpenAI: false,
    };
  }

  const systemPrompt =
    promptTemplate ||
    "You are a revenue cycle denial prediction assistant. Analyze the claim context and return a structured denial-risk assessment with reasons, missing fields, and recommended billing actions. Do not produce medical advice or alter the claim.";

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
          content: `Predict claim denial risk from this JSON payload:\n${JSON.stringify(input)}`,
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
    throw new Error("OpenAI returned an empty denial prediction.");
  }

  const parsed = JSON.parse(content) as DenialPredictionResult;

  return {
    prediction: normalizePrediction(parsed),
    modelName: payload.model || MODEL_NAME,
    tokenUsage: payload.usage ?? {},
    promptVersionName: "openai-structured",
    usedOpenAI: true,
  };
}
