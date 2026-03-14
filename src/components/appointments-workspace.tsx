"use client";

import { useEffect, useState } from "react";
import type { ActionState } from "@/lib/form-state";
import { ActionDisclosure } from "@/components/action-disclosure";
import { DataTableCard } from "@/components/data-table-card";
import { FormCard } from "@/components/form-card";
import { buildGoogleCalendarUrl } from "@/lib/google-calendar";

type PatientOption = {
  id: string;
  first_name: string;
  last_name: string;
  medical_record_number: string;
};

type ProviderOption = {
  id: string;
  first_name: string;
  last_name: string;
  provider_type: string;
};

type NamedRelation = {
  first_name: string;
  last_name: string;
};

type InsuranceRelation = {
  id: string;
  member_id: string | null;
  coverage_rank?: number | null;
  active: boolean;
  effective_start: string | null;
  effective_end: string | null;
  copay_amount: number | null;
  deductible_amount: number | null;
  payers?: { name: string }[] | { name: string } | null;
  payer_plans?: { plan_name: string }[] | { plan_name: string } | null;
};

type EligibilityCheckRecord = {
  id: string;
  coverage_status: string;
  copay_amount: number | null;
  deductible_remaining: number | null;
  checked_at: string;
  response_payload?: {
    payerName?: string;
    planName?: string;
    warnings?: string[];
    nextStep?: string;
  } | null;
};

type AppointmentRecord = {
  id: string;
  patient_id: string;
  provider_id: string;
  appointment_at: string;
  duration_minutes: number;
  reason_for_visit: string | null;
  location: string | null;
  status: string;
  latest_eligibility_check?: EligibilityCheckRecord | null;
  patients:
    | (NamedRelation & { medical_record_number?: string; patient_insurances?: InsuranceRelation[] })
    | Array<NamedRelation & { medical_record_number?: string; patient_insurances?: InsuranceRelation[] }>
    | null;
  providers: (NamedRelation & { provider_type?: string }) | (NamedRelation & { provider_type?: string })[] | null;
};

type AppointmentAction = (
  state: ActionState,
  formData: FormData,
) => Promise<ActionState>;

type AppointmentCalendarWorkspaceProps = {
  appointments: AppointmentRecord[];
  patients: PatientOption[];
  providers: ProviderOption[];
  createAppointmentAction: AppointmentAction;
  runEligibilityCheckAction: AppointmentAction;
  updateAppointmentAction: AppointmentAction;
  updateAppointmentStatusAction: AppointmentAction;
  deleteAppointmentAction: AppointmentAction;
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIME_SLOTS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
];

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0] ?? null : value;
}

function formatDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

