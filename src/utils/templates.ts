import { formatDeliveryDate } from "../data/seedOrders";
import { DeliveryOrder, SimulatedMessageType } from "../types/smartfulfil";

export function buildMessageDraft(
  order: DeliveryOrder,
  messageType: Exclude<SimulatedMessageType, "reschedule_approved" | "officer_reply">,
  delayOptions?: {
    revisedDate: string;
    revisedWindow: string;
    reason: string;
  }
): { subject: string; body: string } {
  const dateLabel = formatDeliveryDate(order.scheduledDate);
  const firstName = order.customerName.split(" ")[0] || order.customerName;

  if (messageType === "confirmation_request") {
    const subject = `Confirm your delivery slot for Order ${order.id}`;
    const body =
      order.preferredChannel === "WhatsApp"
        ? `Hello ${firstName}, your simulated Jumia SmartFulfil order ${order.id} (${order.itemSummary}) is scheduled for ${dateLabel} between ${order.scheduledWindow} in ${order.deliveryArea}. Please confirm if you will be available or request another time.`
        : `Dear ${order.customerName},\n\nYour simulated Jumia SmartFulfil order ${order.id} (${order.itemSummary}) is scheduled for ${dateLabel}, ${order.scheduledWindow} in ${order.deliveryArea}.\n\nPlease confirm if you will be available to receive it, or request a different time slot so our team can update your route.`;
    return { subject, body };
  }

  if (messageType === "reminder") {
    const subject = `Reminder: Delivery slot for Order ${order.id}`;
    const body =
      order.preferredChannel === "WhatsApp"
        ? `Friendly reminder for order ${order.id}, ${firstName}: your delivery (${order.itemSummary}) is scheduled for ${dateLabel}, ${order.scheduledWindow} in ${order.deliveryArea}. Please reply to confirm you will be available or request another time.`
        : `Dear ${order.customerName},\n\nThis is a friendly reminder regarding your simulated order ${order.id} (${order.itemSummary}), scheduled for ${dateLabel} between ${order.scheduledWindow} in ${order.deliveryArea}.\n\nKindly confirm your availability or request another slot at your earliest convenience.`;
    return { subject, body };
  }

  // delay_notice
  const revDateLabel = delayOptions?.revisedDate
    ? formatDeliveryDate(delayOptions.revisedDate)
    : dateLabel;
  const revWindow = delayOptions?.revisedWindow || "4:00 PM – 7:00 PM";
  const reasonText = delayOptions?.reason?.trim()
    ? ` due to ${delayOptions.reason.trim()}`
    : " due to dispatch route congestion";

  const subject = `Updated delivery time for Order ${order.id}`;
  const body =
    order.preferredChannel === "WhatsApp"
      ? `Early delay notice for order ${order.id}, ${firstName}: your delivery originally planned for ${dateLabel} (${order.scheduledWindow}) is running behind schedule${reasonText}. Your revised estimated delivery window is ${revDateLabel}, ${revWindow}. Please let us know if you need another time.`
      : `Dear ${order.customerName},\n\nWe are writing to share an early delay notice for your simulated order ${order.id} (${order.itemSummary}) in ${order.deliveryArea}.\n\nOriginal window: ${dateLabel}, ${order.scheduledWindow}\nRevised estimated delivery window: ${revDateLabel}, ${revWindow}\n\nThis adjustment is${reasonText}. Please ask for help or request another time if this revised window does not work for you.`;

  return { subject, body };
}

export function buildFallbackReplyTemplate(order: DeliveryOrder): string {
  const firstName = order.customerName.split(" ")[0] || order.customerName;
  const currentSlot = `${formatDeliveryDate(order.scheduledDate)}, ${order.scheduledWindow}`;

  if (order.status === "reschedule_pending" && order.pendingReschedule) {
    const reqSlot = `${formatDeliveryDate(order.pendingReschedule.requestedDate)}, ${order.pendingReschedule.requestedWindow}`;
    return `Hello ${firstName}, thank you for contacting us about order ${order.id}. We have received your request to move delivery from ${currentSlot} to ${reqSlot}. Your request is awaiting officer review and approval, and we will send confirmation once a new slot is approved.`;
  }

  if (order.helpRequest && order.helpRequest.status === "open") {
    return `Hello ${firstName}, thank you for reaching out regarding order ${order.id} (${order.deliveryArea}). We have noted your message ("${order.helpRequest.message.slice(0, 90)}${order.helpRequest.message.length > 90 ? "..." : ""}") and our delivery team is reviewing it ahead of your ${currentSlot} slot. We will follow up with you shortly.`;
  }

  if (order.delayNotice) {
    return `Hello ${firstName}, thank you for your patience with order ${order.id}. As shared in our delay notice, your revised estimated delivery window is ${formatDeliveryDate(order.delayNotice.revisedDate)}, ${order.delayNotice.revisedWindow}. Please reply if you need assistance or another time.`;
  }

  return `Hello ${firstName}, following up on your simulated order ${order.id} (${order.itemSummary}) scheduled for ${currentSlot} in ${order.deliveryArea}. Please confirm if you will be available or let us know how we can help.`;
}
