import { DeliveryOrder } from "../types/smartfulfil";

/**
 * Returns an ISO date string (YYYY-MM-DD) offset from the user's current local date.
 */
export function getRelativeIsoDate(offsetDays: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, "0");
  const day = String(target.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Formats an ISO YYYY-MM-DD string into a readable date with a relative hint (Today, Tomorrow, etc.).
 */
export function formatDeliveryDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const formatted = target.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (diffDays === 0) return `${formatted} (Today)`;
  if (diffDays === 1) return `${formatted} (Tomorrow)`;
  if (diffDays === -1) return `${formatted} (Yesterday)`;
  if (diffDays > 1 && diffDays <= 7) return `${formatted} (In ${diffDays} days)`;
  return formatted;
}

export function formatShortTimestamp(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  return d.toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function getSlotKey(date: string, window: string): string {
  return `${date}|${window}`;
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function createSeedOrders(): DeliveryOrder[] {
  const today = getRelativeIsoDate(0);
  const tomorrow = getRelativeIsoDate(1);
  const inTwoDays = getRelativeIsoDate(2);
  const inThreeDays = getRelativeIsoDate(3);

  return [
    {
      id: "DEMO-001",
      customerName: "Chinedu Okafor",
      contactHandle: "+234 800 000 0101 (Simulated)",
      itemSummary: "Binatone Standing Fan 16-Inch",
      deliveryArea: "Lekki Phase 1, Lagos",
      preferredChannel: "WhatsApp",
      scheduledDate: tomorrow,
      scheduledWindow: "10:00 AM – 1:00 PM",
      status: "awaiting_reply",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: null,
      messages: [
        {
          id: "msg-001-1",
          sentAt: hoursAgoIso(14),
          channel: "WhatsApp",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          body: `Hello Chinedu, your simulated Jumia SmartFulfil order DEMO-001 (Binatone Standing Fan 16-Inch) is scheduled for ${formatDeliveryDate(tomorrow)} between 10:00 AM – 1:00 PM in Lekki Phase 1, Lagos. Please confirm if you will be available or request another time.`,
        },
      ],
      history: [
        {
          id: "hist-001-1",
          timestamp: hoursAgoIso(15),
          actor: "System",
          action: "Order scheduled",
          details: `Assigned slot: ${formatDeliveryDate(tomorrow)}, 10:00 AM – 1:00 PM.`,
        },
        {
          id: "hist-001-2",
          timestamp: hoursAgoIso(14),
          actor: "Delivery Officer",
          action: "Confirmation request sent (WhatsApp)",
          details: "Initial availability check sent; awaiting customer reply.",
        },
      ],
    },
    {
      id: "DEMO-002",
      customerName: "Aisha Bello",
      contactHandle: "aisha.bello.demo@example.test",
      itemSummary: "Nivea Personal Care Bundle (3 Items)",
      deliveryArea: "Wuse II, Abuja",
      preferredChannel: "Email",
      scheduledDate: tomorrow,
      scheduledWindow: "1:00 PM – 4:00 PM",
      status: "awaiting_reply",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: null,
      messages: [
        {
          id: "msg-002-1",
          sentAt: hoursAgoIso(22),
          channel: "Email",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          subject: "Confirm your delivery slot for Order DEMO-002",
          body: `Dear Aisha,\n\nYour simulated order DEMO-002 (Nivea Personal Care Bundle) is scheduled for ${formatDeliveryDate(tomorrow)}, 1:00 PM – 4:00 PM in Wuse II, Abuja.\n\nPlease confirm your availability or request another slot so our rider can plan your route.`,
        },
      ],
      history: [
        {
          id: "hist-002-1",
          timestamp: hoursAgoIso(23),
          actor: "System",
          action: "Order scheduled",
          details: `Assigned slot: ${formatDeliveryDate(tomorrow)}, 1:00 PM – 4:00 PM.`,
        },
        {
          id: "hist-002-2",
          timestamp: hoursAgoIso(22),
          actor: "Delivery Officer",
          action: "Confirmation request sent (Email)",
          details: "No customer reply yet — eligible for a first reminder for this slot.",
        },
      ],
    },
    {
      id: "DEMO-003",
      customerName: "Tunde Adeyemi",
      contactHandle: "+234 800 000 0103 (Simulated)",
      itemSummary: "Oraimo PowerBank 20,000mAh & Cable",
      deliveryArea: "Ikeja GRA, Lagos",
      preferredChannel: "WhatsApp",
      scheduledDate: today,
      scheduledWindow: "10:00 AM – 1:00 PM",
      status: "confirmed",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: null,
      messages: [
        {
          id: "msg-003-1",
          sentAt: hoursAgoIso(18),
          channel: "WhatsApp",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          body: `Hello Tunde, your simulated order DEMO-003 is scheduled for ${formatDeliveryDate(today)}, 10:00 AM – 1:00 PM in Ikeja GRA, Lagos. Please confirm availability.`,
        },
      ],
      history: [
        {
          id: "hist-003-1",
          timestamp: hoursAgoIso(18),
          actor: "Delivery Officer",
          action: "Confirmation request sent (WhatsApp)",
          details: `Slot: ${formatDeliveryDate(today)}, 10:00 AM – 1:00 PM.`,
        },
        {
          id: "hist-003-2",
          timestamp: hoursAgoIso(12),
          actor: "Customer",
          action: "Confirmed availability",
          details: "Customer confirmed availability for today's 10:00 AM – 1:00 PM slot.",
        },
      ],
    },
    {
      id: "DEMO-004",
      customerName: "Ngozi Eze",
      contactHandle: "+234 800 000 0104 (Simulated)",
      itemSummary: "Scanfrost Electric Kettle 1.7L",
      deliveryArea: "Bodija, Ibadan",
      preferredChannel: "WhatsApp",
      scheduledDate: today,
      scheduledWindow: "1:00 PM – 4:00 PM",
      status: "confirmed",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: null,
      messages: [
        {
          id: "msg-004-1",
          sentAt: hoursAgoIso(20),
          channel: "WhatsApp",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          body: `Hello Ngozi, your simulated order DEMO-004 is scheduled for ${formatDeliveryDate(today)}, 1:00 PM – 4:00 PM in Bodija, Ibadan.`,
        },
      ],
      history: [
        {
          id: "hist-004-1",
          timestamp: hoursAgoIso(16),
          actor: "Customer",
          action: "Confirmed availability",
          details: "Customer confirmed they will be home to receive the parcel.",
        },
      ],
    },
    {
      id: "DEMO-005",
      customerName: "Emeka Nwosu",
      contactHandle: "emeka.nwosu.demo@example.test",
      itemSummary: "HP Wireless Mouse & Laptop Sleeve",
      deliveryArea: "GRA Phase 2, Port Harcourt",
      preferredChannel: "Email",
      scheduledDate: tomorrow,
      scheduledWindow: "8:00 AM – 11:00 AM",
      status: "confirmed",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: null,
      messages: [
        {
          id: "msg-005-1",
          sentAt: hoursAgoIso(10),
          channel: "Email",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          subject: "Delivery confirmation for Order DEMO-005",
          body: `Dear Emeka, your simulated order DEMO-005 is scheduled for ${formatDeliveryDate(tomorrow)}, 8:00 AM – 11:00 AM in GRA Phase 2, Port Harcourt.`,
        },
      ],
      history: [
        {
          id: "hist-005-1",
          timestamp: hoursAgoIso(8),
          actor: "Customer",
          action: "Confirmed availability",
          details: "Confirmed morning delivery window.",
        },
      ],
    },
    {
      id: "DEMO-006",
      customerName: "Zainab Musa",
      contactHandle: "+234 800 000 0106 (Simulated)",
      itemSummary: "Adidas Running Sneakers (Size 40)",
      deliveryArea: "Maitama, Abuja",
      preferredChannel: "WhatsApp",
      scheduledDate: inTwoDays,
      scheduledWindow: "10:00 AM – 1:00 PM",
      status: "confirmed",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: null,
      messages: [],
      history: [
        {
          id: "hist-006-1",
          timestamp: hoursAgoIso(6),
          actor: "Customer",
          action: "Confirmed availability",
          details: `Confirmed slot for ${formatDeliveryDate(inTwoDays)}, 10:00 AM – 1:00 PM.`,
        },
      ],
    },
    {
      id: "DEMO-007",
      customerName: "Babatunde Ogunleye",
      contactHandle: "+234 800 000 0107 (Simulated)",
      itemSummary: "Hisense 20L Microwave Oven",
      deliveryArea: "Surulere, Lagos",
      preferredChannel: "WhatsApp",
      scheduledDate: today,
      scheduledWindow: "4:00 PM – 7:00 PM",
      status: "awaiting_reply",
      remindersSentForSlots: [getSlotKey(today, "4:00 PM – 7:00 PM")],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: null,
      messages: [
        {
          id: "msg-007-1",
          sentAt: hoursAgoIso(26),
          channel: "WhatsApp",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          body: `Hello Babatunde, please confirm availability for order DEMO-007 today between 4:00 PM – 7:00 PM in Surulere, Lagos.`,
        },
        {
          id: "msg-007-2",
          sentAt: hoursAgoIso(5),
          channel: "WhatsApp",
          messageType: "reminder",
          sender: "Delivery Officer",
          body: `Friendly reminder for order DEMO-007: your delivery is scheduled for ${formatDeliveryDate(today)}, 4:00 PM – 7:00 PM in Surulere, Lagos. Please confirm if you will be available.`,
        },
      ],
      history: [
        {
          id: "hist-007-1",
          timestamp: hoursAgoIso(26),
          actor: "Delivery Officer",
          action: "Confirmation request sent (WhatsApp)",
          details: "Initial confirmation message dispatched.",
        },
        {
          id: "hist-007-2",
          timestamp: hoursAgoIso(5),
          actor: "Delivery Officer",
          action: "Reminder sent (WhatsApp)",
          details: "First reminder sent for today's 4:00 PM – 7:00 PM slot; still awaiting reply.",
        },
      ],
    },
    {
      id: "DEMO-008",
      customerName: "Funke Balogun",
      contactHandle: "funke.balogun.demo@example.test",
      itemSummary: "Century 1.5L Blender & Mill",
      deliveryArea: "Victoria Island, Lagos",
      preferredChannel: "Email",
      scheduledDate: tomorrow,
      scheduledWindow: "8:00 AM – 11:00 AM",
      status: "reschedule_pending",
      remindersSentForSlots: [],
      pendingReschedule: {
        requestedDate: inThreeDays,
        requestedWindow: "1:00 PM – 4:00 PM",
        reason: "I have back-to-back office meetings tomorrow morning.",
        requestedAt: hoursAgoIso(3),
      },
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: null,
      messages: [
        {
          id: "msg-008-1",
          sentAt: hoursAgoIso(19),
          channel: "Email",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          subject: "Confirm your delivery slot for Order DEMO-008",
          body: `Dear Funke, your simulated order DEMO-008 is scheduled for ${formatDeliveryDate(tomorrow)}, 8:00 AM – 11:00 AM in Victoria Island, Lagos.`,
        },
      ],
      history: [
        {
          id: "hist-008-1",
          timestamp: hoursAgoIso(19),
          actor: "Delivery Officer",
          action: "Confirmation request sent (Email)",
          details: `Original slot: ${formatDeliveryDate(tomorrow)}, 8:00 AM – 11:00 AM.`,
        },
        {
          id: "hist-008-2",
          timestamp: hoursAgoIso(3),
          actor: "Customer",
          action: "Requested another delivery time",
          details: `Requested ${formatDeliveryDate(inThreeDays)}, 1:00 PM – 4:00 PM. Reason: "I have back-to-back office meetings tomorrow morning."`,
        },
      ],
    },
    {
      id: "DEMO-009",
      customerName: "Ibrahim Danjuma",
      contactHandle: "+234 800 000 0109 (Simulated)",
      itemSummary: "Tecno Spark Go Charger & Earbuds",
      deliveryArea: "Garki Area 11, Abuja",
      preferredChannel: "WhatsApp",
      scheduledDate: tomorrow,
      scheduledWindow: "10:00 AM – 1:00 PM",
      status: "help_requested",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: {
        message:
          "Our estate security gate requires an access code. Please ask the rider to message or call 15 minutes before reaching Garki Area 11 gate.",
        submittedAt: hoursAgoIso(2),
        status: "open",
      },
      delayNotice: null,
      messages: [
        {
          id: "msg-009-1",
          sentAt: hoursAgoIso(16),
          channel: "WhatsApp",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          body: `Hello Ibrahim, your simulated order DEMO-009 is scheduled for ${formatDeliveryDate(tomorrow)}, 10:00 AM – 1:00 PM in Garki Area 11, Abuja.`,
        },
      ],
      history: [
        {
          id: "hist-009-1",
          timestamp: hoursAgoIso(16),
          actor: "Delivery Officer",
          action: "Confirmation request sent (WhatsApp)",
          details: "Initial availability check sent.",
        },
        {
          id: "hist-009-2",
          timestamp: hoursAgoIso(2),
          actor: "Customer",
          action: "Submitted help request",
          details:
            "Estate security gate requires an access code; asked for 15-minute advance notice.",
        },
      ],
    },
    {
      id: "DEMO-010",
      customerName: "Chisom Udeh",
      contactHandle: "+234 800 000 0110 (Simulated)",
      itemSummary: "Polystar 2.1CH Bluetooth Speaker",
      deliveryArea: "New Haven, Enugu",
      preferredChannel: "WhatsApp",
      scheduledDate: today,
      scheduledWindow: "1:00 PM – 4:00 PM",
      status: "confirmed",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: null,
      delayNotice: {
        originalDate: today,
        originalWindow: "1:00 PM – 4:00 PM",
        revisedDate: today,
        revisedWindow: "4:00 PM – 7:00 PM",
        reason: "Dispatch van delayed by heavy traffic along Abakpa junction.",
        sentAt: hoursAgoIso(1),
      },
      messages: [
        {
          id: "msg-010-1",
          sentAt: hoursAgoIso(15),
          channel: "WhatsApp",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          body: `Hello Chisom, please confirm availability for order DEMO-010 today between 1:00 PM – 4:00 PM in New Haven, Enugu.`,
        },
        {
          id: "msg-010-2",
          sentAt: hoursAgoIso(1),
          channel: "WhatsApp",
          messageType: "delay_notice",
          sender: "Delivery Officer",
          body: `Early delay notice for order DEMO-010: due to dispatch van traffic along Abakpa junction, your delivery originally set for 1:00 PM – 4:00 PM is now estimated for ${formatDeliveryDate(today)}, 4:00 PM – 7:00 PM.`,
        },
      ],
      history: [
        {
          id: "hist-010-1",
          timestamp: hoursAgoIso(11),
          actor: "Customer",
          action: "Confirmed availability",
          details: "Confirmed 1:00 PM – 4:00 PM window.",
        },
        {
          id: "hist-010-2",
          timestamp: hoursAgoIso(1),
          actor: "Delivery Officer",
          action: "Early delay notice sent (WhatsApp)",
          details: "Revised estimated window: 4:00 PM – 7:00 PM today.",
        },
      ],
    },
    {
      id: "DEMO-011",
      customerName: "Kehinde Oladipo",
      contactHandle: "kehinde.oladipo.demo@example.test",
      itemSummary: "Qasa Solar Rechargeable Table Lamp",
      deliveryArea: "Yaba, Lagos",
      preferredChannel: "Email",
      scheduledDate: inTwoDays,
      scheduledWindow: "1:00 PM – 4:00 PM",
      status: "confirmed",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: {
        previousDate: today,
        previousWindow: "10:00 AM – 1:00 PM",
        newDate: inTwoDays,
        newWindow: "1:00 PM – 4:00 PM",
        approvedAt: hoursAgoIso(4),
      },
      helpRequest: null,
      delayNotice: null,
      messages: [
        {
          id: "msg-011-1",
          sentAt: hoursAgoIso(4),
          channel: "Email",
          messageType: "reschedule_approved",
          sender: "Delivery Officer",
          subject: "New delivery slot approved for Order DEMO-011",
          body: `Dear Kehinde,\n\nYour requested delivery slot change for order DEMO-011 has been approved. Your new delivery slot is ${formatDeliveryDate(inTwoDays)}, 1:00 PM – 4:00 PM in Yaba, Lagos.`,
        },
      ],
      history: [
        {
          id: "hist-011-1",
          timestamp: hoursAgoIso(9),
          actor: "Customer",
          action: "Requested another delivery time",
          details: `Requested ${formatDeliveryDate(inTwoDays)}, 1:00 PM – 4:00 PM.`,
        },
        {
          id: "hist-011-2",
          timestamp: hoursAgoIso(4),
          actor: "Delivery Officer",
          action: "Approved new delivery slot",
          details: `Updated from ${formatDeliveryDate(today)}, 10:00 AM – 1:00 PM to ${formatDeliveryDate(inTwoDays)}, 1:00 PM – 4:00 PM.`,
        },
      ],
    },
    {
      id: "DEMO-012",
      customerName: "Hauwa Abdullahi",
      contactHandle: "+234 800 000 0112 (Simulated)",
      itemSummary: "Mouka Dreamtime Pillow Set (2 Pack)",
      deliveryArea: "Nassarawa GRA, Kano",
      preferredChannel: "WhatsApp",
      scheduledDate: today,
      scheduledWindow: "4:00 PM – 7:00 PM",
      status: "help_requested",
      remindersSentForSlots: [],
      pendingReschedule: null,
      lastApprovedReschedule: null,
      helpRequest: {
        message:
          "I will be at work, so my brother Sadiq will collect the parcel at the main gate. Does he need my order PIN or ID?",
        submittedAt: hoursAgoIso(1.5),
        status: "open",
      },
      delayNotice: null,
      messages: [
        {
          id: "msg-012-1",
          sentAt: hoursAgoIso(12),
          channel: "WhatsApp",
          messageType: "confirmation_request",
          sender: "Delivery Officer",
          body: `Hello Hauwa, your simulated order DEMO-012 is scheduled for ${formatDeliveryDate(today)}, 4:00 PM – 7:00 PM in Nassarawa GRA, Kano.`,
        },
      ],
      history: [
        {
          id: "hist-012-1",
          timestamp: hoursAgoIso(12),
          actor: "Delivery Officer",
          action: "Confirmation request sent (WhatsApp)",
          details: "Initial availability check sent.",
        },
        {
          id: "hist-012-2",
          timestamp: hoursAgoIso(1.5),
          actor: "Customer",
          action: "Submitted help request",
          details: "Asked about alternate recipient (brother Sadiq) collecting parcel.",
        },
      ],
    },
  ];
}
