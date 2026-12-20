"use client";
// One figure in a coloured card: icon, label, value, unit. It only shows what it is given; nothing is calculated here.
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Colours are in app/sections.css, "figures". P&L uses purple, blue and amber today; the others are ready for later pages. */
export type MetricColor = "purple" | "blue" | "amber" | "teal" | "cyan" | "indigo" | "orange" | "emerald" | "rose" | "slate";
export type MetricState = "positive" | "negative" | "neutral";

/** The state of an amount: above zero, below zero, or zero. */
export const metricState = (v: number): MetricState => (v > 0 ? "positive" : v < 0 ? "negative" : "neutral");

export function MetricCard({
  icon: Icon,
  label,
  value,
  unit,
  color = "slate",
  state,
  loading = false,
  loadingText,
}: {
  icon: LucideIcon;
  label: string;
  /** null = not available; shown as a dash, never as zero. */
  value: string | number | null;
  unit?: string;
  color?: MetricColor;
  /** For amounts: takes the place of `color`. A value that is missing is always neutral. */
  state?: MetricState;
  /** The value is on its way. Only matters while there is none. */
  loading?: boolean;
  loadingText?: string;
}) {
  const none = value == null;
  const wait = none && loading;
  return (
    <div className="metric" data-color={state ? (none ? "neutral" : state) : color} data-empty={none || undefined} aria-busy={wait || undefined}>
      <i className="metricicon" aria-hidden="true">
        <Icon />
      </i>
      <small>{label}</small>
      <b>
        {wait ? (
          <i className="metricwait" role="img" aria-label={loadingText} />
        ) : (
          // The key makes a new value fade in; the same value after a sync stays still.
          <span key={value ?? ""}>{value ?? "—"}</span>
        )}
        {!none && unit && <small>{unit}</small>}
      </b>
    </div>
  );
}

/** A row of cards: four beside each other, two on a tablet or phone, one on a very narrow screen. */
export function MetricCards({ children }: { children: ReactNode }) {
  return (
    <div className="stats">
      <div className="metrics">{children}</div>
    </div>
  );
}
