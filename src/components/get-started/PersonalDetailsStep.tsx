import { useState, useCallback } from "react";
import { Calendar, MapPin, User } from "lucide-react-native";

import { Box } from "@/components/ui/box";
import { Button, ButtonText } from "@/components/ui/button";
import {
  FormControl,
  FormControlLabel,
  FormControlLabelText,
  FormControlError,
  FormControlErrorText,
} from "@/components/ui/form-control";
import { Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import {
  DateTimePicker,
  DateTimePickerTrigger,
} from "@/components/ui/date-time-picker";
import { Input, InputField, InputIcon, InputSlot } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import type { GetStartedData } from "../../app/get-started";
import { FadeIn } from "./motion";

type PersonalDetailsStepProps = {
  value: GetStartedData["personal"];
  onNext: (value: GetStartedData["personal"]) => void;
};

function isValid(value: GetStartedData["personal"]): boolean {
  return value.name.trim().length > 0 && value.surname.trim().length > 0 && value.location.trim().length > 0;
}

function formatDateInput(text: string): string {
  // Strip anything that is not a digit or slash, then auto-format as DD/MM/YYYY.
  const digits = text.replace(/[^0-9]/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseSouthAfricanDate(text: string): Date | undefined {
  const match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return undefined;
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day) ||
    date > new Date()
  ) {
    return undefined;
  }
  return date;
}

export function PersonalDetailsStep({ value, onNext }: PersonalDetailsStepProps) {
  const [form, setForm] = useState(value);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [dobText, setDobText] = useState(
    value.dateOfBirth ? value.dateOfBirth.toLocaleDateString() : ""
  );

  const update = useCallback(
    (key: keyof typeof form, val: (typeof form)[keyof typeof form]) => {
      setForm((prev) => ({ ...prev, [key]: val }));
    },
    []
  );

  const blur = useCallback((key: string) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }, []);

  const handleNext = () => {
    if (!isValid(form) || !form.dateOfBirth) {
      setTouched({ name: true, surname: true, dateOfBirth: true, location: true });
      return;
    }
    onNext(form);
  };

  return (
    <VStack space="xl" style={{ flex: 1 }}>
      <FadeIn>
        <VStack space="xs" className="items-center">
          <Box className="items-center justify-center rounded-3xl bg-primary/10 p-5">
            <Icon as={User} size="xl" className="h-12 w-12 text-primary" />
          </Box>
          <Heading size="xl" className="text-center text-foreground">
            Personal details
          </Heading>
          <Text size="md" className="text-center text-muted-foreground">
            Let us know who you are so your profile is ready.
          </Text>
        </VStack>
      </FadeIn>

      <VStack space="md">
        <FormControl isInvalid={touched.name && form.name.trim().length === 0}>
          <FormControlLabel>
            <FormControlLabelText className="text-foreground">Name</FormControlLabelText>
          </FormControlLabel>
          <Input>
            <InputSlot>
              <InputIcon as={User} className="text-muted-foreground" />
            </InputSlot>
            <InputField
              value={form.name}
              onChangeText={(text) => update("name", text)}
              onBlur={() => blur("name")}
              placeholder="e.g. Siya"
              autoComplete="given-name"
              textContentType="givenName"
            />
          </Input>
          <FormControlError>
            <FormControlErrorText>Please enter your name.</FormControlErrorText>
          </FormControlError>
        </FormControl>

        <FormControl isInvalid={touched.surname && form.surname.trim().length === 0}>
          <FormControlLabel>
            <FormControlLabelText className="text-foreground">Surname</FormControlLabelText>
          </FormControlLabel>
          <Input>
            <InputSlot>
              <InputIcon as={User} className="text-muted-foreground" />
            </InputSlot>
            <InputField
              value={form.surname}
              onChangeText={(text) => update("surname", text)}
              onBlur={() => blur("surname")}
              placeholder="e.g. Kolisi"
              autoComplete="family-name"
              textContentType="familyName"
            />
          </Input>
          <FormControlError>
            <FormControlErrorText>Please enter your surname.</FormControlErrorText>
          </FormControlError>
        </FormControl>

        <FormControl isInvalid={touched.dateOfBirth && !form.dateOfBirth}>
          <FormControlLabel>
            <FormControlLabelText className="text-foreground">Date of birth</FormControlLabelText>
          </FormControlLabel>
          <DateTimePicker
            mode="date"
            value={form.dateOfBirth}
            onChange={(date: Date | undefined) => update("dateOfBirth", date)}
            maximumDate={new Date()}
            placeholder="Select your date of birth"
          >
            <DateTimePickerTrigger>
              <Input>
                <InputSlot>
                  <InputIcon as={Calendar} className="text-muted-foreground" />
                </InputSlot>
                <InputField
                  placeholder="Select your date of birth"
                  value={form.dateOfBirth ? form.dateOfBirth.toLocaleDateString() : ""}
                  editable={false}
                  onBlur={() => blur("dateOfBirth")}
                />
              </Input>
            </DateTimePickerTrigger>
          </DateTimePicker>
          <FormControlError>
            <FormControlErrorText>Please select your date of birth.</FormControlErrorText>
          </FormControlError>
        </FormControl>

        <FormControl isInvalid={touched.location && form.location.trim().length === 0}>
          <FormControlLabel>
            <FormControlLabelText className="text-foreground">Where are you from?</FormControlLabelText>
          </FormControlLabel>
          <Input>
            <InputSlot>
              <InputIcon as={MapPin} className="text-muted-foreground" />
            </InputSlot>
            <InputField
              value={form.location}
              onChangeText={(text) => update("location", text)}
              onBlur={() => blur("location")}
              placeholder="e.g. Cape Town, South Africa"
            />
          </Input>
          <FormControlError>
            <FormControlErrorText>Please enter where you are from.</FormControlErrorText>
          </FormControlError>
        </FormControl>
      </VStack>

      <Box style={{ flex: 1 }} />

      <FadeIn delay={0.06}>
        <Button variant="default" size="lg" onPress={handleNext} isDisabled={!isValid(form)}>
          <ButtonText>Next</ButtonText>
        </Button>
      </FadeIn>
    </VStack>
  );
}
