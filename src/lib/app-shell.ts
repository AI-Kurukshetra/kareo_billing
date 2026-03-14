export type AppMetric = {
  label: string;
  value: string;
  change: string;
};

export type QueueItem = {
  title: string;
  subtitle: string;
  status: string;
};

export type ActivityItem = {
  time: string;
  title: string;
  detail: string;
  tone?: "neutral" | "positive" | "warning" | "negative";
};

export type InsightItem = {
  label: string;
  value: string;
  detail: string;
};

export type AppSection = {
  href: string;
  label: string;
  caption: string;
};

export const staffSections: AppSection[] = [
  { href: "/dashboard", label: "Dashboard", caption: "KPIs and work queues" },
  { href: "/patients", label: "Patients", caption: "Demographics and insurance" },
  { href: "/appointments", label: "Appointments", caption: "Scheduling and intake" },
  { href: "/prior-auth", label: "Prior Auth", caption: "Requests and approvals" },
  { href: "/encounters", label: "Encounters", caption: "Coding and documentation" },
  { href: "/claims", label: "Claims", caption: "Submission and status tracking" },
  { href: "/denials", label: "Denials", caption: "Recovery and appeals" },
  { href: "/payments", label: "Payments", caption: "ERA, posting, statements" },
  { href: "/documents", label: "Documents", caption: "Internal file control" },
  { href: "/reports", label: "Reports", caption: "Revenue and aging analytics" },
  { href: "/settings", label: "Settings", caption: "Automation, exports, audit" },
];

export const portalSections: AppSection[] = [
  { href: "/portal", label: "Overview", caption: "Balances and next steps" },
  { href: "/portal/statements", label: "Statements", caption: "View issued statements" },
  { href: "/portal/payments", label: "Payments", caption: "Track payment activity" },
  { href: "/portal/payment-plans", label: "Payment Plans", caption: "Review installment plans" },
  { href: "/portal/documents", label: "Documents", caption: "Portal-safe files" },
];

export const dashboardMetrics: AppMetric[] = [
  { label: "Charges in flight", value: "$128.4K", change: "+8.2% vs last week" },
  { label: "Denied claims", value: "14", change: "5 need action today" },
  { label: "Patient AR", value: "$18.7K", change: "12 statements overdue" },
  { label: "Clean claim rate", value: "93.4%", change: "+1.6 pts this month" },
];

export const dashboardQueues: QueueItem[] = [
  {
    title: "High-risk draft claims",
    subtitle: "5 claims flagged by review before submission",
    status: "Review today",
  },
  {
    title: "Denials awaiting owner action",
    subtitle: "3 CO-16 denials missing documentation follow-up",
    status: "Escalated",
  },
  {
    title: "Payments pending posting",
    subtitle: "2 simulated ERA batches received this morning",
    status: "Ready",
  },
];

export const moduleMetrics: Record<string, AppMetric[]> = {
  patients: [
    { label: "Active patients", value: "1,248", change: "42 added this quarter" },
    { label: "Missing insurance", value: "19", change: "Needs front-desk outreach" },
    { label: "Portal invited", value: "318", change: "61% activation rate" },
  ],
  appointments: [
    { label: "Today's visits", value: "26", change: "4 checked in" },
    { label: "Eligibility pending", value: "7", change: "Run before lunch" },
    { label: "No-show risk", value: "3", change: "Call reminders queued" },
  ],
  encounters: [
    { label: "Ready for coding", value: "11", change: "6 need diagnosis review" },
    { label: "Coder backlog", value: "2.1 days", change: "Within target" },
    { label: "AI coding drafts", value: "8", change: "Staff review required" },
  ],
  claims: [
    { label: "Ready to submit", value: "22", change: "9 flagged low risk" },
    { label: "In process", value: "63", change: "14 expected this week" },
    { label: "First pass accepted", value: "93.4%", change: "Driven by scrubber" },
  ],
  denials: [
    { label: "Open denials", value: "14", change: "5 new this week" },
    { label: "Appeal-ready", value: "3", change: "Deadline within 48h" },
    { label: "Recovered revenue", value: "$9.2K", change: "Month to date" },
  ],
  payments: [
    { label: "Unposted remits", value: "2", change: "Received today" },
    { label: "Patient balances", value: "$18.7K", change: "12 overdue statements" },
    { label: "Payment plans", value: "9", change: "3 need review" },
  ],
  reports: [
    { label: "Net collections", value: "$412K", change: "+6.9% month over month" },
    { label: "AR > 60 days", value: "$21.4K", change: "-4.1% this month" },
    { label: "Avg days in A/R", value: "31.6", change: "Approaching target 30" },
  ],
  settings: [
    { label: "Providers", value: "12", change: "2 inactive" },
    { label: "Workflow rules", value: "7", change: "3 enabled on denials" },
    { label: "Export jobs", value: "4", change: "Last run 2 hours ago" },
  ],
  portal: [
    { label: "Current balance", value: "$35.00", change: "Due Apr 03" },
    { label: "Open plans", value: "1", change: "Next draft payment due soon" },
    { label: "Documents", value: "4", change: "2 shared this month" },
  ],
};

