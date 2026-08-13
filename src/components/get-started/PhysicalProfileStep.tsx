import { useState, useCallback } from "react";
import { Activity, Dumbbell, Ruler, Weight } from "lucide-react-native";
import { View } from "react-native";

import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import {
  FormControl,
  FormControlLabel,
  FormControlLabelText,
} from "@/components/ui/form-control";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { HStack } from "@/components/ui/hstack";

import type { GetStartedData } from "../../app/get-started";
import { FadeIn } from "./motion";

type PhysicalProfileStepProps = {
  value: GetStartedData["physical"];
  availableSports: string[];
  onNext: (value: GetStartedData["physical"]) => void;
};

function parseOptionalNumber(text: string): number | undefined {
  const cleaned = text.replace(/[^0-9.]/g, "");
  const value = parseFloat(cleaned);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function PhysicalProfileStep({
  value,
  availableSports,
  onNext,
}: PhysicalProfileStepProps) {
  const [height, setHeight] = useState(value.heightCm?.toString() ?? "");
  const [weight, setWeight] = useState(value.weightKg?.toString() ?? "");
  const [sports, setSports] = useState<string[]>(value.sports);

  const toggleSport = useCallback((sport: string) => {
    setSports((prev) =>
      prev.includes(sport) ? prev.filter((s) => s !== sport) : [...prev, sport]
    );
  }, []);

  const handleNext = () => {
    onNext({
      heightCm: parseOptionalNumber(height),
      weightKg: parseOptionalNumber(weight),
      sports,
    });
  };

  const canProceed = sports.length > 0;

  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="sm">
          <Box className="h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Icon as={Activity} size="lg" className="text-primary" />
          </Box>
          <Heading size="xl" className="text-foreground">
            Physical profile
          </Heading>
          <Text size="md" className="text-muted-foreground">
            Add your measurements and select the sports you play.
          </Text>
        </VStack>
      </FadeIn>

      <VStack space="md">
        <HStack space="md">
          <FormControl className="flex-1">
            <FormControlLabel>
              <FormControlLabelText className="text-foreground">
                Height (cm)
              </FormControlLabelText>
            </FormControlLabel>
            <Input className="min-h-12 bg-card">
              <InputSlot>
                <InputIcon as={Ruler} className="text-muted-foreground" />
              </InputSlot>
              <InputField
                value={height}
                onChangeText={setHeight}
                placeholder="175"
                keyboardType="numeric"
                inputMode="numeric"
                maxLength={5}
              />
            </Input>
          </FormControl>

          <FormControl className="flex-1">
            <FormControlLabel>
              <FormControlLabelText className="text-foreground">
                Weight (kg)
              </FormControlLabelText>
            </FormControlLabel>
            <Input className="min-h-12 bg-card">
              <InputSlot>
                <InputIcon as={Weight} className="text-muted-foreground" />
              </InputSlot>
              <InputField
                value={weight}
                onChangeText={setWeight}
                placeholder="70"
                keyboardType="numeric"
                inputMode="numeric"
                maxLength={5}
              />
            </Input>
          </FormControl>
        </HStack>

        <FormControl>
          <FormControlLabel>
            <FormControlLabelText className="text-foreground">
              Sports you play
            </FormControlLabelText>
          </FormControlLabel>
          <View className="flex-row flex-wrap gap-2">
            {availableSports.map((sport) => {
              const selected = sports.includes(sport);
              return (
                <Pressable
                  key={sport}
                  onPress={() => toggleSport(sport)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={sport}
                  className={`min-h-12 justify-center rounded-full border px-4 py-2 ${
                    selected
                      ? "border-primary bg-primary"
                      : "border-border bg-card"
                  }`}
                >
                  <HStack space="sm" className="items-center">
                    {selected && (
                      <Icon as={Dumbbell} size="sm" className="text-primary-foreground" />
                    )}
                    <Text
                      size="sm"
                      className={
                        selected ? "text-primary-foreground" : "text-foreground"
                      }
                    >
                      {sport}
                    </Text>
                  </HStack>
                </Pressable>
              );
            })}
          </View>
          {sports.length === 0 && (
            <Text size="xs" className="mt-2 text-destructive">
              Select at least one sport.
            </Text>
          )}
        </FormControl>
      </VStack>

      <Box style={{ flex: 1 }} />

      <FadeIn delay={0.06}>
        <Button
          variant="default"
          size="lg"
          onPress={handleNext}
          isDisabled={!canProceed}
        >
          <ButtonText>Next</ButtonText>
        </Button>
      </FadeIn>
    </VStack>
  );
}
