import React from "react";
import { Info } from "lucide-react-native";

import { Alert, AlertIcon, AlertText } from "@/components/ui/alert";

type DemoModeBannerProps = {
  compact?: boolean;
  visible?: boolean;
};

export function DemoModeBanner({ compact = false, visible = false }: DemoModeBannerProps) {
  if (!visible) return null;

  return (
    <Alert
      className={
        compact
          ? "rounded-xl border-border bg-muted py-1"
          : "rounded-xl border-border bg-muted"
      }
    >
      <AlertIcon as={Info} className="text-foreground" />
      <AlertText className="text-foreground">
        Demo mode — Bluetooth actions are simulated in this preview. Device inventory and actions below are simulated. Hardware connection opens the live firmware flow.
      </AlertText>
    </Alert>
  );
}