const defaultExperience = {
  activity: [
    {
      time: "08:10",
      title: "Morning worklist refreshed",
      detail: "Priority queues were reprioritized using claim age, denial status, and balance exposure.",
      tone: "neutral" as const,
    },
    {
      time: "09:05",
      title: "Front-office updates received",
      detail: "New intake details and coverage changes are already reflected in the workspace.",
      tone: "positive" as const,
    },
    {
      time: "10:20",
      title: "Supervisor review requested",
      detail: "A small set of records still needs owner follow-up before the next release cycle.",
      tone: "warning" as const,
    },
  ],
  insights: [
    {
      label: "Team focus",
      value: "Protect first-pass outcomes",
      detail: "Keep edits, coding exceptions, and missing coverage items moving before noon.",
    },
    {
      label: "Service level",
      value: "< 24h response",
      detail: "Queues on this screen are intended to surface same-day operational actions.",
    },
  ],
};

const moduleExperiences: Record<string, { activity: ActivityItem[]; insights: InsightItem[] }> = {
  "command center": {
    activity: [
      {
        time: "08:12",
        title: "Payer status feed reconciled",
        detail: "Accepted, in-process, and denial events rolled into the dashboard queue summary.",
        tone: "positive",
      },
      {
        time: "09:26",
        title: "High-risk claims escalated",
        detail: "Three records crossed the review threshold after scrubber findings were updated.",
        tone: "warning",
      },
      {
        time: "10:04",
        title: "Collections visibility expanded",
        detail: "Patient balance signals were refreshed for statements, plans, and follow-up tasks.",
        tone: "neutral",
      },
    ],
    insights: [
      {
        label: "Priority today",
        value: "Claim review before submission",
        detail: "Clean up charting gaps and missing payer details before new batches move out.",
      },
      {
        label: "Leadership watch",
        value: "A/R aging and denial lift",
        detail: "Use this page to spot blocked dollars before they spread across downstream queues.",
      },
    ],
  },
  "patient intake": {
    activity: [
      {
        time: "08:18",
        title: "New registrations routed",
        detail: "Recently created patient profiles were sent to insurance verification and portal outreach.",
        tone: "positive",
      },
      {
        time: "09:42",
        title: "Coverage gaps surfaced",
        detail: "Missing subscriber data and inactive plans were flagged for front-desk follow-up.",
        tone: "warning",
      },
      {
        time: "10:15",
        title: "Demographic updates posted",
        detail: "Address and guarantor changes were captured without interrupting linked financial history.",
        tone: "neutral",
      },
    ],
    insights: [
      {
        label: "Best next action",
        value: "Resolve missing insurance",
        detail: "Clean registration data reduces claim edits and rework across every downstream module.",
      },
      {
        label: "Operational note",
        value: "Portal-ready patients move faster",
        detail: "Email-ready records can be invited into self-service billing and statement review sooner.",
      },
    ],
  },
  scheduling: {
    activity: [
      {
        time: "07:55",
        title: "Day schedule finalized",
        detail: "Provider blocks, patient arrivals, and intake readiness were synchronized for the next clinic window.",
        tone: "positive",
      },
      {
        time: "09:10",
        title: "Eligibility follow-up started",
        detail: "Scheduled visits without coverage confirmation were moved into the verification worklist.",
        tone: "warning",
      },
      {
        time: "10:28",
        title: "Completed visits handed off",
        detail: "Finished appointments were prepared for encounter creation and coding review.",
        tone: "neutral",
      },
    ],
    insights: [
      {
        label: "Clinic focus",
        value: "Keep intake ahead of visits",
        detail: "The strongest schedule is the one that leaves no surprise eligibility work at check-in.",
      },
      {
        label: "Queue health",
        value: "Same-day readiness",
        detail: "Track arrivals, eligibility gaps, and completed visits that should become encounters next.",
      },
    ],
  },
  "authorization desk": {
    activity: [
      {
        time: "08:22",
        title: "Authorization follow-up queue refreshed",
        detail: "Requests nearing expiry and unapproved procedures were surfaced for staff review.",
        tone: "warning",
      },
      {
        time: "09:18",
        title: "Approved requests linked",
        detail: "Authorization numbers were attached to records that can now move into claim generation safely.",
        tone: "positive",
      },
      {
        time: "10:06",
        title: "Payer documentation requested",
        detail: "Missing notes and supporting procedure context were flagged before submission.",
        tone: "neutral",
      },
    ],
    insights: [
      {
        label: "Primary goal",
        value: "Prevent avoidable denials",
        detail: "Prior auth work is most valuable when it protects claims before they ever enter payer review.",
      },
      {
        label: "Operations note",
        value: "Watch expiry and approval lag",
        detail: "Keep request status, auth numbers, and due dates current so staff do not resubmit blind.",
      },
    ],
  },
  "claims pipeline": {
    activity: [
      {
        time: "08:07",
        title: "Fresh claim batch assembled",
        detail: "New coded encounters were converted into submission-ready drafts for review.",
        tone: "positive",
      },
      {
        time: "09:31",
        title: "Edit severity increased",
        detail: "Missing diagnosis pointers and place-of-service issues pushed several claims back to review.",
        tone: "warning",
      },
      {
        time: "10:22",
        title: "Prediction results posted",
        detail: "AI denial risk scores were written back so staff can decide what needs manual attention.",
        tone: "neutral",
      },
    ],
    insights: [
      {
        label: "Submission standard",
        value: "High-confidence clean claims",
        detail: "Use edits and denial signals together so only defensible claims move forward.",
      },
      {
        label: "Manager note",
        value: "Review before release",
        detail: "The queue is healthiest when claim generation and review stay tightly paired.",
      },
    ],
  },
  "revenue posting": {
    activity: [
      {
        time: "08:24",
        title: "ERA posting window opened",
        detail: "Payer receipts, patient payments, and statement follow-up tasks are lined up in one finance lane.",
        tone: "positive",
      },
      {
        time: "09:18",
        title: "A/R watchlist expanded",
        detail: "Overdue balances and open collections were reprioritized for billing outreach.",
        tone: "warning",
      },
      {
        time: "10:11",
        title: "Installment review prepared",
        detail: "Payment plan candidates were surfaced for accounts that should avoid collections escalation.",
        tone: "neutral",
      },
    ],
    insights: [
      {
        label: "Primary goal",
        value: "Convert balances into cash",
        detail: "Post receipts quickly, issue statements with context, and protect accounts suited for plans.",
      },
      {
        label: "Collections guardrail",
        value: "Escalate with context",
        detail: "Use recent statement and payment activity before moving an account deeper into collections.",
      },
    ],
  },
  analytics: {
    activity: [
      {
        time: "08:05",
        title: "Daily revenue snapshot prepared",
        detail: "Collections, A/R aging, and denial performance were rolled into the reporting layer.",
        tone: "neutral",
      },
      {
        time: "09:20",
        title: "Low-performing payers isolated",
        detail: "Aging and denial patterns now point to contracts needing closer management review.",
        tone: "warning",
      },
      {
        time: "10:02",
        title: "Collection trend improved",
        detail: "Recent payments pulled several balances out of the 60+ day bucket.",
        tone: "positive",
      },
    ],
    insights: [
      {
        label: "What matters",
        value: "Operational, not decorative",
        detail: "Reports should tell staff exactly which balances, payers, and queues need intervention.",
      },
      {
        label: "Leadership lens",
        value: "Cash speed over vanity metrics",
        detail: "Collection velocity and rework prevention matter more than raw activity volume.",
      },
    ],
  },
  "document control": {
    activity: [
      {
        time: "08:09",
        title: "Internal documents indexed",
        detail: "Patient, claim, and denial attachments were grouped for faster operational retrieval.",
        tone: "neutral",
      },
      {
        time: "09:33",
        title: "Appeal packet prepared",
        detail: "Denial support materials were linked so recovery staff can move faster on follow-up.",
        tone: "positive",
      },
      {
        time: "10:27",
        title: "Missing attachment flagged",
        detail: "A small set of work items still needs supporting documents before submission or appeal.",
        tone: "warning",
      },
    ],
    insights: [
      {
        label: "Document role",
        value: "Support downstream action",
        detail: "Documents matter when they reduce rework on denials, prior auth, and patient balance disputes.",
      },
      {
        label: "Control note",
        value: "Keep links explicit",
        detail: "Attach files directly to patients, claims, and denials instead of burying them in freeform notes.",
      },
    ],
  },
  "operations control": {
    activity: [
      {
        time: "08:14",
        title: "Permissions audit completed",
        detail: "User roles, queue access, and ownership rules were checked against current workflows.",
        tone: "neutral",
      },
      {
        time: "09:07",
        title: "Automation rules queued",
        detail: "Denial follow-up and statement aging logic are ready for activation after review.",
        tone: "positive",
      },
      {
        time: "10:16",
        title: "Provider setup exception raised",
        detail: "A small set of routing identifiers is still incomplete for clean downstream claim submission.",
        tone: "warning",
      },
    ],
    insights: [
      {
        label: "Admin focus",
        value: "Protect workflow consistency",
        detail: "This page should reduce exceptions, orphaned work, and permissions drift.",
      },
      {
        label: "Change control",
        value: "Small edits, clear ownership",
        detail: "Treat configuration like revenue infrastructure, not a dumping ground for settings.",
      },
    ],
  },
  "patient portal": {
    activity: [
      {
        time: "This week",
        title: "Latest statement delivered",
        detail: "Balance details, due dates, and payment options are visible from one overview.",
        tone: "neutral",
      },
      {
        time: "Today",
        title: "Balance refreshed",
        detail: "Payments and plan activity update the billing summary without waiting for a batch cycle.",
        tone: "positive",
      },
      {
        time: "Next step",
        title: "Installment support available",
        detail: "Patients can review open plans or move directly into a payment action from this workspace.",
        tone: "warning",
      },
    ],
    insights: [
      {
        label: "Portal goal",
        value: "Clarity first",
        detail: "Patients should immediately understand what is due, what changed, and what they can do next.",
      },
      {
        label: "Experience note",
        value: "Simple, calm billing",
        detail: "Keep language direct and remove operational complexity from the patient-facing view.",
      },
    ],
  },
  "portal statements": {
    activity: [
      {
        time: "Recent",
        title: "Statements grouped chronologically",
        detail: "Each statement is presented with amount, status, and a direct payment action when still open.",
        tone: "neutral",
      },
      {
        time: "Updated",
        title: "Open balances highlighted",
        detail: "Unsettled statements stay visible until the balance is fully resolved.",
        tone: "warning",
      },
      {
        time: "Clear",
        title: "Paid statements retained",
        detail: "Settled history remains accessible for patient reference and reconciliation.",
        tone: "positive",
      },
    ],
    insights: [
      {
        label: "Patient guidance",
        value: "Show status with dates",
        detail: "Patients should not need to interpret billing codes to know what still needs action.",
      },
      {
        label: "Collection support",
        value: "Reduce repeat calls",
        detail: "A strong statement view lowers inbound questions by making balances self-explanatory.",
      },
    ],
  },
  "portal payments": {
    activity: [
      {
        time: "Recent",
        title: "Payment history organized",
        detail: "Self-pay activity and claim-linked payments remain visible in one patient-facing ledger.",
        tone: "neutral",
      },
      {
        time: "Now",
        title: "Open statement prioritized",
        detail: "If money is still due, the current payment action remains above the historical feed.",
        tone: "warning",
      },
      {
        time: "After payment",
        title: "Balances refresh immediately",
        detail: "Posted payments roll back into the latest totals and reduce confusion after checkout.",
        tone: "positive",
      },
    ],
    insights: [
      {
        label: "What patients need",
        value: "Trustworthy payment history",
        detail: "Date, method, amount, and reference context should be visible without contacting support.",
      },
      {
        label: "Billing outcome",
        value: "Shorter time to payment",
        detail: "Keep the active balance and the payment form close together when an account is still open.",
      },
    ],
  },
  "portal payment plans": {
    activity: [
      {
        time: "Current",
        title: "Installment plans summarized",
        detail: "Patients can see monthly amount, term, and next due date in one place.",
        tone: "neutral",
      },
      {
        time: "If overdue",
        title: "Staff review may be required",
        detail: "Plan holds and missed drafts can be escalated without losing patient context.",
        tone: "warning",
      },
      {
        time: "Stable",
        title: "Predictable follow-up",
        detail: "Active plans make patient responsibility easier to manage than rolling statement balances.",
        tone: "positive",
      },
    ],
    insights: [
      {
        label: "Plan intent",
        value: "Turn large balances into predictable steps",
        detail: "Patients should understand the structure of the agreement at a glance.",
      },
      {
        label: "Operations note",
        value: "Reduce avoidable collections",
        detail: "Installment visibility works best when next due dates and status are always current.",
      },
    ],
  },
  "portal documents": {
    activity: [
      {
        time: "Recent",
        title: "Billing packets assembled",
        detail: "Statements, receipts, and plan summaries are available in a single document lane.",
        tone: "neutral",
      },
      {
        time: "Shared",
        title: "Account-ready files posted",
        detail: "Patients can revisit payment confirmations and summaries without calling the billing office.",
        tone: "positive",
      },
      {
        time: "Follow-up",
        title: "Replacement requests reduced",
        detail: "A clear document history lowers manual resend work for billing staff.",
        tone: "warning",
      },
    ],
    insights: [
      {
        label: "Portal value",
        value: "Make documents self-serve",
        detail: "The best document experience removes friction from statement review and payment proof lookup.",
      },
      {
        label: "Support note",
        value: "Keep files billing-safe",
        detail: "Show only items the patient needs to act on or retain for their records.",
      },
    ],
  },
};

export function getModuleExperience(key: string) {
  return moduleExperiences[key.toLowerCase()] ?? defaultExperience;
}
