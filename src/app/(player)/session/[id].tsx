import { router, useLocalSearchParams } from "expo-router";

import { SessionDetailScreen } from "../../../components/dashboard";

export default function PlayerSessionDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const sessionId = Array.isArray(id) ? (id[0] ?? "") : (id ?? "");

  return (
    <SessionDetailScreen
      role="player"
      sessionId={sessionId}
      onBack={() => router.replace("/(player)/(tabs)/analytics")}
      onNavigate={(nextId) =>
        router.replace({
          pathname: "/(player)/session/[id]",
          params: { id: nextId },
        })
      }
    />
  );
}
