"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { AdminStats, StatTotals } from "../../../../site/lib/admin/contract";
import { chipClass } from "../../../../site/components/button";
import { client } from "../_lib/client";
import { LoadFailed, PageTitle } from "./ui";
import { useLoaded } from "./use-loaded";

const PERIODS = [
  ["today", "Today"],
  ["last7", "7 days"],
  ["last30", "30 days"],
] as const;

const TOTALS: [keyof StatTotals, string][] = [
  ["visits", "Visitors"],
  ["whatsappClicks", "Enquiry clicks"],
  ["pageViews", "Pages viewed"],
  ["addToCart", "Added to cart"],
];

const number = new Intl.NumberFormat("en-IN");
const dayName = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const nameDay = (day: string) => dayName.format(new Date(`${day}T00:00:00Z`));
const visitors = (count: number) => `${number.format(count)} visitor${count === 1 ? "" : "s"}`;

const loadStats = () => client.stats();

export function Dashboard() {
  const { data, error, retry } = useLoaded(loadStats);
  const [period, setPeriod] = useState<(typeof PERIODS)[number][0]>("last7");

  return (
    <>
      <PageTitle title="Dashboard" />
      {error && <LoadFailed message={error} onRetry={retry} />}
      {!error && !data && <p role="status">Loading…</p>}
      {data && (
        <div className="grid gap-6">
          <section aria-label="Totals" className="grid gap-4">
            <div role="group" aria-label="Period" className="flex gap-2">
              {PERIODS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={period === key}
                  onClick={() => setPeriod(key)}
                  className={chipClass()}
                >
                  {label}
                </button>
              ))}
            </div>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {TOTALS.map(([key, label]) => (
                <div key={key} className="flex flex-col-reverse justify-end glass rounded-3xl p-4">
                  <dt>{label}</dt>
                  <dd className="font-display text-5xl leading-12 font-semibold lining-nums">{number.format(data[period][key])}</dd>
                </div>
              ))}
            </dl>
            <p className="text-cocoa">
              A visitor is one browser session, so someone who comes back later counts again. An enquiry click is a tap that opens WhatsApp.
            </p>
          </section>

          <VisitorChart days={data.days} />

          <div className="grid gap-6 md:grid-cols-2">
            <Ranking
              title="Popular pages"
              empty="No page views yet."
              rows={data.pages.map(({ path, views }) => ({ key: path, label: path === "/" ? "Home page" : path, views }))}
            />
            <Ranking
              title="Popular products"
              empty="No product views yet."
              rows={data.products.map(({ id, name, tag, views }) => ({ key: String(id), label: `${name} (${tag})`, views }))}
            />
          </div>
        </div>
      )}
    </>
  );
}

function VisitorChart({ days }: { days: AdminStats["days"] }) {
  const [picked, setPicked] = useState<number | null>(null);
  if (days.length === 0) return null;

  if (days.every(({ visits }) => visits === 0)) {
    return (
      <section aria-label="Visitors each day" className="glass rounded-[2rem] p-5">
        <h2 className="text-[1.75rem] leading-9">Visitors each day</h2>
        <p>No visitors in the last {days.length} days.</p>
      </section>
    );
  }

  const last = days.length - 1;
  const index = Math.min(picked ?? last, last);
  const most = Math.max(...days.map(({ visits }) => visits), 1);

  function pick(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const position = Math.floor(((event.clientX - box.left) / box.width) * days.length);
    setPicked(Math.min(last, Math.max(0, position)));
  }

  function step(event: KeyboardEvent) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    setPicked(Math.min(last, Math.max(0, index + by)));
  }

  return (
    <section aria-labelledby="chart-title" className="glass rounded-[2rem] p-5">
      <h2 id="chart-title" className="text-[1.75rem] leading-9">
        Visitors each day
      </h2>
      <p className="mb-3">
        {nameDay(days[index].day)}: <strong>{visitors(days[index].visits)}</strong>
      </p>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Day"
        aria-valuemin={1}
        aria-valuemax={days.length}
        aria-valuenow={index + 1}
        aria-valuetext={`${nameDay(days[index].day)}, ${visitors(days[index].visits)}`}
        onPointerDown={pick}
        onPointerMove={pick}
        onKeyDown={step}
        className="flex h-44 touch-pan-y items-end gap-0.5 border-b border-cocoa"
      >
        {days.map(({ day, visits }, position) => (
          <div
            key={day}
            className={`flex-1 rounded-t ${position === index ? "bg-clay" : "bg-clay/60"}`}
            style={{ height: `${(visits / most) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-cocoa">
        <span>{nameDay(days[0].day)}</span>
        <span>{nameDay(days[last].day)}</span>
      </div>
      <details className="mt-2">
        <summary className="flex min-h-12 cursor-pointer items-center underline underline-offset-4">Show as a table</summary>
        <table className="w-full max-w-sm text-left">
          <thead>
            <tr>
              <th className="py-1">Day</th>
              <th className="py-1 text-right">Visitors</th>
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map(({ day, visits }) => (
              <tr key={day} className="border-t border-sand">
                <td className="py-1">{nameDay(day)}</td>
                <td className="py-1 text-right tabular-nums">{number.format(visits)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function Ranking({ title, rows, empty }: { title: string; rows: { key: string; label: string; views: number }[]; empty: string }) {
  const most = Math.max(...rows.map(({ views }) => views), 1);
  return (
    <section aria-label={title} className="glass rounded-[2rem] p-5">
      <h2 className="text-[1.75rem] leading-9">{title}</h2>
      <p className="mb-3 text-cocoa">Views in the last 30 days</p>
      {rows.length === 0 && <p>{empty}</p>}
      <ol className="grid gap-3">
        {rows.map(({ key, label, views }) => (
          <li key={key}>
            <div className="flex justify-between gap-3">
              <span className="min-w-0 break-words">{label}</span>
              <span className="tabular-nums">{number.format(views)}</span>
            </div>
            <div className="mt-1 h-2 rounded-r bg-clay/60" style={{ width: `${(views / most) * 100}%` }} />
          </li>
        ))}
      </ol>
    </section>
  );
}
