"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Loader2,
  RefreshCw,
  Wrench,
  XCircle,
} from "lucide-react";
import axiosClient from "@/utils/axios";

/* Status palette (reserved, always paired with an icon + label). */
const STATE = {
  operational: { label: "Operational", color: "#0aac23", text: "text-[#53c556]", Icon: CheckCircle2 },
  degraded: { label: "Degraded", color: "#fbb315", text: "text-[#fbb315]", Icon: AlertTriangle },
  down: { label: "Outage", color: "#dc3c3d", text: "text-[#ef6b6b]", Icon: XCircle },
  starting: { label: "Starting", color: "#7aa2ff", text: "text-[#7aa2ff]", Icon: Loader2 },
  maintenance: { label: "Maintenance", color: "#7aa2ff", text: "text-[#7aa2ff]", Icon: Wrench },
  nodata: { label: "No data", color: "#303030", text: "text-white/40", Icon: Clock },
};

const BANNER = {
  operational: "All systems operational",
  degraded: "Some systems are degraded",
  down: "Partial outage",
  starting: "Starting up",
  maintenance: "Deploying — planned maintenance",
};

function useStatus() {
  return useQuery({
    queryKey: ["admin", "status"],
    queryFn: async () => (await axiosClient.get("/admin/status")).data,
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
    placeholderData: (prev) => prev,
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
  });
}

function fmtDuration(seconds) {
  if (seconds == null) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
}

function fmtSince(iso) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function dayState(day) {
  const total = day.operational + day.degraded + day.down;
  if (!total) return "nodata";
  // Anything above a couple of failed probes marks the day.
  if (day.down / total > 0.01) return "down";
  if ((day.degraded + day.down) / total > 0.01) return "degraded";
  return "operational";
}

function uptimePct(days) {
  let ok = 0;
  let total = 0;
  for (const d of days) {
    ok += d.operational + d.degraded * 0.5;
    total += d.operational + d.degraded + d.down;
  }
  return total ? (ok / total) * 100 : null;
}

