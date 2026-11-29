import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
} from "lucide-react";
import { DeliveryOrder, OrderStatus } from "../types/smartfulfil";

const STATUS_CONFIG: Record<
  OrderStatus,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    className: string;
  }
> = {
  awaiting_reply: {
    label: "Awaiting customer reply",
    icon: Clock,
    className: "border-amber-300 bg-amber-50 text-amber-900",
  },
  confirmed: {
    label: "Confirmed available",
    icon: CheckCircle2,
    className: "border-emerald-300 bg-emerald-50 text-emerald-900",
  },
  reschedule_pending: {
    label: "Awaiting officer approval",
    icon: AlertCircle,
    className: "border-orange-300 bg-orange-50 text-orange-950",
  },
  help_requested: {
    label: "Help requested (open)",
    icon: HelpCircle,
    className: "border-rose-300 bg-rose-50 text-rose-900",
  },
};

export const StatusBadge: React.FC<{
  order: DeliveryOrder;
  compact?: boolean;
}> = ({ order, compact = false }) => {
  const cfg = STATUS_CONFIG[order.status];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium leading-tight ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
      {!compact && order.delayNotice && (
        <span className="border-l border-current/25 pl-1.5 font-semibold">
          Delay notice sent
        </span>
      )}
      {!compact &&
        order.helpRequest?.status === "open" &&
        order.status !== "help_requested" && (
          <span className="border-l border-current/25 pl-1.5 font-semibold">
            Open help request
          </span>
        )}
    </span>
  );
};
