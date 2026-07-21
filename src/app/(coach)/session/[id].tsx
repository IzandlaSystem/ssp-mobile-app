import { router, useLocalSearchParams } from "expo-router";

import { SessionDetailScreen } from "../../../components/dashboard";

export default function CoachSessionDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const sessionId = Array.isArray(id) ? (id[0] ?? "") : (id ?? "");

  return (
    <SessionDetailScreen
      role="coach"
      sessionId={sessionId}
      onBack={() => router.replace("/(coach)/(tabs)/analytics")}
      onNavigate={(nextId) =>
        router.replace({
          pathname: "/(coach)/session/[id]",
          params: { id: nextId },
        })
      }
    />
  );
}
