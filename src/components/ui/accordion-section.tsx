// src/components/ui/accordion-section.tsx

import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { C, S } from '../../constants/theme';

export function AccordionSection({
    title,
    badge,
    children,
    defaultExpanded = true,
}: {
    title: string;
    badge?: string;
    children: React.ReactNode;
    defaultExpanded?: boolean;
}) {
    const [expanded, setExpanded] = useState(defaultExpanded);
    return (
        <View style={styles.container}>
            <TouchableOpacity style={styles.header} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
                <View style={styles.headerLeft}>
                    <MaterialCommunityIcons name={expanded ? 'chevron-down' : 'chevron-right'} size={14} color={C.textSecondary} />
                    <Text style={styles.title}>{title}</Text>
                </View>
                {badge && <Text style={styles.badge}>{badge}</Text>}
            </TouchableOpacity>
            {expanded && <View style={styles.body}>{children}</View>}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, marginBottom: S.md, overflow: 'hidden' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontFamily: 'Inter', fontSize: 15, fontWeight: '600', color: C.text },
    badge: { fontFamily: 'Inter', fontSize: 13, color: C.textSecondary },
    body: { paddingHorizontal: 14, paddingBottom: 14 },
});
