import { useEffect, useState } from "react";
import { router } from "expo-router";

import { Box } from "@/components/ui/box";
import { Image } from "@/components/ui/image";

import { isOnboardingComplete } from "../lib/onboarding";
import { getUserRole, shouldRememberSession } from "../lib/session";
import { api } from "../lib/api";
import { supabase } from "../lib/supabase";

// Dev-only override: when set, always open onboarding regardless of the
// persisted completion flag. The var lives in .env.local (gitignored), so it
// is absent from production builds and returning users skip onboarding there.
const FORCE_ONBOARDING = process.env.EXPO_PUBLIC_FORCE_ONBOARDING === "true";
const FORCE_DASHBOARD = process.env.EXPO_PUBLIC_FORCE_DASHBOARD === "true";
const sspMark = require("../../assets/brand/ssp-mark.png");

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
        if (!(await shouldRememberSession())) {
          await supabase.auth.signOut({ scope: "local" });
          router.replace("/auth");
          setReady(true);
          return;
        }
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          router.replace("/auth");
          setReady(true);
          return;
        }
        let role = await getUserRole();
        try {
          const me = await api.getMe();
          role = me.roles.includes("athlete") ? "player" : "coach";
        } catch {
          // Keep the persisted role if the API is temporarily unreachable.
        }
        router.replace(
          role === "player"
            ? "/(player)/(tabs)/dashboard"
            : "/(coach)/(tabs)/home",
        );
      }
      setReady(true);
    });
  }, []);

  // Keep the entry surface truthful while the gate decides: identity only,
  // never a dashboard or auth state that may be replaced a moment later.
  return (
    <Box className="flex-1 items-center justify-center bg-background">
      <Image
        source={sspMark}
        size="lg"
        resizeMode="contain"
        accessibilityLabel={ready ? "SSP" : "SSP, loading"}
      />
    </Box>
  );
}
