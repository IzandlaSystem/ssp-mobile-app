import React from "react";
import {
  CalendarDays,
  Clock3,
  FileQuestion,
  MapPin,
  UserRound,
  Users,
} from "lucide-react-native";

import {
  Button,
  ButtonGroup,
  ButtonIcon,
  ButtonText,
} from "@/components/ui/button";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { DashboardScreen } from "./DashboardScreen";
import { EmptyState } from "./EmptyState";
import { FootballPitchHeatmap } from "./FootballPitchHeatmap";
import { InfoRow } from "./InfoRow";
import { MetricStrip, type MetricStripItem } from "./MetricStrip";
import { ScreenHeader } from "./ScreenHeader";
import { SettingsGroup } from "./SettingsGroup";
import { useApiSession, useApiSessions } from "../../hooks/use-api-sessions";
import {
  formatSessionDate,
  formatSessionTime,
  getAdjacentSessionIds,
  getSessionDurationMinutes,
  getSessionMetrics,
  type SessionRole,
} from "./session-history";

type SessionDetailScreenProps = {
  role: SessionRole;
  sessionId: string;
  onBack: () => void;
  onNavigate: (sessionId: string) => void;
};

export function SessionDetailScreen({
  role,
  sessionId,
  onBack,
  onNavigate,
}: SessionDetailScreenProps) {
  const detail = useApiSession(sessionId);
  const sessionList = useApiSessions();
  const session = detail.data;
  if (!session) {
    return (
      <DashboardScreen
        header={<ScreenHeader title="Session" onBack={onBack} />}
      >
        <EmptyState
          icon={FileQuestion}
          title={detail.loading ? "Loading session" : "Session unavailable"}
          subtitle={
            detail.error ??
            "This session could not be found or is not available to your account."
          }
        />
      </DashboardScreen>
    );
  }

  const { previousId, nextId } = getAdjacentSessionIds(
    sessionList.data,
    session.id,
  );
  const metrics = getSessionMetrics(session, role);
  const items: MetricStripItem[] = [
    {
      id: "distance",
      label: "Total distance",
      value: metrics.distanceKm.toFixed(1),
      unit: "km",
    },
    {
      id: "load",
      label: "Training load",
      value: String(metrics.trainingLoadAu),
      unit: "AU",
    },
    {
      id: "average-speed",
      label: "Average speed",
      value: metrics.averageSpeedKmh.toFixed(1),
      unit: "km/h",
    },
    {
      id: "max-speed",
      label: "Maximum speed",
      value: metrics.maxSpeedKmh.toFixed(1),
      unit: "km/h",
    },
    { id: "sprints", label: "Sprints", value: String(metrics.sprints) },
    {
      id: "high-speed",
      label: "High-speed running",
      value: String(metrics.highSpeedRunningM),
      unit: "m",
    },
    {
      id: "accelerations",
      label: "Accelerations",
      value: String(metrics.accelerations),
    },
    {
      id: "decelerations",
      label: "Decelerations",
      value: String(metrics.decelerations),
    },
    {
      id: "average-heart-rate",
      label: "Average heart rate",
      value: String(metrics.averageHeartRateBpm),
      unit: "bpm",
    },
    {
      id: "max-heart-rate",
      label: "Maximum heart rate",
      value: String(metrics.maxHeartRateBpm),
      unit: "bpm",
    },
    {
      id: "work-rest",
      label: "Work-to-rest ratio",
      value: metrics.workRestRatio,
    },
  ];

  return (
    <DashboardScreen
      header={
        <ScreenHeader
          title={session.name}
          subtitle={role === "coach" ? "Team session" : "Your session"}
          onBack={onBack}
        />
      }
    >
      <VStack space="2xl" className="pt-2">
        <Text size="sm" className="text-muted-foreground">
          {formatSessionDate(session.startsAt)} · {formatSessionTime(session.startsAt)} · {Math.round(getSessionDurationMinutes(session))} min · {session.venue}
        </Text>
        <ButtonGroup flexDirection="row" space="sm" className="w-full">
          <Button
            variant="outline"
            size="lg"
            className="min-h-12 flex-1"
            isDisabled={!previousId}
            onPress={() => previousId && onNavigate(previousId)}
            accessibilityLabel={
              previousId ? "Previous session" : "Previous session unavailable"
            }
            accessibilityState={{ disabled: !previousId }}
          >
            <ButtonIcon as={ArrowLeftIcon} />
            <ButtonText>Previous</ButtonText>
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="min-h-12 flex-1"
            isDisabled={!nextId}
            onPress={() => nextId && onNavigate(nextId)}
            accessibilityLabel={
              nextId ? "Next session" : "Next session unavailable"
            }
            accessibilityState={{ disabled: !nextId }}
          >
            <ButtonText>Next</ButtonText>
            <ButtonIcon as={ArrowRightIcon} />
          </Button>
        </ButtonGroup>

        <SettingsGroup title="Session details">
          <InfoRow
            icon={CalendarDays}
            label="Date"
            value={formatSessionDate(session.startsAt)}
          />
          <InfoRow
            icon={Clock3}
            label="Start"
            value={formatSessionTime(session.startsAt)}
          />
          <InfoRow
            icon={Clock3}
            label="End"
            value={formatSessionTime(session.endsAt)}
          />
          <InfoRow
            icon={Clock3}
            label="Duration"
            value={String(Math.round(getSessionDurationMinutes(session)))}
            valueSuffix="min"
          />
          <InfoRow label="Session type" value={session.type} />
          <InfoRow icon={MapPin} label="Venue" value={session.venue} />
          <InfoRow icon={UserRound} label="Coach" value={session.coach} />
          {role === "coach" ? (
            <InfoRow
              icon={Users}
              label="Attendance"
              value={`${session.attendance.present}/${session.attendance.expected}`}
            />
          ) : null}
        </SettingsGroup>

        <FootballPitchHeatmap session={session} />
        <VStack space="md">
          <Text size="lg" bold className="text-foreground">
            Soccer metrics
          </Text>
          <MetricStrip items={items} />
        </VStack>
        <Text size="xs" className="text-center text-muted-foreground">
          SSP SportTracker session · synced telemetry
        </Text>
      </VStack>
    </DashboardScreen>
  );
}
