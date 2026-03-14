type FormCardProps = {
  title: string;
  description: string;
  action: (formData: FormData) => void | Promise<void>;
  children: React.ReactNode;
  submitLabel: string;
};

export function FormCard({
  title,
  description,
  action,
  children,
  submitLabel,
}: FormCardProps) {
  return (
    <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>

      <form action={action} className="mt-5 space-y-4">
        {children}
        <button
          type="submit"
          className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-700"
        >
          {submitLabel}
        </button>
      </form>
    </article>
  );
}
