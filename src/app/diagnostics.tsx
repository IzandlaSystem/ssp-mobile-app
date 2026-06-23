import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AccordionSection } from '../components/ui/accordion-section';
import { ConnectionBar } from '../components/ui/connection-bar';
import { DataCard } from '../components/ui/data-card';
import { GlowButton } from '../components/ui/glow-button';
import { TechnicalChip } from '../components/ui/technical-chip';
import { C, F, S } from '../constants/theme';
import { useBle } from '../services/ble';

export default function DiagnosticsScreen() {
    const { isConnected } = useBle();

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>Diagnostics</Text>
            <ConnectionBar />

            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
                {/* System Info */}
                <AccordionSection title="System Info" badge="OK" defaultExpanded>
                    <View style={styles.cardGrid}>
                        <DataCard label="Firmware" value="v1.2.0" />
                        <DataCard label="Hardware" value="Rev B" />
                        <DataCard label="Uptime" value="12h" />
                        <DataCard label="Battery Health" value="98%" trend="stable" />
                    </View>
                </AccordionSection>

                {/* BLE Stats */}
                <AccordionSection title="BLE Statistics" badge="ACTIVE" defaultExpanded={false}>
                    <View style={styles.cardGrid}>
                        <DataCard label="Packets Sent" value="1,247" />
                        <DataCard label="Packets Recv" value="1,189" />
                        <DataCard label="Retransmits" value="23" trend="down" />
                        <DataCard label="RSSI Avg" value="-58" unit="dBm" />
                    </View>
                    <View style={styles.sectionFooter}>
                        <TechnicalChip label="MTU: 247" active />
                        <TechnicalChip label="Interval: 30ms" />
                    </View>
                </AccordionSection>

                {/* Error Log */}
                <AccordionSection title="Error Log" badge="2 NEW" defaultExpanded={false}>
                    {[
                        { time: '08:15:22', level: 'WARN', msg: 'RSSI dropped below -80 dBm' },
                        { time: '07:52:10', level: 'INFO', msg: 'MTU renegotiated to 185' },
                        { time: '07:30:01', level: 'ERROR', msg: 'GATT write timeout on AGPS char' },
                    ].map((entry, i) => (
                        <View key={i} style={styles.logItem}>
                            <Text style={styles.logTime}>{entry.time}</Text>
                            <TechnicalChip label={entry.level} active={entry.level === 'ERROR'} />
                            <Text style={styles.logMsg}>{entry.msg}</Text>
                        </View>
                    ))}
                </AccordionSection>

                {/* Export */}
                <GlowButton title="Export Diagnostics" variant="secondary" onPress={() => { }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
    heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: S.lg, paddingBottom: 40, gap: S.sm },
    cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, marginBottom: S.sm },
    sectionFooter: { flexDirection: 'row', gap: S.sm, marginTop: S.sm },
    logItem: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingVertical: S.xs, borderBottomWidth: S.border, borderBottomColor: C.accentMuted },
    logTime: { fontFamily: 'Courier', fontSize: 11, color: C.textMuted },
    logMsg: { fontFamily: 'Inter', fontSize: 12, color: C.textSecondary, flex: 1 },
});
