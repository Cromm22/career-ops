export const SESSION_COOKIE: string;
export const SESSION_MAX_AGE_S: number;
export function signSession(
  payload: { userId: string; role: "seeker" | "hiring"; email: string },
  secret: string,
): string;
export function verifySession(
  token: string | undefined,
  secret: string,
): { userId: string; role: "seeker" | "hiring"; email: string; exp: number } | null;
