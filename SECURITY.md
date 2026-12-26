# Security

## Reporting a problem
Please use **Security > Report a vulnerability** on this repository (GitHub private vulnerability reporting).
Do not open a public issue, and do not include any child's name or backup code.

Only the version live on the `main` branch is supported.

## What protects players
- There is no server, account, advert, analytics or cookie. Progress is kept in the browser's own storage.
- A Content Security Policy limits the page to its own files: no inline scripts or styles, no other origins, no forms,
  no `<base>` changes. The page sends no referrer.
- Backup codes are treated as hostile input. Every field is rebuilt and range-checked, and names are only ever
  inserted as text.
- The service worker only caches successful same-origin GET responses.

## What protects the code
- No runtime or build dependencies.
- GitHub Actions are pinned to full commit hashes, and Dependabot proposes updates. Tokens are
  read-only by default. CodeQL may also write its findings, and the deploy job may write to Pages, which it cannot do
  unless the tests pass.
- After each deploy, every live file is compared byte for byte with the commit.
- CodeQL, secret scanning with push protection, and branch protection on `main`.

## Known limits
- GitHub Pages does not allow custom response headers. The policy is therefore in a `<meta>` tag, which cannot
  express `frame-ancestors`, so another site could embed this one in a frame. Nothing here can be harmed by a
  click made that way beyond local game progress.
- Every project under the same `github.io` account shares one browser origin, and so could read or change this
  game's storage and its offline copy. Only a separate domain removes that risk. It is why
  the game suggests a nickname and never asks for personal details.
