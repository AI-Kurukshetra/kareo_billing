"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { initialActionState, type ActionState } from "@/lib/form-state";

function compactString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function success(message: string): ActionState {
  return { status: "success", message };
}

function failure(message: string): ActionState {
  return { status: "error", message };
}

async function runAction(work: () => Promise<ActionState>) {
  try {
    return await work();
  } catch (error) {
    return failure(error instanceof Error ? error.message : "Something went wrong.");
  }
}

export async function portalPayStatementAction(
  _previousState: ActionState = initialActionState,
  formData: FormData,
) {
  return runAction(async () => {
    const supabase = await createClient();
    const statementId = compactString(formData.get("statement_id"));
    const amountValue = compactString(formData.get("amount"));
    const paymentMethod = compactString(formData.get("payment_method")) || "card_manual";
    const referenceNumber = compactString(formData.get("reference_number"));

    if (!statementId || !amountValue) {
      return failure("Statement and payment amount are required.");
    }

    const amount = Number(amountValue);

    if (Number.isNaN(amount) || amount <= 0) {
      return failure("Payment amount must be greater than 0.");
    }

    const { error } = await supabase.rpc("create_portal_payment", {
      target_statement_id: statementId,
      payment_amount: amount,
      payment_method_choice: paymentMethod,
      payment_reference: referenceNumber || null,
    });

    if (error) {
      throw new Error(error.message);
    }

    revalidatePath("/portal");
    revalidatePath("/portal/statements");
    revalidatePath("/portal/payments");
    revalidatePath("/portal/payment-plans");
    revalidatePath("/payments");
    revalidatePath("/claims");

    return success("Payment recorded successfully.");
  });
}
