// src/app/tracking.tsx

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConnectionBar } from '../components/ui/connection-bar';
import { GlowButton } from '../components/ui/glow-button';
import { C, F, S } from '../constants/theme';
import { bleManager, useBle } from '../services/ble';
import {
    APP_STATE_NAMES,
    CHAR_DEVICE_STATUS,
    CHAR_SESSION_CONTROL,
    GNSS_STATE_NAMES,
    LiveGpsFix,
    LiveImuSample
} from '../types';

// ─── Mini Components ──────────────────────────────────────────────────────────

function SectionHeader({ title, icon, badge, active }: {
    title: string;
    icon: string;
    badge?: string;
    active?: boolean;
}) {
    return (
        <View style={sh.row}>
            <MaterialCommunityIcons name={icon as any} size={14} color={active ? C.accent : C.textMuted} />
            <Text style={sh.title}>{title}</Text>
            {badge && (
                <View style={[sh.badge, active && sh.badgeActive]}>
                    <Text style={[sh.badgeText, active && sh.badgeTextActive]}>{badge}</Text>
                </View>
            )}
        </View>
    );
}

const sh = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: S.md },
    title: { fontFamily: 'Inter', fontSize: 11, fontWeight: '600', letterSpacing: 1.2, color: C.textMuted, textTransform: 'uppercase', flex: 1 },
    badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 2, backgroundColor: C.surfaceRaised, borderWidth: 1, borderColor: C.accentMuted },
    badgeActive: { backgroundColor: 'rgba(0,229,255,0.12)', borderColor: C.accent },
    badgeText: { fontFamily: 'Inter', fontSize: 9, fontWeight: '700', color: C.textMuted, letterSpacing: 0.8, textTransform: 'uppercase' },
    badgeTextActive: { color: C.accent },
});

// ─── Stat Card ─────────────────────────────────────────────────────────────

function StatCard({ label, value, unit, accent }: {
    label: string;
    value: string | number;
    unit?: string;
    accent?: boolean;
}) {
    return (
        <View style={[sc.card, accent && sc.cardAccent]}>
            <Text style={sc.label}>{label}</Text>
            <View style={sc.valueRow}>
                <Text style={[sc.value, accent && sc.valueAccent]}>{value}</Text>
                {unit && <Text style={sc.unit}>{unit}</Text>}
            </View>
        </View>
    );
}

const sc = StyleSheet.create({
    card: {
        flex: 1,
        backgroundColor: C.surface,
        borderRadius: S.radius,
        borderWidth: S.border,
        borderColor: 'rgba(255,255,255,0.06)',
        padding: S.lg,
        minWidth: 0,
    },
    cardAccent: {
        borderColor: C.accentMuted,
        backgroundColor: 'rgba(0,229,255,0.04)',
    },
    label: { fontFamily: 'Inter', fontSize: 9, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
    valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
    value: { fontFamily: 'Inter', fontSize: 28, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'], lineHeight: 32 },
    valueAccent: { color: C.accent },
    unit: { fontFamily: 'Inter', fontSize: 12, fontWeight: '500', color: C.textSecondary },
});

// ─── IMU Row ───────────────────────────────────────────────────────────────

function AxisRow({ axis, value, unit }: { axis: string; value: string; unit: string }) {
    return (
        <View style={ar.row}>
            <View style={ar.axisTag}>
                <Text style={ar.axisText}>{axis}</Text>
            </View>
            <View style={ar.barBg}>
                <View style={[ar.barFill, { width: value === '—' ? '0%' : '50%' }]} />
            </View>
            <Text style={ar.value}>{value}</Text>
            <Text style={ar.unit}>{unit}</Text>
        </View>
    );
}

const ar = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginBottom: 6 },
    axisTag: { width: 16, height: 16, borderRadius: 2, backgroundColor: C.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
    axisText: { fontFamily: 'Inter', fontSize: 9, fontWeight: '700', color: C.accent, letterSpacing: 0.5 },
    barBg: { flex: 1, height: 3, backgroundColor: C.surfaceRaised, borderRadius: 2, overflow: 'hidden' },
    barFill: { height: '100%', backgroundColor: C.accent, borderRadius: 2, opacity: 0.6 },
    value: { fontFamily: 'Inter', fontSize: 13, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'], minWidth: 50, textAlign: 'right' },
    unit: { fontFamily: 'Inter', fontSize: 11, color: C.textMuted, minWidth: 32 },
});

// ─── GPS Coordinate Row ────────────────────────────────────────────────────

function GpsRow({ label, value, unit }: { label: string; value: string; unit: string }) {
    return (
        <View style={gr.row}>
            <Text style={gr.label}>{label}</Text>
            <Text style={gr.value}>{value}</Text>
            <Text style={gr.unit}>{unit}</Text>
        </View>
    );
}

const gr = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'baseline', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)', gap: S.sm },
    label: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', letterSpacing: 0.8, width: 80 },
    value: { flex: 1, fontFamily: 'Inter', fontSize: 16, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] },
    unit: { fontFamily: 'Inter', fontSize: 11, color: C.textSecondary },
});

