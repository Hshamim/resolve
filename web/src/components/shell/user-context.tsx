"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { User } from "@/lib/types";

const UserContext = createContext<User | null>(null);

export function UserProvider({ user, children }: { user: User | null; children: ReactNode }) {
  return <UserContext value={user}>{children}</UserContext>;
}

/** The signed-in user. Only call below the authenticated shell. */
export function useUser(): User {
  const user = useContext(UserContext);
  if (!user) throw new Error("useUser() was called outside the signed-in app shell.");
  return user;
}
