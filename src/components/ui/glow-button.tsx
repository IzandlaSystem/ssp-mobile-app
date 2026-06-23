// src/components/ui/glow-button.tsx

import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { C, S } from '../../constants/theme';

type Variant = 'primary' | 'secondary' | 'danger';

export function GlowButton({
    title,
    variant = 'primary',
    onPress,
    disabled,
}: {
    title: string;
    variant?: Variant;
    onPress: () => void;
    disabled?: boolean;
}) {
    const isPrimary = variant === 'primary';
    const isDanger = variant === 'danger';
    return (
        <TouchableOpacity
            style={[
                styles.btn,
                isPrimary && styles.primary,
                isDanger && styles.danger,
                !isPrimary && !isDanger && styles.secondary,
                disabled && styles.disabled,
            ]}
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.7}
        >
            <Text style={[styles.text, isPrimary ? styles.primaryText : styles.secondaryText]}>
                {title}
            </Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    btn: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: S.radius, alignItems: 'center' },
    primary: { backgroundColor: C.accent },
    secondary: { backgroundColor: 'transparent', borderWidth: S.border, borderColor: C.accent },
    danger: { backgroundColor: C.error },
    disabled: { opacity: 0.5 },
    text: { fontSize: 16, fontWeight: '700', fontFamily: 'Inter' },
    primaryText: { color: C.background },
    secondaryText: { color: C.accent },
});