// ─── Section Container ─────────────────────────────────────────────────────

function Section({ children, style }: { children: React.ReactNode; style?: object }) {
    return <View style={[sec.box, style]}>{children}</View>;
}

const sec = StyleSheet.create({
    box: { backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: 'rgba(255,255,255,0.06)', padding: S.lg, marginBottom: S.md },
});

// ─── Main Screen ────────────────────────────────────────────────────────────

export default function TrackingScreen() {
    const { isConnected } = useBle();
    const insets = useSafeAreaInsets();
    const [battery, setBattery] = useState<number | null>(null);
    const [appState, setAppState] = useState<number | null>(null);
    const [gnssState, setGnssState] = useState<number | null>(null);
    const [sessionId, setSessionId] = useState<number | null>(null);
    const [sessionActive, setSessionActive] = useState(false);
    const [log, setLog] = useState<string[]>([]);
    const [logExpanded, setLogExpanded] = useState(false);
    const statusSubRef = useRef<{ remove: () => void } | null>(null);
    const liveSubRef = useRef<{ remove: () => void } | null>(null);

    const [imuData, setImuData] = useState<LiveImuSample | null>(null);
    const [gpsData, setGpsData] = useState<LiveGpsFix | null>(null);

    const hasGps = gpsData?.fixValid ?? false;
    const mapRegion = hasGps
        ? { latitude: gpsData!.lat, longitude: gpsData!.lng, latitudeDelta: 0.005, longitudeDelta: 0.005 }
        : { latitude: -25.7479, longitude: 28.2293, latitudeDelta: 0.05, longitudeDelta: 0.05 };

    useEffect(() => {
        if (!isConnected) return;
        try {
            const sub = bleManager.monitorCharacteristic(CHAR_DEVICE_STATUS, (data: Uint8Array) => {
                if (data.length >= 8) {
                    setBattery(data[0]);
                    setGnssState(data[1]);
                    setAppState(data[2]);
                    const sessionId = (data[7] << 24) | (data[6] << 16) | (data[5] << 8) | data[4];
                    setSessionId(sessionId);
                    const hex = Array.from(data).map(b => b.toString(16).padStart(2, '0')).join(' ');
                    setLog(prev => [`[${new Date().toLocaleTimeString()}] ${hex}`, ...prev].slice(0, 50));
                }
            });
            statusSubRef.current = sub;
        } catch { /* device may not be ready */ }
        return () => { statusSubRef.current?.remove(); };
    }, [isConnected]);

    useEffect(() => {
        if (!isConnected) return;
        let mounted = true;
        (async () => {
            try {
                await bleManager.startLiveData();
                if (!mounted) return;
                const sub = bleManager.monitorLiveData((event) => {
                    if (event.type === 'imu') {
                        setImuData(event.sample);
                    } else if (event.type === 'gps') {
                        setGpsData(event.fix);
                    }
                });
                liveSubRef.current = sub;
            } catch (e: any) {
                setLog(prev => [`[ERROR] Live data: ${e.message}`, ...prev].slice(0, 50));
            }
        })();
        return () => {
            mounted = false;
            liveSubRef.current?.remove();
            if (isConnected) {
                bleManager.stopLiveData().catch(() => { /* ignore */ });
            }
        };
    }, [isConnected]);

    const sendCommand = async (cmd: number) => {
        try {
            await bleManager.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([cmd]));
            setSessionActive(cmd === 0x01);
        } catch (e: any) {
            setLog(prev => [`[ERROR] ${e.message}`, ...prev].slice(0, 50));
        }
    };

    const DASH = '—';

    const sessionIdStr = sessionId !== null ? sessionId.toString() : DASH;

    const batteryColor = battery !== null
        ? battery < 20 ? C.error : battery < 50 ? C.warning : C.success
        : C.textMuted;

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}
            showsVerticalScrollIndicator={false}
        >
            {/* ── Header ─────────────────────────────────────────── */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.eyebrow}>SSP COMPANION</Text>
                    <Text style={styles.heading}>Live Tracking</Text>
                </View>
                <View style={[styles.sessionPill, sessionActive && styles.sessionPillActive]}>
                    <View style={[styles.dot, { backgroundColor: sessionActive ? C.success : C.textMuted }]} />
                    <Text style={[styles.sessionLabel, sessionActive && styles.sessionLabelActive]}>
                        {sessionActive ? 'ACTIVE' : 'IDLE'}
                    </Text>
                </View>
            </View>

            <ConnectionBar />

            {/* ── Session Controls ────────────────────────────────── */}
            <View style={styles.buttonRow}>
                <GlowButton
                    title="START SESSION"
                    onPress={() => sendCommand(0x01)}
                    disabled={sessionActive || !isConnected}
                />
                <GlowButton
                    title="STOP"
                    variant="danger"
                    onPress={() => sendCommand(0x02)}
                    disabled={!sessionActive || !isConnected}
                />
            </View>

            {/* ── Device Status Row ───────────────────────────────── */}
            <Section>
                <SectionHeader title="Device Status" icon="chip" />
                <View style={styles.statusGrid}>
                    {/* Battery */}
                    <View style={styles.statusItem}>
                        <MaterialCommunityIcons
                            name={battery !== null && battery < 20 ? 'battery-low' : 'battery'}
                            size={18}
                            color={batteryColor}
                        />
                        <View>
                            <Text style={styles.statusLabel}>BATTERY</Text>
                            <Text style={[styles.statusValue, { color: batteryColor }]}>
                                {battery !== null ? `${battery}%` : DASH}
                            </Text>
                        </View>
                    </View>
                    {/* App State */}
                    <View style={styles.statusItem}>
                        <MaterialCommunityIcons name="state-machine" size={18} color={C.textSecondary} />
                        <View>
                            <Text style={styles.statusLabel}>APP STATE</Text>
                            <Text style={styles.statusValue}>
                                {appState !== null ? (APP_STATE_NAMES[appState] ?? appState) : DASH}
                            </Text>
                        </View>
                    </View>
                    {/* GNSS */}
                    <View style={styles.statusItem}>
                        <MaterialCommunityIcons
                            name="satellite-variant"
                            size={18}
                            color={gnssState === 2 ? C.success : C.textSecondary}
                        />
                        <View>
                            <Text style={styles.statusLabel}>GNSS</Text>
                            <Text style={[styles.statusValue, { color: gnssState === 2 ? C.success : C.text }]}>
                                {gnssState !== null ? (GNSS_STATE_NAMES[gnssState] ?? gnssState) : DASH}
                            </Text>
                        </View>
                    </View>
                    {/* Session ID */}
                    <View style={styles.statusItem}>
                        <MaterialCommunityIcons name="identifier" size={18} color={C.textSecondary} />
                        <View>
                            <Text style={styles.statusLabel}>SESSION ID</Text>
                            <Text style={styles.statusValue}>{sessionIdStr}</Text>
                        </View>
                    </View>
                </View>
            </Section>

            {/* ── Statistics Dashboard ─────────────────────────────── */}
            <Section>
                <SectionHeader
                    title="Statistics Dashboard"
                    icon="chart-line"
                    badge={gpsData ? 'LIVE' : 'AWAITING'}
                    active={!!gpsData}
                />
                {/* Row 1 */}
                <View style={styles.statRow}>
                    <StatCard
                        label="Speed"
                        value={gpsData ? (gpsData.speed * 3.6).toFixed(1) : DASH}
                        unit="km/h"
                        accent
                    />
                    <StatCard label="Distance" value={DASH} unit="km" />
                </View>
                {/* Row 2 */}
                <View style={[styles.statRow, { marginTop: S.sm }]}>
                    <StatCard
                        label="Acceleration"
                        value={imuData ? (Math.sqrt(imuData.accelX ** 2 + imuData.accelY ** 2 + imuData.accelZ ** 2) / 1000 * 9.80665).toFixed(2) : DASH}
                        unit="m/s²"
                    />
                    <StatCard label="Orientation" value={DASH} unit="°" />
                    <StatCard label="Elapsed" value={DASH} unit="h:m:s" />
                </View>
            </Section>

            {/* ── GPS & Map ────────────────────────────────────────── */}
            <Section>
                <SectionHeader
                    title="GPS Coordinates"
                    icon="map-marker-radius"
                    badge={hasGps ? 'FIX' : 'NO FIX'}
                    active={hasGps}
                />

                {/* Map */}
                {Platform.OS !== 'web' && (
                    <View style={styles.mapContainer}>
                        <MapView
                            style={styles.map}
                            provider={PROVIDER_DEFAULT}
                            region={mapRegion}
                            customMapStyle={darkMapStyle}
                            scrollEnabled={false}
                            zoomEnabled={false}
                            rotateEnabled={false}
                            pitchEnabled={false}
                        >
                            {hasGps && gpsData && (
                                <Marker
                                    coordinate={{ latitude: gpsData.lat, longitude: gpsData.lng }}
                                    anchor={{ x: 0.5, y: 0.5 }}
                                >
                                    <View style={styles.markerOuter}>
                                        <View style={styles.markerInner} />
                                    </View>
                                </Marker>
                            )}
                        </MapView>
                        {!hasGps && (
                            <View style={styles.mapOverlay}>
                                <MaterialCommunityIcons name="satellite-variant" size={24} color={C.textMuted} />
                                <Text style={styles.mapOverlayText}>Waiting for GPS fix...</Text>
                            </View>
                        )}
                    </View>
                )}

                {/* Coordinate Data */}
                <View style={{ marginTop: S.md }}>
                    <GpsRow label="Latitude" value={gpsData?.lat.toFixed(6) ?? DASH} unit="°N" />
                    <GpsRow label="Longitude" value={gpsData?.lng.toFixed(6) ?? DASH} unit="°E" />
                    <GpsRow label="Altitude" value={gpsData?.alt.toFixed(1) ?? DASH} unit="m" />
                    <GpsRow label="Satellites" value={gpsData ? `${gpsData.satellites}` : DASH} unit="" />
                </View>
            </Section>

            {/* ── IMU Sensors ──────────────────────────────────────── */}
            <Section>
                <SectionHeader
                    title="IMU Sensors"
                    icon="rotate-3d-variant"
                    badge={imuData ? 'LIVE' : 'AWAITING'}
                    active={!!imuData}
                />

                <Text style={styles.imuGroupLabel}>ACCELEROMETER</Text>
                <AxisRow
                    axis="X"
                    value={imuData ? (imuData.accelX / 1000 * 9.80665).toFixed(2) : DASH}
                    unit="m/s²"
                />
                <AxisRow
                    axis="Y"
                    value={imuData ? (imuData.accelY / 1000 * 9.80665).toFixed(2) : DASH}
                    unit="m/s²"
                />
                <AxisRow
                    axis="Z"
                    value={imuData ? (imuData.accelZ / 1000 * 9.80665).toFixed(2) : DASH}
                    unit="m/s²"
                />

                <Text style={[styles.imuGroupLabel, { marginTop: S.md }]}>GYROSCOPE</Text>
                <AxisRow
                    axis="X"
                    value={imuData ? (imuData.gyroX / 1000).toFixed(2) : DASH}
                    unit="°/s"
                />
                <AxisRow
                    axis="Y"
                    value={imuData ? (imuData.gyroY / 1000).toFixed(2) : DASH}
                    unit="°/s"
                />
                <AxisRow
                    axis="Z"
                    value={imuData ? (imuData.gyroZ / 1000).toFixed(2) : DASH}
                    unit="°/s"
                />
            </Section>

            {/* ── Notification Log ──────────────────────────────────── */}
            <View style={styles.logSection}>
                <Pressable style={styles.logHeader} onPress={() => setLogExpanded(e => !e)}>
                    <SectionHeader title="Notification Log" icon="console" />
                    <MaterialCommunityIcons
                        name={logExpanded ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={C.textMuted}
                        style={{ marginTop: -S.md }}
                    />
                </Pressable>
                {logExpanded && (
                    <ScrollView style={styles.logScroll} nestedScrollEnabled>
                        {log.map((entry, i) => (
                            <Text key={i} style={styles.logEntry}>{entry}</Text>
                        ))}
                        {log.length === 0 && (
                            <Text style={styles.logEmpty}>Waiting for notifications...</Text>
                        )}
                    </ScrollView>
                )}
            </View>
        </ScrollView>
    );
}

