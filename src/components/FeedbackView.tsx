import React, { useState } from "react";
import { ClipboardCheck, Download, PlusCircle } from "lucide-react";
import { formatShortTimestamp } from "../data/seedOrders";
import { useSmartFulfil } from "../store/smartFulfilStore";
import { FeedbackOutcome } from "../types/smartfulfil";

const SUGGESTED_TASKS = [
  "DEMO-001: Request another time and approve in officer queue",
  "DEMO-002: Send reminder and test duplicate reminder block",
  "DEMO-003: Send early delay notice with revised window",
  "Customer help request & Gemini Suggest reply workflow",
  "Analytics view count inspection & confirmation rate check",
  "Other task",
];

const OUTCOME_OPTIONS: FeedbackOutcome[] = [
  "Completed independently",
  "Completed with help",
  "Unable to complete",
];

export const FeedbackView: React.FC = () => {
  const { feedbackEntries, addFeedbackEntry, exportFeedbackCsv } =
    useSmartFulfil();

  const [testerId, setTesterId] = useState("");
  const [taskAttempted, setTaskAttempted] = useState(SUGGESTED_TASKS[0]);
  const [customTask, setCustomTask] = useState("");
  const [outcome, setOutcome] = useState<FeedbackOutcome>(
    "Completed independently"
  );
  const [confusingPart, setConfusingPart] = useState("");
  const [suggestedImprovement, setSuggestedImprovement] = useState("");
  const [formError, setFormError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTesterId = testerId.trim();
    const resolvedTask =
      taskAttempted === "Other task" ? customTask.trim() : taskAttempted;

    if (!cleanTesterId) {
      setFormError("Please enter an anonymous tester ID (e.g., P-01).");
      return;
    }
    if (!resolvedTask) {
      setFormError("Please specify which task was attempted.");
      return;
    }

    setFormError("");
    addFeedbackEntry({
      testerId: cleanTesterId,
      taskAttempted: resolvedTask,
      outcome,
      confusingPart: confusingPart.trim() || "None reported",
      suggestedImprovement: suggestedImprovement.trim() || "None reported",
    });

    setTesterId("");
    setCustomTask("");
    setConfusingPart("");
    setSuggestedImprovement("");
    setSavedNotice(
      "Feedback saved in this browser. You can export all entries as CSV at any time."
    );
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Feedback Submission Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
        <div className="flex items-center gap-2">
          <ClipboardCheck
            className="h-5 w-5 text-orange-600"
            aria-hidden="true"
          />
          <h2 className="font-display text-xl font-bold text-slate-900">
            Test feedback
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-slate-600">
          Record usability testing observations for your MBA 8472 evaluation.
          Resetting demo orders keeps all saved feedback entries intact.
        </p>

        {savedNotice && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-950"
          >
            {savedNotice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="feedback-tester-id"
              className="block text-sm font-semibold text-slate-800"
            >
              Anonymous tester ID
            </label>
            <input
              id="feedback-tester-id"
              type="text"
              value={testerId}
              onChange={(e) => setTesterId(e.target.value)}
              placeholder="e.g., TESTER-01"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            />
          </div>

          <div>
            <label
              htmlFor="feedback-task"
              className="block text-sm font-semibold text-slate-800"
            >
              Task attempted
            </label>
            <select
              id="feedback-task"
              value={taskAttempted}
              onChange={(e) => setTaskAttempted(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            >
              {SUGGESTED_TASKS.map((task) => (
                <option key={task} value={task}>
                  {task}
                </option>
              ))}
            </select>
          </div>

          {taskAttempted === "Other task" && (
            <div>
              <label
                htmlFor="feedback-custom-task"
                className="block text-sm font-semibold text-slate-800"
              >
                Describe task attempted
              </label>
              <input
                id="feedback-custom-task"
                type="text"
                value={customTask}
                onChange={(e) => setCustomTask(e.target.value)}
                placeholder="Enter the task description"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
              />
            </div>
          )}

          <div>
            <span className="block text-sm font-semibold text-slate-800">
              Outcome
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2">
              {OUTCOME_OPTIONS.map((option) => (
                <label
                  key={option}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors ${
                    outcome === option
                      ? "border-orange-600 bg-orange-50 text-orange-950"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="feedback-outcome"
                    value={option}
                    checked={outcome === option}
                    onChange={() => setOutcome(option)}
                    className="h-4 w-4 accent-orange-600"
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="feedback-confusing"
              className="block text-sm font-semibold text-slate-800"
            >
              What was confusing
            </label>
            <textarea
              id="feedback-confusing"
              rows={2}
              value={confusingPart}
              onChange={(e) => setConfusingPart(e.target.value)}
              placeholder="Note any unclear labels, steps, or layout issues."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            />
          </div>

          <div>
            <label
              htmlFor="feedback-improvement"
              className="block text-sm font-semibold text-slate-800"
            >
              Suggested improvement
            </label>
            <textarea
              id="feedback-improvement"
              rows={2}
              value={suggestedImprovement}
              onChange={(e) => setSuggestedImprovement(e.target.value)}
              placeholder="What would make this task easier or clearer?"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
            />
          </div>

          {formError && (
            <p className="text-sm font-medium text-rose-700">{formError}</p>
          )}

          <button
            type="submit"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-orange-700"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Submit feedback</span>
          </button>
        </form>
      </section>

      {/* Saved Feedback Entries & CSV Export */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Recorded test feedback
            </h3>
            <p className="font-mono text-xs text-slate-500 tabular-nums">
              {feedbackEntries.length}{" "}
              {feedbackEntries.length === 1 ? "entry" : "entries"} saved in this
              browser
            </p>
          </div>

          <button
            type="button"
            onClick={exportFeedbackCsv}
            disabled={feedbackEntries.length === 0}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              feedbackEntries.length === 0
                ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                : "border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
            }`}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>

        {feedbackEntries.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              No feedback entries recorded yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Submit the form to log tester observations and enable CSV export.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {feedbackEntries.map((entry) => (
              <li
                key={entry.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono font-bold text-slate-900">
                    {entry.testerId}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatShortTimestamp(entry.submittedAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">
                  {entry.taskAttempted}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  Outcome: {entry.outcome}
                </p>
                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  <p>
                    <span className="font-medium text-slate-800">
                      Confusing:
                    </span>{" "}
                    {entry.confusingPart}
                  </p>
                  <p>
                    <span className="font-medium text-slate-800">
                      Suggested improvement:
                    </span>{" "}
                    {entry.suggestedImprovement}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
