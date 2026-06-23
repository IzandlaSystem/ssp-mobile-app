import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ConnectionBar } from '../components/ui/connection-bar';
import { StatusBadge } from '../components/ui/status-badge';
import { C, F, S } from '../constants/theme';
import { useBle } from '../services/ble';

interface Session {
    id: string;
    date: string;
    duration: string;
    status: 'synced' | 'pending';
    dataPoints?: number;
    startTime?: string;
    endTime?: string;
}

const MOCK_SESSIONS: Session[] = [
    { id: '1', date: '2026-06-23', duration: '45m 12s', status: 'synced', dataPoints: 2712, startTime: '07:15', endTime: '08:00' },
    { id: '2', date: '2026-06-22', duration: '32m 08s', status: 'synced', dataPoints: 1928, startTime: '06:30', endTime: '07:02' },
    { id: '3', date: '2026-06-22', duration: '1h 05m', status: 'pending', dataPoints: 3905, startTime: '17:00', endTime: '18:05' },
];

export default function HistoryScreen() {
    const { isConnected } = useBle();
    const [sessions] = useState<Session[]>(MOCK_SESSIONS);
    const [expanded, setExpanded] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = () => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1500);
    };

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>Session History</Text>
            <ConnectionBar />

            <FlatList
                data={sessions}
                keyExtractor={(s) => s.id}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <MaterialCommunityIcons name="history" size={48} color={C.textMuted} />
                        <Text style={styles.emptyText}>No sessions synced yet</Text>
                    </View>
                }
                renderItem={({ item: s }) => (
                    <TouchableOpacity
                        style={styles.sessionItem}
                        onPress={() => setExpanded(expanded === s.id ? null : s.id)}
                        activeOpacity={0.7}
                    >
                        <View style={styles.sessionHeader}>
                            <View>
                                <Text style={styles.sessionDate}>{s.date}</Text>
                                <Text style={styles.sessionDuration}>{s.duration}</Text>
                            </View>
                            <StatusBadge status={s.status} />
                        </View>
                        {expanded === s.id && (
                            <View style={styles.sessionDetails}>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Start</Text>
                                    <Text style={styles.detailValue}>{s.startTime}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>End</Text>
                                    <Text style={styles.detailValue}>{s.endTime}</Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Text style={styles.detailLabel}>Data Points</Text>
                                    <Text style={styles.detailValue}>{s.dataPoints?.toLocaleString()}</Text>
                                </View>
                            </View>
                        )}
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
    emptyText: { fontFamily: 'Inter', fontSize: 14, color: C.textMuted },
});
