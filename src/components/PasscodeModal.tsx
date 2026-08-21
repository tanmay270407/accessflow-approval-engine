import React, { useState } from 'react';
import { Lock, AlertCircle, ArrowRight, X } from 'lucide-react';

interface PasscodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  description?: string;
}

export function PasscodeModal({
  isOpen,
  onClose,
  onSuccess,
  title = 'Restricted Access',
  description = 'Enter the authorized passcode to continue.',
}: PasscodeModalProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError('Please enter a passcode');
      return;
    }

    setIsVerifying(true);
    setError(null);

    try {
      const res = await fetch('/api/verify-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setPasscode('');
        setError(null);
        onSuccess();
      } else {
        setError(data.error || 'Incorrect passcode');
      }
    } catch (err) {
      setError('Network error verifying passcode');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleClose = () => {
    setPasscode('');
    setError(null);
    onClose();
  };

  return (
    <div
      id="passcode-modal-overlay"
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        id="passcode-modal-card"
        className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800">
              <Lock className="w-5 h-5 text-slate-700" />
            </div>
            <button
              id="btn-close-passcode-modal"
              type="button"
              onClick={handleClose}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h3 className="text-lg font-bold text-slate-900 tracking-tight mb-1">
            {title}
          </h3>
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            {description}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="input-approvals-passcode"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Passcode
              </label>
              <input
                id="input-approvals-passcode"
                type="password"
                autoFocus
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter passcode"
                className={`w-full px-3.5 py-2 rounded-lg border text-sm text-slate-900 focus:outline-hidden transition-all ${
                  error
                    ? 'border-rose-300 focus:ring-2 focus:ring-rose-500 focus:border-rose-500 bg-rose-50/30'
                    : 'border-slate-300 focus:ring-2 focus:ring-slate-900 focus:border-slate-900 bg-white'
                }`}
              />
              {error && (
                <div
                  id="passcode-error-message"
                  className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                id="btn-cancel-passcode"
                type="button"
                onClick={handleClose}
                disabled={isVerifying}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-submit-passcode"
                type="submit"
                disabled={isVerifying || !passcode.trim()}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all disabled:opacity-50 cursor-pointer"
              >
                {isVerifying ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
