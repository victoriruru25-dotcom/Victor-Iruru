export type CommunicationChannel = "WhatsApp" | "Email";

export type OrderStatus =
  | "awaiting_reply"
  | "confirmed"
  | "reschedule_pending"
  | "help_requested";

export type AppView = "customer" | "officer" | "analytics" | "feedback";

export const DELIVERY_TIME_WINDOWS = [
  "8:00 AM – 11:00 AM",
  "10:00 AM – 1:00 PM",
  "1:00 PM – 4:00 PM",
  "4:00 PM – 7:00 PM",
] as const;

export type DeliveryTimeWindow = (typeof DELIVERY_TIME_WINDOWS)[number];

export type SimulatedMessageType =
  | "confirmation_request"
  | "reminder"
  | "delay_notice"
  | "reschedule_approved"
  | "officer_reply";

export interface SimulatedMessage {
  id: string;
  sentAt: string;
  channel: CommunicationChannel;
  messageType: SimulatedMessageType;
  subject?: string;
  body: string;
  sender: string;
}

export interface OrderHistoryEvent {
  id: string;
  timestamp: string;
  actor: "Customer" | "Delivery Officer" | "System";
  action: string;
  details: string;
}

export interface PendingReschedule {
  requestedDate: string;
  requestedWindow: string;
  reason: string;
  requestedAt: string;
}

export interface RescheduleApproval {
  previousDate: string;
  previousWindow: string;
  newDate: string;
  newWindow: string;
  approvedAt: string;
}

export interface HelpRequest {
  message: string;
  submittedAt: string;
  status: "open" | "resolved";
  resolutionNote?: string;
}

export interface DelayNotice {
  originalDate: string;
  originalWindow: string;
  revisedDate: string;
  revisedWindow: string;
  reason: string;
  sentAt: string;
}

export interface DeliveryOrder {
  id: string;
  customerName: string;
  contactHandle: string;
  itemSummary: string;
  deliveryArea: string;
  preferredChannel: CommunicationChannel;
  scheduledDate: string; // YYYY-MM-DD relative to when seeded
  scheduledWindow: string;
  status: OrderStatus;
  remindersSentForSlots: string[]; // keyed by `${scheduledDate}|${scheduledWindow}`
  pendingReschedule: PendingReschedule | null;
  lastApprovedReschedule: RescheduleApproval | null;
  helpRequest: HelpRequest | null;
  delayNotice: DelayNotice | null;
  messages: SimulatedMessage[];
  history: OrderHistoryEvent[];
}

export type FeedbackOutcome =
  | "Completed independently"
  | "Completed with help"
  | "Unable to complete";

export interface TestFeedbackEntry {
  id: string;
  submittedAt: string;
  testerId: string;
  taskAttempted: string;
  outcome: FeedbackOutcome;
  confusingPart: string;
  suggestedImprovement: string;
}
