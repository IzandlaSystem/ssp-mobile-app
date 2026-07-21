import { useEffect, useState } from "react";
import { router } from "expo-router";

import { Box } from "@/components/ui/box";

import { isOnboardingComplete } from "../lib/onboarding";
import { getUserRole } from "../lib/session";

// Dev-only override: when set, always open onboarding regardless of the
// persisted completion flag. The var lives in .env.local (gitignored), so it
// is absent from production builds and returning users skip onboarding there.
const FORCE_ONBOARDING = process.env.EXPO_PUBLIC_FORCE_ONBOARDING === "true";
const FORCE_DASHBOARD = process.env.EXPO_PUBLIC_FORCE_DASHBOARD === "true";

// Entry gate: skip onboarding for returning users, otherwise show it. When
// onboarding is complete, route into the role-specific dashboard (coach or
// player) based on the persisted `user-role` flag (default coach).
export default function Index() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (FORCE_DASHBOARD) {
      router.replace("/(coach)/(tabs)/home");
      return;
    }
    if (FORCE_ONBOARDING) {
      router.replace("/onboarding");
      return;
    }
    isOnboardingComplete().then(async (complete) => {
      if (!complete) {
        router.replace("/onboarding");
      } else {
        // Route groups `(coach)`/`(player)` are organizational in expo-router,
        // so we address the first tab of each group directly (not `/coach`).
        const role = await getUserRole();
        router.replace(
          role === "player"
            ? "/(player)/(tabs)/dashboard"
            : "/(coach)/(tabs)/home",
        );
      }
      setReady(true);
    });
  }, []);

  // Plain background while the gate decides, so there's no flash of wrong content.
  if (!ready) return <Box className="flex-1 bg-background" />;
  return <Box className="flex-1 bg-background" />;
}
