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

export type AppSection = {
  href: string;
  label: string;
  caption: string;
};

export const staffSections: AppSection[] = [
  { href: "/dashboard", label: "Dashboard", caption: "KPIs and work queues" },
  { href: "/patients", label: "Patients", caption: "Demographics and insurance" },
  { href: "/appointments", label: "Appointments", caption: "Scheduling and intake" },
  { href: "/encounters", label: "Encounters", caption: "Coding and documentation" },
  { href: "/claims", label: "Claims", caption: "Submission and status tracking" },
  { href: "/denials", label: "Denials", caption: "Recovery and appeals" },
  { href: "/payments", label: "Payments", caption: "ERA, posting, statements" },
  { href: "/reports", label: "Reports", caption: "Revenue and aging analytics" },
  { href: "/settings", label: "Settings", caption: "Practice, users, workflow rules" },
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
