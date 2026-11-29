"use client"

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { Copy, Eye, EyeOff, LockKeyhole } from "lucide-react"
import { applicationVaultRequest } from "@/app/dashboard/applications/vault-actions"
import { createVault, decryptCredential, encryptCredential, revealMs, unlockVault, vaultIdleMs, type CredentialValue } from "@/lib/applications/vault-crypto"
import type { VaultConfiguration } from "@/lib/applications/vault-format"

export function CredentialPanel({ scope, id, startOpen = false }: { scope: string; id: string; startOpen?: boolean }) {
  const [config, setConfig] = useState<VaultConfiguration | null>()
  const [exists, setExists] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const [prompt, setPrompt] = useState(startOpen && Boolean(globalThis.crypto?.subtle))
  const [editing, setEditing] = useState(false)
  const [shown, setShown] = useState(false)
  const [value, setValue] = useState<CredentialValue>()
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const key = useRef<CryptoKey | null>(null)
  const generation = useRef(0)
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const reveal = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const forgetKey = useCallback(() => {
    generation.current++
    key.current = null
    clearTimeout(idle.current)
    clearTimeout(reveal.current)
  }, [])

  const lock = useCallback(() => {
    forgetKey()
    setUnlocked(false)
    setPrompt(false)
    setEditing(false)
    setShown(false)
    setValue(undefined)
    setMessage("")
    setBusy(false)
  }, [forgetKey])

  useEffect(() => {
    let active = true
    applicationVaultRequest(scope, { type: "configuration", id }).then(response => {
      if (!active) return
      if ("error" in response) setMessage(response.error ?? "Vault unavailable.")
      if ("config" in response) {
        setConfig(response.config)
        setExists(Boolean(response.exists))
      }
    }).catch(() => { if (active) setMessage("Vault unavailable.") })
    const onHidden = () => { if (document.hidden) lock() }
    const onActivity = () => {
      if (key.current) {
        clearTimeout(idle.current)
        idle.current = setTimeout(lock, vaultIdleMs)
      }
    }
    const sessionCheck = setInterval(() => {
      if (!key.current) return
      const current = generation.current
      applicationVaultRequest(scope, { type: "configuration", id }).then(response => {
        if (current === generation.current && response.error) lock()
      }).catch(() => { if (current === generation.current) lock() })
    }, 30_000)
    window.addEventListener("pagehide", lock)
    document.addEventListener("visibilitychange", onHidden)
    document.addEventListener("pointerdown", onActivity)
    document.addEventListener("keydown", onActivity)
    return () => {
      active = false
      forgetKey()
      clearInterval(sessionCheck)
      window.removeEventListener("pagehide", lock)
      document.removeEventListener("visibilitychange", onHidden)
      document.removeEventListener("pointerdown", onActivity)
      document.removeEventListener("keydown", onActivity)
    }
  }, [forgetKey, id, lock, scope])

  async function authorize(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || config === undefined) return
    const inputs = event.currentTarget.querySelectorAll<HTMLInputElement>("input")
    const passphrase = inputs[0].value
    if (config === null && (passphrase.length < 16 || passphrase !== inputs[1]?.value)) {
      setMessage("Enter matching passphrases with at least 16 characters.")
      return
    }
    event.currentTarget.reset()
    const operation = generation.current
    setBusy(true)
    setMessage("")
    try {
      let unlockedKey: CryptoKey
      if (config) {
        unlockedKey = await unlockVault(passphrase, scope, config)
      } else {
        const created = await createVault(passphrase, scope)
        if (generation.current !== operation) return
        const response = await applicationVaultRequest(scope, { type: "initialize", config: created.config })
        if (generation.current !== operation) return
        if (!response.ok) {
          const latest = await applicationVaultRequest(scope, { type: "configuration", id })
          if (generation.current !== operation) return
          if (latest.config) setConfig(latest.config)
          throw new Error(response.error)
        }
        setConfig(created.config)
        unlockedKey = created.key
      }
      if (generation.current !== operation) return
      const response = await applicationVaultRequest(scope, { type: "read", id })
      if (response.error) throw new Error(response.error)
      const credentials = response.envelope ? await decryptCredential(unlockedKey, scope, id, response.envelope) : undefined
      if (generation.current !== operation) return
      key.current = unlockedKey
      idle.current = setTimeout(lock, vaultIdleMs)
      setValue(credentials)
      setUnlocked(true)
      setPrompt(false)
      setEditing(!credentials)
    } catch {
      if (generation.current === operation) setMessage("Unlock failed. Check your passphrase or try again.")
    } finally {
      if (generation.current === operation) setBusy(false)
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !key.current) return
    const [login, password] = Array.from(event.currentTarget.querySelectorAll("input"), input => input.value)
    if (!login && !password) { setMessage("Enter a login ID or password."); return }
    const operation = generation.current
    setBusy(true)
    setMessage("")
    try {
      const envelope = await encryptCredential(key.current, scope, id, { login, password })
      if (generation.current !== operation) return
      const response = await applicationVaultRequest(scope, { type: "write", id, envelope })
      if (generation.current !== operation) return
      if (!response.ok) throw new Error(response.error)
      setValue({ login, password })
      setExists(true)
      setShown(false)
      setEditing(false)
      setMessage("Credentials saved.")
    } catch {
      if (generation.current === operation) setMessage("Credentials could not be saved.")
    } finally {
      if (generation.current === operation) setBusy(false)
    }
  }

  async function remove() {
    if (busy || !key.current || !window.confirm("Remove the saved login credentials for this application?")) return
    const operation = generation.current
    setBusy(true)
    try {
      const response = await applicationVaultRequest(scope, { type: "remove", id })
      if (generation.current !== operation) return
      if (!response.ok) throw new Error(response.error)
      clearTimeout(reveal.current)
      setValue(undefined)
      setExists(false)
      setShown(false)
      setMessage("Credentials removed.")
    } catch {
      if (generation.current === operation) setMessage("Credentials could not be removed.")
    } finally {
      if (generation.current === operation) setBusy(false)
    }
  }

  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); setMessage("Copied to clipboard.") }
    catch { setMessage("The browser blocked clipboard access.") }
  }

  function togglePassword() {
    clearTimeout(reveal.current)
    if (!shown) reveal.current = setTimeout(() => setShown(false), revealMs)
    setShown(!shown)
  }

  return <div className="application-credentials">
    <div className="application-vault-bar"><span><LockKeyhole size={15} /> {unlocked ? "Vault unlocked" : exists ? "Saved credentials · locked" : "Recruitment credentials"}</span>
      {unlocked ? <button type="button" className="secondary-button compact-control" onClick={lock}>Lock vault</button>
        : !prompt && config !== undefined && <button type="button" className="secondary-button compact-control" disabled={!globalThis.crypto?.subtle} onClick={() => { setPrompt(true); setMessage("") }}>{config ? "Unlock credentials" : "Set up vault"}</button>}
    </div>
    {prompt && config !== undefined && <form className="application-vault-editor" onSubmit={authorize}>
      {!config && <p>Use a separate passphrase of at least 16 characters. Losing it makes saved credentials unrecoverable.</p>}
      <label>Vault passphrase<input type="password" autoComplete={config ? "current-password" : "new-password"} required maxLength={512} /></label>
      {!config && <label>Confirm vault passphrase<input type="password" autoComplete="new-password" required maxLength={512} /></label>}
      <div className="prep-links"><button type="submit" className="primary-button compact-control" disabled={busy}>{config ? "Unlock vault" : "Create vault"}</button><button type="button" className="secondary-button compact-control" onClick={lock}>Cancel</button></div>
    </form>}
    {unlocked && editing && <form className="application-vault-editor" onSubmit={save}>
      <label>Login ID<input autoComplete="off" maxLength={400} defaultValue={value?.login} /></label>
      <label>Login password<span className="application-secret"><input type={shown ? "text" : "password"} autoComplete="new-password" maxLength={400} defaultValue={value?.password} />
        <button type="button" className="icon-button" aria-label={shown ? "Hide password" : "Show password"} onClick={togglePassword}>{shown ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
      <div className="prep-links"><button type="submit" className="primary-button compact-control" disabled={busy}>Save credentials</button><button type="button" className="secondary-button compact-control" disabled={busy} onClick={() => { setEditing(false); setShown(false); setMessage("") }}>Cancel</button></div>
    </form>}
    {unlocked && !editing && <div className="application-credential-values">
      {value?.login && <div><span>Login ID</span><span className="application-secret-value">{value.login}</span><button type="button" className="icon-button" aria-label="Copy login ID" onClick={() => copy(value.login)}><Copy size={16} /></button></div>}
      {value?.password && <div><span>Password</span><span className="application-secret-value">{shown ? value.password : "••••••••"}</span>
        <button type="button" className="icon-button" aria-label={shown ? "Hide password" : "Show password"} onClick={togglePassword}>{shown ? <EyeOff size={17} /> : <Eye size={17} />}</button>
        <button type="button" className="icon-button" aria-label="Copy password" onClick={() => copy(value.password)}><Copy size={16} /></button></div>}
      <div className="prep-links"><button type="button" className="secondary-button compact-control" disabled={busy} onClick={() => { setShown(false); setEditing(true) }}>{value ? "Edit credentials" : "Add credentials"}</button>
        {value && <button type="button" className="secondary-button compact-control" disabled={busy} onClick={remove}>Remove credentials</button>}</div>
    </div>}
    {message && <p role="status">{message}</p>}
  </div>
}