function StatePill({ state }) {
  const s = STATE[state] ?? STATE.nodata;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${s.text}`}>
      <s.Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
      {s.label}
    </span>
  );
}

/** 90 day-cells; hover shows the day's breakdown. */
function UptimeBars({ days }) {
  const [hover, setHover] = useState(null);
  const shown = days.slice(-90);
  return (
    <div className="relative">
      <div className="flex h-8 items-stretch gap-[2px]" onMouseLeave={() => setHover(null)}>
        {shown.map((d, i) => {
          const st = dayState(d);
          return (
            <button
              type="button"
              key={d.date}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              aria-label={`${d.date}: ${STATE[st].label}`}
              className={`min-w-0 flex-1 rounded-[2px] transition-opacity ${
                i < shown.length - 45 ? "hidden sm:block" : ""
              } ${hover != null && hover !== i ? "opacity-60" : ""}`}
              style={{ backgroundColor: STATE[st].color }}
            />
          );
        })}
      </div>
      {hover != null && shown[hover] ? (
        <div
          className="pointer-events-none absolute bottom-full z-10 mb-2 w-48 -translate-x-1/2 rounded-xl border border-white/10 bg-gray-950 px-3 py-2 text-xs shadow-xl"
          style={{ left: `${((hover + 0.5) / shown.length) * 100}%` }}
        >
          <p className="font-medium text-white">
            {new Date(`${shown[hover].date}T00:00:00Z`).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
          </p>
          <div className="mt-1">
            <StatePill state={dayState(shown[hover])} />
          </div>
          {dayState(shown[hover]) !== "nodata" ? (
            <p className="mt-1 tabular-nums text-white/50">
              {shown[hover].operational} ok · {shown[hover].degraded} slow · {shown[hover].down} failed
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="mt-1.5 flex justify-between text-[11px] text-white/35">
        <span className="hidden sm:inline">90 days ago</span>
        <span className="sm:hidden">45 days ago</span>
        <span>Today</span>
      </div>
    </div>
  );
}

/** Single-series latency line for the last few hours with a hover crosshair. */
function LatencyChart({ samples, componentId }) {
  const [hover, setHover] = useState(null);
  const points = useMemo(
    () =>
      samples
        .map((s) => ({ t: s.t, ms: s.c?.[componentId]?.ms, s: s.c?.[componentId]?.s }))
        .filter((p) => Number.isFinite(p.ms)),
    [samples, componentId],
  );

  if (points.length < 2) {
    return <p className="py-6 text-center text-xs text-white/40">Collecting samples — one per minute.</p>;
  }

  const W = 600;
  const H = 120;
  const PAD = { l: 36, r: 8, t: 8, b: 18 };
  const maxMs = Math.max(10, ...points.map((p) => p.ms)) * 1.15;
  const t0 = points[0].t;
  const t1 = points[points.length - 1].t;
  const x = (t) => PAD.l + ((t - t0) / Math.max(1, t1 - t0)) * (W - PAD.l - PAD.r);
  const y = (ms) => PAD.t + (1 - ms / maxMs) * (H - PAD.t - PAD.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.ms).toFixed(1)}`).join("");
  const ticks = [0, maxMs / 2, maxMs].map((v) => Math.round(v));
  const hp = hover != null ? points[hover] : null;

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0;
    for (let i = 1; i < points.length; i++) {
      if (Math.abs(x(points[i].t) - px) < Math.abs(x(points[best].t) - px)) best = i;
    }
    setHover(best);
  };

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-32 w-full touch-none"
        preserveAspectRatio="none"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label="Response time over the last hours"
      >
        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="#303030" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <text x={PAD.l - 6} y={y(v) + 3} textAnchor="end" className="fill-white/35" fontSize="10">
              {v}ms
            </text>
          </g>
        ))}
        <path d={path} fill="none" stroke="#7aa2ff" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {points
          .filter((p) => p.s && p.s !== "operational")
          .map((p) => (
            <circle key={p.t} cx={x(p.t)} cy={y(p.ms)} r="4" fill={STATE[p.s].color} stroke="#111827" strokeWidth="2" />
          ))}
        {hp ? (
          <>
            <line x1={x(hp.t)} x2={x(hp.t)} y1={PAD.t} y2={H - PAD.b} stroke="#8a8a8a" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <circle cx={x(hp.t)} cy={y(hp.ms)} r="4" fill="#7aa2ff" stroke="#111827" strokeWidth="2" />
          </>
        ) : null}
      </svg>
      {hp ? (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-white/10 bg-gray-950 px-2.5 py-1.5 text-xs shadow-xl"
          style={{ left: `${(x(hp.t) / W) * 100}%` }}
        >
          <p className="tabular-nums text-white">{Math.round(hp.ms)} ms</p>
          <p className="text-white/45">{new Date(hp.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
        </div>
      ) : null}
      <div className="flex justify-between pl-9 text-[11px] text-white/35">
        <span>{new Date(t0).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        <span>Now</span>
      </div>
    </div>
  );
}

function Tile({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
      <p className="text-xs text-white/45">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{value ?? "—"}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-white/35">{hint}</p> : null}
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5 text-xs">
      <span className="text-white/45">{label}</span>
      <span className="tabular-nums text-white/80">{value}</span>
    </div>
  );
}

function ComponentDetails({ c }) {
  const d = c.details ?? {};
  if (c.id === "api") {
    return (
      <>
        <DetailRow label="Uptime" value={fmtDuration(d.uptime_s)} />
        <DetailRow label="Memory (RSS)" value={`${d.rss_mb} MB`} />
        <DetailRow label="Heap" value={`${d.heap_used_mb} / ${d.heap_total_mb} MB`} />
        <DetailRow label="Load avg" value={`${d.load_avg?.join(" · ")} (${d.cpus} CPU)`} />
        <DetailRow label="Host memory free" value={`${d.free_mem_mb} / ${d.total_mem_mb} MB`} />
        <DetailRow label="Node" value={d.node} />
      </>
    );
  }
  if (c.id === "database") {
    return (
      <>
        <DetailRow label="Connections" value={d.connections ?? "—"} />
        <DetailRow label="Size" value={d.size_mb != null ? `${d.size_mb} MB` : "—"} />
      </>
    );
  }
  if (c.id === "redis") {
    return <DetailRow label="Memory" value={d.used_mb != null ? `${d.used_mb}${d.max_mb ? ` / ${d.max_mb}` : ""} MB` : "—"} />;
  }
  if (c.id === "queues" && Array.isArray(d.queues)) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-white/40">
              <th className="py-1.5 font-medium">Queue</th>
              <th className="py-1.5 text-right font-medium">Workers</th>
              <th className="py-1.5 text-right font-medium">Waiting</th>
              <th className="py-1.5 text-right font-medium">Active</th>
              <th className="py-1.5 text-right font-medium">Delayed</th>
              <th className="py-1.5 text-right font-medium">Failed</th>
            </tr>
          </thead>
          <tbody className="tabular-nums text-white/80">
            {d.queues.map((q) => (
              <tr key={q.name} className="border-t border-white/[0.06]">
                <td className="py-1.5">{q.name}</td>
                <td className="py-1.5 text-right">{q.workers ?? "—"}</td>
                <td className="py-1.5 text-right">{q.waiting}</td>
                <td className="py-1.5 text-right">{q.active}</td>
                <td className="py-1.5 text-right">{q.delayed}</td>
                <td className={`py-1.5 text-right ${q.failed ? "text-[#ef6b6b]" : ""}`}>{q.failed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return null;
}

function ComponentRow({ c, days, samples, open, onToggle }) {
  const pct = uptimePct(days);
  return (
    <li className="border-t border-white/[0.06] first:border-t-0">
      <button type="button" onClick={onToggle} className="w-full px-5 pb-4 pt-4 text-left transition-colors hover:bg-white/[0.02]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">{c.name}</p>
            <p className="truncate text-xs text-white/40">{c.message || c.description}</p>
          </div>
          <div className="flex items-center gap-4">
            {c.latency_ms != null ? (
              <span className="text-xs tabular-nums text-white/45">{Math.round(c.latency_ms)} ms</span>
            ) : null}
            <StatePill state={c.status} />
          </div>
        </div>
        <UptimeBars days={days} />
        <p className="mt-1 text-right text-[11px] tabular-nums text-white/45">
          {pct != null ? `${pct.toFixed(pct === 100 ? 0 : 2)}% uptime` : "No history yet"}
        </p>
      </button>
      {open ? (
        <div className="grid gap-4 border-t border-white/[0.04] bg-black/10 px-5 py-4 md:grid-cols-[1fr_16rem]">
          <div>
            <p className="mb-2 text-xs font-medium text-white/60">Response time · last 3 hours</p>
            <LatencyChart samples={samples} componentId={c.id} />
          </div>
          <div className="divide-y divide-white/[0.04]">
            <ComponentDetails c={c} />
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function StatusPanel() {
  const { data, isLoading, isError, error, isFetching, refetch, dataUpdatedAt } = useStatus();
  const [openId, setOpenId] = useState("api");

  if (isLoading && !data) {
    return (
      <div className="space-y-4" aria-busy>
        <div className="h-24 animate-pulse rounded-2xl bg-white/[0.04]" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/[0.03]" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-white/[0.03]" />
      </div>
    );
  }

  if (isError && !data) {
    const notDeployed = error?.response?.status === 404;
    return (
      <div className="rounded-2xl border border-[#dc3c3d]/30 bg-[#dc3c3d]/10 p-6">
        <p className="flex items-center gap-2 font-medium text-white">
          <XCircle className="h-4 w-4 text-[#ef6b6b]" />
          {notDeployed ? "Status endpoint not deployed yet" : "Can't reach the API"}
        </p>
        <p className="mt-1 text-sm text-white/60">
          {notDeployed
            ? "Deploy the backend with the new StatusModule to enable this page."
            : error?.message || "The status check itself failed — the API is probably down."}
        </p>
        <button type="button" onClick={() => refetch()} className="mt-4 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/15">
          Try again
        </button>
      </div>
    );
  }

  const overall = data.overall ?? "operational";
  const banner = STATE[overall] ?? STATE.operational;
  const m = data.metrics ?? {};
  const openIncidents = (data.history?.incidents ?? []).filter((i) => !i.resolved_at);
  const pastIncidents = (data.history?.incidents ?? []).filter((i) => i.resolved_at).slice(0, 10);

  return (
    <div className="space-y-6">
      <section
        className="flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ borderColor: `${banner.color}55`, backgroundColor: `${banner.color}14` }}
      >
        <div className="flex items-center gap-3">
          <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: `${banner.color}26` }}>
            <banner.Icon className={`h-5 w-5 ${banner.text}`} strokeWidth={2.25} />
          </span>
          <div>
            <p className="text-lg font-semibold text-white">{BANNER[overall] ?? BANNER.operational}</p>
            <p className="text-xs text-white/50">
              {data.environment} · up {fmtDuration(data.components?.find((c) => c.id === "api")?.details?.uptime_s)}
              {data.version ? ` · v${data.version}` : ""}
              {overall === "maintenance" && data.maintenance?.since
                ? ` · since ${fmtSince(data.maintenance.since)}, not counted as downtime`
                : ""}
              {overall === "starting" ? " · services are still connecting" : ""}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 self-start rounded-lg px-3 py-1.5 text-xs text-white/60 transition-colors hover:bg-white/10 hover:text-white sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          Checked {dataUpdatedAt ? fmtSince(new Date(dataUpdatedAt).toISOString()) : "—"}
        </button>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Timers running now" value={m.timers_running} hint="heartbeat in last 2 min" />
        <Tile label="Sessions · 24h" value={m.sessions_started_24h} hint={`${m.sessions_completed_24h ?? "—"} completed`} />
        <Tile
          label="Focus time · 24h"
          value={m.focus_minutes_24h != null ? `${Math.round(m.focus_minutes_24h / 60)}h` : null}
          hint={m.focus_minutes_24h != null ? `${m.focus_minutes_24h.toLocaleString()} min` : null}
        />
        <Tile label="Users" value={m.users_total?.toLocaleString()} hint={`+${m.users_new_24h ?? 0} today · ${m.notifications_24h ?? 0} notifs`} />
      </section>

      {openIncidents.length > 0 ? (
        <section className="space-y-2">
          {openIncidents.map((i) => (
            <div key={i.id} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <Activity className={`mt-0.5 h-4 w-4 shrink-0 ${STATE[i.status]?.text}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">
                  {i.component_name} {i.status === "down" ? "outage" : "degraded"} — ongoing
                </p>
                <p className="text-xs text-white/50">
                  Started {fmtSince(i.started_at)}
                  {i.message ? ` · ${i.message}` : ""}
                </p>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
        <div className="flex items-center justify-between px-5 py-3">
          <h2 className="text-sm font-semibold text-white">Components</h2>
          <div className="flex items-center gap-3 text-[11px] text-white/45">
            {["operational", "degraded", "down", "nodata"].map((k) => (
              <span key={k} className="hidden items-center gap-1.5 sm:inline-flex">
                <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: STATE[k].color }} />
                {STATE[k].label}
              </span>
            ))}
          </div>
        </div>
        <ul className="border-t border-white/[0.06]">
          {(data.components ?? []).map((c) => (
            <ComponentRow
              key={c.id}
              c={c}
              days={data.history?.days?.[c.id] ?? []}
              samples={data.history?.samples ?? []}
              open={openId === c.id}
              onToggle={() => setOpenId((v) => (v === c.id ? null : c.id))}
            />
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Cpu className="h-4 w-4 text-white/40" />
          Past incidents
        </h2>
        {pastIncidents.length === 0 ? (
          <p className="mt-3 text-sm text-white/40">No incidents recorded. Probes run every minute.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.06]">
            {pastIncidents.map((i) => {
              const mins = Math.max(1, Math.round((new Date(i.resolved_at) - new Date(i.started_at)) / 60000));
              return (
                <li key={i.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm text-white">
                      {i.component_name} {i.status === "down" ? "outage" : "degraded"}
                    </p>
                    {i.message ? <p className="truncate text-xs text-white/45">{i.message}</p> : null}
                  </div>
                  <p className="text-xs tabular-nums text-white/45">
                    {new Date(i.started_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} · {mins} min
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
