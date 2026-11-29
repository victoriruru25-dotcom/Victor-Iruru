import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardEdit,
  Clock,
  Eye,
  Mail,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  formatDeliveryDate,
  formatShortTimestamp,
  getRelativeIsoDate,
  getSlotKey,
} from "../data/seedOrders";
import { useSmartFulfil } from "../store/smartFulfilStore";
import {
  DELIVERY_TIME_WINDOWS,
  DeliveryOrder,
  OrderStatus,
  SimulatedMessageType,
} from "../types/smartfulfil";
import {
  buildFallbackReplyTemplate,
  buildMessageDraft,
} from "../utils/templates";
import { StatusBadge } from "./StatusBadge";

type QueueTab = "all" | "reschedule" | "help" | "awaiting";
type TableStatusFilter = "all" | OrderStatus;

interface PreviewState {
  messageType: Exclude<SimulatedMessageType, "reschedule_approved" | "officer_reply">;
  subject: string;
  body: string;
  revisedDate?: string;
  revisedWindow?: string;
  delayReason?: string;
}

export const OfficerView: React.FC = () => {
  const {
    orders,
    selectedOfficerOrderId,
    setSelectedOfficerOrderId,
    approveReschedule,
    declineReschedule,
    recordFollowUpAction,
    sendSimulatedMessage,
  } = useSmartFulfil();

  const [queueTab, setQueueTab] = useState<QueueTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TableStatusFilter>("all");

  const detailRef = useRef<HTMLElement | null>(null);

  const selectedOrder: DeliveryOrder =
    orders.find((o) => o.id === selectedOfficerOrderId) || orders[0];

  // Officer workspace states
  const [officerApprovalNote, setOfficerApprovalNote] = useState("");
  const [declineReason, setDeclineReason] = useState("");
  const [showDeclineBox, setShowDeclineBox] = useState(false);

  const [followUpNote, setFollowUpNote] = useState("");
  const [resolveHelpOnSave, setResolveHelpOnSave] = useState(true);

  // Delay notice inputs (before previewing)
  const [showDelayConfig, setShowDelayConfig] = useState(false);
  const [delayRevisedDate, setDelayRevisedDate] = useState(
    selectedOrder?.scheduledDate || getRelativeIsoDate(0)
  );
  const [delayRevisedWindow, setDelayRevisedWindow] = useState<string>(
    DELIVERY_TIME_WINDOWS[3]
  );
  const [delayReason, setDelayReason] = useState(
    "traffic congestion on the dispatch route"
  );

  // Message preview state
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [officerBanner, setOfficerBanner] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  // Gemini "Suggest reply" draft state
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestedDraft, setSuggestedDraft] = useState("");
  const [suggestionSource, setSuggestionSource] = useState<
    "gemini" | "fallback" | null
  >(null);
  const [suggestionNotice, setSuggestionNotice] = useState("");

  useEffect(() => {
    if (!selectedOrder) return;
    setPreview(null);
    setShowDelayConfig(false);
    setDelayRevisedDate(selectedOrder.scheduledDate);
    setOfficerApprovalNote("");
    setDeclineReason("");
    setShowDeclineBox(false);
    setFollowUpNote("");
    setResolveHelpOnSave(true);
    setSuggestedDraft("");
    setSuggestionSource(null);
    setSuggestionNotice("");
  }, [selectedOrder?.id]);

  // Queue computations
  const queueBuckets = useMemo(() => {
    const reschedule = orders.filter((o) => o.status === "reschedule_pending");
    const help = orders.filter((o) => o.helpRequest?.status === "open");
    const awaiting = orders.filter((o) => o.status === "awaiting_reply");
    const all = orders.filter(
      (o) =>
        o.status === "reschedule_pending" ||
        o.status === "awaiting_reply" ||
        o.status === "help_requested" ||
        o.helpRequest?.status === "open"
    );
    return { all, reschedule, help, awaiting };
  }, [orders]);

  const activeQueueOrders = queueBuckets[queueTab];

  // Searchable order table computations
  const filteredTableOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.deliveryArea.toLowerCase().includes(q) ||
        o.itemSummary.toLowerCase().includes(q) ||
        o.preferredChannel.toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  if (!selectedOrder) return null;

  const currentSlotKey = getSlotKey(
    selectedOrder.scheduledDate,
    selectedOrder.scheduledWindow
  );
  const reminderAlreadySentForSlot =
    selectedOrder.remindersSentForSlots.includes(currentSlotKey);

  const openOrderInWorkspace = (orderId: string) => {
    setSelectedOfficerOrderId(orderId);
    setOfficerBanner(null);
    if (window.innerWidth < 1024 && detailRef.current) {
      detailRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleOpenPreview = (
    type: Exclude<SimulatedMessageType, "reschedule_approved" | "officer_reply">
  ) => {
    setOfficerBanner(null);
    if (type === "reminder" && reminderAlreadySentForSlot) {
      setOfficerBanner({
        kind: "error",
        text: "Reminder already sent for this exact delivery slot. Duplicate reminders are prevented.",
      });
      return;
    }

    if (type === "delay_notice") {
      if (!delayRevisedDate || !delayRevisedWindow) {
        setOfficerBanner({
          kind: "error",
          text: "Please select a revised estimated delivery date and window for the delay notice.",
        });
        return;
      }
      const draft = buildMessageDraft(selectedOrder, "delay_notice", {
        revisedDate: delayRevisedDate,
        revisedWindow: delayRevisedWindow,
        reason: delayReason,
      });
      setPreview({
        messageType: "delay_notice",
        subject: draft.subject,
        body: draft.body,
        revisedDate: delayRevisedDate,
        revisedWindow: delayRevisedWindow,
        delayReason,
      });
      setShowDelayConfig(false);
      return;
    }

    const draft = buildMessageDraft(selectedOrder, type);
    setPreview({
      messageType: type,
      subject: draft.subject,
      body: draft.body,
    });
  };

  const handleSendPreview = () => {
    if (!preview || !preview.body.trim()) return;
    const result = sendSimulatedMessage(selectedOrder.id, {
      messageType: preview.messageType,
      subject: preview.subject,
      body: preview.body.trim(),
      revisedDate: preview.revisedDate,
      revisedWindow: preview.revisedWindow,
      delayReason: preview.delayReason,
    });

    if (!result.ok) {
      setOfficerBanner({
        kind: "error",
        text: result.error || "Could not send simulated message.",
      });
      return;
    }

    setPreview(null);
    setOfficerBanner({
      kind: "success",
      text: `Simulated ${selectedOrder.preferredChannel} message sent and logged to order history and customer inbox.`,
    });
  };

  const handleSuggestReply = async () => {
    setSuggestLoading(true);
    setSuggestionNotice("");
    setOfficerBanner(null);

    try {
      const response = await fetch("/api/suggest-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          customerName: selectedOrder.customerName,
          itemSummary: selectedOrder.itemSummary,
          deliveryArea: selectedOrder.deliveryArea,
          channel: selectedOrder.preferredChannel,
          status: selectedOrder.status,
          scheduledDateLabel: formatDeliveryDate(selectedOrder.scheduledDate),
          scheduledWindow: selectedOrder.scheduledWindow,
          pendingReschedule: selectedOrder.pendingReschedule
            ? {
                requestedDateLabel: formatDeliveryDate(
                  selectedOrder.pendingReschedule.requestedDate
                ),
                requestedWindow:
                  selectedOrder.pendingReschedule.requestedWindow,
                reason: selectedOrder.pendingReschedule.reason,
              }
            : null,
          helpRequestMessage: selectedOrder.helpRequest?.message || null,
          delayNotice: selectedOrder.delayNotice
            ? {
                revisedWindow: selectedOrder.delayNotice.revisedWindow,
                reason: selectedOrder.delayNotice.reason,
              }
            : null,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.draft) {
        const fallback = buildFallbackReplyTemplate(selectedOrder);
        setSuggestedDraft(fallback);
        setSuggestionSource("fallback");
        setSuggestionNotice(
          data.error
            ? `Gemini unavailable (${data.error}). Using clearly labelled fallback template.`
            : "Gemini unavailable. Using clearly labelled fallback template."
        );
      } else {
        setSuggestedDraft(data.draft);
        setSuggestionSource("gemini");
        setSuggestionNotice(
          "AI draft generated with Gemini. Edit if needed before approving and sending."
        );
      }
    } catch {
      const fallback = buildFallbackReplyTemplate(selectedOrder);
      setSuggestedDraft(fallback);
      setSuggestionSource("fallback");
      setSuggestionNotice(
        "Could not reach Gemini service. Using clearly labelled fallback template."
      );
    } finally {
      setSuggestLoading(false);
    }
  };

  const handleApproveAndSendDraft = () => {
    if (!suggestedDraft.trim()) return;
    const result = sendSimulatedMessage(selectedOrder.id, {
      messageType: "officer_reply",
      subject: `Update on your Jumia SmartFulfil Order ${selectedOrder.id}`,
      body: suggestedDraft.trim(),
    });
    if (result.ok) {
      setSuggestedDraft("");
      setSuggestionSource(null);
      setSuggestionNotice("");
      setOfficerBanner({
        kind: "success",
        text: `Approved reply sent via ${selectedOrder.preferredChannel} and added to order history and customer inbox.`,
      });
    }
  };

  const handleApproveSlot = () => {
    approveReschedule(selectedOrder.id, officerApprovalNote);
    setOfficerApprovalNote("");
    setOfficerBanner({
      kind: "success",
      text: `Approved new delivery slot for ${selectedOrder.id}. Customer inbox and analytics updated.`,
    });
  };

  const handleDeclineSlot = () => {
    declineReschedule(selectedOrder.id, declineReason);
    setDeclineReason("");
    setShowDeclineBox(false);
    setOfficerBanner({
      kind: "success",
      text: `Declined reschedule request for ${selectedOrder.id}. Original slot remains scheduled.`,
    });
  };

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    const hasOpenHelp = selectedOrder.helpRequest?.status === "open";
    if (!followUpNote.trim() && !(hasOpenHelp && resolveHelpOnSave)) return;
    recordFollowUpAction(
      selectedOrder.id,
      followUpNote,
      hasOpenHelp && resolveHelpOnSave
    );
    setFollowUpNote("");
    setOfficerBanner({
      kind: "success",
      text:
        selectedOrder.status === "awaiting_reply"
          ? "Follow-up action recorded. Order remains open for customer reply."
          : "Follow-up action recorded in order history.",
    });
  };

  const sortedHistory = [...selectedOrder.history].reverse();

  return (
    <div className="space-y-6">
      {/* Follow-up Queue */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Follow-up queue
            </h2>
            <p className="text-xs text-slate-600">
              Orders awaiting a reply, pending rescheduling approval, or open
              help requests.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1">
            {(
              [
                {
                  key: "all" as const,
                  label: `All open (${queueBuckets.all.length})`,
                },
                {
                  key: "reschedule" as const,
                  label: `Rescheduling (${queueBuckets.reschedule.length})`,
                },
                {
                  key: "help" as const,
                  label: `Help requests (${queueBuckets.help.length})`,
                },
                {
                  key: "awaiting" as const,
                  label: `Awaiting reply (${queueBuckets.awaiting.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setQueueTab(tab.key)}
                className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  queueTab === tab.key
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeQueueOrders.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No orders in this follow-up queue right now.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeQueueOrders.map((item) => {
              const isSelected = item.id === selectedOrder.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openOrderInWorkspace(item.id)}
                  className={`flex min-h-[112px] flex-col justify-between rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                    isSelected
                      ? "border-orange-600 bg-orange-50/60 ring-1 ring-orange-600"
                      : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {item.id}
                      </span>
                      <span className="ml-2 text-xs font-medium text-slate-700">
                        {item.customerName}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      {item.preferredChannel}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-600">
                    {item.deliveryArea} ·{" "}
                    {formatDeliveryDate(item.scheduledDate)},{" "}
                    {item.scheduledWindow}
                  </p>

                  {item.pendingReschedule && (
                    <p className="mt-1.5 text-xs font-semibold text-orange-900">
                      Requested:{" "}
                      {formatDeliveryDate(item.pendingReschedule.requestedDate)},{" "}
                      {item.pendingReschedule.requestedWindow}
                    </p>
                  )}

                  {item.helpRequest?.status === "open" && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-rose-900">
                      Help: “{item.helpRequest.message}”
                    </p>
                  )}

                  <div className="mt-2.5">
                    <StatusBadge order={item} compact />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Split: Searchable Order Table + Selected Order Detail Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Searchable Order Table */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-6">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              All simulated orders
            </h2>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by order ID, customer, Nigerian area, or channel..."
                aria-label="Search orders"
                className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pr-3.5 pl-9 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "awaiting_reply", label: "Awaiting reply" },
                  { id: "reschedule_pending", label: "Reschedule pending" },
                  { id: "help_requested", label: "Help requested" },
                  { id: "confirmed", label: "Confirmed" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`min-h-[36px] rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    statusFilter === f.id
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTableOrders.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No orders match your search or status filter.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="mt-3 hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-3">Order</th>
                      <th className="py-2.5 pr-3">Area & Slot</th>
                      <th className="py-2.5 pr-3">Channel</th>
                      <th className="py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTableOrders.map((row) => {
                      const active = row.id === selectedOrder.id;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => openOrderInWorkspace(row.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? "bg-orange-50/70" : "hover:bg-slate-50"
                          }`}
                        >
                          <td className="py-3 pr-3 align-top">
                            <div className="font-mono text-xs font-bold text-slate-900">
                              {row.id}
                            </div>
                            <div className="text-xs text-slate-700">
                              {row.customerName}
                            </div>
                          </td>
                          <td className="py-3 pr-3 align-top text-xs text-slate-700">
                            <div className="font-medium text-slate-800">
                              {row.deliveryArea}
                            </div>
                            <div className="font-mono text-slate-500 tabular-nums">
                              {row.scheduledDate} · {row.scheduledWindow}
                            </div>
                          </td>
                          <td className="py-3 pr-3 align-top text-xs text-slate-700">
                            {row.preferredChannel}
                          </td>
                          <td className="py-3 text-right align-top">
                            <StatusBadge order={row} compact />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Rows */}
              <div className="mt-3 space-y-2.5 md:hidden">
                {filteredTableOrders.map((row) => {
                  const active = row.id === selectedOrder.id;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => openOrderInWorkspace(row.id)}
                      className={`w-full rounded-lg border p-3.5 text-left ${
                        active
                          ? "border-orange-600 bg-orange-50/70"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {row.id} · {row.customerName}
                        </span>
                        <span className="text-xs text-slate-500">
                          {row.preferredChannel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {row.deliveryArea} ·{" "}
                        {formatDeliveryDate(row.scheduledDate)},{" "}
                        {row.scheduledWindow}
                      </p>
                      <div className="mt-2">
                        <StatusBadge order={row} compact />
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Order Detail & Officer Action Workspace */}
        <section
          ref={detailRef}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 xl:col-span-6"
        >
          <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono text-sm font-bold text-slate-900">
                  {selectedOrder.id}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedOrder.customerName}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedOrder.preferredChannel}</span>
              </div>
              <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                {selectedOrder.itemSummary}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                {selectedOrder.deliveryArea} · Scheduled:{" "}
                <span className="font-semibold text-slate-800">
                  {formatDeliveryDate(selectedOrder.scheduledDate)},{" "}
                  {selectedOrder.scheduledWindow}
                </span>
              </p>
              <p className="mt-0.5 font-mono text-xs text-slate-500">
                Contact: {selectedOrder.contactHandle}
              </p>
            </div>
            <div className="shrink-0">
              <StatusBadge order={selectedOrder} />
            </div>
          </div>

          {officerBanner && (
            <div
              role="status"
              className={`rounded-lg border p-3.5 text-sm ${
                officerBanner.kind === "success"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                  : "border-rose-300 bg-rose-50 text-rose-950"
              }`}
            >
              {officerBanner.text}
            </div>
          )}

          {/* Pending Reschedule Approval Panel */}
          {selectedOrder.pendingReschedule && (
            <div className="rounded-xl border border-orange-300 bg-orange-50/80 p-4">
              <h4 className="font-display text-sm font-bold text-orange-950">
                Rescheduling request awaiting officer approval
              </h4>
              <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-orange-200 bg-white p-2.5">
                  <span className="font-medium text-slate-500">
                    Current (original) slot
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatDeliveryDate(selectedOrder.scheduledDate)}
                  </p>
                  <p className="font-mono text-slate-700">
                    {selectedOrder.scheduledWindow}
                  </p>
                </div>
                <div className="rounded-lg border border-orange-300 bg-white p-2.5">
                  <span className="font-medium text-orange-800">
                    Customer requested slot
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatDeliveryDate(
                      selectedOrder.pendingReschedule.requestedDate
                    )}
                  </p>
                  <p className="font-mono text-slate-900">
                    {selectedOrder.pendingReschedule.requestedWindow}
                  </p>
                </div>
              </div>
              {selectedOrder.pendingReschedule.reason && (
                <p className="mt-2.5 text-xs text-orange-950">
                  <span className="font-semibold">Customer note:</span> “
                  {selectedOrder.pendingReschedule.reason}”
                </p>
              )}

              <div className="mt-3">
                <label
                  htmlFor="officer-approval-note"
                  className="block text-xs font-medium text-orange-950"
                >
                  Optional note to include on approval
                </label>
                <input
                  id="officer-approval-note"
                  type="text"
                  value={officerApprovalNote}
                  onChange={(e) => setOfficerApprovalNote(e.target.value)}
                  placeholder="e.g., Route updated for afternoon rider dispatch."
                  className="mt-1 min-h-[40px] w-full rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs text-slate-900"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleApproveSlot}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Approve new slot</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeclineBox((v) => !v)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Decline & keep original slot</span>
                </button>
              </div>

              {showDeclineBox && (
                <div className="mt-3 rounded-lg border border-orange-200 bg-white p-3">
                  <label
                    htmlFor="decline-reason-input"
                    className="block text-xs font-medium text-slate-800"
                  >
                    Reason for keeping original slot
                  </label>
                  <input
                    id="decline-reason-input"
                    type="text"
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="e.g., Requested window is already full for Lekki route."
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={handleDeclineSlot}
                    className="mt-2 min-h-[40px] rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Confirm decline
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Customer Help Request Box */}
          {selectedOrder.helpRequest && (
            <div
              className={`rounded-xl border p-4 ${
                selectedOrder.helpRequest.status === "open"
                  ? "border-rose-300 bg-rose-50/70"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">
                  Customer help request
                </h4>
                <span className="text-xs font-semibold text-slate-700">
                  {selectedOrder.helpRequest.status === "open"
                    ? "Open in queue"
                    : "Resolved"}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-800">
                “{selectedOrder.helpRequest.message}”
              </p>
              {selectedOrder.helpRequest.resolutionNote && (
                <p className="mt-1.5 text-xs text-slate-600">
                  Resolution note: {selectedOrder.helpRequest.resolutionNote}
                </p>
              )}
            </div>
          )}

          {/* Simulate Sending Messages (Confirm / Reminder / Delay Notice) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm font-bold text-slate-900">
                Simulate customer outreach ({selectedOrder.preferredChannel})
              </h4>
              <span className="text-xs text-slate-500">
                Preview opens before sending
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  setShowDelayConfig(false);
                  handleOpenPreview("confirmation_request");
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                {selectedOrder.preferredChannel === "WhatsApp" ? (
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mail className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Confirmation request</span>
              </button>

              <button
                type="button"
                disabled={reminderAlreadySentForSlot}
                onClick={() => {
                  setShowDelayConfig(false);
                  handleOpenPreview("reminder");
                }}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  reminderAlreadySentForSlot
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                }`}
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>
                  {reminderAlreadySentForSlot
                    ? "Reminder sent for slot"
                    : "Send reminder"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setDelayRevisedDate(selectedOrder.scheduledDate);
                  setShowDelayConfig((v) => !v);
                }}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  showDelayConfig
                    ? "border-amber-600 bg-amber-50 text-amber-950"
                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                }`}
              >
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                <span>Early delay notice</span>
              </button>
            </div>

            {reminderAlreadySentForSlot && (
              <p className="mt-2 text-xs text-slate-600">
                Duplicate reminder protection: a reminder has already been sent
                for {formatDeliveryDate(selectedOrder.scheduledDate)},{" "}
                {selectedOrder.scheduledWindow}.
              </p>
            )}

            {/* Delay Notice Configuration (Revised Estimated Window) */}
            {showDelayConfig && (
              <div className="mt-3 rounded-lg border border-amber-300 bg-white p-3.5">
                <h5 className="text-xs font-bold text-slate-900">
                  Set revised estimated delivery window before preview
                </h5>
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="delay-revised-date"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Revised estimated date
                    </label>
                    <input
                      id="delay-revised-date"
                      type="date"
                      min={getRelativeIsoDate(0)}
                      value={delayRevisedDate}
                      onChange={(e) => setDelayRevisedDate(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="delay-revised-window"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Revised estimated window
                    </label>
                    <select
                      id="delay-revised-window"
                      value={delayRevisedWindow}
                      onChange={(e) => setDelayRevisedWindow(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      {DELIVERY_TIME_WINDOWS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                      <option value="5:00 PM – 8:00 PM">
                        5:00 PM – 8:00 PM
                      </option>
                    </select>
                  </div>
                </div>
                <div className="mt-2.5">
                  <label
                    htmlFor="delay-reason-input"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Brief reason
                  </label>
                  <input
                    id="delay-reason-input"
                    type="text"
                    value={delayReason}
                    onChange={(e) => setDelayReason(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenPreview("delay_notice")}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview delay notice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDelayConfig(false)}
                    className="min-h-[40px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Message Preview Before Sending */}
            {preview && (
              <div className="mt-3 rounded-lg border border-slate-300 bg-white p-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-900">
                    Message preview ({selectedOrder.preferredChannel})
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    To: {selectedOrder.contactHandle}
                  </span>
                </div>

                {selectedOrder.preferredChannel === "Email" && (
                  <div className="mt-2.5">
                    <label
                      htmlFor="preview-email-subject"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Email subject
                    </label>
                    <input
                      id="preview-email-subject"
                      type="text"
                      value={preview.subject}
                      onChange={(e) =>
                        setPreview((p) =>
                          p ? { ...p, subject: e.target.value } : null
                        )
                      }
                      className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                )}

                <div className="mt-2.5">
                  <label
                    htmlFor="preview-message-body"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Message body (editable before sending)
                  </label>
                  <textarea
                    id="preview-message-body"
                    rows={4}
                    value={preview.body}
                    onChange={(e) =>
                      setPreview((p) =>
                        p ? { ...p, body: e.target.value } : null
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm text-slate-900"
                  />
                </div>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleSendPreview}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Send simulated {selectedOrder.preferredChannel} message
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel preview
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Optional AI-Assisted "Suggest reply" */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="font-display text-sm font-bold text-slate-900">
                  AI-assisted reply draft (optional)
                </h4>
                <p className="text-xs text-slate-600">
                  Drafts a short reply from the customer’s request and order
                  details without promising unapproved slots.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSuggestReply}
                disabled={suggestLoading}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{suggestLoading ? "Drafting..." : "Suggest reply"}</span>
              </button>
            </div>

            {suggestionNotice && (
              <div
                className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
                  suggestionSource === "gemini"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                    : "border-amber-300 bg-amber-50 text-amber-950"
                }`}
              >
                {suggestionNotice}
              </div>
            )}

            {suggestedDraft && (
              <div className="mt-3 space-y-2.5">
                <label
                  htmlFor="suggested-reply-textarea"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {suggestionSource === "fallback"
                    ? "Fallback template draft (edit and approve before sending)"
                    : "Gemini draft (edit and approve before sending)"}
                </label>
                <textarea
                  id="suggested-reply-textarea"
                  rows={4}
                  value={suggestedDraft}
                  onChange={(e) => setSuggestedDraft(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
                />
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleApproveAndSendDraft}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Approve & send via {selectedOrder.preferredChannel}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSuggestedDraft("");
                      setSuggestionSource(null);
                      setSuggestionNotice("");
                    }}
                    className="min-h-[44px] rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Discard draft
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Record Manual Follow-Up Action */}
          <form
            onSubmit={handleSaveFollowUp}
            className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
          >
            <div className="flex items-center gap-2">
              <ClipboardEdit
                className="h-4 w-4 text-slate-600"
                aria-hidden="true"
              />
              <h4 className="font-display text-sm font-bold text-slate-900">
                Record follow-up action
              </h4>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Unanswered orders stay open for follow-up until confirmed or
              rescheduled.
            </p>

            <div className="mt-3">
              <label
                htmlFor="follow-up-note-input"
                className="block text-xs font-medium text-slate-700"
              >
                Officer action note
              </label>
              <input
                id="follow-up-note-input"
                type="text"
                value={followUpNote}
                onChange={(e) => setFollowUpNote(e.target.value)}
                placeholder="e.g., Called customer, no answer — left open for follow-up"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            {selectedOrder.helpRequest?.status === "open" && (
              <label className="mt-3 flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={resolveHelpOnSave}
                  onChange={(e) => setResolveHelpOnSave(e.target.checked)}
                  className="h-4 w-4 accent-orange-600"
                />
                <span>Mark open help request as resolved</span>
              </label>
            )}

            <button
              type="submit"
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>Save follow-up action</span>
            </button>
          </form>

          {/* Order History */}
          <div className="border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-slate-900">
                Order history
              </h4>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {sortedHistory.length}{" "}
                {sortedHistory.length === 1 ? "event" : "events"}
              </span>
            </div>
            <ol className="mt-3 space-y-2.5">
              {sortedHistory.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {ev.action} ({ev.actor})
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {formatShortTimestamp(ev.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">{ev.details}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
};
