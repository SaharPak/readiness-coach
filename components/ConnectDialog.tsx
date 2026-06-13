"use client";

import { useState } from "react";

interface Props {
  open: boolean;
  initialToken: string;
  onClose: () => void;
  onSave: (token: string) => void;
}

export default function ConnectDialog({ open, initialToken, onClose, onSave }: Props) {
  const [token, setToken] = useState(initialToken);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-white/[0.1] bg-[#16181d] p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="mb-3 block h-px w-7 bg-skin/70" />
        <h2 className="font-display text-2xl text-skin">Connect your Ōura ring</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone">
          Paste a Personal Access Token from{" "}
          <a
            href="https://cloud.ouraring.com/personal-access-tokens"
            target="_blank"
            rel="noreferrer"
            className="text-[var(--color-good)] underline underline-offset-2"
          >
            cloud.ouraring.com
          </a>
          . It&apos;s stored only in your browser and sent straight to the Oura API.
        </p>

        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="oura personal access token"
          className="mt-5 w-full rounded-2xl border border-white/12 bg-black/30 px-4 py-3 text-sm text-skin outline-none placeholder:text-stone/60 focus:border-white/25"
          autoFocus
        />

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-full px-4 py-2 text-sm text-stone transition hover:bg-white/[0.05]"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(token.trim())}
            disabled={!token.trim()}
            className="rounded-full bg-skin px-5 py-2 text-sm font-medium text-[#15161a] transition hover:bg-white disabled:opacity-40"
          >
            Save &amp; sync
          </button>
        </div>
      </div>
    </div>
  );
}
