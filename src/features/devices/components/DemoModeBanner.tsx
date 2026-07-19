import React from "react";
import { Info } from "lucide-react-native";

import { Alert, AlertIcon, AlertText } from "@/components/ui/alert";

type DemoModeBannerProps = {
  compact?: boolean;
};

export function DemoModeBanner({ compact = false }: DemoModeBannerProps) {
  return (
    <Alert
      action="muted"
      variant="outline"
      className={
        compact
          ? "rounded-xl border-border bg-muted py-1"
          : "rounded-xl border-border bg-muted"
      }
    >
      <AlertIcon as={Info} />
      <AlertText>
        Demo mode — Bluetooth actions are simulated in this preview.
      </AlertText>
    </Alert>
  );
}
