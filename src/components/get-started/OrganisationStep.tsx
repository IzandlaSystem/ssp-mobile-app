import { useState, useMemo } from "react";
import { Building2, Lock, Mail, ChevronDown } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Modal, ModalBackdrop, ModalContent, ModalBody, ModalFooter, ModalCloseButton, ModalHeader } from "@/components/ui/modal";
import {
  Select,
  SelectTrigger,
  SelectInput,
  SelectIcon,
  SelectPortal,
  SelectBackdrop,
  SelectContent,
  SelectDragIndicator,
  SelectDragIndicatorWrapper,
  SelectItem,
} from "@/components/ui/select";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";
import { Alert, AlertText } from "@/components/ui/alert";

import type { Organisation } from "../../app/get-started";
import { FadeIn } from "./motion";

type OrganisationStepProps = {
  organisations: Organisation[];
  onSelect: (organisation: Organisation) => void;
};

export function OrganisationStep({ organisations, onSelect }: OrganisationStepProps) {
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [blockedOrg, setBlockedOrg] = useState<Organisation | null>(null);

  const selectedOrg = useMemo(
    () => organisations.find((o) => o.id === selectedId),
    [organisations, selectedId]
  );

  const handleContinue = () => {
    if (!selectedOrg) return;
    if (!selectedOrg.openJoin) {
      setBlockedOrg(selectedOrg);
      return;
    }
    onSelect(selectedOrg);
  };

  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="sm">
          <Box className="h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Icon as={Building2} size="lg" className="text-primary" />
          </Box>
          <Heading size="xl" className="text-foreground">
            Select your organisation
          </Heading>
          <Text size="md" className="text-muted-foreground">
            Choose a team or club from the preview list. Closed organisations
            require an invitation from their administrator.
          </Text>
        </VStack>
      </FadeIn>

      <FadeIn delay={0.06}>
        <VStack space="md">
          <Select
            selectedValue={selectedId}
            onValueChange={(value) => setSelectedId(value)}
          >
            <SelectTrigger
              variant="outline"
              size="lg"
              className="min-h-12 w-full bg-card"
            >
              <SelectInput placeholder="Search or select organisation" />
              <SelectIcon as={ChevronDown} className="mr-3" />
            </SelectTrigger>
            <SelectPortal>
              <SelectBackdrop />
              <SelectContent>
                <SelectDragIndicatorWrapper>
                  <SelectDragIndicator />
                </SelectDragIndicatorWrapper>
                {organisations.map((org) => (
                  <SelectItem
                    key={org.id}
                    label={`${org.name} ${org.openJoin ? "" : "(invite only)"}`}
                    value={org.id}
                  />
                ))}
              </SelectContent>
            </SelectPortal>
          </Select>

          {selectedOrg && !selectedOrg.openJoin && (
            <Alert variant="destructive" className="items-center">
              <Icon as={Lock} size="sm" className="mt-0.5" />
              <AlertText>
                {selectedOrg.name} does not allow open joins. You will need to contact them for an invite.
              </AlertText>
            </Alert>
          )}
        </VStack>
      </FadeIn>

      <Box style={{ flex: 1 }} />

      <FadeIn delay={0.12}>
        <Button
          variant="default"
          size="lg"
          onPress={handleContinue}
          isDisabled={!selectedOrg}
        >
          <ButtonText>Continue</ButtonText>
        </Button>
      </FadeIn>

      <Modal
        isOpen={blockedOrg !== null}
        onClose={() => setBlockedOrg(null)}
        size="sm"
      >
        <ModalBackdrop />
        <ModalContent>
          <ModalHeader>
            <HStack space="sm" className="items-center">
              <Icon as={Lock} size="lg" className="text-destructive" />
              <Heading size="md" className="text-foreground">
                Organisation requires invite
              </Heading>
            </HStack>
            <ModalCloseButton />
          </ModalHeader>
          <ModalBody>
            <VStack space="sm">
              <Text className="text-foreground">
                {blockedOrg?.name} does not allow players to join without an invite.
              </Text>
              <Text className="text-muted-foreground">
                Contact the organisation to be added to their roster:
              </Text>
              <HStack space="sm" className="items-center">
                <Icon as={Mail} size="sm" className="text-primary" />
                <Text className="font-semibold text-foreground">
                  {blockedOrg?.contactEmail ?? "the organisation admin"}
                </Text>
              </HStack>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button
              variant="outline"
              className="min-h-12"
              onPress={() => setBlockedOrg(null)}
            >
              <ButtonText>Choose another</ButtonText>
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </VStack>
  );
}
