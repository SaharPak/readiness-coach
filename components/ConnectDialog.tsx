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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900/90 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">Connect your Oura ring</h2>
        <p className="mt-1 text-sm text-slate-400">
          Paste a Personal Access Token from{" "}
          <a
            href="https://cloud.ouraring.com/personal-access-tokens"
            target="_blank"
            rel="noreferrer"
            className="text-sky-400 underline underline-offset-2"
          >
            cloud.ouraring.com
          </a>
          . It&apos;s stored only in your browser and sent directly to the Oura API.
        </p>

        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="oura personal access token"
          className="mt-4 w-full rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-sm outline-none ring-sky-500/40 focus:ring-2"
          autoFocus
        />

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(token.trim())}
            disabled={!token.trim()}
            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-400 disabled:opacity-40"
          >
            Save &amp; sync
          </button>
        </div>
      </div>
    </div>
  );
}
