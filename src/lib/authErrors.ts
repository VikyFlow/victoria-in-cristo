export function authenticationMessage(
  error: { code?: string; status?: number; name?: string } | null | undefined,
) {
  if (error?.code === "invalid_credentials")
    return "Email o password non corrette.";
  if (error?.code === "email_not_confirmed")
    return "Conferma il tuo indirizzo email prima di accedere.";
  if (
    error?.status === 429 ||
    error?.code === "over_request_rate_limit" ||
    error?.code === "over_email_send_rate_limit"
  )
    return "Troppe richieste. Attendi qualche minuto prima di riprovare.";
  if (
    error?.status === 0 ||
    (typeof error?.status === "number" && error.status >= 500) ||
    error?.name === "AuthRetryableFetchError" ||
    error?.name === "TypeError" ||
    error?.name === "AbortError" ||
    error?.name === "TimeoutError"
  )
    return "Il servizio di accesso non è raggiungibile. Riprova tra poco; se il problema continua, verifica il collegamento a Supabase.";
  return "Operazione non riuscita. Riprova più tardi.";
}
