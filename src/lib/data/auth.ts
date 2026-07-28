import { generateId, readTable, writeTable, readValue, writeValue, removeValue } from "../storage";
import type { User } from "../types";

const SESSION_KEY = "session";

// Not real security — this only gates onboarding and keeps profiles separate
// on a shared device, per the local-only V1 auth requirement.
function hashPassword(password: string): string {
  let hash = 5381;
  for (let i = 0; i < password.length; i++) {
    hash = (hash * 33) ^ password.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  user?: User;
}

export function signUp(name: string, email: string, password: string): AuthResult {
  const users = readTable<User>("users");
  const normalizedEmail = email.trim().toLowerCase();
  if (users.some((u) => u.email === normalizedEmail)) {
    return { ok: false, error: "An account with this email already exists." };
  }
  const user: User = {
    id: generateId(),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  writeTable("users", [...users, user]);
  setCurrentUserId(user.id);
  return { ok: true, user };
}

export function logIn(email: string, password: string): AuthResult {
  const users = readTable<User>("users");
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((u) => u.email === normalizedEmail);
  if (!user || user.passwordHash !== hashPassword(password)) {
    return { ok: false, error: "Incorrect email or password." };
  }
  setCurrentUserId(user.id);
  return { ok: true, user };
}

export function logOut(): void {
  removeValue(SESSION_KEY);
}

export function setCurrentUserId(userId: string): void {
  writeValue(SESSION_KEY, { userId });
}

export function getCurrentUserId(): string | null {
  return readValue<{ userId: string }>(SESSION_KEY)?.userId ?? null;
}

export function getCurrentUser(): User | null {
  const userId = getCurrentUserId();
  if (!userId) return null;
  const users = readTable<User>("users");
  return users.find((u) => u.id === userId) ?? null;
}
