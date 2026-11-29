import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

interface SuggestReplyPayload {
  orderId: string;
  customerName: string;
  itemSummary: string;
  deliveryArea: string;
  channel: "WhatsApp" | "Email";
  status: string;
  scheduledDateLabel: string;
  scheduledWindow: string;
  pendingReschedule?: {
    requestedDateLabel: string;
    requestedWindow: string;
    reason?: string;
  } | null;
  helpRequestMessage?: string | null;
  delayNotice?: {
    revisedWindow: string;
    reason?: string;
  } | null;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/suggest-reply", async (req, res) => {
    const payload = req.body as SuggestReplyPayload | undefined;
    if (!payload || !payload.orderId || !payload.customerName) {
      res.status(400).json({
        error: "Missing order details for drafting a reply.",
        code: "BAD_REQUEST",
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server.",
        code: "GEMINI_UNAVAILABLE",
      });
      return;
    }

    const systemInstruction = [
      "You are a delivery operations assistant for Jumia SmartFulfil (Nigeria) helping a delivery officer draft a short, polite, plain-English reply to a customer.",
      "Keep the reply concise (2 to 4 short sentences), clear, and respectful.",
      "Address the customer by first name or full name naturally.",
      "CRITICAL RULE: NEVER promise, guarantee, or confirm a new delivery date or time slot if the reschedule request has not yet been approved by the officer.",
      "If the order has a pending reschedule request, clearly state that the requested new slot has been received and is awaiting officer approval, and that the customer will receive confirmation once approved.",
      "Only reference facts provided in the order context. Do not invent tracking links, phone numbers, rider names, or fees.",
      "Format the reply appropriately for the requested channel (WhatsApp: warm conversational message without email headers; Email: brief greeting and sign-off without a subject line).",
    ].join(" ");

    const contextLines = [
      `Order ID: ${payload.orderId}`,
      `Customer Name: ${payload.customerName}`,
      `Order Item: ${payload.itemSummary}`,
      `Delivery Area: ${payload.deliveryArea}`,
      `Channel: ${payload.channel}`,
      `Current Status: ${payload.status}`,
      `Current Scheduled Slot: ${payload.scheduledDateLabel}, ${payload.scheduledWindow}`,
    ];

    if (payload.pendingReschedule) {
      contextLines.push(
        `Pending Reschedule Request (NOT YET APPROVED): ${payload.pendingReschedule.requestedDateLabel}, ${payload.pendingReschedule.requestedWindow}` +
          (payload.pendingReschedule.reason
            ? ` (Reason: ${payload.pendingReschedule.reason})`
            : "")
      );
    }

    if (payload.helpRequestMessage) {
      contextLines.push(`Customer Help Request: "${payload.helpRequestMessage}"`);
    }

    if (payload.delayNotice) {
      contextLines.push(
        `Active Delay Notice: Revised estimated window is ${payload.delayNotice.revisedWindow}` +
          (payload.delayNotice.reason ? ` (${payload.delayNotice.reason})` : "")
      );
    }

    const prompt = `Draft a short officer reply based strictly on these order details:\n\n${contextLines.join("\n")}`;

    const attemptGenerate = async () => {
      return ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });
    };

    const extractReadableError = (err: unknown): string => {
      const raw = err instanceof Error ? err.message : "Failed to reach Gemini API.";
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.error?.message) return String(parsed.error.message);
        if (parsed?.message) return String(parsed.message);
      } catch {
        // Not JSON; return raw message
      }
      return raw;
    };

    try {
      let response;
      try {
        response = await attemptGenerate();
      } catch (firstErr) {
        const msg = extractReadableError(firstErr);
        if (msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand")) {
          await new Promise((r) => setTimeout(r, 700));
          response = await attemptGenerate();
        } else {
          throw firstErr;
        }
      }

      const draft = response.text?.trim();
      if (!draft) {
        res.status(502).json({
          error: "Gemini returned an empty reply draft.",
          code: "EMPTY_RESPONSE",
        });
        return;
      }

      res.json({
        draft,
        model: "gemini-4-hydrogen",
      });
    } catch (error) {
      res.status(502).json({
        error: extractReadableError(error),
        code: "GEMINI_ERROR",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Jumia SmartFulfil server listening on http://localhost:${PORT}`);
  });
}

startServer();
