import React from "react";

import {
  Avatar,
  AvatarFallbackText,
} from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { EmptyState } from "./EmptyState";
import { MessageSquareText } from "lucide-react-native";

import { formatFeedbackDate } from "./coach-feedback";
import type { CoachFeedback } from "./mock-data";

type CoachFeedbackFeedProps = {
  entries: readonly CoachFeedback[];
};

export function CoachFeedbackFeed({ entries }: CoachFeedbackFeedProps) {
  if (entries.length === 0) {
    return <EmptyState icon={MessageSquareText} title="No coach feedback yet" subtitle="Feedback will appear after your coach shares it." />;
  }
  return (
    <VStack space="md">
      <Heading size="md" className="text-foreground">
        Coach feedback
      </Heading>

      <Card accessibilityRole="list" className="rounded-2xl p-0">
        {entries.map((entry, index) => {
          const date = formatFeedbackDate(entry.createdAt);
          const context = entry.sessionContext
            ? ` Session: ${entry.sessionContext}.`
            : "";

          return (
            <React.Fragment key={entry.id}>
              {index > 0 ? <Divider /> : null}
              <HStack
                accessible
                role="listitem"
                accessibilityLabel={`${entry.coachName}. ${date}.${context} ${entry.body}`}
                space="md"
                className="items-start p-4"
              >
                <Avatar
                  accessible={false}
                  className="h-10 w-10 bg-primary/10"
                >
                  <AvatarFallbackText className="text-primary">
                    {entry.coachInitials}
                  </AvatarFallbackText>
                </Avatar>

                <VStack space="xs" className="min-w-0 flex-1">
                  <Heading size="sm" className="text-foreground">
                    {entry.coachName}
                  </Heading>
                  {entry.sessionContext ? (
                    <Text size="xs" className="text-muted-foreground">
                      {entry.sessionContext}
                    </Text>
                  ) : null}
                  <Text size="xs" className="text-muted-foreground">
                    {date}
                  </Text>
                  <Text size="sm" className="text-foreground">
                    {entry.body}
                  </Text>
                </VStack>
              </HStack>
            </React.Fragment>
          );
        })}
      </Card>
    </VStack>
  );
}
