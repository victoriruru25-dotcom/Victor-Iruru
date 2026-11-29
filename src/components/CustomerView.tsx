import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Send,
} from "lucide-react";
import {
  formatDeliveryDate,
  formatShortTimestamp,
  getRelativeIsoDate,
} from "../data/seedOrders";
import { useSmartFulfil } from "../store/smartFulfilStore";
import { DELIVERY_TIME_WINDOWS } from "../types/smartfulfil";
import { StatusBadge } from "./StatusBadge";

type ActiveActionPanel = "none" | "reschedule" | "help";

export const CustomerView: React.FC = () => {
  const {
    orders,
    selectedCustomerOrderId,
    setSelectedCustomerOrderId,
    confirmAvailability,
    requestReschedule,
    submitHelpRequest,
  } = useSmartFulfil();

  const order =
    orders.find((o) => o.id === selectedCustomerOrderId) || orders[0];

  const tomorrowIso = getRelativeIsoDate(1);
  const defaultFutureIso = getRelativeIsoDate(2);

  const [actionPanel, setActionPanel] = useState<ActiveActionPanel>("none");
  const [requestedDate, setRequestedDate] = useState<string>(defaultFutureIso);
  const [requestedWindow, setRequestedWindow] = useState<string>(
    DELIVERY_TIME_WINDOWS[2]
  );
  const [rescheduleReason, setRescheduleReason] = useState<string>("");
  const [rescheduleError, setRescheduleError] = useState<string>("");

  const [helpText, setHelpText] = useState<string>("");
  const [helpError, setHelpError] = useState<string>("");
  const [actionBanner, setActionBanner] = useState<string>("");

  useEffect(() => {
    setActionPanel("none");
    setRescheduleError("");
    setHelpError("");
    setActionBanner("");
    setRequestedDate(getRelativeIsoDate(2));
    setRescheduleReason("");
    setHelpText("");
  }, [order?.id]);

  if (!order) return null;

  const handleConfirm = () => {
    confirmAvailability(order.id);
    setActionPanel("none");
    setActionBanner(
      `Confirmed! We have recorded that you will be available on ${formatDeliveryDate(order.scheduledDate)} between ${order.scheduledWindow}.`
    );
  };

  const handleRescheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestedDate || requestedDate < tomorrowIso) {
      setRescheduleError(
        "Please select a future delivery date (tomorrow or later)."
      );
      return;
    }
    setRescheduleError("");
    requestReschedule(
      order.id,
      requestedDate,
      requestedWindow,
      rescheduleReason
    );
    setActionPanel("none");
    setRescheduleReason("");
    setActionBanner(
      "Your request for another time has been sent and is awaiting officer approval. Your original delivery slot remains active until approved."
    );
  };

  const handleHelpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!helpText.trim()) {
      setHelpError("Please describe what you need help with in your own words.");
      return;
    }
    setHelpError("");
    submitHelpRequest(order.id, helpText);
    setActionPanel("none");
    setHelpText("");
    setActionBanner(
      "Your help request has entered the delivery officer follow-up queue."
    );
  };

  const sortedMessages = [...order.messages].reverse();
  const sortedHistory = [...order.history].reverse();

  return (
    <div className="space-y-6">
      {/* Order Selection Bar */}
      <section
        aria-label="Select a fictional order"
        className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1">
            <label
              htmlFor="customer-order-select"
              className="block text-sm font-semibold text-slate-800"
            >
              Select a fictional order to test the customer experience
            </label>
            <select
              id="customer-order-select"
              value={order.id}
              onChange={(e) => setSelectedCustomerOrderId(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              {orders.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} — {item.customerName} ({item.deliveryArea}) ·{" "}
                  {item.status === "awaiting_reply"
                    ? "Awaiting reply"
                    : item.status === "confirmed"
                    ? "Confirmed"
                    : item.status === "reschedule_pending"
                    ? "Awaiting officer approval"
                    : "Help requested"}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">
              Key test orders:
            </span>
            {["DEMO-001", "DEMO-002", "DEMO-003"].map((demoId) => {
              const active = order.id === demoId;
              return (
                <button
                  key={demoId}
                  type="button"
                  onClick={() => setSelectedCustomerOrderId(demoId)}
                  className={`min-h-[40px] rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                    active
                      ? "border-orange-600 bg-orange-600 text-white"
                      : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  {demoId}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Delivery Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-700">
                {order.id}
              </span>
              <span aria-hidden="true">·</span>
              <span>Simulated customer: {order.customerName}</span>
            </div>
            <h2 className="mt-1.5 font-display text-xl font-bold text-slate-900 sm:text-2xl">
              {order.itemSummary}
            </h2>
          </div>
          <div className="shrink-0">
            <StatusBadge order={order} />
          </div>
        </div>

        {/* Key Delivery Details Grid */}
        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>Delivery day</span>
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900">
              {formatDeliveryDate(order.scheduledDate)}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>Time window</span>
            </dt>
            <dd className="mt-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {order.scheduledWindow}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <span>Delivery area</span>
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900">
              {order.deliveryArea}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              {order.preferredChannel === "WhatsApp" ? (
                <MessageSquare
                  className="h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
              ) : (
                <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
              )}
              <span>Preferred channel</span>
            </dt>
            <dd className="mt-1.5 text-sm font-semibold text-slate-900">
              {order.preferredChannel}
            </dd>
          </div>
        </dl>

        {/* Contextual Status Callouts */}
        <div className="mt-5 space-y-3">
          {actionBanner && (
            <div
              role="status"
              className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
            >
              {actionBanner}
            </div>
          )}

          {order.status === "reschedule_pending" && order.pendingReschedule && (
            <div className="rounded-lg border border-orange-300 bg-orange-50 p-4">
              <p className="text-sm font-bold text-orange-950">
                Awaiting officer approval
              </p>
              <p className="mt-1 text-sm text-orange-900">
                You requested to move delivery to{" "}
                <span className="font-semibold">
                  {formatDeliveryDate(order.pendingReschedule.requestedDate)}
                </span>{" "}
                between{" "}
                <span className="font-mono font-semibold">
                  {order.pendingReschedule.requestedWindow}
                </span>
                .
              </p>
              <p className="mt-2 text-xs text-orange-900">
                Your original scheduled slot (
                <span className="font-semibold">
                  {formatDeliveryDate(order.scheduledDate)},{" "}
                  {order.scheduledWindow}
                </span>
                ) remains active until a delivery officer approves the change.
              </p>
            </div>
          )}

          {order.lastApprovedReschedule && order.status === "confirmed" && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-emerald-950">
                    New delivery slot approved and confirmed
                  </p>
                  <p className="mt-1 text-sm text-emerald-900">
                    Your delivery is now confirmed for{" "}
                    <span className="font-semibold">
                      {formatDeliveryDate(order.lastApprovedReschedule.newDate)}
                    </span>{" "}
                    between{" "}
                    <span className="font-mono font-semibold">
                      {order.lastApprovedReschedule.newWindow}
                    </span>{" "}
                    (updated from{" "}
                    {formatDeliveryDate(
                      order.lastApprovedReschedule.previousDate
                    )}
                    , {order.lastApprovedReschedule.previousWindow}).
                  </p>
                </div>
              </div>
            </div>
          )}

          {order.delayNotice && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-amber-800"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-amber-950">
                    Early delay notice — Revised estimated delivery window
                  </p>
                  <p className="mt-1 text-sm text-amber-900">
                    Revised estimated window:{" "}
                    <span className="font-semibold">
                      {formatDeliveryDate(order.delayNotice.revisedDate)},{" "}
                      {order.delayNotice.revisedWindow}
                    </span>{" "}
                    (originally {order.delayNotice.originalWindow}). Reason:{" "}
                    {order.delayNotice.reason}
                  </p>
                </div>
              </div>
            </div>
          )}

          {order.helpRequest && (
            <div
              className={`rounded-lg border p-4 ${
                order.helpRequest.status === "open"
                  ? "border-rose-300 bg-rose-50 text-rose-950"
                  : "border-slate-300 bg-slate-50 text-slate-900"
              }`}
            >
              <p className="text-sm font-bold">
                {order.helpRequest.status === "open"
                  ? "Help request in follow-up queue"
                  : "Help request resolved by delivery officer"}
              </p>
              <p className="mt-1 text-sm">“{order.helpRequest.message}”</p>
              {order.helpRequest.resolutionNote && (
                <p className="mt-2 text-xs text-slate-700">
                  Officer note: {order.helpRequest.resolutionNote}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Three Primary Customer Actions */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-800">
            What would you like to do?
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleConfirm}
              disabled={
                order.status === "confirmed" && !order.pendingReschedule
              }
              className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                order.status === "confirmed" && !order.pendingReschedule
                  ? "cursor-default border border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "bg-orange-600 text-white hover:bg-orange-700 active:bg-orange-800"
              }`}
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {order.status === "confirmed" && !order.pendingReschedule
                  ? "Availability confirmed"
                  : "Confirm I’ll be available"}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActionPanel((prev) =>
                  prev === "reschedule" ? "none" : "reschedule"
                )
              }
              className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                actionPanel === "reschedule"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Calendar className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Request another time</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActionPanel((prev) => (prev === "help" ? "none" : "help"))
              }
              className={`flex min-h-[52px] items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                actionPanel === "help"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
              }`}
            >
              <HelpCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Ask for help</span>
            </button>
          </div>

          {/* Request Another Time Form */}
          {actionPanel === "reschedule" && (
            <form
              onSubmit={handleRescheduleSubmit}
              noValidate
              className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
            >
              <h4 className="font-display text-base font-bold text-slate-900">
                Choose a new future delivery date and time window
              </h4>
              <p className="mt-1 text-xs text-slate-600">
                Your current slot ({formatDeliveryDate(order.scheduledDate)},{" "}
                {order.scheduledWindow}) stays active until a delivery officer
                approves your request.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="reschedule-date"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Preferred future date
                  </label>
                  <input
                    id="reschedule-date"
                    type="date"
                    min={tomorrowIso}
                    value={requestedDate}
                    onChange={(e) => {
                      setRequestedDate(e.target.value);
                      if (rescheduleError) setRescheduleError("");
                    }}
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                  />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[1, 2, 3, 4].map((offset) => {
                      const iso = getRelativeIsoDate(offset);
                      return (
                        <button
                          key={offset}
                          type="button"
                          onClick={() => {
                            setRequestedDate(iso);
                            if (rescheduleError) setRescheduleError("");
                          }}
                          className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                            requestedDate === iso
                              ? "border-orange-600 bg-orange-50 text-orange-900"
                              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {offset === 1 ? "Tomorrow" : `+${offset} days`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-sm font-medium text-slate-800">
                    Preferred time window
                  </span>
                  <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {DELIVERY_TIME_WINDOWS.map((win) => (
                      <button
                        key={win}
                        type="button"
                        onClick={() => setRequestedWindow(win)}
                        className={`min-h-[44px] rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-colors ${
                          requestedWindow === win
                            ? "border-orange-600 bg-orange-600 text-white"
                            : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        {win}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="reschedule-reason"
                  className="block text-sm font-medium text-slate-800"
                >
                  Reason or delivery note (optional)
                </label>
                <input
                  id="reschedule-reason"
                  type="text"
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  placeholder="For example: I will be away from home until afternoon."
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                />
              </div>

              {rescheduleError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800"
                >
                  {rescheduleError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-700"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Submit reschedule request</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActionPanel("none")}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Ask for Help Form */}
          {actionPanel === "help" && (
            <form
              onSubmit={handleHelpSubmit}
              className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
            >
              <h4 className="font-display text-base font-bold text-slate-900">
                Describe what you need help with
              </h4>
              <p className="mt-1 text-xs text-slate-600">
                Your message goes directly into the delivery officer follow-up
                queue for order {order.id}.
              </p>

              <div className="mt-3">
                <label
                  htmlFor="customer-help-message"
                  className="block text-sm font-medium text-slate-800"
                >
                  Your message
                </label>
                <textarea
                  id="customer-help-message"
                  rows={3}
                  value={helpText}
                  onChange={(e) => setHelpText(e.target.value)}
                  placeholder="Describe the issue in your own words (e.g., estate gate pass instructions, landmark near bus stop, or someone else collecting for you)."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                />
              </div>

              {helpError && (
                <p className="mt-2 text-sm font-medium text-rose-700">
                  {helpError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send help request</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActionPanel("none")}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Customer Inbox & Order History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Customer message inbox ({order.preferredChannel})
            </h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {sortedMessages.length}{" "}
              {sortedMessages.length === 1 ? "message" : "messages"}
            </span>
          </div>

          {sortedMessages.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              <Package
                className="mx-auto mb-2 h-6 w-6 text-slate-400"
                aria-hidden="true"
              />
              No simulated messages sent to this order yet.
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {sortedMessages.map((msg) => (
                <li
                  key={msg.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-800">
                      {msg.channel} · {msg.sender}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatShortTimestamp(msg.sentAt)}
                    </span>
                  </div>
                  {msg.subject && (
                    <p className="mt-1.5 text-xs font-semibold text-slate-800">
                      Subject: {msg.subject}
                    </p>
                  )}
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {msg.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Order activity history
            </h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {sortedHistory.length}{" "}
              {sortedHistory.length === 1 ? "event" : "events"}
            </span>
          </div>

          <ol className="mt-4 space-y-3">
            {sortedHistory.map((ev) => (
              <li
                key={ev.id}
                className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-800">
                    {ev.action}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatShortTimestamp(ev.timestamp)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Actor: {ev.actor}</p>
                <p className="mt-1 text-sm text-slate-700">{ev.details}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
};
