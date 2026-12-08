export function toQueryError(reason: unknown): Error {
  if (reason instanceof Error) {
    return reason;
  }
  if (
    typeof reason === "object" &&
    reason !== null &&
    "message" in reason &&
    typeof reason.message === "string"
  ) {
    return new Error(reason.message);
  }
  return new Error("Request failed");
}
