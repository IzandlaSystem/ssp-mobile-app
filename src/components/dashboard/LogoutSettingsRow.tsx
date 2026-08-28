import { useRef, useState } from "react";
import { router } from "expo-router";
import { LogOut } from "lucide-react-native";

import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import {
  AlertDialog, AlertDialogBackdrop, AlertDialogBody, AlertDialogContent,
  AlertDialogFooter, AlertDialogHeader,
} from "@/components/ui/alert-dialog";
import { useDevices } from "../../features/devices";
import { clearOnboardingComplete } from "../../lib/onboarding";
import { logoutLocalSession } from "../../lib/logout";
import { clearUserRole } from "../../lib/session";
import { supabase } from "../../lib/supabase";
import { SettingsRow } from "./SettingsRow";

export function LogoutSettingsRow() {
  const { clearDeviceSession } = useDevices();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const locked = useRef(false);
  const logout = async () => {
    if (locked.current) return;
    locked.current = true;
    setLoggingOut(true);
    await logoutLocalSession({
      signOut: () => supabase.auth.signOut({ scope: "local" }),
      clearDeviceSession,
      clearUserRole,
      clearOnboardingComplete,
      navigateToAuth: () => router.replace("/auth"),
    });
  };
  return <>
    <SettingsRow icon={LogOut} label="Sign out" trailing="none" tone="destructive" onPress={() => setOpen(true)} />
    <AlertDialog isOpen={open} onClose={() => setOpen(false)}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader><Heading size="md">Sign out of SSP?</Heading></AlertDialogHeader>
        <AlertDialogBody><Text className="text-muted-foreground">Your account session will end and the active tracker will disconnect. Saved pairings remain on this phone.</Text></AlertDialogBody>
        <AlertDialogFooter>
          <Button variant="outline" onPress={() => setOpen(false)} isDisabled={loggingOut}><ButtonText>Cancel</ButtonText></Button>
          <Button variant="destructive" onPress={() => void logout()} isDisabled={loggingOut}><ButtonText>{loggingOut ? "Signing out…" : "Sign out"}</ButtonText></Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}
