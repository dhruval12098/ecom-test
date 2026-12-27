"use client";

import { useEffect, useState } from "react";
import type { AuthUser } from "@/contexts/AuthContext";
import ApiService from "@/lib/api";

export type Customer = { id: number; full_name?: string | null; email?: string | null; phone?: string | null; last_auth_method?: string | null };

const savedMethod = () => {
  try {
    return localStorage.getItem("tulsi_last_auth_method");
  } catch {
    return null;
  }
};

/** The profile of the logged-in customer. It is made at the first visit. */
export const useCustomer = (user: AuthUser | null) => {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!user) return;
    let isWanted = true;
    (async () => {
      const method = savedMethod();
      let found: Customer | null = await ApiService.getCustomerProfile(user.id);
      if (!found || (method && method !== found.last_auth_method)) {
        found = await ApiService.upsertCustomer({
          full_name: found?.full_name || user.email?.split("@")[0] || user.phone || "Customer",
          email: found?.email || user.email,
          phone: found?.phone || user.phone,
          last_auth_method: method
        });
      }
      if (isWanted) setCustomer(found);
    })().catch(() => isWanted && setHasFailed(true));
    return () => {
      isWanted = false;
    };
  }, [user, round]);

  const retry = () => {
    setHasFailed(false);
    setRound(round + 1);
  };
  return { customer, setCustomer, hasFailed, retry };
};
