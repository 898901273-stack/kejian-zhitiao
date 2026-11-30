export class ApiError extends Error {
  code: string;
  status: number;
  payload: Record<string, unknown>;

  constructor(
    message: string,
    code = "error",
    status = 0,
    payload: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.payload = payload;
  }
}
