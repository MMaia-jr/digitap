# Browser ingress Origin delta

The real Muse client reached the previous v3 form but its POST returned `Origem não autorizada.` before a request was persisted. The client cannot expose the Origin header. A later `Entrada indisponível.` occurred after the focal gate was closed.

This delta retains canonical destination checks and replaces the mandatory Origin header with a first-party Strict HttpOnly session cookie plus a form token derived from that cookie. The initial GET sets the cookie and returns the token. Every POST requires both. An untrusted site cannot read the token through the browser same-origin policy. Cross-site or missing Origin alone does not grant authority; the owner must still correlate the request in the real client, record a human source in the private activity and approve. If the Muse client does not retain cookies, admission remains denied.

Review the exact diff and both complete files in this directory. No hosted change or new SQL is included. The old v3 remains the hosted candidate with gate off pending focal review and authorization of these new bytes.
