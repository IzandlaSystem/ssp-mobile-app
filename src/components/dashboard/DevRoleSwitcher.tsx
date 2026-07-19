import React from "react";
import { Pressable } from "react-native";
import { router } from "expo-router";
import { ArrowLeftRight } from "lucide-react-native";

import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Icon } from "@/components/ui/icon";

import { getUserRole, setUserRole, type Role } from "../../lib/session";

/**
 * Dev-only role switcher shown on the Profile placeholder. Reads the current
 * role on mount, then swaps to the other role and `router.replace`s to the
 * matching tab group on press. Lets us exercise both IAs without re-running
 * get-started.
 */
export function DevRoleSwitcher() {
  const [current, setCurrent] = React.useState<Role>("coach");

  React.useEffect(() => {
    getUserRole().then(setCurrent);
  }, []);

  const other: Role = current === "coach" ? "player" : "coach";

  const handleSwitch = async () => {
    await setUserRole(other);
    router.replace(
      other === "coach"
        ? "/(coach)/(tabs)/home"
        : "/(player)/(tabs)/dashboard",
    );
  };

  return (
    <Pressable
      onPress={handleSwitch}
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${other} view`}
      className="flex-row items-center justify-between rounded-xl border border-border bg-card p-3"
    >
      <HStack className="items-center gap-3">
        <HStack className="h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Icon as={ArrowLeftRight} size="sm" className="text-primary" />
        </HStack>
        <VStack className="gap-0.5">
          <Text size="md" className="text-foreground">
            Switch to {other === "coach" ? "Coach" : "Player"} view
          </Text>
          <Text size="xs" className="text-muted-foreground">
            Dev role switcher
          </Text>
        </VStack>
      </HStack>
    </Pressable>
  );
}
