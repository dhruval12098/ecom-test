"use client";

import { useEffect, useState } from "react";
import type { AuthUser } from "@/contexts/AuthContext";
import ApiService from "@/lib/api";
import type { SavedAddress } from "@/lib/checkout";

type Known = { customerId: number; profile: { full_name?: string | null; email?: string | null; phone?: string | null }; addresses: SavedAddress[] };

/** Profile and saved addresses of the logged-in customer, or null for a guest. */
export const useMyAddresses = (user: AuthUser | null, onLoad: (known: Known) => void) => {
  const [known, setKnown] = useState<Known | null>(null);

  useEffect(() => {
    if (!user) return;
    let isWanted = true;
    (async () => {
      const profile =
        (await ApiService.getCustomerProfile(user.id)) ||
        (await ApiService.upsertCustomer({
          auth_user_id: user.id,
          full_name: user.email?.split("@")[0] || user.phone || "Customer",
          email: user.email,
          phone: user.phone
        }));
      if (!profile?.id || !isWanted) return;
      const addresses = await ApiService.getCustomerAddresses(profile.id);
      if (!isWanted) return;
      const loaded = { customerId: profile.id, profile, addresses };
      setKnown(loaded);
      onLoad(loaded);
    })().catch(() => {
      // Ordering also works without the saved details: the customer types them.
    });
    return () => {
      isWanted = false;
    };
    // Only another customer is a reason to load again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return user ? known : null;
};
