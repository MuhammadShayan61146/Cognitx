"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { classifyKey, type InteractionEventType } from "@/lib/events";
import type { ExperimentEvent } from "@/types/domain";

type Screen = "home" | "login" | "settings" | "help" | "success";

export interface LoginSimulatedAppProps {
  onTaskComplete: () => void;
  onEvent: (type: InteractionEventType, target: string, metadata?: ExperimentEvent["metadata"]) => void;
}

/**
 * The simulated application under study — Experiment #1's task.
 * Deliberately NOT styled with CognitX's own design language (Phase
 * C §14): it should read as "a piece of software being observed,"
 * not as CognitX's own UI.
 *
 * SUCCESS CONDITION (documented per Phase E §7): the participant
 * must submit the login form with BOTH the username and password
 * fields non-empty. No other validation occurs — this is a
 * simulated task, not real authentication, and no credential is
 * ever checked against a real value.
 *
 * INSTRUMENTATION (Phase G, per docs/klm-methodology.md §12): every
 * click, keystroke, focus/blur, and validation error relevant to the
 * KLM decomposition in that document is reported via `onEvent`.
 *
 * PRIVACY: `username`/`password` are local component state only.
 * They are never passed to `onTaskComplete` or `onEvent`, never
 * logged, and are discarded when this component unmounts (e.g. on
 * cancel/reset). Keystrokes are classified via `classifyKey()` —
 * which reads the raw key only to bucket it as printable/backspace/
 * other — and only that classification ever leaves this component;
 * the raw key value is never passed to `onEvent`.
 */
export function LoginSimulatedApp({ onTaskComplete, onEvent }: LoginSimulatedAppProps) {
  const [screen, setScreen] = useState<Screen>("home");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showValidationError, setShowValidationError] = useState(false);

  function navigateTo(next: Screen, target: string) {
    onEvent("click", target);
    setScreen(next);
  }

  function handleFieldKeyDown(target: string, event: React.KeyboardEvent<HTMLInputElement>) {
    const characterClass = classifyKey(event.key);
    onEvent("key_down", target, { character_class: characterClass });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    onEvent("click", "button:submit");

    if (username.trim().length === 0 || password.trim().length === 0) {
      setShowValidationError(true);
      onEvent("validation_error", "form:login");
      return;
    }

    setShowValidationError(false);
    setScreen("success");
    onTaskComplete();
  }

  return (
    <div className="overflow-hidden rounded-control border border-slate-300 bg-white text-slate-900">
      <div className="flex items-center justify-between border-b border-slate-300 bg-slate-100 px-3 py-2">
        <span className="text-sm font-semibold">TaskApp</span>
        <nav aria-label="TaskApp menu" className="flex gap-3">
          <button
            type="button"
            onClick={() => navigateTo("home", "menu:home")}
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => navigateTo("login", "menu:login")}
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => navigateTo("settings", "menu:settings")}
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={() => navigateTo("help", "menu:help")}
            className="text-sm text-slate-600 hover:text-slate-900"
          >
            Help
          </button>
        </nav>
      </div>

      <div className="p-6">
        {screen === "home" && (
          <div>
            <h3 className="text-base font-semibold">Welcome</h3>
            <p className="mt-1 text-sm text-slate-600">
              Select &ldquo;Login&rdquo; from the menu above to sign in.
            </p>
          </div>
        )}

        {screen === "login" && (
          <form onSubmit={handleSubmit} className="flex max-w-[280px] flex-col gap-3">
            <h3 className="text-base font-semibold">Sign in</h3>
            <Input
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => handleFieldKeyDown("field:username", e)}
              onFocus={() => onEvent("focus", "field:username")}
              onBlur={() => onEvent("blur", "field:username")}
              onClick={() => onEvent("click", "field:username")}
              autoComplete="off"
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => handleFieldKeyDown("field:password", e)}
              onFocus={() => onEvent("focus", "field:password")}
              onBlur={() => onEvent("blur", "field:password")}
              onClick={() => onEvent("click", "field:password")}
              autoComplete="off"
              error={showValidationError ? "Both fields are required." : undefined}
            />
            <Button type="submit" variant="primary">
              Submit
            </Button>
          </form>
        )}

        {screen === "settings" && (
         <p className="text-sm text-slate-600">Settings is not available in this simulated application.</p>
        )}

        {screen === "help" && (
          <p className="text-sm text-slate-600">Help is not available in this simulated application.</p>
        )}

        {screen === "success" && (
          <div>
            <h3 className="text-base font-semibold text-green-700">Signed in successfully</h3>
            <p className="mt-1 text-sm text-slate-600">The task is complete.</p>
          </div>
        )}
      </div>
    </div>
  );
}
