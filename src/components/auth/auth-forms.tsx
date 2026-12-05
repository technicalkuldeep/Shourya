"use client"

import Link from "next/link"
import { useActionState, useId, useState } from "react"
import { ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react"
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp"
import { performAuthAction, type FormState } from "@/app/login/email-actions"

export type AuthView = "password" | "register" | "email" | "forgot" | "verify"
const initial: FormState = { status: "idle" }

function PasswordField({ name = "password", label = "Password", isNew = false, showHint = false }: {
  name?: string; label?: string; isNew?: boolean; showHint?: boolean
}) {
  const [visible, setVisible] = useState(false)
  const [length, setLength] = useState(0)
  const id = useId()
  return <div className="access-field">
    <label htmlFor={id}>{label}</label>
    <div className="password-control">
      <input id={id} name={name} type={visible ? "text" : "password"} required minLength={isNew ? 6 : undefined} maxLength={256}
        autoComplete={isNew ? "new-password" : "current-password"} aria-describedby={showHint ? id + "-hint" : undefined}
        onChange={showHint ? event => setLength([...event.target.value].length) : undefined} />
      <button type="button" aria-label={visible ? "Hide " + label.toLowerCase() : "Show " + label.toLowerCase()} onClick={() => setVisible(!visible)} aria-controls={id}>
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
    {showHint && <div className="password-hint">
      <progress value={Math.min(length, 6)} max={6} aria-label="Minimum password length" />
      <small id={id + "-hint"}>{length >= 6 ? "Minimum length met." : "Use at least 6 characters."}</small>
    </div>}
  </div>
}

function Submit({ pending, disabled, children }: { pending: boolean; disabled?: boolean; children: React.ReactNode }) {
  return <button className="access-submit" aria-busy={pending} disabled={pending || disabled}>
    {pending ? <><LoaderCircle size={17} className="access-spinner" /> Working…</> : <>{children}<ArrowRight size={17} aria-hidden /></>}
  </button>
}

function Feedback({ state }: { state: FormState }) {
  if (!state.text) return null
  return <p className={"access-feedback " + (state.status === "error" ? "access-error" : "")} role={state.status === "error" ? "alert" : "status"}>{state.text}</p>
}

function Verification({ id, purpose, notice, restart, emailEnabled }: { id?: string; purpose: "register" | "login"; notice?: FormState; restart: string; emailEnabled: boolean }) {
  const [state, action, pending] = useActionState(performAuthAction, initial)
  const [code, setCode] = useState("")
  const fieldId = useId()
  return <div className="access-step">
    <h1>Enter your code</h1>
    {notice && <Feedback state={notice} />}
    {!id && <p className="access-unavailable">{emailEnabled ? "Start on the registration or email sign-in screen to request a code." : "Email delivery is currently unavailable."}</p>}
    <Feedback state={state} />
    {state.status === "verified" ? <Link className="access-inline" href="/login">Sign in <ArrowRight size={15} /></Link> : <form className="access-fields" action={action}>
      <input type="hidden" name="operation" value={purpose === "register" ? "verify" : "login-code"} />
      <input type="hidden" name="challenge" value={id ?? ""} />
      <div className="access-field">
        <label htmlFor={fieldId}>Six-digit code</label>
        <OTPInput id={fieldId} className="access-otp-native" name="code" autoComplete="one-time-code" inputMode="numeric"
          maxLength={6} pattern={REGEXP_ONLY_DIGITS} required value={code} onChange={setCode}
          pasteTransformer={value => value.replace(/[\s-]/g, "")}
          render={({ slots }) => <div className="access-code-slots" aria-hidden="true">
            {slots.map(({ char, isActive }, index) => <span key={index} data-active={isActive}>{char}</span>)}
          </div>}
        />
      </div>
      <Submit pending={pending} disabled={!id || code.length !== 6}>{purpose === "register" ? "Verify email" : "Sign in"}</Submit>
      {emailEnabled
        ? <Link className="access-inline" href={`/login?view=${purpose === "register" ? "register" : "email"}&retry=${restart === "1" ? "2" : "1"}`}>Request another code</Link>
        : <Link className="access-inline" href="/login">Back to sign in</Link>}
    </form>}
  </div>
}

function RecoveryVerification({ id, notice }: { id: string; notice: FormState }) {
  const [state, action, pending] = useActionState(performAuthAction, initial)
  const [code, setCode] = useState("")
  const codeId = useId()
  if (state.status === "verified") return <div className="access-step"><h1>Password updated</h1><Feedback state={state} /><Link className="access-inline" href="/login">Sign in <ArrowRight size={15} /></Link></div>
  if (state.status === "code-verified" || (state.status === "error" && state.proof)) return <div className="access-step">
    <h1>Choose a new password</h1>
    <Feedback state={state} />
    <Feedback state={notice} />
    <form className="access-fields" action={action}>
      <input type="hidden" name="operation" value="reset" />
      <input type="hidden" name="challenge" value={state.challenge ?? id} />
      <input type="hidden" name="proof" value={state.proof ?? ""} />
      <PasswordField label="New password" isNew showHint />
      <PasswordField name="confirmation" label="Confirm password" isNew />
      <Submit pending={pending}>Reset password</Submit>
    </form>
    <Link className="access-inline access-back" href="/login?view=forgot"><ArrowLeft size={15} /> Request a new code</Link>
  </div>
  return <div className="access-step">
    <h1>Reset your password</h1>
    <Feedback state={notice} />
    <Feedback state={state} />
    <form className="access-fields" action={action}>
      <input type="hidden" name="operation" value="recovery-code" />
      <input type="hidden" name="challenge" value={id} />
      <div className="access-field">
        <label htmlFor={codeId}>Six-digit code</label>
        <OTPInput id={codeId} className="access-otp-native" name="code" autoComplete="one-time-code" inputMode="numeric"
          maxLength={6} pattern={REGEXP_ONLY_DIGITS} required value={code} onChange={setCode}
          render={({ slots }) => <div className="access-code-slots" aria-hidden="true">{slots.map(({ char, isActive }, index) => <span key={index} data-active={isActive}>{char}</span>)}</div>}
        />
      </div>
      <Submit pending={pending} disabled={code.length !== 6}>Verify code</Submit>
    </form>
    <Link className="access-inline access-back" href="/login?view=forgot"><ArrowLeft size={15} /> Request a new code</Link>
  </div>
}

const titles = { password: "Sign in", register: "Create your account", email: "Sign in with a code", forgot: "Reset your password", verify: "Verify your email" }

export function AuthForms({ view, emailEnabled, restart }: { view: AuthView; emailEnabled: boolean; restart: string }) {
  const [state, action, pending] = useActionState(performAuthAction, initial)
  const isPassword = view === "password"
  const isRegister = view === "register"
  if (view === "forgot" && state.status === "challenge") return <RecoveryVerification id={state.challenge ?? ""} notice={state} />
  const disabled = !isPassword && !emailEnabled
  const operation = view === "email" ? "login" : view
  const submitLabel = { password: "Sign in", register: "Continue", email: "Request code", forgot: "Send recovery code", verify: "Verify email" }[view]

  if (view === "verify" || ((view === "register" || view === "email") && state.status === "challenge")) return <Verification id={state.challenge} purpose={isRegister || view === "verify" ? "register" : "login"} notice={state.status === "challenge" ? state : undefined} restart={restart} emailEnabled={emailEnabled} />

  return <div className="access-step">
    <h1>{titles[view]}</h1>
    {isPassword && <p className="access-intro">Your AFCAT and CDS preparation workspace.</p>}
    {isRegister && <p className="access-intro">Verify your email to activate your account.</p>}
    {!isPassword && !emailEnabled && <p className="access-unavailable" role="status">Email delivery is currently unavailable.</p>}
    <Feedback state={state} />
    {state.status === "verified" ? <Link className="access-inline" href="/login">Sign in <ArrowRight size={15} /></Link> :
      <form className="access-fields" action={action}>
        <input type="hidden" name="operation" value={operation} />
        {isRegister && <>
          <label className="access-field">Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
          <label className="access-field">Username<input name="username" autoComplete="username" autoCapitalize="none" required minLength={3} maxLength={30} pattern={"[A-Za-z0-9][A-Za-z0-9._\\-]{2,29}"} /></label>
        </>}
        {isPassword && <label className="access-field">Username or email<input name="identifier" autoComplete="username" autoCapitalize="none" maxLength={254} required /></label>}
        {!isPassword && <label className="access-field">Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>}
        {(isPassword || isRegister) && <PasswordField isNew={!isPassword} showHint={!isPassword} />}
        {isRegister && <PasswordField name="confirmation" label="Confirm password" isNew />}
        {isPassword && <Link className="access-inline access-forgot" href="/login?view=forgot">Forgot password?</Link>}
        <Submit pending={pending} disabled={disabled}>{submitLabel}</Submit>
      </form>}
    {!isPassword && <Link className="access-inline access-back" href="/login"><ArrowLeft size={15} /> Back to sign in</Link>}
  </div>
}
