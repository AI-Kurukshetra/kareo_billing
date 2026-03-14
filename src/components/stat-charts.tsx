type TrendPoint = {
  label: string;
  value: number;
};

type BarDatum = {
  label: string;
  value: number;
  note: string;
};

type AreaTrendCardProps = {
  title: string;
  subtitle: string;
  data: TrendPoint[];
  colorClassName?: string;
  valuePrefix?: string;
  valueSuffix?: string;
};

type BarStatsCardProps = {
  title: string;
  subtitle: string;
  data: BarDatum[];
  valueSuffix?: string;
};

function formatMetricValue(value: number, prefix = "", suffix = "") {
  return `${prefix}${value}${suffix}`;
}

function buildChartGeometry(data: TrendPoint[]) {
  const width = 540;
  const height = 220;
  const paddingX = 26;
  const paddingY = 20;
  const graphWidth = width - paddingX * 2;
  const graphHeight = height - paddingY * 2;
  const maxValue = Math.max(...data.map((point) => point.value), 1);
  const stepX = data.length > 1 ? graphWidth / (data.length - 1) : 0;

  const points = data.map((point, index) => {
    const x = paddingX + stepX * index;
    const y = height - paddingY - (point.value / maxValue) * graphHeight;

    return { ...point, x, y };
  });

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  const areaPath = `${linePath} L ${paddingX + graphWidth} ${height - paddingY} L ${paddingX} ${
    height - paddingY
  } Z`;

  return { width, height, paddingX, paddingY, graphWidth, graphHeight, maxValue, points, linePath, areaPath };
}

export function AreaTrendCard({
  title,
  subtitle,
  data,
  colorClassName = "stroke-cyan-600",
  valuePrefix,
  valueSuffix,
}: AreaTrendCardProps) {
  const geometry = buildChartGeometry(data);
  const latestValue = data[data.length - 1]?.value ?? 0;

  return (
    <article className="rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-950">{title}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{subtitle}</p>
        </div>
        <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 px-4 py-3 text-right">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Latest</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
            {formatMetricValue(latestValue, valuePrefix, valueSuffix)}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <svg viewBox={`0 0 ${geometry.width} ${geometry.height}`} className="h-60 w-full">
          <defs>
            <linearGradient id={`trend-fill-${title.replace(/\s+/g, "-").toLowerCase()}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(34 211 238 / 0.35)" />
              <stop offset="100%" stopColor="rgb(34 211 238 / 0.03)" />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3].map((lineIndex) => {
            const y =
              geometry.paddingY +
              (geometry.graphHeight / 3) * lineIndex;

            return (
              <line
                key={`grid-${lineIndex}`}
                x1={geometry.paddingX}
                x2={geometry.paddingX + geometry.graphWidth}
                y1={y}
                y2={y}
                className="stroke-slate-200"
                strokeDasharray="4 6"
              />
            );
          })}

          <path
            d={geometry.areaPath}
            fill={`url(#trend-fill-${title.replace(/\s+/g, "-").toLowerCase()})`}
          />
          <path d={geometry.linePath} fill="none" className={colorClassName} strokeWidth="4" strokeLinecap="round" />

          {geometry.points.map((point) => (
            <g key={`${title}-${point.label}`}>
              <circle cx={point.x} cy={point.y} r="5" className="fill-white stroke-cyan-700" strokeWidth="3" />
              <text x={point.x} y={geometry.height - 4} textAnchor="middle" className="fill-slate-500 text-[11px]">
                {point.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </article>
  );
}

export function BarStatsCard({ title, subtitle, data, valueSuffix = "" }: BarStatsCardProps) {
  const maxValue = Math.max(...data.map((item) => item.value), 1);

  return (
    <article className="rounded-[1.75rem] border border-slate-200/90 bg-white p-6 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.5)]">
      <h2 className="text-xl font-semibold tracking-tight text-slate-950">{title}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{subtitle}</p>

      <div className="mt-6 space-y-5">
        {data.map((item) => (
          <div key={`${title}-${item.label}`}>
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-950">{item.label}</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">{item.note}</p>
              </div>
              <p className="text-sm font-semibold text-slate-700">
                {item.value}
                {valueSuffix}
              </p>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,_#0891b2,_#22c55e)]"
                style={{ width: `${Math.max((item.value / maxValue) * 100, 10)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
