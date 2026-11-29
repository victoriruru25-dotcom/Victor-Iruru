import React, { createContext, useContext, useEffect, useState } from "react";
import { createSeedOrders, formatDeliveryDate, getSlotKey } from "../data/seedOrders";
import {
  AppView,
  DeliveryOrder,
  SimulatedMessageType,
  TestFeedbackEntry,
} from "../types/smartfulfil";

const ORDERS_STORAGE_KEY = "jumia_smartfulfil_orders_v1";
const FEEDBACK_STORAGE_KEY = "jumia_smartfulfil_feedback_v1";

interface SendMessageInput {
  messageType: SimulatedMessageType;
  subject?: string;
  body: string;
  revisedDate?: string;
  revisedWindow?: string;
  delayReason?: string;
}

interface SmartFulfilContextValue {
  orders: DeliveryOrder[];
  feedbackEntries: TestFeedbackEntry[];
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  selectedCustomerOrderId: string;
  setSelectedCustomerOrderId: (orderId: string) => void;
  selectedOfficerOrderId: string;
  setSelectedOfficerOrderId: (orderId: string) => void;
  confirmAvailability: (orderId: string) => void;
  requestReschedule: (
    orderId: string,
    requestedDate: string,
    requestedWindow: string,
    reason: string
  ) => void;
  submitHelpRequest: (orderId: string, message: string) => void;
  approveReschedule: (orderId: string, note?: string) => void;
  declineReschedule: (orderId: string, reason: string) => void;
  recordFollowUpAction: (
    orderId: string,
    actionNote: string,
    resolveHelp?: boolean
  ) => void;
  sendSimulatedMessage: (
    orderId: string,
    input: SendMessageInput
  ) => { ok: boolean; error?: string };
  resetDemoOrders: () => void;
  addFeedbackEntry: (
    entry: Omit<TestFeedbackEntry, "id" | "submittedAt">
  ) => void;
  exportFeedbackCsv: () => void;
}

const SmartFulfilContext = createContext<SmartFulfilContextValue | null>(null);

function loadStoredOrders(): DeliveryOrder[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedOrders();
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as DeliveryOrder[];
    }
  } catch {
    // Fallback to seed if storage is corrupted
  }
  return createSeedOrders();
}

