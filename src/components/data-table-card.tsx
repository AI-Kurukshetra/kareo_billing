type DataTableCardProps = {
  title: string;
  subtitle: string;
  headers: string[];
  rows: React.ReactNode[][];
  emptyStateTitle?: string;
  emptyStateDescription?: string;
};

export function DataTableCard({
  title,
  subtitle,
  headers,
  rows,
  emptyStateTitle = "No records yet",
  emptyStateDescription = "Records will appear here as activity is captured.",
}: DataTableCardProps) {
  return (
    <article className="rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]">
      <h2 className="text-xl font-semibold tracking-tight text-slate-950">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{subtitle}</p>

      {rows.length > 0 ? (
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                {headers.map((header) => (
                  <th key={header} className="px-3 py-3 font-medium">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={`${title}-${index}`}
                  className="border-b border-slate-100 transition last:border-none hover:bg-slate-50/70"
                >
                  {row.map((cell, cellIndex) => (
                    <td key={`${title}-${index}-${cellIndex}`} className="px-3 py-4 align-top text-slate-700">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50/80 px-5 py-8">
          <p className="text-base font-semibold text-slate-950">{emptyStateTitle}</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">{emptyStateDescription}</p>
        </div>
      )}
    </article>
  );
}
