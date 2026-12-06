import type { ApiError } from "@/shared/api/errors";

export interface FieldText<F extends string> {
  field: F;
  message: string;
}

/** The fields of a 409 or 422 that this form has an input for, each with
 *  the reason the server gave. Names the form does not know are left out. */
export function fieldErrors<F extends string>(
  err: ApiError,
  isField: (name: string | null) => name is F,
): FieldText<F>[] {
  const out: FieldText<F>[] = [];
  for (const [field, message] of Object.entries(err.fields)) {
    if (isField(field)) out.push({ field, message });
  }
  return out;
}
