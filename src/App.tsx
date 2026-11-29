import React, { useState } from "react";
import {
  BarChart3,
  ClipboardCheck,
  Headset,
  PackageCheck,
  RotateCcw,
} from "lucide-react";
import { AnalyticsView } from "./components/AnalyticsView";
import { CustomerView } from "./components/CustomerView";
import { FeedbackView } from "./components/FeedbackView";
import { OfficerView } from "./components/OfficerView";
import { ResetDemoModal } from "./components/ResetDemoModal";
import {
  SmartFulfilProvider,
  useSmartFulfil,
} from "./store/smartFulfilStore";
import { AppView } from "./types/smartfulfil";

const NAV_ITEMS: {
  id: AppView;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "customer",
    label: "Customer View",
    mobileLabel: "Customer",
    icon: PackageCheck,
  },
  {
    id: "officer",
    label: "Officer View",
    mobileLabel: "Officer",
    icon: Headset,
  },
  {
    id: "analytics",
    label: "Analytics",
    mobileLabel: "Analytics",
    icon: BarChart3,
  },
  {
    id: "feedback",
    label: "Test Feedback",
    mobileLabel: "Feedback",
    icon: ClipboardCheck,
  },
];

const VIEW_DESCRIPTIONS: Record<
  AppView,
  { title: string; subtitle: string }
> = {
  customer: {
    title: "Customer delivery view",
    subtitle:
      "Confirm delivery availability, request another future slot, or ask for help.",
  },
  officer: {
    title: "Delivery officer view",
    subtitle:
      "Review follow-up queues, approve new slots, preview simulated messages, and draft AI-assisted replies.",
  },
  analytics: {
    title: "Prototype activity analytics",
    subtitle:
      "Inspect live order counts and confirmation rates across simulated actions.",
  },
  feedback: {
    title: "Usability test feedback",
    subtitle:
      "Log structured tester observations and export CSV results across devices.",
  },
};

const AppShell: React.FC = () => {
  const {
    activeView,
    setActiveView,
    resetDemoOrders,
    feedbackEntries,
  } = useSmartFulfil();

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const handleConfirmReset = () => {
    resetDemoOrders();
    setResetModalOpen(false);
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 4000);
  };

  const viewInfo = VIEW_DESCRIPTIONS[activeView];

  return (
    <div className="min-h-screen bg-slate-50 pb-20 text-slate-900 md:pb-10">
      {/* Top Bar Contract: Brand wordmark — 4 single-line nav links — 1 primary action */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 md:gap-8">
          <button
            type="button"
            onClick={() => setActiveView("customer")}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            Jumia SmartFulfil
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
                    active
                      ? "border-orange-600 font-semibold text-slate-900"
                      : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset demo orders</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {/* Mandatory Academic Prototype Label on Every Screen */}
        <div className="mb-5 flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-orange-700">
              Academic prototype • Simulated orders and messages
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              {viewInfo.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{viewInfo.subtitle}</p>
          </div>
          <p className="text-xs text-slate-500">
            MBA 8472 · Jumia Nigeria Delivery Reliability Study
          </p>
        </div>

        {resetNotice && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
          >
            All 12 demo orders have been reset to their starting states. Test
            feedback entries were preserved.
          </div>
        )}

        {activeView === "customer" && <CustomerView />}
        {activeView === "officer" && <OfficerView />}
        {activeView === "analytics" && <AnalyticsView />}
        {activeView === "feedback" && <FeedbackView />}
      </main>

      {/* Mobile Bottom Tab Bar (< 15% mobile viewport height: 56px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-sm md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                  active ? "font-semibold text-orange-600" : "text-slate-600"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ResetDemoModal
        open={resetModalOpen}
        feedbackCount={feedbackEntries.length}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />
    </div>
  );
};

export default function App() {
  return (
    <SmartFulfilProvider>
      <AppShell />
    </SmartFulfilProvider>
  );
}
