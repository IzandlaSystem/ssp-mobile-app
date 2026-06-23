// src/app/tracking.tsx

import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AccordionSection } from '../components/ui/accordion-section';
import { ConnectionBar } from '../components/ui/connection-bar';
import { DataCard } from '../components/ui/data-card';
import { GlowButton } from '../components/ui/glow-button';
import { TechnicalChip } from '../components/ui/technical-chip';
import { C, F, S } from '../constants/theme';
import { bleManager, useBle } from '../services/ble';
import { APP_STATE_NAMES, CHAR_DEVICE_STATUS, CHAR_SESSION_CONTROL, GNSS_STATE_NAMES } from '../types';

export default function TrackingScreen() {
    const { isConnected } = useBle();
    const [battery, setBattery] = useState<number | null>(null);
    const [appState, setAppState] = useState<number | null>(null);
    const [gnssState, setGnssState] = useState<number | null>(null);
    const [uptime, setUptime] = useState<number | null>(null);
    const [sessionActive, setSessionActive] = useState(false);
    const [log, setLog] = useState<string[]>([]);
    const subRef = useRef<{ remove: () => void } | null>(null);

    useEffect(() => {
        if (!isConnected) return;
        try {
            const sub = bleManager.monitorCharacteristic(CHAR_DEVICE_STATUS, (data: Uint8Array) => {
                if (data.length >= 8) {
                    setBattery(data[0]);
                    setGnssState(data[1]);
                    setAppState(data[2]);
                    const up = (data[4] << 24) | (data[5] << 16) | (data[6] << 8) | data[7];
                    setUptime(up);
                    const hex = Array.from(data).map(b => b.toString(16).padStart(2, '0')).join(' ');
                    setLog(prev => [`[${new Date().toLocaleTimeString()}] ${hex}`, ...prev].slice(0, 50));
                }
            });
            subRef.current = sub;
        } catch { /* device may not be ready */ }
        return () => { subRef.current?.remove(); };
    }, [isConnected]);

    const sendCommand = async (cmd: number) => {
        try {
            await bleManager.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([cmd]));
            setSessionActive(cmd === 0x01);
        } catch (e: any) {
            setLog(prev => [`[ERROR] ${e.message}`, ...prev].slice(0, 50));
        }
    };

    const PLACEHOLDER = { value: '—', color: C.textMuted };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.heading}>Live Tracking</Text>
            <ConnectionBar />

            {/* Session Controls */}
            <View style={styles.controls}>
                <View style={styles.sessionRow}>
                    <TechnicalChip label={sessionActive ? 'ACTIVE' : 'IDLE'} active={sessionActive} />
                </View>
                <View style={styles.buttonRow}>
                    <GlowButton title="START (0x01)" onPress={() => sendCommand(0x01)} disabled={sessionActive || !isConnected} />
                    <GlowButton title="STOP (0x02)" variant="danger" onPress={() => sendCommand(0x02)} disabled={!sessionActive || !isConnected} />
                </View>
            </View>

            {/* Statistics Dashboard */}
            <AccordionSection title="STATISTICS DASHBOARD" badge="AWAITING" defaultExpanded={true}>
                <View style={styles.cardGrid}>
                    <DataCard label="SPEED" value={PLACEHOLDER.value} unit="km/h" />
                    <DataCard label="ACCELERATION" value={PLACEHOLDER.value} unit="m/s²" />
                    <DataCard label="ORIENTATION" value={PLACEHOLDER.value} unit="deg" />
                    <DataCard label="DISTANCE" value={PLACEHOLDER.value} unit="km" />
                    <DataCard label="ELAPSED TIME" value={PLACEHOLDER.value} unit="hh:mm:ss" />
                </View>
            </AccordionSection>

            {/* Device Status */}
            <View style={styles.cardGrid}>
                <DataCard label="Battery" value={battery ?? '--'} unit="%" trend={battery !== null && battery < 20 ? 'down' : 'stable'} />
                <DataCard label="App State" value={appState !== null ? APP_STATE_NAMES[appState] ?? appState : '--'} />
                <DataCard label="GNSS" value={gnssState !== null ? GNSS_STATE_NAMES[gnssState] ?? gnssState : '--'} />
                <DataCard label="Uptime" value={uptime !== null ? `${Math.floor(uptime / 3600)}h` : '--'} />
            </View>

            {/* IMU Sensors */}
            <AccordionSection title="IMU SENSORS" badge="AWAITING" defaultExpanded={false}>
                <View style={styles.imuGroup}>
                    <Text style={styles.imuLabel}>ACCELEROMETER</Text>
                    <View style={styles.imuRow}>
                        <DataCard label="X" value={PLACEHOLDER.value} unit="m/s²" />
                        <DataCard label="Y" value={PLACEHOLDER.value} unit="m/s²" />
                        <DataCard label="Z" value={PLACEHOLDER.value} unit="m/s²" />
                    </View>
                </View>
                <View style={styles.imuGroup}>
                    <Text style={styles.imuLabel}>GYROSCOPE</Text>
                    <View style={styles.imuRow}>
                        <DataCard label="X" value={PLACEHOLDER.value} unit="deg/s" />
                        <DataCard label="Y" value={PLACEHOLDER.value} unit="deg/s" />
                        <DataCard label="Z" value={PLACEHOLDER.value} unit="deg/s" />
                    </View>
                </View>
                <View style={styles.imuGroup}>
                    <Text style={styles.imuLabel}>MAGNETOMETER</Text>
                    <View style={styles.imuRow}>
                        <DataCard label="X" value={PLACEHOLDER.value} unit="µT" />
                        <DataCard label="Y" value={PLACEHOLDER.value} unit="µT" />
                        <DataCard label="Z" value={PLACEHOLDER.value} unit="µT" />
                    </View>
                </View>
            </AccordionSection>

            {/* GPS Coordinates */}
            <AccordionSection title="GPS COORDINATES" badge="AWAITING" defaultExpanded={false}>
                <View style={styles.cardGrid}>
                    <DataCard label="LATITUDE" value={PLACEHOLDER.value} unit="deg" />
                    <DataCard label="LONGITUDE" value={PLACEHOLDER.value} unit="deg" />
                    <DataCard label="ALTITUDE" value={PLACEHOLDER.value} unit="m" />
                </View>
            </AccordionSection>

            {/* Environmental */}
            <AccordionSection title="ENVIRONMENTAL" badge="AWAITING" defaultExpanded={false}>
                <View style={styles.cardGrid}>
                    <DataCard label="TEMPERATURE" value={PLACEHOLDER.value} unit="°C" />
                    <DataCard label="AIR PRESSURE" value={PLACEHOLDER.value} unit="hPa" />
                </View>
            </AccordionSection>

            {/* Notification Log */}
            <View style={styles.logSection}>
                <Text style={styles.logTitle}>NOTIFICATION LOG</Text>
                <ScrollView style={styles.logScroll}>
                    {log.map((entry, i) => (
                        <Text key={i} style={styles.logEntry}>{entry}</Text>
                    ))}
                    {log.length === 0 && <Text style={styles.logEmpty}>Waiting for notifications...</Text>}
                </ScrollView>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background },
    content: { paddingTop: 60, paddingBottom: S.lg },
    heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
    cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, paddingHorizontal: S.lg, marginTop: S.md },
    controls: { paddingHorizontal: S.lg, marginTop: S.lg, gap: S.sm },
    sessionRow: { flexDirection: 'row', gap: S.sm, marginBottom: S.xs },
    buttonRow: { flexDirection: 'row', gap: S.sm },
    imuGroup: { marginBottom: S.sm },
    imuLabel: { ...F.label, color: C.textSecondary, marginBottom: S.xs },
    imuRow: { flexDirection: 'row', gap: S.xs },
    logSection: { flex: 1, margin: S.lg, backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, padding: S.md },
    logTitle: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: S.sm },
    logScroll: { flex: 1 },
    logEntry: { fontFamily: 'Courier', fontSize: 11, color: C.textSecondary, marginBottom: 2 },
    logEmpty: { fontFamily: 'Inter', fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 20 },
});
