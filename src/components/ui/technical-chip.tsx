// src/components/ui/technical-chip.tsx

import { StyleSheet, Text, View } from 'react-native';
import { C, S } from '../../constants/theme';

export function TechnicalChip({ label, active }: { label: string; active?: boolean }) {
    return (
        <View style={[styles.chip, active && styles.active]}>
            <Text style={[styles.text, active && styles.activeText]}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    chip: {
        backgroundColor: C.surface,
        borderRadius: S.radius,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderWidth: S.border,
        borderColor: C.accentMuted,
    },
    active: { borderColor: C.accent },
    text: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
    activeText: { color: C.accent },
});
