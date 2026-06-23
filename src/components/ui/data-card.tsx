// src/components/ui/data-card.tsx

import { StyleSheet, Text, View } from 'react-native';
import { C, S } from '../../constants/theme';

export function DataCard({
    label,
    value,
    unit,
    trend,
}: {
    label: string;
    value: string | number;
    unit?: string;
    trend?: 'up' | 'down' | 'stable';
}) {
    return (
        <View style={styles.card}>
            <Text style={styles.label}>{label}</Text>
            <View style={styles.row}>
                <Text style={styles.value}>{value}</Text>
                {unit && <Text style={styles.unit}>{unit}</Text>}
            </View>
            {trend && (
                <Text style={[styles.trend, trend === 'up' ? styles.up : trend === 'down' ? styles.down : styles.stable]}>
                    {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '●'}
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: C.surface,
        borderRadius: S.radius,
        borderWidth: S.border,
        borderColor: C.accentMuted,
        padding: S.lg,
        minWidth: 140,
    },
    label: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
    row: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
    value: { fontFamily: 'Inter', fontSize: 32, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
    unit: { fontFamily: 'Inter', fontSize: 14, fontWeight: '500', color: C.textSecondary },
    trend: { fontFamily: 'Inter', fontSize: 12, marginTop: 4 },
    up: { color: C.success },
    down: { color: C.error },
    stable: { color: C.textMuted },
});
