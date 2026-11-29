// Offline discovery fixture used only by the isolated Playwright server.
// Source: https://accounts.google.com/.well-known/openid-configuration
if (process.env.SHOURYA_E2E === "isolated-phase2") {
  const fetchNetwork = globalThis.fetch
  globalThis.fetch = async (input, options) => {
    const url = input instanceof Request ? input.url : String(input)
    if (url !== "https://accounts.google.com/.well-known/openid-configuration") {
      return fetchNetwork(input, options)
    }
    return Response.json({
      issuer: "https://accounts.google.com",
      authorization_endpoint: "https://accounts.google.com/o/oauth2/v2/auth",
      token_endpoint: "https://oauth2.googleapis.com/token",
      jwks_uri: "https://www.googleapis.com/oauth2/v3/certs",
      code_challenge_methods_supported: ["S256"],
    })
  }
}
