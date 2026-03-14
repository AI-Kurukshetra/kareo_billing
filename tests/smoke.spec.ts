import { expect, test, type Locator, type Page } from "@playwright/test";

function uniqueId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formCard(page: Page, title: string): Locator {
  return page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) })
    .first()
    .locator("form");
}

function disclosure(page: Page, titleFragment: string | RegExp): Locator {
  return page.locator("details").filter({ hasText: titleFragment }).first();
}

async function waitForSuccessMessage(scope: Locator, pattern: string | RegExp) {
  await expect(scope.getByText(pattern)).toBeVisible();
}

function formArticle(form: Locator): Locator {
  return form.locator("xpath=ancestor::article[1]");
}

async function selectOptionContaining(locator: Locator, text: string) {
  const options = await locator.locator("option").evaluateAll((elements) =>
    elements.map((element) => ({
      value: (element as HTMLOptionElement).value,
      label: element.textContent?.trim() ?? "",
    })),
  );
  const match = options.find((option) => option.label.includes(text));

  if (!match?.value) {
    throw new Error(`No option containing "${text}" was found.`);
  }

  await locator.selectOption(match.value);
}

test("staff and portal smoke flow", async ({ page }) => {
  const suffix = uniqueId();
  const fullName = `Smoke Runner ${suffix}`;
  const email = `smoke.${suffix}@gmail.com`;
  const password = "SmokePass123!";
  const patientFirstName = "Portal";
  const patientLastName = `Tester-${suffix.slice(-6)}`;
  const respiratoryNote =
    "Patient returns for follow-up respiratory symptoms with persistent cough, congestion, and sore throat for five days. No shortness of breath. Exam supports uncomplicated upper respiratory infection and established patient office follow-up.";

  await page.goto("/login");

  await page.getByRole("button", { name: "Create one" }).click();
  await page.getByLabel("Full name").fill(fullName);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  const accountCreatedMessage = page.getByText(
    "Account created. If email confirmation is enabled in Supabase, confirm the email before signing in.",
  );

  await Promise.race([
    page.waitForURL("**/dashboard"),
    accountCreatedMessage.waitFor({ state: "visible" }),
  ]);

  if (await accountCreatedMessage.isVisible()) {
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
  }

  await expect(page.getByRole("heading", { name: /revenue dashboard/i })).toBeVisible();

  await page.goto("/patients");
  await expect(page.getByRole("heading", { name: "Patients and demographics" })).toBeVisible();

  const patientForm = formCard(page, "Register patient");
  await patientForm.getByLabel("First name").fill(patientFirstName);
  await patientForm.getByLabel("Last name").fill(patientLastName);
  await patientForm.getByLabel("Date of birth").fill("2000-05-25");
  await patientForm.getByLabel("Sex").fill("M");
  await patientForm.getByLabel("Preferred language").fill("English");
  await patientForm.getByLabel("Phone").fill("9586757458");
  await patientForm.getByLabel("Email").fill(email);
  await patientForm.getByLabel("Address line 1").fill("12 Cedar Lane");
  await patientForm.getByLabel("City").fill("Boston");
  await patientForm.getByLabel("State").fill("MA");
  await patientForm.getByLabel("Postal code").fill("02118");
  await patientForm.getByLabel("Emergency contact").fill("Demo Contact");
  await patientForm.getByLabel("Emergency phone").fill("5552018820");
  await patientForm.getByLabel("Guarantor name").fill("Self");
  await patientForm.getByLabel("Guarantor relationship").fill("Self");
  await patientForm.getByLabel("Primary payer").selectOption({ index: 1 });
  await patientForm.getByLabel("Payer plan").selectOption({ index: 1 });
  await patientForm.getByLabel("Member ID").fill(`MEM-${suffix.slice(-6)}`);
  await patientForm.getByLabel("Group number").fill("GRP-4401");
  await patientForm.getByLabel("Subscriber name").fill(`${patientFirstName} ${patientLastName}`);
  await patientForm.getByLabel("Subscriber relationship").fill("Self");
  await patientForm.getByLabel("Effective start").fill("2026-01-01");
  await patientForm.getByLabel("Copay amount").fill("25");
  await patientForm.getByLabel("Deductible amount").fill("500");
  await patientForm.getByRole("button", { name: "Create patient" }).click();
  await waitForSuccessMessage(
    formArticle(patientForm),
    new RegExp(`Patient ${patientFirstName} ${patientLastName} created successfully\\.`, "i"),
  );
  await expect(page.getByText(`${patientFirstName} ${patientLastName}`)).toBeVisible();

  await page.goto("/appointments");
  await expect(page.getByRole("heading", { name: "Appointments and intake readiness" })).toBeVisible();

  const appointmentForm = formCard(page, "Schedule appointment");
  await selectOptionContaining(
    appointmentForm.getByLabel("Patient"),
    `${patientFirstName} ${patientLastName}`,
  );
  await appointmentForm.getByLabel("Provider").selectOption({ index: 1 });
  await appointmentForm.getByLabel("Visit date").fill("2026-01-02");
  await appointmentForm.getByLabel("Visit time").fill("09:00");
  await appointmentForm.getByLabel("Duration (minutes)").fill("30");
  await appointmentForm.getByLabel("Location").fill("Main Clinic");
  await appointmentForm.getByLabel("Reason for visit").fill("Respiratory follow-up");
  await appointmentForm.getByRole("button", { name: "Create appointment" }).click();
  await waitForSuccessMessage(formArticle(appointmentForm), "Appointment scheduled successfully.");
  await expect(page.getByText(patientFirstName)).toBeVisible();

  await page.goto("/encounters");
  await expect(page.getByRole("heading", { name: "Encounters and coding review" })).toBeVisible();

  const encounterCreateForm = formCard(page, "Create encounter from appointment");
  await selectOptionContaining(
    encounterCreateForm.getByLabel("Appointment"),
    `${patientFirstName} ${patientLastName}`,
  );
  await encounterCreateForm.getByLabel("Encounter note").fill(respiratoryNote);
  await encounterCreateForm.getByLabel("Place of service").fill("11");
  await encounterCreateForm.getByRole("button", { name: "Create encounter" }).click();
  await waitForSuccessMessage(
    formArticle(encounterCreateForm),
    "Encounter created and appointment moved to completed.",
  );

  const encounterDisclosure = disclosure(page, patientFirstName);
  await encounterDisclosure.locator("summary").click();

  const aiCodingForm = encounterDisclosure
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Run AI coding suggestions", exact: true }) })
    .first()
    .locator("form");
  await aiCodingForm.getByRole("button", { name: "Run suggestions" }).click();
  await waitForSuccessMessage(formArticle(aiCodingForm), "AI coding suggestions generated.");
  await expect(encounterDisclosure.getByText(/(J06\.9|E11\.9)/)).toBeVisible();
  await expect(encounterDisclosure.getByText(/(99213|83036)/)).toBeVisible();

  const addDiagnosisForm = encounterDisclosure
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Add diagnosis", exact: true }) })
    .first()
    .locator("form");
  await addDiagnosisForm.getByLabel("Diagnosis code").selectOption({ index: 1 });
  await addDiagnosisForm.getByLabel("Diagnosis order").fill("1");
  await addDiagnosisForm.getByLabel("Primary diagnosis").selectOption("true");
  await addDiagnosisForm.getByRole("button", { name: "Add diagnosis" }).click();
  await waitForSuccessMessage(formArticle(addDiagnosisForm), "Diagnosis added to encounter.");

  const addProcedureForm = encounterDisclosure
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Add procedure", exact: true }) })
    .first()
    .locator("form");
  await addProcedureForm.getByLabel("Procedure code").selectOption({ index: 1 });
  await addProcedureForm.getByLabel("Units").fill("1");
  await addProcedureForm.getByLabel("Charge amount").fill("125");
  await addProcedureForm.getByLabel("Diagnosis pointers").fill("1");
  await addProcedureForm.getByRole("button", { name: "Add procedure" }).click();
  await waitForSuccessMessage(formArticle(addProcedureForm), "Procedure added to encounter.");

  await page.goto("/claims");
  await expect(page.getByRole("heading", { name: "Claims generation and submission" })).toBeVisible();

  const claimCreateForm = formCard(page, "Generate claim from encounter");
  await selectOptionContaining(claimCreateForm.getByLabel("Encounter"), patientFirstName);
  await claimCreateForm.getByRole("button", { name: "Generate claim" }).click();
  const claimSuccess = claimCreateForm
    .locator("xpath=ancestor::article[1]")
    .getByText(/Claim (CLM-[A-Z0-9-]+) created successfully\./i);
  await expect(claimSuccess).toBeVisible();
  const claimMatch = (await claimSuccess.textContent())?.match(/(CLM-[A-Z0-9-]+)/i);
  const claimNumber = claimMatch?.[1];
  if (!claimNumber) {
    throw new Error("Claim number was not present in the success message.");
  }

  const claimDisclosure = disclosure(page, claimNumber);
  await claimDisclosure.locator("summary").click();

  const denialPredictionForm = claimDisclosure
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Run AI denial prediction", exact: true }) })
    .first()
    .locator("form");
  await denialPredictionForm.getByRole("button", { name: "Run prediction" }).click();
  await waitForSuccessMessage(formArticle(denialPredictionForm), /AI denial prediction complete:/i);
  await expect(claimDisclosure.getByText(/risk/i)).toBeVisible();

  const submitClaimForm = claimDisclosure
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Submit claim", exact: true }) })
    .first()
    .locator("form");
  await submitClaimForm.getByRole("button", { name: "Submit claim" }).click();
  await waitForSuccessMessage(
    formArticle(submitClaimForm),
    new RegExp(`Claim ${claimNumber} submitted successfully\\.`, "i"),
  );

  await page.goto("/payments");
  await expect(page.getByRole("heading", { name: "Payments, statements, and collections" })).toBeVisible();

  const postPaymentForm = formCard(page, "Post payment");
  await selectOptionContaining(postPaymentForm.getByLabel("Claim"), claimNumber);
  await postPaymentForm.getByLabel("Source").selectOption("payer");
  await postPaymentForm.getByLabel("Payment method").selectOption("ach_manual");
  await postPaymentForm.getByLabel("Amount").fill("50");
  await postPaymentForm.getByLabel("Reference number").fill(`EFT-${suffix.slice(-6)}`);
  await postPaymentForm.getByLabel("Received date").fill("2026-03-14");
  await postPaymentForm.getByRole("button", { name: "Post payment" }).click();
  await waitForSuccessMessage(
    formArticle(postPaymentForm),
    new RegExp(`Payment posted for claim ${claimNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.`, "i"),
  );

  const financeDisclosure = disclosure(page, patientFirstName);
  await financeDisclosure.locator("summary").click();

  const statementForm = financeDisclosure
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Generate statement", exact: true }) })
    .first()
    .locator("form");
  await statementForm.getByRole("button", { name: "Generate statement" }).click();
  await waitForSuccessMessage(formArticle(statementForm), /Statement .* generated\./i);

  await page.goto("/portal");
  await expect(page.getByRole("heading", { name: new RegExp(`Billing overview for ${patientFirstName} ${patientLastName}`) })).toBeVisible();

  const portalPayForm = formCard(page, "Pay remaining amount now");
  await portalPayForm.getByLabel("Payment amount").fill("25");
  await portalPayForm.getByLabel("Payment method").selectOption("card_manual");
  await portalPayForm.getByLabel("Reference number").fill(`PORTAL-${suffix.slice(-6)}`);
  await portalPayForm.getByRole("button", { name: "Pay now" }).click();
  await waitForSuccessMessage(formArticle(portalPayForm), "Payment recorded successfully.");

  await page.goto("/portal/payments");
  await expect(page.getByRole("heading", { name: new RegExp(`${patientFirstName} ${patientLastName}'s payments`) })).toBeVisible();
  await expect(page.getByText(`PORTAL-${suffix.slice(-6)}`)).toBeVisible();
});
