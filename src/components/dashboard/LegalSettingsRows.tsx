import { Linking } from "react-native";
import { FileText, Trash2 } from "lucide-react-native";

import { SettingsRow } from "./SettingsRow";

const PRIVACY_URL = "https://izandla.co.za/privacy";
const DELETE_ACCOUNT_URL = "https://izandla.co.za/delete-account";

export function LegalSettingsRows() {
  return <>
    <SettingsRow icon={FileText} label="Privacy policy" onPress={() => void Linking.openURL(PRIVACY_URL)} />
    <SettingsRow icon={Trash2} label="Delete account" onPress={() => void Linking.openURL(DELETE_ACCOUNT_URL)} />
  </>;
}
