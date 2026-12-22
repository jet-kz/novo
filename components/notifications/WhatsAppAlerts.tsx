"use client";

import React, { useEffect, useState } from "react";
import { Loader2, MessageCircle } from "lucide-react";
import { apiService } from "@/services/api";
import type { MerchantWhatsAppSettings } from "@/types";

type Step = "view" | "number" | "code";

/** Merchant settings: connect a WhatsApp number and get every new order there too. */
export function WhatsAppAlerts() {
  const [settings, setSettings] = useState<MerchantWhatsAppSettings | null>(null);
  const [step, setStep] = useState<Step>("view");
  const [number, setNumber] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiService
      .getMerchantWhatsApp()
      .then(setSettings)
      .catch((e) => setError(e?.message || "Couldn't load WhatsApp alerts"));
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const sendCode = (e?: React.FormEvent) => {
    e?.preventDefault();
    run(async () => {
      const res = await apiService.sendMerchantWhatsAppCode(number);
      setSentTo(res.number);
      setCode("");
      setStep("code");
    });
  };

  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      setSettings(await apiService.verifyMerchantWhatsApp(number, code));
      setStep("view");
      setNumber("");
    });
  };

  const toggle = () =>
    settings && run(async () => setSettings(await apiService.setMerchantWhatsAppAlerts(!settings.alerts_on)));

  const disconnect = () => {
    if (!confirm("Stop WhatsApp order alerts and remove this number?")) return;
    run(async () => setSettings(await apiService.disconnectMerchantWhatsApp()));
  };

  const icon = <MessageCircle className="w-4 h-4" />;
  const errorBox = error && (
    <p role="alert" className="text-sm text-rose-700 bg-rose-50 dark:bg-rose-950/40 rounded-2xl px-4 py-3">{error}</p>
  );

  if (!settings) {
    return (
      <div className="flex flex-col gap-3">
        <Card icon={icon} title="WhatsApp alerts" body={error ? "Couldn't load." : "Checking…"} />
      </div>
    );
  }

  if (!settings.available) {
    return (
      <Card
        icon={icon}
        title="WhatsApp alerts"
        body="Coming soon: get every new order on WhatsApp and accept, prepare and mark it ready right from the chat."
        action={<Badge>Soon</Badge>}
      />
    );
  }

  if (step === "number") {
    return (
      <form onSubmit={sendCode} className="flex flex-col gap-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-3.5">
        <label htmlFor="wa-number" className="text-sm font-semibold">Your WhatsApp number</label>
        <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">We&apos;ll send a 6-digit code there to check it&apos;s yours.</p>
        <input
          id="wa-number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          autoFocus
          required
          placeholder="0801 234 5678"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          className="h-11 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-[#087F5B]"
        />
        {errorBox}
        <div className="flex gap-2">
          <PrimaryButton busy={busy} disabled={!number.trim()}>Send code</PrimaryButton>
          <GhostButton onClick={() => { setStep("view"); setError(null); }}>Cancel</GhostButton>
        </div>
      </form>
    );
  }

  if (step === "code") {
    return (
      <form onSubmit={verify} className="flex flex-col gap-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-3.5">
        <label htmlFor="wa-code" className="text-sm font-semibold">Enter the code</label>
        <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">We sent it on WhatsApp to {sentTo}.</p>
        <input
          id="wa-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          maxLength={6}
          placeholder="123456"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="h-11 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base tracking-[0.3em] outline-none focus:border-[#087F5B]"
        />
        {errorBox}
        <div className="flex flex-wrap gap-2">
          <PrimaryButton busy={busy} disabled={code.length !== 6}>Connect</PrimaryButton>
          <GhostButton onClick={() => sendCode()} disabled={busy}>Resend code</GhostButton>
          <GhostButton onClick={() => { setStep("number"); setError(null); }}>Change number</GhostButton>
        </div>
      </form>
    );
  }

  if (!settings.connected) {
    return (
      <div className="flex flex-col gap-3">
        <Card
          icon={icon}
          title="WhatsApp alerts"
          body="Get every new order on WhatsApp and accept, prepare and mark it ready right from the chat."
          action={
            <button
              onClick={() => setStep("number")}
              className="h-9 px-4 rounded-full bg-[#087F5B] text-white text-[13px] font-semibold cursor-pointer shrink-0"
            >
              Connect
            </button>
          }
        />
        {errorBox}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Card
        icon={icon}
        title="WhatsApp alerts"
        body={settings.alerts_on ? `On. New orders go to ${settings.number}.` : `Off. ${settings.number} is connected but won't get alerts.`}
        action={
          <button
            role="switch"
            aria-checked={settings.alerts_on}
            aria-label="WhatsApp alerts"
            onClick={toggle}
            disabled={busy}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer disabled:opacity-60 ${settings.alerts_on ? "bg-[#087F5B]" : "bg-slate-300 dark:bg-slate-700"}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${settings.alerts_on ? "left-[22px]" : "left-0.5"}`} />
          </button>
        }
      />
      {errorBox}
      <div className="flex gap-2">
        <GhostButton onClick={() => setStep("number")}>Change number</GhostButton>
        <GhostButton onClick={disconnect} disabled={busy}>Disconnect</GhostButton>
      </div>
    </div>
  );
}

function Card({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-3.5">
      <span className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-[#087F5B] flex items-center justify-center shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{body}</p>
      </div>
      {action}
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="px-2.5 py-1 rounded-full bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300 text-[11px] font-semibold shrink-0">
      {children}
    </span>
  );
}

function PrimaryButton({ busy, disabled, children }: { busy: boolean; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      className="h-10 px-4 rounded-full bg-[#087F5B] text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
    >
      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {children}
    </button>
  );
}

function GhostButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="h-10 px-4 rounded-full bg-slate-100 dark:bg-slate-800 text-[13px] font-semibold cursor-pointer disabled:opacity-60"
    >
      {children}
    </button>
  );
}
