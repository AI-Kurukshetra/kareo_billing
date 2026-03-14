type ActionDisclosureProps = {
  title: string;
  description: string;
  children: React.ReactNode;
};

export function ActionDisclosure({
  title,
  description,
  children,
}: ActionDisclosureProps) {
  return (
    <details className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-950">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
        </div>
        <span className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">
          Open actions
        </span>
      </summary>

      <div className="mt-5 space-y-4">{children}</div>
    </details>
  );
}
