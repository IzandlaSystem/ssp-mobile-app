// src/components/ui/status-badge.tsx

import { StyleSheet, Text, View } from 'react-native';
import { C, S, STATUS_COLORS } from '../../constants/theme';

export function StatusBadge({ status, color }: { status: string; color?: string }) {
    const c = color ?? STATUS_COLORS[status] ?? C.textMuted;
    return (
        <View style={[styles.badge, { borderColor: c }]}>
            <Text style={[styles.text, { color: c }]}>{status.toUpperCase()}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: { borderWidth: S.border, borderRadius: S.radius, paddingHorizontal: 6, paddingVertical: 2 },
    text: { fontSize: 9, fontWeight: '700', fontFamily: 'Inter' },
});
