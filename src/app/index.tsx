import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { GlowButton } from '../components/ui/glow-button';
import { StatusBadge } from '../components/ui/status-badge';
import { TechnicalChip } from '../components/ui/technical-chip';
import { C, F, S } from '../constants/theme';
import { useBle } from '../services/ble';
import { SERVICE_UUID } from '../types';

export default function PairingScreen() {
  const { isScanning, devices, isConnected, connectedDevice, startScan, stopScan, connectToDevice, disconnect } = useBle();
  const [connecting, setConnecting] = useState<string | null>(null);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Device Pairing</Text>

      {/* Connection Status */}
      <View style={styles.statusBar}>
        {isConnected ? (
          <>
            <StatusBadge status="connected" />
            <Text style={styles.statusText}>{connectedDevice?.name ?? connectedDevice?.id}</Text>
            <TouchableOpacity onPress={disconnect} style={styles.disconnectBtn}>
              <Text style={styles.disconnectText}>Disconnect</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <StatusBadge status="disconnected" />
            <Text style={styles.statusText}>No device connected</Text>
          </>
        )}
      </View>

      {/* Scan Controls */}
      {!isConnected && (
        <View style={styles.controls}>
          <GlowButton
            title={isScanning ? 'Scanning...' : 'Scan for Devices'}
            onPress={isScanning ? stopScan : () => startScan([SERVICE_UUID])}
            disabled={connecting !== null}
          />
        </View>
      )}

      {/* Device List */}
      {!isConnected && devices.length > 0 && (
        <FlatList
          data={devices}
          keyExtractor={(d) => d.id}
          style={styles.list}
          renderItem={({ item: d }) => (
            <TouchableOpacity
              style={styles.deviceItem}
              onPress={() => { setConnecting(d.id); connectToDevice(d.id).finally(() => setConnecting(null)); }}
              disabled={connecting !== null}
              activeOpacity={0.7}
            >
              <View style={styles.deviceInfo}>
                <MaterialCommunityIcons name="bluetooth" size={20} color={C.accent} />
                <View>
                  <Text style={styles.deviceName}>{d.name ?? 'Unknown'}</Text>
                  <Text style={styles.deviceId}>{d.id}</Text>
                </View>
              </View>
              <View style={styles.deviceRight}>
                <Text style={styles.rssi}>{d.rssi} dBm</Text>
                {connecting === d.id ? (
                  <Text style={styles.connecting}>Connecting...</Text>
                ) : (
                  <GlowButton title="Connect" variant="secondary" onPress={() => { setConnecting(d.id); connectToDevice(d.id).finally(() => setConnecting(null)); }} />
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Empty State */}
      {!isConnected && devices.length === 0 && !isScanning && (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="magnify" size={48} color={C.textMuted} />
          <Text style={styles.emptyText}>Tap scan to find SportTracker devices</Text>
        </View>
      )}

      {/* GATT Info (shown when connected) */}
      {isConnected && (
        <ScrollView style={styles.gattSection}>
          <View style={styles.sectionHeader}>
            <TechnicalChip label="GATT Services" active />
          </View>
          <View style={styles.gattItem}>
            <Text style={styles.gattLabel}>Service</Text>
            <Text style={styles.gattValue}>{SERVICE_UUID}</Text>
          </View>
          <View style={styles.gattItem}>
            <Text style={styles.gattLabel}>MTU</Text>
            <Text style={styles.gattValue}>247 (target)</Text>
          </View>
          {['Device Status', 'Session List', 'Session Control', 'Data Stream', 'A-GPS Inject', 'DFU Control'].map((name, i) => (
            <View key={i} style={styles.gattItem}>
              <Text style={styles.gattLabel}>{name}</Text>
              <TechnicalChip label="AVAILABLE" />
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
  heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.lg },
  statusBar: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingHorizontal: S.lg, marginBottom: S.lg, paddingVertical: S.sm, backgroundColor: C.surface, borderRadius: S.radius, marginHorizontal: S.lg },
  statusText: { fontFamily: 'Inter', fontSize: 14, fontWeight: '500', color: C.text, flex: 1 },
  disconnectBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  disconnectText: { fontFamily: 'Inter', fontSize: 12, fontWeight: '600', color: C.error },
  controls: { paddingHorizontal: S.lg, marginBottom: S.lg },
  list: { flex: 1, paddingHorizontal: S.lg },
  deviceItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, padding: S.md, marginBottom: S.sm },
  deviceInfo: { flexDirection: 'row', alignItems: 'center', gap: S.sm, flex: 1 },
  deviceName: { fontFamily: 'Inter', fontSize: 15, fontWeight: '600', color: C.text },
  deviceId: { fontFamily: 'Inter', fontSize: 11, color: C.textMuted, marginTop: 2 },
  deviceRight: { alignItems: 'flex-end', gap: 4 },
  rssi: { fontFamily: 'Inter', fontSize: 12, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  connecting: { fontFamily: 'Inter', fontSize: 11, color: C.accent },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: S.md },
  emptyText: { fontFamily: 'Inter', fontSize: 14, color: C.textMuted },
  gattSection: { flex: 1, paddingHorizontal: S.lg },
  sectionHeader: { marginBottom: S.sm },
  gattItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: S.sm, borderBottomWidth: S.border, borderBottomColor: C.accentMuted },
  gattLabel: { fontFamily: 'Inter', fontSize: 13, color: C.textSecondary },
  gattValue: { fontFamily: 'Courier', fontSize: 11, color: C.textMuted },
});