function loadStoredFeedback(): TestFeedbackEntry[] {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as TestFeedbackEntry[];
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const SmartFulfilProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [orders, setOrders] = useState<DeliveryOrder[]>(() => loadStoredOrders());
  const [feedbackEntries, setFeedbackEntries] = useState<TestFeedbackEntry[]>(() =>
    loadStoredFeedback()
  );
  const [activeView, setActiveView] = useState<AppView>("customer");
  const [selectedCustomerOrderId, setSelectedCustomerOrderId] = useState<string>("DEMO-001");
  const [selectedOfficerOrderId, setSelectedOfficerOrderId] = useState<string>("DEMO-001");

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore quota errors in restricted browsers
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        FEEDBACK_STORAGE_KEY,
        JSON.stringify(feedbackEntries)
      );
    } catch {
      // Ignore quota errors
    }
  }, [feedbackEntries]);

  const confirmAvailability = (orderId: string) => {
    const now = new Date().toISOString();
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          status: "confirmed",
          pendingReschedule: null,
          history: [
            ...order.history,
            {
              id: makeId("hist"),
              timestamp: now,
              actor: "Customer",
              action: "Confirmed availability",
              details: `Confirmed availability for ${formatDeliveryDate(order.scheduledDate)}, ${order.scheduledWindow}.`,
            },
          ],
        };
      })
    );
  };

  const requestReschedule = (
    orderId: string,
    requestedDate: string,
    requestedWindow: string,
    reason: string
  ) => {
    const now = new Date().toISOString();
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          status: "reschedule_pending",
          pendingReschedule: {
            requestedDate,
            requestedWindow,
            reason: reason.trim(),
            requestedAt: now,
          },
          history: [
            ...order.history,
            {
              id: makeId("hist"),
              timestamp: now,
              actor: "Customer",
              action: "Requested another delivery time",
              details: `Requested ${formatDeliveryDate(requestedDate)}, ${requestedWindow}${reason.trim() ? ` — Reason: "${reason.trim()}"` : ""}. Original slot (${formatDeliveryDate(order.scheduledDate)}, ${order.scheduledWindow}) kept until officer approval.`,
            },
          ],
        };
      })
    );
  };

  const submitHelpRequest = (orderId: string, message: string) => {
    const now = new Date().toISOString();
    const trimmed = message.trim();
    if (!trimmed) return;
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          status: order.status === "confirmed" ? "confirmed" : "help_requested",
          helpRequest: {
            message: trimmed,
            submittedAt: now,
            status: "open",
          },
          history: [
            ...order.history,
            {
              id: makeId("hist"),
              timestamp: now,
              actor: "Customer",
              action: "Asked for help",
              details: `Entered officer follow-up queue: "${trimmed}"`,
            },
          ],
        };
      })
    );
  };

  const approveReschedule = (orderId: string, note?: string) => {
    const now = new Date().toISOString();
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId || !order.pendingReschedule) return order;
        const previousDate = order.scheduledDate;
        const previousWindow = order.scheduledWindow;
        const newDate = order.pendingReschedule.requestedDate;
        const newWindow = order.pendingReschedule.requestedWindow;
        const firstName = order.customerName.split(" ")[0] || order.customerName;

        const body =
          order.preferredChannel === "WhatsApp"
            ? `Hello ${firstName}, your requested delivery time change for order ${order.id} has been approved. Your new delivery slot is ${formatDeliveryDate(newDate)}, ${newWindow} in ${order.deliveryArea}.${note?.trim() ? ` Note: ${note.trim()}` : ""}`
            : `Dear ${order.customerName},\n\nYour requested delivery slot change for simulated order ${order.id} has been approved.\n\nNew confirmed delivery slot: ${formatDeliveryDate(newDate)}, ${newWindow} (${order.deliveryArea}).${note?.trim() ? `\n\nOfficer note: ${note.trim()}` : ""}`;

        return {
          ...order,
          scheduledDate: newDate,
          scheduledWindow: newWindow,
          status: "confirmed",
          pendingReschedule: null,
          lastApprovedReschedule: {
            previousDate,
            previousWindow,
            newDate,
            newWindow,
            approvedAt: now,
          },
          messages: [
            ...order.messages,
            {
              id: makeId("msg"),
              sentAt: now,
              channel: order.preferredChannel,
              messageType: "reschedule_approved",
              subject:
                order.preferredChannel === "Email"
                  ? `New delivery slot approved for Order ${order.id}`
                  : undefined,
              body,
              sender: "Delivery Officer",
            },
          ],
          history: [
            ...order.history,
            {
              id: makeId("hist"),
              timestamp: now,
              actor: "Delivery Officer",
              action: "Approved new delivery slot",
              details: `Updated slot from ${formatDeliveryDate(previousDate)}, ${previousWindow} to ${formatDeliveryDate(newDate)}, ${newWindow}. Confirmation sent via ${order.preferredChannel}.${note?.trim() ? ` Note: ${note.trim()}` : ""}`,
            },
          ],
        };
      })
    );
  };

  const declineReschedule = (orderId: string, reason: string) => {
    const now = new Date().toISOString();
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId || !order.pendingReschedule) return order;
        const requested = `${formatDeliveryDate(order.pendingReschedule.requestedDate)}, ${order.pendingReschedule.requestedWindow}`;
        const firstName = order.customerName.split(" ")[0] || order.customerName;
        const cleanReason =
          reason.trim() || "That slot is currently full on this route.";

        return {
          ...order,
          status: "awaiting_reply",
          pendingReschedule: null,
          messages: [
            ...order.messages,
            {
              id: makeId("msg"),
              sentAt: now,
              channel: order.preferredChannel,
              messageType: "officer_reply",
              subject:
                order.preferredChannel === "Email"
                  ? `Update on your reschedule request for Order ${order.id}`
                  : undefined,
              body: `Hello ${firstName}, we could not approve the requested slot (${requested}) for order ${order.id}: ${cleanReason} Your original slot (${formatDeliveryDate(order.scheduledDate)}, ${order.scheduledWindow}) remains scheduled. Please confirm or request another slot.`,
              sender: "Delivery Officer",
            },
          ],
          history: [
            ...order.history,
            {
              id: makeId("hist"),
              timestamp: now,
              actor: "Delivery Officer",
              action: "Declined reschedule request",
              details: `Kept original slot (${formatDeliveryDate(order.scheduledDate)}, ${order.scheduledWindow}). Reason: ${cleanReason}`,
            },
          ],
        };
      })
    );
  };

  const recordFollowUpAction = (
    orderId: string,
    actionNote: string,
    resolveHelp = false
  ) => {
    const now = new Date().toISOString();
    const trimmed = actionNote.trim();
    if (!trimmed && !resolveHelp) return;

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const nextHelp =
          resolveHelp && order.helpRequest
            ? {
                ...order.helpRequest,
                status: "resolved" as const,
                resolutionNote: trimmed || "Resolved by delivery officer",
              }
            : order.helpRequest;

        const nextStatus =
          resolveHelp && order.status === "help_requested"
            ? "awaiting_reply"
            : order.status;

        return {
          ...order,
          status: nextStatus,
          helpRequest: nextHelp,
          history: [
            ...order.history,
            {
              id: makeId("hist"),
              timestamp: now,
              actor: "Delivery Officer",
              action: resolveHelp
                ? "Resolved help request & recorded follow-up"
                : "Recorded follow-up action",
              details:
                trimmed ||
                "Marked customer help request as resolved; awaiting customer confirmation if not yet confirmed.",
            },
          ],
        };
      })
    );
  };

  const sendSimulatedMessage = (
    orderId: string,
    input: SendMessageInput
  ): { ok: boolean; error?: string } => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return { ok: false, error: "Order not found." };

    const slotKey = getSlotKey(target.scheduledDate, target.scheduledWindow);
    if (
      input.messageType === "reminder" &&
      target.remindersSentForSlots.includes(slotKey)
    ) {
      return {
        ok: false,
        error:
          "A reminder has already been sent for this exact delivery slot. Duplicate reminders are blocked.",
      };
    }

    if (
      input.messageType === "delay_notice" &&
      (!input.revisedWindow || !input.revisedDate)
    ) {
      return {
        ok: false,
        error: "A delay notice must include a revised estimated delivery window.",
      };
    }

    const now = new Date().toISOString();
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;

        const nextReminders =
          input.messageType === "reminder"
            ? [...order.remindersSentForSlots, slotKey]
            : order.remindersSentForSlots;

        const nextDelayNotice =
          input.messageType === "delay_notice" &&
          input.revisedDate &&
          input.revisedWindow
            ? {
                originalDate: order.scheduledDate,
                originalWindow: order.scheduledWindow,
                revisedDate: input.revisedDate,
                revisedWindow: input.revisedWindow,
                reason:
                  input.delayReason?.trim() || "Dispatch route congestion",
                sentAt: now,
              }
            : order.delayNotice;

        const actionLabel =
          input.messageType === "confirmation_request"
            ? `Confirmation request sent (${order.preferredChannel})`
            : input.messageType === "reminder"
            ? `Reminder sent (${order.preferredChannel})`
            : input.messageType === "delay_notice"
            ? `Early delay notice sent (${order.preferredChannel})`
            : `Officer reply sent (${order.preferredChannel})`;

        const actionDetails =
          input.messageType === "delay_notice" && input.revisedWindow
            ? `Revised estimated window: ${formatDeliveryDate(input.revisedDate || order.scheduledDate)}, ${input.revisedWindow}.`
            : input.messageType === "reminder"
            ? `Reminder logged for slot ${formatDeliveryDate(order.scheduledDate)}, ${order.scheduledWindow}.`
            : `Simulated ${order.preferredChannel} message delivered to customer inbox.`;

        return {
          ...order,
          remindersSentForSlots: nextReminders,
          delayNotice: nextDelayNotice,
          messages: [
            ...order.messages,
            {
              id: makeId("msg"),
              sentAt: now,
              channel: order.preferredChannel,
              messageType: input.messageType,
              subject:
                order.preferredChannel === "Email" ? input.subject : undefined,
              body: input.body,
              sender: "Delivery Officer",
            },
          ],
          history: [
            ...order.history,
            {
              id: makeId("hist"),
              timestamp: now,
              actor: "Delivery Officer",
              action: actionLabel,
              details: actionDetails,
            },
          ],
        };
      })
    );

    return { ok: true };
  };

  const resetDemoOrders = () => {
    const fresh = createSeedOrders();
    setOrders(fresh);
    setSelectedCustomerOrderId("DEMO-001");
    setSelectedOfficerOrderId("DEMO-001");
    // Feedback entries are intentionally preserved
  };

  const addFeedbackEntry = (
    entry: Omit<TestFeedbackEntry, "id" | "submittedAt">
  ) => {
    const newEntry: TestFeedbackEntry = {
      ...entry,
      id: makeId("fb"),
      submittedAt: new Date().toISOString(),
    };
    setFeedbackEntries((prev) => [newEntry, ...prev]);
  };

  const exportFeedbackCsv = () => {
    const headers = [
      "Feedback ID",
      "Submitted At",
      "Anonymous Tester ID",
      "Task Attempted",
      "Outcome",
      "What Was Confusing",
      "Suggested Improvement",
    ];

    const escapeCell = (val: string) => {
      const normalized = val.replace(/\r?\n/g, " ");
      if (/[",]/.test(normalized)) {
        return `"${normalized.replace(/"/g, '""')}"`;
      }
      return normalized;
    };

    const rows = feedbackEntries.map((item) =>
      [
        item.id,
        item.submittedAt,
        item.testerId,
        item.taskAttempted,
        item.outcome,
        item.confusingPart,
        item.suggestedImprovement,
      ]
        .map(escapeCell)
        .join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `jumia-smartfulfil-feedback-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <SmartFulfilContext.Provider
      value={{
        orders,
        feedbackEntries,
        activeView,
        setActiveView,
        selectedCustomerOrderId,
        setSelectedCustomerOrderId,
        selectedOfficerOrderId,
        setSelectedOfficerOrderId,
        confirmAvailability,
        requestReschedule,
        submitHelpRequest,
        approveReschedule,
        declineReschedule,
        recordFollowUpAction,
        sendSimulatedMessage,
        resetDemoOrders,
        addFeedbackEntry,
        exportFeedbackCsv,
      }}
    >
      {children}
    </SmartFulfilContext.Provider>
  );
};

export function useSmartFulfil(): SmartFulfilContextValue {
  const ctx = useContext(SmartFulfilContext);
  if (!ctx) {
    throw new Error("useSmartFulfil must be used inside SmartFulfilProvider");
  }
  return ctx;
}
