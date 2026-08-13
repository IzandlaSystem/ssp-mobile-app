import { useEffect } from "react";
import { router } from "expo-router";
import { getUserRole, type Role } from "../lib/session";

export function useRoleGuard(allowedRole: Role) {
  useEffect(() => {
    let active = true;
    getUserRole().then((actualRole) => {
      if (!active) return;
      if (actualRole !== allowedRole) {
        const target =
          actualRole === "coach"
            ? "/(coach)/(tabs)/home"
            : "/(player)/(tabs)/dashboard";
        router.replace(target);
      }
    });

    return () => {
      active = false;
    };
  }, [allowedRole]);
}