// ─── Dark Map Style ──────────────────────────────────────────────────────────

const darkMapStyle = [
    { elementType: 'geometry', stylers: [{ color: '#0A0A0B' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#5A6474' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#0A0A0B' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#14171F' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1C202B' }] },
    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#1C202B' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0A0F1A' }] },
    { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#0D0F15' }] },
    { featureType: 'poi', stylers: [{ visibility: 'off' }] },
    { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background },
    content: { paddingHorizontal: S.lg, gap: 0 },

    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: S.lg },
    eyebrow: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.accent, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 2 },
    heading: { ...F.headline, color: C.text },

    sessionPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: S.md, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: C.surfaceRaised },
    sessionPillActive: { borderColor: 'rgba(163,255,0,0.4)', backgroundColor: 'rgba(163,255,0,0.08)' },
    dot: { width: 6, height: 6, borderRadius: 3 },
    sessionLabel: { fontFamily: 'Inter', fontSize: 10, fontWeight: '700', color: C.textMuted, letterSpacing: 1 },
    sessionLabelActive: { color: C.success },

    buttonRow: { flexDirection: 'row', gap: S.sm, marginBottom: S.md },

    // Device status
    statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.md },
    statusItem: { flexDirection: 'row', alignItems: 'center', gap: S.sm, width: '45%', minWidth: 130 },
    statusLabel: { fontFamily: 'Inter', fontSize: 9, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
    statusValue: { fontFamily: 'Inter', fontSize: 14, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] },

    // Stats
    statRow: { flexDirection: 'row', gap: S.sm },

    // IMU
    imuGroupLabel: { fontFamily: 'Inter', fontSize: 9, fontWeight: '700', color: C.accent, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: S.sm, opacity: 0.7 },

    // Map
    mapContainer: { borderRadius: S.radius, overflow: 'hidden', height: 200, backgroundColor: C.surfaceRaised, position: 'relative' },
    map: { width: '100%', height: '100%' },
    mapOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: S.sm, backgroundColor: 'rgba(10,10,11,0.6)' },
    mapOverlayText: { fontFamily: 'Inter', fontSize: 12, color: C.textMuted },
    markerOuter: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,229,255,0.25)', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: C.accent },
    markerInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent },

    // Log
    logSection: { backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: 'rgba(255,255,255,0.06)', padding: S.lg, marginBottom: S.md },
    logHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    logScroll: { maxHeight: 180, marginTop: S.sm },
    logEntry: { fontFamily: 'Courier', fontSize: 11, color: C.textSecondary, marginBottom: 2 },
    logEmpty: { fontFamily: 'Inter', fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 16 },
});
