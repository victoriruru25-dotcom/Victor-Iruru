import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Info,
  Package,
  RefreshCw,
} from "lucide-react";
import { formatDeliveryDate } from "../data/seedOrders";
import { useSmartFulfil } from "../store/smartFulfilStore";
import { CommunicationChannel, DeliveryOrder } from "../types/smartfulfil";
import { StatusBadge } from "./StatusBadge";

type ViewFilter = "all" | CommunicationChannel;
type MetricFilterKey =
  | "total"
  | "confirmed"
  | "awaiting_reply"
  | "reschedule_pending";

export const AnalyticsView: React.FC = () => {
  const {
    orders,
    setActiveView,
    setSelectedCustomerOrderId,
    setSelectedOfficerOrderId,
  } = useSmartFulfil();

  const [channelFilter, setChannelFilter] = useState<ViewFilter>("all");
  const [cityFilter, setCityFilter] = useState<string>("all");
  const [selectedMetric, setSelectedMetric] =
    useState<MetricFilterKey>("total");

  const cityOptions = useMemo(() => {
    const cities = new Set<string>();
    for (const o of orders) {
      const parts = o.deliveryArea.split(",");
      const city = (parts[parts.length - 1] || o.deliveryArea).trim();
      if (city) cities.add(city);
    }
    return Array.from(cities).sort();
  }, [orders]);

  const scopedOrders = useMemo(() => {
    return orders.filter((o) => {
      if (channelFilter !== "all" && o.preferredChannel !== channelFilter) {
        return false;
      }
      if (cityFilter !== "all") {
        const parts = o.deliveryArea.split(",");
        const city = (parts[parts.length - 1] || o.deliveryArea).trim();
        if (city !== cityFilter) return false;
      }
      return true;
    });
  }, [orders, channelFilter, cityFilter]);

  const counts = useMemo(() => {
    const total = scopedOrders.length;
    const confirmed = scopedOrders.filter(
      (o) => o.status === "confirmed"
    ).length;
    const awaitingReply = scopedOrders.filter(
      (o) => o.status === "awaiting_reply"
    ).length;
    const reschedulePending = scopedOrders.filter(
      (o) => o.status === "reschedule_pending"
    ).length;
    const helpRequested = scopedOrders.filter(
      (o) => o.status === "help_requested" || o.helpRequest?.status === "open"
    ).length;
    const delayNotices = scopedOrders.filter((o) => Boolean(o.delayNotice)).length;
    const simulatedMessages = scopedOrders.reduce(
      (acc, o) => acc + o.messages.length,
      0
    );

    const ratePct = total > 0 ? Math.round((confirmed / total) * 1000) / 10 : 0;

    return {
      total,
      confirmed,
      awaitingReply,
      reschedulePending,
      helpRequested,
      delayNotices,
      simulatedMessages,
      ratePct,
    };
  }, [scopedOrders]);

  const inspectedOrders: DeliveryOrder[] = useMemo(() => {
    if (selectedMetric === "confirmed") {
      return scopedOrders.filter((o) => o.status === "confirmed");
    }
    if (selectedMetric === "awaiting_reply") {
      return scopedOrders.filter((o) => o.status === "awaiting_reply");
    }
    if (selectedMetric === "reschedule_pending") {
      return scopedOrders.filter((o) => o.status === "reschedule_pending");
    }
    return scopedOrders;
  }, [scopedOrders, selectedMetric]);

  const metricTitleMap: Record<MetricFilterKey, string> = {
    total: "Total orders in selected view",
    confirmed: "Customers who confirmed availability",
    awaiting_reply: "Orders awaiting a reply",
    reschedule_pending: "Pending rescheduling requests",
  };

  const openInCustomer = (orderId: string) => {
    setSelectedCustomerOrderId(orderId);
    setActiveView("customer");
  };

  const openInOfficer = (orderId: string) => {
    setSelectedOfficerOrderId(orderId);
    setActiveView("officer");
  };

  return (
    <div className="space-y-6">
      {/* Prototype Activity Metrics Header & Disclaimer */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3
                className="h-5 w-5 text-orange-600"
                aria-hidden="true"
              />
              <h2 className="font-display text-xl font-bold text-slate-900">
                Prototype activity metrics
              </h2>
            </div>
            <p className="mt-1.5 flex items-start gap-2 text-sm text-slate-600">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <span>
                These prototype activity metrics update live from simulated
                actions in this browser. They do not claim or prove a reduction
                in real-world failed deliveries.
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter analytics view by communication channel"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(
                [
                  { id: "all", label: "All channels" },
                  { id: "WhatsApp", label: "WhatsApp" },
                  { id: "Email", label: "Email" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChannelFilter(tab.id)}
                  className={`min-h-[40px] rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                    channelFilter === tab.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="analytics-city-filter" className="sr-only">
                Filter by city
              </label>
              <select
                id="analytics-city-filter"
                aria-label="Filter analytics by city"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
              >
                <option value="all">All cities</option>
                {cityOptions.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Four Clickable Metric Cards */}
      <section aria-label="Clickable order counts">
        <p className="mb-3 text-xs font-medium text-slate-500">
          Click any count card below to inspect the exact orders behind it.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              key: "total" as const,
              label: "Total orders",
              value: counts.total,
              sub:
                channelFilter === "all"
                  ? "Across all Nigerian demo areas"
                  : `${channelFilter} preferred channel`,
              icon: Package,
            },
            {
              key: "confirmed" as const,
              label: "Confirmed availability",
              value: counts.confirmed,
              sub: "Customers ready for delivery slot",
              icon: CheckCircle2,
            },
            {
              key: "awaiting_reply" as const,
              label: "Orders awaiting a reply",
              value: counts.awaitingReply,
              sub: "Open for customer response or reminder",
              icon: Clock,
            },
            {
              key: "reschedule_pending" as const,
              label: "Pending rescheduling requests",
              value: counts.reschedulePending,
              sub: "Awaiting delivery officer approval",
              icon: RefreshCw,
            },
          ].map((card) => {
            const Icon = card.icon;
            const active = selectedMetric === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setSelectedMetric(card.key)}
                aria-pressed={active}
                className={`flex min-h-[124px] flex-col justify-between rounded-xl border p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                  active
                    ? "border-orange-600 bg-orange-50/50 ring-1 ring-orange-600"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-700">
                    {card.label}
                  </span>
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      active ? "text-orange-600" : "text-slate-400"
                    }`}
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-3">
                  <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                    {card.value}
                  </span>
                  <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Confirmation Rate Panel */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Prototype confirmation rate (selected view)
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Calculated as confirmed orders divided by total orders in the{" "}
                <span className="font-semibold text-slate-800">
                  {channelFilter === "all"
                    ? "All channels"
                    : `${channelFilter} channel`}
                  {cityFilter === "all" ? "" : ` · ${cityFilter}`}
                </span>{" "}
                view.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                {counts.total === 0 ? "0%" : `${counts.ratePct}%`}
              </div>
              <div className="mt-0.5 font-mono text-sm font-medium text-slate-600 tabular-nums">
                {counts.confirmed} confirmed / {counts.total} total orders
              </div>
              {counts.total === 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  No orders match the current filter combination.
                </p>
              )}
            </div>
          </div>

          <div
            className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={counts.ratePct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Prototype confirmation rate"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${Math.min(100, counts.ratePct)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-base font-bold text-slate-900">
            Other prototype activity
          </h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-600">Open help requests</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {counts.helpRequested}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <dt className="text-slate-600">Orders with delay notice</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {counts.delayNotices}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-600">Simulated messages sent</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {counts.simulatedMessages}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Clicked Metric Inspection Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              {metricTitleMap[selectedMetric]}
            </h3>
            <p className="text-xs text-slate-500">
              Showing{" "}
              <span className="font-mono font-semibold text-slate-700 tabular-nums">
                {inspectedOrders.length}
              </span>{" "}
              {inspectedOrders.length === 1 ? "order" : "orders"} matching the
              selected count.
            </p>
          </div>
        </div>

        {inspectedOrders.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No orders match the current view filters and metric selection.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {inspectedOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {order.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-800">
                      {order.customerName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{order.deliveryArea}</span>
                    <span aria-hidden="true">·</span>
                    <span>{order.preferredChannel}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span>
                      Slot: {formatDeliveryDate(order.scheduledDate)},{" "}
                      <span className="font-mono">{order.scheduledWindow}</span>
                    </span>
                    <StatusBadge order={order} compact />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openInCustomer(order.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <span>Customer view</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openInOfficer(order.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                  >
                    <span>Officer view</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
