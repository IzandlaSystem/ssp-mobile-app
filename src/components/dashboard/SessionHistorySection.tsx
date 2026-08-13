import React, { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  MapPin,
} from "lucide-react-native";

import { Badge, BadgeText } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import {
  formatSessionDate,
  formatSessionTime,
  getSessionDurationMinutes,
  sortSessionsNewestFirst,
  type MockTrainingSession,
} from "./session-history";

type SessionHistorySectionProps = {
  sessions: MockTrainingSession[];
  loading: boolean;
  error: string | null;
  onSelect: (sessionId: string) => void;
};

export function SessionHistorySection({
  sessions,
  loading,
  error,
  onSelect,
}: SessionHistorySectionProps) {
  const [expanded, setExpanded] = useState(false);
  const rows = sortSessionsNewestFirst(sessions);

  return (
    <Card className="overflow-hidden rounded-2xl p-0">
      <Pressable
        onPress={() => setExpanded((value) => !value)}
        accessibilityRole="button"
        accessibilityLabel="Recorded sessions"
        accessibilityState={{ expanded }}
        className="min-h-12 flex-row items-center justify-between px-4 py-3"
      >
        <VStack space="xs" className="flex-1">
          <Text size="lg" bold className="text-foreground">
            Sessions
          </Text>
          <Text size="sm" className="text-muted-foreground">
            {loading
              ? "Loading sessions"
              : error
                ? "Unable to load sessions"
                : `${sessions.length} recorded sessions`}
          </Text>
        </VStack>
        <Box style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }}>
          <Icon
            as={ChevronDown}
            size="md"
            className="text-muted-foreground"
          />
        </Box>
      </Pressable>

      {expanded ? (
        <VStack>
          <Divider />
          {loading ? (
            <Text size="sm" className="px-4 py-6 text-center text-muted-foreground">
              Loading sessions
            </Text>
          ) : error ? (
            <Text size="sm" className="px-4 py-6 text-center text-destructive">
              {error}
            </Text>
          ) : rows.length === 0 ? (
            <Text size="sm" className="px-4 py-6 text-center text-muted-foreground">
              No recorded sessions yet
            </Text>
          ) : rows.map((session, index) => {
            const duration = Math.round(getSessionDurationMinutes(session));
            const label = `${session.name}. ${formatSessionDate(session.startsAt)} at ${formatSessionTime(session.startsAt)}. ${duration} minutes. ${session.venue}. ${session.intensity} intensity.`;
            return (
              <VStack key={session.id}>
                <Pressable
                  onPress={() => onSelect(session.id)}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  className="min-h-12 flex-row items-center px-4 py-4"
                >
                  <VStack space="sm" className="flex-1">
                    <HStack space="sm" className="items-start justify-between">
                      <Text size="md" bold className="flex-1 text-foreground">
                        {session.name}
                      </Text>
                      <Badge variant="outline">
                        <BadgeText>{session.intensity}</BadgeText>
                      </Badge>
                    </HStack>
                    <HStack space="md" className="flex-wrap items-center">
                      <HStack space="xs" className="items-center">
                        <Icon
                          as={CalendarDays}
                          size="sm"
                          className="text-muted-foreground"
                        />
                        <Text size="xs" className="text-muted-foreground">
                          {formatSessionDate(session.startsAt)} · {formatSessionTime(session.startsAt)} · {duration} min
                        </Text>
                      </HStack>
                      <HStack space="xs" className="items-center">
                        <Icon
                          as={MapPin}
                          size="sm"
                          className="text-muted-foreground"
                        />
                        <Text size="xs" className="text-muted-foreground">
                          {session.venue}
                        </Text>
                      </HStack>
                    </HStack>
                  </VStack>
                  <Icon
                    as={ChevronRight}
                    size="md"
                    className="text-muted-foreground"
                  />
                </Pressable>
                {index < rows.length - 1 ? <Divider /> : null}
              </VStack>
            );
          })}
        </VStack>
      ) : null}
    </Card>
  );
}
