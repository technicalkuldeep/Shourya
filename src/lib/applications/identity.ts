export const privateOwnerEmail = "web3kuldeep@gmail.com"

export function matchesPrivateOwner(
  account: { id: string; email: string; role: string; googleId?: string; authMethod?: string },
  binding: { enabled: boolean; email?: string; id?: string },
) {
  return binding.enabled && binding.email === privateOwnerEmail && /^[a-f0-9]{24}$/.test(binding.id ?? "") &&
    account.id === binding.id && account.email === binding.email && account.role === "ADMIN" &&
    account.authMethod !== "password" && !!account.googleId && !account.googleId.startsWith("local:")
}
