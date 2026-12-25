"use client";

import { useState } from "react";

const SUBJECT = "Research Archive Inquiry";

export default function ContactEmailActions({ email }: { email: string }) {
  const [feedback, setFeedback] = useState("");
  const gmailUrl =
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}` +
    `&su=${encodeURIComponent(SUBJECT)}`;
  const defaultMailUrl = `mailto:${email}?subject=${encodeURIComponent(SUBJECT)}`;

  async function copyEmail() {
    try {
      if (!navigator.clipboard?.writeText) {
        setFeedback("Automatic copying is unavailable. Select the address above to copy it.");
        return;
      }
      await navigator.clipboard.writeText(email);
      setFeedback("Email address copied.");
    } catch {
      setFeedback("Copying was blocked. Select the address above to copy it.");
    }
  }

  const linkStyle =
    "border-b-2 border-black font-mono text-sm font-semibold " +
    "hover:bg-gray-100 hover:text-black hover:underline " +
    "focus-visible:bg-gray-100 focus-visible:text-black " +
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4";

  return (
    <div className="mt-5">
      <p className="text-xs font-mono uppercase tracking-wide text-gray-500">
        Public contact email
      </p>
      <p className="mt-1 select-text break-all font-mono text-sm text-black">
        {email}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" onClick={copyEmail} className={linkStyle}>
          Copy Email
        </button>
        <a href={gmailUrl} target="_blank" rel="noopener noreferrer" className={linkStyle}>
          Compose in Gmail
        </a>
        <a href={defaultMailUrl} className={linkStyle}>
          Default Email App
        </a>
      </div>
      <p role="status" aria-live="polite" className="mt-2 text-xs text-gray-600">
        {feedback || "Use Copy Email if your device has no configured mail application."}
      </p>
    </div>
  );
}
