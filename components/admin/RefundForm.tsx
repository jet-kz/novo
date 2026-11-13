"use client";

import React, { useEffect, useMemo, useState } from "react";
import { apiService } from "@/services/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface RefundCharge {
  reference: string;
  provider: string;
  kind: string;
  status: string;
  amount: number;
  overpaid_by: number;
  refunded: number;
  refundable_via_bachs: boolean;
  refundable: number;
}

export interface RefundSummary {
  charges: RefundCharge[];
  paid: number;
  refunded: number;
  refund_pending: number;
  attention: string[];
}

const naira = (n: number) => `₦${(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const FALLBACK_REASONS = [
  ["customer_cancelled", "Customer cancelled"], ["store_cancelled", "Store cancelled"], ["admin_cancelled", "Cancelled by Novo"],
  ["delivery_failed", "Delivery failed"], ["duplicate_payment", "Paid twice"], ["overpaid", "Paid more than the order total"],
  ["underpaid", "Paid less than the order total"], ["missing_items", "Items missing"], ["wrong_items", "Wrong items"],
  ["quality", "Quality problem"], ["late_delivery", "Very late delivery"], ["other", "Other"],
].map(([value, label]) => ({ value, label }));

const BEARERS = [
  { value: "platform", label: "Novo", hint: "Novo absorbs it." },
  { value: "merchant", label: "Merchant", hint: "Taken off what Novo owes the merchant." },
  { value: "rider", label: "Rider", hint: "Taken off what Novo owes the rider." },
];

const selectClass =
  "w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/40";

function defaultReason(charge: RefundCharge | undefined, orderStatus: string): string {
  if (charge?.status === "duplicate") return "duplicate_payment";
  if (charge?.status === "underpaid") return "underpaid";
  if (charge && charge.overpaid_by > 0 && charge.refunded === 0) return "overpaid";
  if (orderStatus === "cancelled") return "admin_cancelled";
  return "missing_items";
}

/**
 * Refund a payment on an order: back through Bachs (cards), or record a bank transfer the admin made
 * (bank-transfer payments, cash orders, or when Bachs refuses).
 */
export function RefundForm({
  orderId,
  orderStatus,
  summary,
  onDone,
  onCancel,
}: {
  orderId: string;
  orderStatus: string;
  summary: RefundSummary;
  onDone: () => void;
  onCancel: () => void;
}) {
  const open = summary.charges.filter((c) => c.refundable > 0);
  const firstPick =
    open.find((c) => c.status !== "success" && c.refunded === 0) || open.find((c) => c.status === "success") || open[0];
  const [chargeRef, setChargeRef] = useState(firstPick?.reference || "");
  const charge = open.find((c) => c.reference === chargeRef);
  const [method, setMethod] = useState<"bachs" | "manual">(firstPick?.refundable_via_bachs ? "bachs" : "manual");
  const [full, setFull] = useState(!(firstPick && firstPick.overpaid_by > 0 && firstPick.status === "success"));
  const [amount, setAmount] = useState(firstPick && firstPick.overpaid_by > 0 ? String(firstPick.overpaid_by) : "");
  const [reason, setReason] = useState(defaultReason(firstPick, orderStatus));
  const [bearer, setBearer] = useState("platform");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [reasons, setReasons] = useState(FALLBACK_REASONS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiService.refundOptions().then((o) => o?.reasons?.length && setReasons(o.reasons)).catch(() => {});
  }, []);

  // No online payment at all (cash / transfer on delivery): only a manual refund makes sense.
  const max = charge ? charge.refundable : summary.paid - summary.refunded - summary.refund_pending;
  const viaBachs = method === "bachs" && !!charge?.refundable_via_bachs;
  const value = full ? max : Number(amount);
  const valid = value > 0 && value <= max + 0.005 && (method === "bachs" ? viaBachs : reference.trim().length > 0);

  const pickCharge = (ref: string) => {
    setChargeRef(ref);
    const c = open.find((x) => x.reference === ref);
    setMethod(c?.refundable_via_bachs ? "bachs" : "manual");
    setReason(defaultReason(c, orderStatus));
  };

  const warning = useMemo(() => {
    if (!viaBachs || full) return null;
    return "Bachs allows one refund per payment. After this partial refund, any more for this payment must be sent by bank transfer.";
  }, [viaBachs, full]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiService.refundOrder(orderId, {
        method: viaBachs ? "bachs" : "manual",
        reason,
        bearer,
        note: note.trim() || undefined,
        amount: full ? undefined : Number(amount),
        charge_reference: charge?.reference,
        reference: viaBachs ? undefined : reference.trim(),
      });
      if (res?.last_refund?.status === "failed") {
        setError(res.last_refund.failure_reason || "Bachs refused the refund.");
        onDone();
        return;
      }
      onDone();
      onCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not refund");
    } finally {
      setBusy(false);
    }
  };

  if (max <= 0) {
    return (
      <div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-600 dark:text-slate-300 flex justify-between items-center">
        Nothing left to refund on this order.
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Close</Button>
      </div>
    );
  }

  return (
    <form className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 flex flex-col gap-3" onSubmit={submit}>
      {open.length > 1 && (
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          Which payment
          <select className={selectClass} value={chargeRef} onChange={(e) => pickCharge(e.target.value)}>
            {open.map((c) => (
              <option key={c.reference} value={c.reference}>
                {c.kind} · {naira(c.amount)}{c.refunded ? ` (${naira(c.refunded)} refunded)` : ""}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
        How
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!charge?.refundable_via_bachs}
            onClick={() => setMethod("bachs")}
            className={`text-left rounded-xl p-2.5 ${viaBachs ? "bg-[#087F5B] text-white" : "bg-white dark:bg-slate-900"} disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
          >
            <span className="block font-bold">Refund through Bachs</span>
            <span className="block font-normal opacity-80">Back to the customer&apos;s card or wallet</span>
          </button>
          <button
            type="button"
            onClick={() => setMethod("manual")}
            className={`text-left rounded-xl p-2.5 ${!viaBachs ? "bg-[#087F5B] text-white" : "bg-white dark:bg-slate-900"} cursor-pointer`}
          >
            <span className="block font-bold">I sent it by bank transfer</span>
            <span className="block font-normal opacity-80">Record a transfer you already made</span>
          </button>
        </div>
        {charge && !charge.refundable_via_bachs && (
          <span className="font-normal text-amber-700 dark:text-amber-300">
            Bachs can&apos;t refund this payment (bank transfer, or it already has a refund). Send the money from the bank, then record it here.
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
        Amount
        <div className="flex gap-2 items-center">
          <label className="flex items-center gap-1.5 font-normal">
            <input type="radio" checked={full} onChange={() => setFull(true)} /> Full {naira(max)}
          </label>
          <label className="flex items-center gap-1.5 font-normal">
            <input type="radio" checked={!full} onChange={() => setFull(false)} /> Part
          </label>
          {!full && (
            <input
              type="number"
              min="1"
              step="0.01"
              max={max}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-label="Refund amount"
              placeholder="Amount"
              className={`${selectClass} max-w-[10rem]`}
            />
          )}
        </div>
        {warning && <span className="font-normal text-amber-700 dark:text-amber-300">{warning}</span>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          Reason
          <select className={selectClass} value={reason} onChange={(e) => setReason(e.target.value)}>
            {reasons.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
          Who pays for it
          <select className={selectClass} value={bearer} onChange={(e) => setBearer(e.target.value)}>
            {BEARERS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </select>
          <span className="font-normal text-slate-500">{BEARERS.find((b) => b.value === bearer)?.hint}</span>
        </label>
      </div>

      {!viaBachs && (
        <Input label="Bank transfer reference" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="From your bank app or receipt" required />
      )}
      <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Jollof rice was missing" />

      {error && <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 dark:bg-rose-950/40 rounded-lg p-2">{error}</p>}

      <div className="flex gap-2">
        <Button type="submit" size="sm" variant="primary" disabled={busy || !valid}>
          {viaBachs ? `Refund ${naira(value || 0)}` : `Record ${naira(value || 0)} refund`}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
