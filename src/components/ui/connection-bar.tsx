// src/components/ui/connection-bar.tsx

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { C, S } from '../../constants/theme';
import { useBle } from '../../services/ble';

export function ConnectionBar() {
    const { connectedDevice, isConnected, rssi } = useBle();

    if (!isConnected) {
        return (
            <View style={[styles.bar, styles.disconnected]}>
                <MaterialCommunityIcons name="bluetooth-off" size={14} color={C.error} />
                <Text style={styles.disconnectedText}>Not connected — go to Pairing</Text>
            </View>
        );
    }

    return (
        <View style={[styles.bar, styles.connected]}>
            <MaterialCommunityIcons name="bluetooth-connect" size={14} color={C.success} />
            <Text style={styles.deviceName}>{connectedDevice?.name ?? connectedDevice?.id ?? 'Device'}</Text>
            {rssi !== null && <Text style={styles.rssi}>{rssi} dBm</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: { flexDirection: 'row', alignItems: 'center', padding: S.sm, borderRadius: S.radius, gap: S.sm, marginHorizontal: S.lg, marginTop: S.sm },
    connected: { backgroundColor: C.surface },
    disconnected: { backgroundColor: 'rgba(255,59,48,0.1)', borderWidth: S.border, borderColor: 'rgba(255,59,48,0.3)' },
    deviceName: { fontFamily: 'Inter', fontSize: 13, fontWeight: '600', color: C.text },
    rssi: { fontFamily: 'Inter', fontSize: 11, color: C.textMuted, fontVariant: ['tabular-nums'] },
    disconnectedText: { fontFamily: 'Inter', fontSize: 13, color: C.error },
});
