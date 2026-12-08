/** Maps the API's `errors: [{ field, message }]` to `{ field: message }`. */
export const fieldErrors = (error) =>
  Object.fromEntries((error?.response?.data?.errors ?? []).map((e) => [e.field, e.message]));
