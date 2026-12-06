/** The JSON body of an API error (docs/api.md, "Errors"): one place for
 *  the shape, so tests that serve a failure do not spell it out. */
export function errorBody(
  code: string,
  message: string,
  fields?: Record<string, string>,
) {
  return {
    error: { code, message, ...(fields === undefined ? {} : { fields }) },
  };
}
