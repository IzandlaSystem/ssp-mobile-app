import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ConnectionBar } from '../components/ui/connection-bar';
import { StatusBadge } from '../components/ui/status-badge';
import { C, F, S } from '../constants/theme';
import { bleManager, useBle } from '../services/ble';
import { SessionDataPoint, SessionListEntry } from '../types';

interface DisplaySession extends SessionListEntry {
    isStreaming?: boolean;
}

const ERROR_MESSAGES: Record<number, string> = {
    0x01: 'Session not found on device.',
    0x02: 'Device storage read error.',
    0x03: 'Another stream is already in progress.',
    0x04: 'Session has no data points.',
};

function formatDuration(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
    return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
}

function formatDateTime(unixTimestamp: number): string {
    const date = new Date(unixTimestamp * 1000);
    return date.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function sportName(sport: number): string {
    const names: Record<number, string> = {
        0: 'Unknown',
        1: 'Running',
        2: 'Cycling',
        3: 'Walking',
        4: 'Hiking',
    };
    return names[sport] ?? `Sport ${sport}`;
}

export default function HistoryScreen() {
    const { isConnected } = useBle();
    const [sessions, setSessions] = useState<DisplaySession[]>([]);
    const [expandedId, setExpandedId] = useState<number | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [streamedPoints, setStreamedPoints] = useState<SessionDataPoint[]>([]);
    const [streamStatus, setStreamStatus] = useState<'idle' | 'streaming' | 'complete' | 'error'>('idle');
    const [streamError, setStreamError] = useState<string | null>(null);

    const loadSessions = async () => {
        if (!isConnected) return;
        try {
            const list = await bleManager.readSessionList();
            setSessions(list);
        } catch (e: any) {
            Alert.alert('Session List Error', e.message ?? 'Failed to read session list');
        }
    };

    useEffect(() => {
        if (!isConnected) {
            setSessions([]);
            return;
        }
        loadSessions();
        let sub: { remove: () => void } | null = null;
        try {
            sub = bleManager.monitorSessionList((list) => {
                setSessions(list);
            });
        } catch { /* device may not be ready */ }
        return () => { sub?.remove(); };
    }, [isConnected]);

    const onRefresh = async () => {
        setRefreshing(true);
        await loadSessions();
        setRefreshing(false);
    };

    const handleDelete = (sessionId: number) => {
        Alert.alert(
            'Delete Session',
            `Delete session ${sessionId}? This cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        if (!isConnected) return;
                        try {
                            await bleManager.deleteSession(sessionId);
                        } catch (e: any) {
                            Alert.alert('Delete Failed', e.message ?? 'Failed to delete session');
                        }
                    },
                },
            ]
        );
    };

    const handleStream = async (sessionId: number) => {
        if (!isConnected) return;
        setExpandedId(sessionId);
        setStreamedPoints([]);
        setStreamStatus('streaming');
        setStreamError(null);

        let sub: { remove: () => void } | null = null;
        try {
            sub = bleManager.monitorSessionStream((event) => {
                if (event.type === 'data') {
                    setStreamedPoints((prev) => [...prev, ...event.points]);
                } else if (event.type === 'complete') {
                    setStreamStatus('complete');
                    sub?.remove();
                } else if (event.type === 'error') {
                    setStreamStatus('error');
                    setStreamError(ERROR_MESSAGES[event.code] ?? `Stream error (code ${event.code})`);
                    sub?.remove();
                }
            });
            await bleManager.requestSessionStream(sessionId);
        } catch (e: any) {
            setStreamStatus('error');
            setStreamError(e.message ?? 'Failed to start stream');
            sub?.remove();
        }
    };

    const renderSessionDetails = (session: DisplaySession) => {
        if (expandedId !== session.sessionId) return null;

        return (
            <View style={styles.sessionDetails}>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Session ID</Text>
                    <Text style={styles.detailValue}>{session.sessionId}</Text>
                </View>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Sport</Text>
                    <Text style={styles.detailValue}>{sportName(session.sport)}</Text>
                </View>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Data Points</Text>
                    <Text style={styles.detailValue}>{session.pointCount.toLocaleString()}</Text>
                </View>
                <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>CRC16</Text>
                    <Text style={styles.detailValue}>{session.crc16.toString(16).toUpperCase().padStart(4, '0')}</Text>
                </View>

                <View style={styles.actionRow}>
                    <TouchableOpacity
                        style={[styles.actionButton, styles.streamButton, session.isStreaming && styles.actionButtonDisabled]}
                        onPress={() => handleStream(session.sessionId)}
                        disabled={session.isStreaming || streamStatus === 'streaming'}
                    >
                        {streamStatus === 'streaming' ? (
                            <ActivityIndicator size="small" color={C.background} />
                        ) : (
                            <>
                                <MaterialCommunityIcons name="download" size={14} color={C.background} />
                                <Text style={styles.actionButtonText}>Stream Data</Text>
                            </>
                        )}
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.actionButton, styles.deleteButton]}
                        onPress={() => handleDelete(session.sessionId)}
                    >
                        <MaterialCommunityIcons name="trash-can-outline" size={14} color={C.error} />
                        <Text style={[styles.actionButtonText, styles.deleteButtonText]}>Delete</Text>
                    </TouchableOpacity>
                </View>

                {streamStatus === 'streaming' && (
                    <View style={styles.streamProgress}>
                        <ActivityIndicator size="small" color={C.accent} />
                        <Text style={styles.streamProgressText}>Streaming session data…</Text>
                    </View>
                )}

                {streamStatus === 'error' && (
                    <View style={styles.errorBox}>
                        <MaterialCommunityIcons name="alert-circle" size={16} color={C.error} />
                        <Text style={styles.errorText}>{streamError}</Text>
                    </View>
                )}

                {streamStatus === 'complete' && streamedPoints.length > 0 && (
                    <View style={styles.pointsPreview}>
                        <Text style={styles.pointsPreviewTitle}>Received {streamedPoints.length.toLocaleString()} points</Text>
                        {streamedPoints.slice(0, 3).map((pt, idx) => (
                            <View key={idx} style={styles.pointRow}>
                                <Text style={styles.pointText}>
                                    {new Date(pt.timestampMs).toLocaleTimeString()} · {pt.accelMagnitude.toFixed(2)} m/s²
                                </Text>
                                <Text style={styles.pointSubtext}>
                                    {pt.lat.toFixed(6)}, {pt.lng.toFixed(6)} · {pt.alt.toFixed(1)}m · {pt.speed.toFixed(1)}m/s
                                </Text>
                            </View>
                        ))}
                        {streamedPoints.length > 3 && (
                            <Text style={styles.pointMore}>…and {streamedPoints.length - 3} more</Text>
                        )}
                    </View>
                )}
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>Session History</Text>
            <ConnectionBar />

            <FlatList
                data={sessions}
                keyExtractor={(s) => s.sessionId.toString()}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <MaterialCommunityIcons name="history" size={48} color={C.textMuted} />
                        <Text style={styles.emptyText}>
                            {isConnected ? 'No sessions stored on device' : 'Connect to device to view sessions'}
                        </Text>
                    </View>
                }
                renderItem={({ item: s }) => (
                    <TouchableOpacity
                        style={styles.sessionItem}
                        onPress={() => setExpandedId(expandedId === s.sessionId ? null : s.sessionId)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.sessionHeader}>
                            <View>
                                <Text style={styles.sessionDate}>{formatDateTime(s.startTimeUtc)}</Text>
                                <Text style={styles.sessionDuration}>{formatDuration(s.durationS)}</Text>
                            </View>
                            <StatusBadge status={s.pointCount > 0 ? 'synced' : 'pending'} />
                        </View>
                        {renderSessionDetails(s)}
                    </TouchableOpacity>
                )}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
    heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
    list: { paddingHorizontal: S.lg, paddingBottom: 40 },
    sessionItem: { backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, padding: S.md, marginBottom: S.sm },
    sessionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    sessionDate: { fontFamily: 'Inter', fontSize: 15, fontWeight: '600', color: C.text },
    sessionDuration: { fontFamily: 'Inter', fontSize: 13, color: C.textSecondary, marginTop: 2, fontVariant: ['tabular-nums'] },
    sessionDetails: { marginTop: S.md, paddingTop: S.md, borderTopWidth: S.border, borderTopColor: C.accentMuted, gap: S.xs },
    detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
    detailLabel: { fontFamily: 'Inter', fontSize: 12, color: C.textMuted, textTransform: 'uppercase' },
    detailValue: { fontFamily: 'Inter', fontSize: 13, color: C.text, fontVariant: ['tabular-nums'] },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: S.md, paddingTop: 100 },
    emptyText: { fontFamily: 'Inter', fontSize: 14, color: C.textMuted, textAlign: 'center', paddingHorizontal: S.lg },

    actionRow: { flexDirection: 'row', gap: S.sm, marginTop: S.md },
    actionButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: S.md, borderRadius: S.radius, flex: 1 },
    actionButtonDisabled: { opacity: 0.6 },
    streamButton: { backgroundColor: C.accent },
    deleteButton: { backgroundColor: C.surfaceRaised, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    actionButtonText: { fontFamily: 'Inter', fontSize: 12, fontWeight: '700', color: C.background },
    deleteButtonText: { color: C.error },

    streamProgress: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: S.md, padding: S.md, backgroundColor: 'rgba(0,229,255,0.06)', borderRadius: S.radius },
    streamProgressText: { fontFamily: 'Inter', fontSize: 12, color: C.accent },

    errorBox: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: S.md, padding: S.md, backgroundColor: 'rgba(255,82,82,0.08)', borderRadius: S.radius },
    errorText: { fontFamily: 'Inter', fontSize: 12, color: C.error, flex: 1 },

    pointsPreview: { marginTop: S.md, padding: S.md, backgroundColor: C.surfaceRaised, borderRadius: S.radius },
    pointsPreviewTitle: { fontFamily: 'Inter', fontSize: 12, fontWeight: '700', color: C.text, marginBottom: S.sm },
    pointRow: { marginBottom: S.xs },
    pointText: { fontFamily: 'Inter', fontSize: 12, color: C.text },
    pointSubtext: { fontFamily: 'Inter', fontSize: 11, color: C.textSecondary, marginTop: 1 },
    pointMore: { fontFamily: 'Inter', fontSize: 11, color: C.textMuted, marginTop: S.xs },
});