function formatMonthLabel(date: Date) {
  return date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function formatLongDate(dateKey: string) {
  return parseDateKey(dateKey).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimeLabel(appointmentAt: string) {
  return new Date(appointmentAt).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDateInputValue(value: string) {
  return formatDateKey(new Date(value));
}

function formatTimeInputValue(value: string) {
  const date = new Date(value);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

function getNextSuggestedTime() {
  const now = new Date();
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  const roundedMinutes = Math.ceil(totalMinutes / 30) * 30;
  const boundedMinutes = Math.max(8 * 60, Math.min(17 * 60 + 30, roundedMinutes));
  const hours = String(Math.floor(boundedMinutes / 60)).padStart(2, "0");
  const minutes = String(boundedMinutes % 60).padStart(2, "0");

  return `${hours}:${minutes}`;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, value: number) {
  return new Date(date.getFullYear(), date.getMonth() + value, 1);
}

function getCalendarDays(viewMonth: Date) {
  const monthStart = startOfMonth(viewMonth);
  const monthEnd = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
  const start = new Date(monthStart);
  start.setDate(monthStart.getDate() - monthStart.getDay());
  const end = new Date(monthEnd);
  end.setDate(monthEnd.getDate() + (6 - monthEnd.getDay()));
  const days: Date[] = [];

  for (let cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
    days.push(new Date(cursor));
  }

  return days;
}

function appointmentEndTime(appointmentAt: string, durationMinutes: number) {
  return new Date(new Date(appointmentAt).getTime() + durationMinutes * 60_000).toISOString();
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

function getEligibilityDisplay(appointment: AppointmentRecord) {
  const status = appointment.latest_eligibility_check?.coverage_status ?? "not_checked";

  if (status === "eligible") {
    return {
      label: "Eligible",
      classes: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  if (status === "eligible_with_warning") {
    return {
      label: "Eligible with warning",
      classes: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  if (status === "inactive") {
    return {
      label: "Inactive",
      classes: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }

  if (status === "review_required") {
    return {
      label: "Review required",
      classes: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  return {
    label: "Not checked",
    classes: "border-slate-200 bg-slate-100 text-slate-700",
  };
}

function SchedulerField({
  label,
  name,
  type = "text",
  value,
  onChange,
  required,
  placeholder,
  min,
  step,
}: {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  min?: string | number;
  step?: string | number;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
      <input
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-cyan-500"
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        placeholder={placeholder}
        min={min}
        step={step}
      />
    </label>
  );
}

function SchedulerSelect({
  label,
  name,
  options,
  defaultValue = "",
  required,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
      <select
        name={name}
        required={required}
        defaultValue={defaultValue}
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-cyan-500"
      >
        <option value="" disabled>
          Select
        </option>
        {options.map((option) => (
          <option key={`${name}-${option.value}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TimeSlotField({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        <span className="rounded-full border border-cyan-100 bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-700">
          Quick pick or custom time
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {TIME_SLOTS.map((slot) => (
          <button
            key={slot}
            type="button"
            onClick={() => onChange(slot)}
            className={`rounded-2xl border px-3 py-2 text-sm font-semibold transition ${
              value === slot
                ? "border-cyan-500 bg-cyan-500 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-cyan-300 hover:bg-cyan-50"
            }`}
          >
            {slot}
          </button>
        ))}
      </div>

      <label className="block">
        <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          Custom time
        </span>
        <input
          name={name}
          type="time"
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-cyan-500"
        />
      </label>
    </div>
  );
}

function CreateAppointmentCard({
  selectedDate,
  patients,
  providers,
  action,
}: {
  selectedDate: string;
  patients: PatientOption[];
  providers: ProviderOption[];
  action: AppointmentAction;
}) {
  const [visitDate, setVisitDate] = useState(selectedDate);
  const [visitTime, setVisitTime] = useState(getNextSuggestedTime());
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [location, setLocation] = useState("Main Clinic");

  useEffect(() => {
    setVisitDate(selectedDate);
  }, [selectedDate]);

  return (
    <FormCard
      title="Create appointment"
      description={`Book directly into ${formatLongDate(visitDate)} from the calendar.`}
      action={action}
      submitLabel="Create appointment"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <SchedulerSelect
          label="Patient"
          name="patient_id"
          required
          options={patients.map((patient) => ({
            value: patient.id,
            label: `${patient.first_name} ${patient.last_name} (${patient.medical_record_number})`,
          }))}
        />
        <SchedulerSelect
          label="Provider"
          name="provider_id"
          required
          options={providers.map((provider) => ({
            value: provider.id,
            label: `${provider.first_name} ${provider.last_name} • ${provider.provider_type}`,
          }))}
        />
        <SchedulerField
          label="Visit date"
          name="visit_date"
          type="date"
          value={visitDate}
          onChange={setVisitDate}
          required
        />
        <SchedulerField
          label="Duration (minutes)"
          name="duration_minutes"
          type="number"
          value={durationMinutes}
          onChange={setDurationMinutes}
          min={1}
        />
        <SchedulerField
          label="Location"
          name="location"
          value={location}
          onChange={setLocation}
          placeholder="Main Clinic"
        />
      </div>

      <TimeSlotField label="Visit time" name="visit_time" value={visitTime} onChange={setVisitTime} />

      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-700">Reason for visit</span>
        <input
          name="reason_for_visit"
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-cyan-500"
          placeholder="Follow-up respiratory symptoms"
        />
      </label>
    </FormCard>
  );
}

function AppointmentActionCard({
  appointment,
  patients,
  providers,
  runEligibilityCheckAction,
  updateAppointmentAction,
  updateAppointmentStatusAction,
  deleteAppointmentAction,
}: {
  appointment: AppointmentRecord;
  patients: PatientOption[];
  providers: ProviderOption[];
  runEligibilityCheckAction: AppointmentAction;
  updateAppointmentAction: AppointmentAction;
  updateAppointmentStatusAction: AppointmentAction;
  deleteAppointmentAction: AppointmentAction;
}) {
  const patient = firstRelation<
    NamedRelation & { medical_record_number?: string; patient_insurances?: InsuranceRelation[] }
  >(appointment.patients);
  const provider = firstRelation<NamedRelation & { provider_type?: string }>(appointment.providers);
  const eligibility = appointment.latest_eligibility_check ?? null;
  const eligibilityDisplay = getEligibilityDisplay(appointment);
  const primaryInsurance = [...(patient?.patient_insurances ?? [])].sort((left, right) => {
    const leftRank = left.coverage_rank ?? 999;
    const rightRank = right.coverage_rank ?? 999;

    return leftRank - rightRank;
  })[0];
  const payerName = firstRelation<{ name: string }>(primaryInsurance?.payers)?.name ?? "No payer linked";
  const planName =
    firstRelation<{ plan_name: string }>(primaryInsurance?.payer_plans)?.plan_name ?? "No plan linked";
  const [visitDate, setVisitDate] = useState(formatDateInputValue(appointment.appointment_at));
  const [visitTime, setVisitTime] = useState(formatTimeInputValue(appointment.appointment_at));
  const [durationMinutes, setDurationMinutes] = useState(String(appointment.duration_minutes));
  const [location, setLocation] = useState(appointment.location ?? "Main Clinic");

  return (
    <ActionDisclosure
      title={`${formatTimeLabel(appointment.appointment_at)} • ${
        patient ? `${patient.first_name} ${patient.last_name}` : "Patient appointment"
      }`}
      description={`${appointment.reason_for_visit ?? "Visit scheduled"} • ${
        provider ? `${provider.first_name} ${provider.last_name}` : "Unknown provider"
      } • ${appointment.status.replaceAll("_", " ")}`}
    >
      <div className="rounded-[1.5rem] bg-cyan-50 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-950">Calendar handoff</h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Push this visit into Google Calendar or update the schedule details directly here.
            </p>
          </div>
          <a
            href={buildGoogleCalendarUrl({
              title: `SmartRCM visit: ${patient ? `${patient.first_name} ${patient.last_name}` : "Patient"}`,
              startAt: appointment.appointment_at,
              endAt: appointmentEndTime(appointment.appointment_at, appointment.duration_minutes),
              location: appointment.location ?? "Main Clinic",
              description: [
                `Provider: ${provider ? `${provider.first_name} ${provider.last_name}` : "Unassigned"}`,
                `Reason: ${appointment.reason_for_visit ?? "Visit scheduled"}`,
                "Created from SmartRCM scheduling workspace.",
              ].join("\n"),
            })}
            target="_blank"
            rel="noreferrer"
            className="inline-flex rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
          >
            Add to Google Calendar
          </a>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="grid gap-6">
          <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-slate-950">Eligibility snapshot</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Verify coverage before check-in using the linked insurance record.
                </p>
              </div>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${eligibilityDisplay.classes}`}>
                {eligibilityDisplay.label}
              </span>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Payer</p>
                <p className="mt-2 text-sm font-semibold text-slate-950">{payerName}</p>
                <p className="mt-1 text-sm text-slate-600">{planName}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Member ID</p>
                <p className="mt-2 text-sm font-semibold text-slate-950">
                  {primaryInsurance?.member_id ?? "Missing member ID"}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {primaryInsurance?.active ? "Policy marked active" : "Policy marked inactive"}
                </p>
              </div>
            </div>

            {eligibility ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-sm font-semibold text-slate-950">
                    Copay {formatCurrency(Number(eligibility.copay_amount ?? 0))} • Remaining deductible{" "}
                    {formatCurrency(Number(eligibility.deductible_remaining ?? 0))}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Last checked {new Date(eligibility.checked_at).toLocaleString()}
                  </p>
                </div>
                {(eligibility.response_payload?.warnings ?? []).length > 0 ? (
                  <div className="rounded-2xl bg-amber-50 px-4 py-3">
                    <p className="text-sm font-semibold text-amber-800">Warnings</p>
                    <ul className="mt-2 space-y-1 text-sm text-amber-700">
                      {(eligibility.response_payload?.warnings ?? []).map((warning, index) => (
                        <li key={`${eligibility.id}-warning-${index}`}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {eligibility.response_payload?.nextStep ? (
                  <div className="rounded-2xl bg-cyan-50 px-4 py-3 text-sm text-cyan-800">
                    {eligibility.response_payload.nextStep}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5">
                <p className="text-sm font-semibold text-slate-950">No eligibility result yet</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Run the eligibility check to validate the payer, member ID, and patient responsibility signals before the visit.
                </p>
              </div>
            )}
          </article>

          <FormCard
            title="Verify eligibility"
            description="Run an internal eligibility check using coverage dates, insurance activity, member ID, copay, and deductible data."
            action={runEligibilityCheckAction}
            submitLabel="Run eligibility check"
          >
            <input type="hidden" name="appointment_id" value={appointment.id} />
            <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              This does not call an external payer service. It verifies the appointment against the patient’s active insurance data already stored in SmartRCM.
            </p>
          </FormCard>
        </div>

        <div className="grid gap-6">
        <FormCard
          title="Edit appointment"
          description="Adjust scheduling details, slot time, and location from one place."
          action={updateAppointmentAction}
          submitLabel="Save appointment"
        >
          <input type="hidden" name="appointment_id" value={appointment.id} />
          <div className="grid gap-4 md:grid-cols-2">
            <SchedulerSelect
              label="Patient"
              name="patient_id"
              required
              defaultValue={appointment.patient_id}
              options={patients.map((row) => ({
                value: row.id,
                label: `${row.first_name} ${row.last_name} (${row.medical_record_number})`,
              }))}
            />
            <SchedulerSelect
              label="Provider"
              name="provider_id"
              required
              defaultValue={appointment.provider_id}
              options={providers.map((row) => ({
                value: row.id,
                label: `${row.first_name} ${row.last_name} • ${row.provider_type}`,
              }))}
            />
            <SchedulerField
              label="Visit date"
              name="visit_date"
              type="date"
              value={visitDate}
              onChange={setVisitDate}
              required
            />
            <SchedulerField
              label="Duration (minutes)"
              name="duration_minutes"
              type="number"
              value={durationMinutes}
              onChange={setDurationMinutes}
              min={1}
            />
            <SchedulerField
              label="Location"
              name="location"
              value={location}
              onChange={setLocation}
            />
          </div>

          <TimeSlotField label="Visit time" name="visit_time" value={visitTime} onChange={setVisitTime} />

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Reason for visit</span>
            <input
              name="reason_for_visit"
              defaultValue={appointment.reason_for_visit ?? ""}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-cyan-500"
            />
          </label>
        </FormCard>

        <FormCard
          title="Advance appointment status"
          description={`Current status: ${appointment.status.replaceAll("_", " ")}. Update arrival, completion, or no-show state.`}
          action={updateAppointmentStatusAction}
          submitLabel="Update status"
        >
          <input type="hidden" name="appointment_id" value={appointment.id} />
          <SchedulerSelect
            label="New status"
            name="status"
            required
            defaultValue={appointment.status}
            options={[
              { value: "scheduled", label: "Scheduled" },
              { value: "checked_in", label: "Checked in" },
              { value: "completed", label: "Completed" },
              { value: "cancelled", label: "Cancelled" },
              { value: "no_show", label: "No show" },
            ]}
          />
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Status note</span>
            <input
              name="note"
              placeholder="Eligibility complete, front desk verified copay."
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-cyan-500"
            />
          </label>
          <p className="text-sm leading-6 text-slate-500">
            Provider: {provider ? `${provider.first_name} ${provider.last_name}` : "Unknown provider"}
          </p>
        </FormCard>
        </div>
      </div>

      <FormCard
        title="Delete appointment"
        description="Deletes the appointment if no encounter has been created from it yet."
        action={deleteAppointmentAction}
        submitLabel="Delete appointment"
      >
        <input type="hidden" name="appointment_id" value={appointment.id} />
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Deletion is blocked automatically if an encounter already exists for this appointment.
        </p>
      </FormCard>
    </ActionDisclosure>
  );
}

export function AppointmentCalendarWorkspace({
  appointments,
  patients,
  providers,
  createAppointmentAction,
  runEligibilityCheckAction,
  updateAppointmentAction,
  updateAppointmentStatusAction,
  deleteAppointmentAction,
}: AppointmentCalendarWorkspaceProps) {
  const initialDate = appointments[0]
    ? formatDateKey(new Date(appointments[0].appointment_at))
    : formatDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [visibleMonth, setVisibleMonth] = useState(startOfMonth(parseDateKey(initialDate)));
  const calendarDays = getCalendarDays(visibleMonth);
  const appointmentMap: Record<string, AppointmentRecord[]> = {};

  appointments.forEach((appointment) => {
    const key = formatDateKey(new Date(appointment.appointment_at));
    appointmentMap[key] = [...(appointmentMap[key] ?? []), appointment].sort((left, right) =>
      left.appointment_at.localeCompare(right.appointment_at),
    );
  });

  const selectedDayAppointments = appointmentMap[selectedDate] ?? [];

  useEffect(() => {
    const selected = parseDateKey(selectedDate);
    setVisibleMonth(startOfMonth(selected));
  }, [selectedDate]);

  const nextSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(parseDateKey(selectedDate));
    date.setDate(date.getDate() + index);
    const key = formatDateKey(date);

    return {
      key,
      label: date.toLocaleDateString(undefined, { weekday: "short", day: "numeric" }),
      count: (appointmentMap[key] ?? []).length,
    };
  });
  const maxDailyCount = Math.max(...nextSevenDays.map((day) => day.count), 1);

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-slate-950">Appointment calendar</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Click any day to review appointments or create a new visit directly in that slot.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVisibleMonth((current) => addMonths(current, -1))}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-cyan-300 hover:bg-cyan-50"
              >
                Previous
              </button>
              <div className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700">
                {formatMonthLabel(visibleMonth)}
              </div>
              <button
                type="button"
                onClick={() => setVisibleMonth((current) => addMonths(current, 1))}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-cyan-300 hover:bg-cyan-50"
              >
                Next
              </button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="py-2">
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((day) => {
              const dayKey = formatDateKey(day);
              const dayAppointments = appointmentMap[dayKey] ?? [];
              const isCurrentMonth = day.getMonth() === visibleMonth.getMonth();
              const isSelected = dayKey === selectedDate;

              return (
                <button
                  key={dayKey}
                  type="button"
                  onClick={() => setSelectedDate(dayKey)}
                  className={`min-h-28 rounded-[1.25rem] border p-3 text-left transition ${
                    isSelected
                      ? "border-cyan-500 bg-cyan-50 shadow-sm"
                      : isCurrentMonth
                        ? "border-slate-200 bg-white hover:border-cyan-300 hover:bg-cyan-50/60"
                        : "border-slate-200 bg-slate-50 text-slate-400 hover:border-cyan-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-sm font-semibold ${isSelected ? "text-cyan-800" : "text-slate-900"}`}>
                      {day.getDate()}
                    </span>
                    {dayAppointments.length > 0 ? (
                      <span className="rounded-full bg-slate-950 px-2 py-1 text-[11px] font-semibold text-white">
                        {dayAppointments.length}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 space-y-1">
                    {dayAppointments.slice(0, 2).map((appointment) => (
                      <div
                        key={appointment.id}
                        className="rounded-xl bg-white/90 px-2 py-1 text-[11px] font-medium text-slate-700 shadow-sm"
                      >
                        {formatTimeLabel(appointment.appointment_at)} {appointment.status.replaceAll("_", " ")}
                      </div>
                    ))}
                    {dayAppointments.length > 2 ? (
                      <p className="text-[11px] font-semibold text-slate-500">
                        +{dayAppointments.length - 2} more appointments
                      </p>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </article>

        <div className="grid gap-6">
          <article className="rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-slate-950">Selected day</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{formatLongDate(selectedDate)}</p>
              </div>
              <div className="rounded-full border border-cyan-100 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-800">
                {selectedDayAppointments.length} appointments
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {selectedDayAppointments.length > 0 ? (
                selectedDayAppointments.map((appointment) => {
                  const patient = firstRelation<NamedRelation>(appointment.patients);
                  const provider = firstRelation<NamedRelation & { provider_type?: string }>(appointment.providers);
                  const eligibilityDisplay = getEligibilityDisplay(appointment);

                  return (
                    <div
                      key={`selected-${appointment.id}`}
                      className="rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-950">
                            {formatTimeLabel(appointment.appointment_at)} •{" "}
                            {patient ? `${patient.first_name} ${patient.last_name}` : "Patient"}
                          </p>
                          <p className="mt-1 text-sm leading-6 text-slate-600">
                            {appointment.reason_for_visit ?? "Visit scheduled"} •{" "}
                            {provider ? `${provider.first_name} ${provider.last_name}` : "Unknown provider"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                            {appointment.status.replaceAll("_", " ")}
                          </span>
                          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${eligibilityDisplay.classes}`}>
                            {eligibilityDisplay.label}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-[1.25rem] border border-dashed border-slate-300 bg-slate-50 px-4 py-6">
                  <p className="text-base font-semibold text-slate-950">No appointments booked</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Use the create form below to book the first appointment for this date.
                  </p>
                </div>
              )}
            </div>
          </article>

          <article className="rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]">
            <h2 className="text-xl font-semibold tracking-tight text-slate-950">Next 7 days load</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Quick schedule pressure view based on the currently selected day.
            </p>

            <div className="mt-6 space-y-4">
              {nextSevenDays.map((day) => (
                <div key={day.key}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{day.label}</p>
                    <p className="text-sm text-slate-600">{day.count} booked</p>
                  </div>
                  <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,_#0891b2,_#22c55e)]"
                      style={{ width: `${Math.max((day.count / maxDailyCount) * 100, day.count > 0 ? 12 : 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      </section>

      <CreateAppointmentCard
        selectedDate={selectedDate}
        patients={patients}
        providers={providers}
        action={createAppointmentAction}
      />

      <DataTableCard
        title="Appointment queue"
        subtitle="Live booking data with linked patient and provider details."
        headers={["Patient", "Provider", "Visit", "Reason", "Eligibility", "Status", "Calendar"]}
        rows={appointments.map((appointment) => {
          const patient = firstRelation<NamedRelation>(appointment.patients);
          const provider = firstRelation<NamedRelation & { provider_type?: string }>(appointment.providers);
          const eligibilityDisplay = getEligibilityDisplay(appointment);
          const calendarUrl = buildGoogleCalendarUrl({
            title: `SmartRCM visit: ${patient ? `${patient.first_name} ${patient.last_name}` : "Patient"}`,
            startAt: appointment.appointment_at,
            endAt: appointmentEndTime(appointment.appointment_at, appointment.duration_minutes),
            location: appointment.location ?? "Main Clinic",
            description: [
              `Provider: ${provider ? `${provider.first_name} ${provider.last_name}` : "Unassigned"}`,
              `Reason: ${appointment.reason_for_visit ?? "Visit scheduled"}`,
              "Created from SmartRCM scheduling workspace.",
            ].join("\n"),
          });

          return [
            patient ? `${patient.first_name} ${patient.last_name}` : "Unknown patient",
            provider ? `${provider.first_name} ${provider.last_name}` : "Unknown provider",
            new Date(appointment.appointment_at).toLocaleString(),
            appointment.reason_for_visit ?? "No reason entered",
            <span
              key={`eligibility-${appointment.id}`}
              className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${eligibilityDisplay.classes}`}
            >
              {eligibilityDisplay.label}
            </span>,
            appointment.status.replaceAll("_", " "),
            <a
              key={`calendar-${appointment.id}`}
              href={calendarUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex rounded-full border border-cyan-200 px-3 py-1.5 text-sm font-semibold text-cyan-700 transition hover:border-cyan-500 hover:bg-cyan-50"
            >
              Add to Google Calendar
            </a>,
          ];
        })}
      />

      <section className="grid gap-6">
        {selectedDayAppointments.map((appointment) => (
          <AppointmentActionCard
            key={appointment.id}
            appointment={appointment}
            patients={patients}
            providers={providers}
            runEligibilityCheckAction={runEligibilityCheckAction}
            updateAppointmentAction={updateAppointmentAction}
            updateAppointmentStatusAction={updateAppointmentStatusAction}
            deleteAppointmentAction={deleteAppointmentAction}
          />
        ))}
      </section>
    </div>
  );
}
