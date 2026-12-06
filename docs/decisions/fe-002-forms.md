# fe-002: react-hook-form + zod for forms

Status: accepted (frontend spec)

## Context
Four forms (login, register, post, comment) with client checks that mirror
the API limits, and a file picker with count and size rules.

## Decision
react-hook-form with `@hookform/resolvers/zod`. The same zod library parses
API answers (docs/frontend.md section 2), so there is one schema tool.

## Why
Less re-rendering than controlled inputs, error state per field, easy to
test with Testing Library. The server stays the judge: its 4xx is shown at
the top of the form.

## Rejected
Formik (heavier, slower), hand-written `useState` forms (repeated code).
