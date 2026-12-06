# 0001 pydantic v2 for request and response schemas

- Status: accepted, 2026-12-06
- Context: every body must be checked, and answers must have a fixed
  shape. The user allowed marshmallow or pydantic.
- Decision: pydantic v2, one model per body and per answer in
  `schemas/`, `extra="forbid"`, strings trimmed before length checks.
- Why: models are typed classes, so editors and tests see the fields;
  one class both validates and serializes; v2 is fast and its errors
  name the failing field (needed for `field` in 422 answers).
  marshmallow needs a schema plus a separate type for the same data.
- Consequences: an error handler turns `ValidationError` into
  `{code: "validation_error", field, message}`. pydantic is a runtime
  dependency.
