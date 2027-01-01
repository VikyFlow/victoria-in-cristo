import { test } from "node:test";
import assert from "node:assert/strict";
import { authenticationMessage } from "../src/lib/authErrors.ts";
test("authentication distinguishes transport failure, bad credentials, confirmation and rate limits", () => {
  assert.match(
    authenticationMessage({ name: "AuthRetryableFetchError", status: 0 }),
    /non è raggiungibile/,
  );
  assert.match(
    authenticationMessage({ code: "invalid_credentials" }),
    /Email o password/,
  );
  assert.match(
    authenticationMessage({ code: "email_not_confirmed" }),
    /Conferma/,
  );
  assert.match(authenticationMessage({ status: 429 }), /Troppe richieste/);
  assert.equal(
    authenticationMessage({ code: "private-provider-detail" }),
    "Operazione non riuscita. Riprova più tardi.",
  );
});
