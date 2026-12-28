import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, Lock, ShieldCheck, Unlock } from 'lucide-react';
import {
  fetchControlAuthStatus,
  setupControlPasscode,
  unlockControlRoom,
} from '../../../../utils/i18n/locale/formats/collation/telemetry_store';

interface FrameLayerProps {
  onClose: () => void;
  onAuthenticated: (authToken: string) => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const ARCHIVE_NUMERALS = Array.from({ length: 24 }, (_, idx) => idx);

export default function FrameLayer({ onClose, onAuthenticated }: FrameLayerProps) {
  const [mode, setMode] = useState<'loading' | 'unlock' | 'setup' | 'offline'>('loading');
  const [inputCode, setInputCode] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchControlAuthStatus().then((status) => {
      if (cancelled) return;
      if (!status) {
        setMode('offline');
        return;
      }
      setMode(status.configured ? 'unlock' : 'setup');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const triggerError = (message: string) => {
    setErrorMessage(message);
    setShakeTick((n) => n + 1);
    inputRef.current?.focus();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting || mode === 'loading' || mode === 'offline') return;

    const trimmed = inputCode.trim();
    if (!trimmed) {
      triggerError('Please enter an access key.');
      return;
    }

    if (mode === 'setup') {
      if (trimmed.length < 8) {
        triggerError('Choose an access key with at least 8 characters.');
        return;
      }
      if (trimmed !== confirmCode.trim()) {
        triggerError('Access keys do not match.');
        return;
      }

      setSubmitting(true);
      const outcome = await setupControlPasscode(trimmed);
      setSubmitting(false);

      if (outcome.ok) {
        setErrorMessage(null);
        setInputCode('');
        setConfirmCode('');
        onAuthenticated(outcome.token);
        return;
      }

      if (outcome.code === 'already_configured') {
        setMode('unlock');
        setConfirmCode('');
      }
      triggerError(outcome.error);
      return;
    }

    setSubmitting(true);
    const outcome = await unlockControlRoom(trimmed);
    setSubmitting(false);

    if (outcome.ok) {
      setErrorMessage(null);
      setInputCode('');
      onAuthenticated(outcome.token);
      return;
    }

    if (outcome.code === 'setup_required') {
      setMode('setup');
    }
    triggerError(outcome.error);
    inputRef.current?.select();
  };

  return (
    <section
      aria-label="Private access gate"
      className="min-h-[72vh] flex items-center justify-center py-8 sm:py-14"
    >
      <motion.div
        key={shakeTick}
        initial={{ opacity: 0, y: 10 }}
        animate={
          shakeTick > 0
            ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }
            : { opacity: 1, y: 0, x: 0 }
        }
        transition={{ duration: shakeTick > 0 ? 0.28 : 0.2, ease: EASE_OUT }}
        className="w-full max-w-lg rounded-3xl bg-[#0A0A0D] border border-[#24242B] p-6 sm:p-10"
      >
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#1E1E24]">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.16em] uppercase text-white whitespace-nowrap">
            <span>Private Access</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold uppercase text-[#A1A1AA] hover:text-black hover:bg-white border border-[#24242B] hover:border-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Return</span>
          </button>
        </div>

        <div className="pt-6 space-y-2.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F5F2] leading-[1.06] tracking-[-0.02em]">
            {mode === 'setup' ? 'Configure Access Key' : 'Enter Access Code'}
          </h1>
          <p className="text-sm text-[#A1A1AA] leading-relaxed">
            {mode === 'setup'
              ? 'No server access key is configured yet. Set a private access key (min. 8 characters) to claim control room access for this session, or set CONTROL_ROOM_ACCESS_KEY in your server environment.'
              : mode === 'offline'
                ? 'Private control room verification requires the backend server and is disabled in static-only preview.'
                : 'Enter your server-verified access code below to open the private control page.'}
          </p>
        </div>

        <div
          aria-hidden="true"
          className="mt-5 py-3.5 px-4 rounded-2xl bg-black border border-[#1E1E24] grid grid-cols-8 gap-y-2 text-center font-mono text-[11px] tabular-nums text-[#52525B] select-none"
        >
          {ARCHIVE_NUMERALS.map((num) => (
            <span
              key={num}
              className={
                num === 22
                  ? 'inline-flex items-center justify-center w-5 h-5 mx-auto rounded-md border border-white text-white font-bold'
                  : 'inline-flex items-center justify-center h-5'
              }
            >
              {num}
            </span>
          ))}
        </div>

        {mode === 'loading' ? (
          <div className="mt-8 py-6 flex items-center justify-center gap-2 text-sm text-[#A1A1AA]">
            <Loader2 className="w-4 h-4 animate-spin text-white" aria-hidden="true" />
            <span>Verifying server security status...</span>
          </div>
        ) : mode === 'offline' ? (
          <div className="mt-6 p-4 rounded-xl bg-black border border-[#1E1E24] text-xs text-[#A1A1AA]">
            No access keys are stored in the browser. Open the app through the backend server to authenticate securely.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div className="space-y-2">
              <label
                htmlFor="atelier-access-code"
                className="block font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#D4D4D8]"
              >
                {mode === 'setup' ? 'New Access Key' : 'Access Code'}
              </label>
              <div className="relative">
                <KeyRound
                  className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  id="atelier-access-code"
                  type={showCode ? 'text' : 'password'}
                  value={inputCode}
                  onChange={(e) => {
                    setInputCode(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={mode === 'setup' ? 'Minimum 8 characters...' : 'Enter code...'}
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus
                  disabled={submitting}
                  aria-invalid={Boolean(errorMessage)}
                  aria-describedby={errorMessage ? 'atelier-code-error' : undefined}
                  className={`w-full min-h-[44px] pl-10 pr-11 py-2 rounded-xl text-sm bg-black focus:bg-[#111114] border text-[#F5F5F2] placeholder:text-[#71717A] focus:outline-none transition-colors ${
                    errorMessage
                      ? 'border-[#EF4444]'
                      : 'border-[#24242B] focus:border-white'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowCode((v) => !v)}
                  aria-label={showCode ? 'Hide access code' : 'Show access code'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'setup' && (
              <div className="space-y-2">
                <label
                  htmlFor="atelier-access-code-confirm"
                  className="block font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#D4D4D8]"
                >
                  Confirm Access Key
                </label>
                <input
                  id="atelier-access-code-confirm"
                  type={showCode ? 'text' : 'password'}
                  value={confirmCode}
                  onChange={(e) => {
                    setConfirmCode(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Re-enter access key..."
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={submitting}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl text-sm bg-black focus:bg-[#111114] border border-[#24242B] focus:border-white text-[#F5F5F2] placeholder:text-[#71717A] focus:outline-none transition-colors"
                />
              </div>
            )}

            {errorMessage && (
              <p
                id="atelier-code-error"
                role="alert"
                className="text-xs font-medium text-[#EF4444] flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-xl inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-[0.08em] text-black bg-white hover:bg-[#E4E4E7] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : mode === 'setup' ? (
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Unlock className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? 'Verifying...'
                  : mode === 'setup'
                    ? 'Save Key & Unlock'
                    : 'Unlock'}
              </span>
            </button>
          </form>
        )}
      </motion.div>
    </section>
  );
}
