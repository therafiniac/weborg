export type TodoistErrorKind = "auth" | "network" | "rate" | "server";

export class TodoistError extends Error {
  constructor(
    readonly kind: TodoistErrorKind,
    message: string,
  ) {
    super(message);
  }
}
