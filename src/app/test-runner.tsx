// src/app/test-runner.tsx

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AccordionSection } from '../components/ui/accordion-section';
import { ConnectionBar } from '../components/ui/connection-bar';
import { GlowButton } from '../components/ui/glow-button';
import { StatusBadge } from '../components/ui/status-badge';
import { C, F, S, STATUS_COLORS } from '../constants/theme';
import { bleManager } from '../services/ble';
import { createAgpsInjectTests, createConnectionTests, createDeviceStatusTests, createDfuControlTests, createSessionControlTests } from '../services/testCases';
import { useTestRunner } from '../services/testRunner';
import { CATEGORY_LABELS, CATEGORY_ORDER, TestCategory, TestResult } from '../types';

// ── Test Item ───────────────────────────────────────────────

function TestItem({ result }: { result: TestResult }) {
    const [expanded, setExpanded] = useState(false);
    const c = STATUS_COLORS[result.status] ?? C.textMuted;
    const icon = result.status === 'running' ? 'loading' : result.status === 'passed' ? 'check-circle' : result.status === 'failed' ? 'close-circle' : result.status === 'skipped' ? 'alert-circle' : 'circle-outline';

    return (
        <TouchableOpacity style={styles.testItem} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
            <View style={styles.testHeader}>
                <View style={styles.testLeft}>
                    <MaterialCommunityIcons name={icon as any} size={14} color={c} />
                    <View style={styles.testInfo}>
                        <Text style={styles.testName}>{result.testId} · {result.name}</Text>
                        <Text style={styles.testMsg} numberOfLines={expanded ? undefined : 1}>{result.message}</Text>
                    </View>
                </View>
                <View style={styles.testRight}>
                    <StatusBadge status={result.status} />
                    {result.durationMs > 0 && <Text style={styles.duration}>{(result.durationMs / 1000).toFixed(1)}s</Text>}
                </View>
            </View>
            {expanded && (result.rawHex || result.expectedValue || result.actualValue || result.errorDetails) && (
                <View style={styles.expanded}>
                    {result.rawHex && <View style={styles.detailRow}><Text style={styles.detailLabel}>RAW</Text><Text style={styles.detailMono}>{result.rawHex}</Text></View>}
                    {result.expectedValue && <View style={styles.detailRow}><Text style={styles.detailLabel}>EXPECTED</Text><Text style={styles.detailVal}>{result.expectedValue}</Text></View>}
                    {result.actualValue && <View style={styles.detailRow}><Text style={styles.detailLabel}>ACTUAL</Text><Text style={[styles.detailVal, { color: result.status === 'failed' ? C.error : C.text }]}>{result.actualValue}</Text></View>}
                    {result.errorDetails && <View style={styles.detailRow}><Text style={styles.detailLabel}>ERROR</Text><Text style={[styles.detailMono, { color: C.error }]}>{result.errorDetails}</Text></View>}
                </View>
            )}
        </TouchableOpacity>
    );
}

// ── Main Screen ─────────────────────────────────────────────

export default function TestRunnerScreen() {
    const runner = useTestRunner(bleManager);
    const [dfuConfirmed, setDfuConfirmed] = useState(false);

    // Register tests once on mount
    useEffect(() => {
        runner.registerTests(createConnectionTests(bleManager));
        runner.registerTests(createDeviceStatusTests(bleManager));
        runner.registerTests(createSessionControlTests(bleManager));
        runner.registerTests(createAgpsInjectTests(bleManager));
        runner.registerTests(createDfuControlTests(bleManager));
    }, []);

    const getCategoryResults = (category: TestCategory): TestResult[] =>
        Object.values(runner.results).filter(r => r.category === category);

    const handleCategory = (category: TestCategory) => {
        if (category === 'dfu-control' && !dfuConfirmed) {
            Alert.alert(
                'DFU Mode Warning',
                'DFU tests will put the device into firmware update mode. The device will disconnect and require a physical reset.\n\nRun DFU tests last, after all other categories.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Run DFU Tests', style: 'destructive', onPress: () => { setDfuConfirmed(true); runner.runCategory(category); } },
                ]
            );
            return;
        }
        runner.runCategory(category);
    };

    return (
        <View style={styles.container}>
            <Text style={styles.heading}>Test Runner</Text>
            <ConnectionBar />

            {/* Controls */}
            <View style={styles.controls}>
                <GlowButton
                    title={runner.isRunning ? 'Running...' : 'Run All Tests'}
                    onPress={runner.runAll}
                    disabled={runner.isRunning}
                />
                {runner.isRunning && (
                    <GlowButton title="Stop" variant="danger" onPress={runner.stop} />
                )}
            </View>

            {/* Progress */}
            {runner.suiteProgress.total > 0 && (
                <View style={styles.progress}>
                    <Text style={styles.progressText}>
                        {runner.suiteProgress.passed}/{runner.suiteProgress.total} passed
                        {runner.suiteProgress.failed > 0 && ` · ${runner.suiteProgress.failed} failed`}
                        {runner.suiteProgress.skipped > 0 && ` · ${runner.suiteProgress.skipped} skipped`}
                    </Text>
                    <TouchableOpacity onPress={runner.clearResults}>
                        <Text style={styles.clearText}>Clear</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Current test */}
            {runner.currentTestId && (
                <Text style={styles.current}>Running: {runner.currentTestId}</Text>
            )}

            {/* Categories */}
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
                {CATEGORY_ORDER.map(cat => {
                    const results = getCategoryResults(cat);
                    const passed = results.filter(r => r.status === 'passed').length;
                    const failed = results.filter(r => r.status === 'failed').length;
                    const badge = results.length > 0 ? `${passed}/${results.length}${failed > 0 ? ' ⚠' : ''}` : `${results.length} tests`;
                    return (
                        <AccordionSection key={cat} title={CATEGORY_LABELS[cat]} badge={badge} defaultExpanded>
                            <GlowButton
                                title={runner.isRunning ? 'Running...' : `Run ${CATEGORY_LABELS[cat]} Tests`}
                                variant="secondary"
                                onPress={() => handleCategory(cat)}
                                disabled={runner.isRunning}
                            />
                            <View style={{ height: 8 }} />
                            {results.map(r => <TestItem key={r.testId} result={r} />)}
                        </AccordionSection>
                    );
                })}

                {/* DFU Warning */}
                <View style={styles.dfuWarning}>
                    <MaterialCommunityIcons name="alert" size={14} color={C.error} />
                    <Text style={styles.dfuText}>DFU tests disconnect the device and require a physical reset. Run these last.</Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
    heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
    controls: { flexDirection: 'row', paddingHorizontal: S.lg, gap: S.sm, marginBottom: S.sm },
    progress: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: S.lg, paddingVertical: S.sm, paddingHorizontal: S.md, backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, marginBottom: S.sm },
    progressText: { fontFamily: 'Inter', fontSize: 13, color: C.textSecondary },
    clearText: { fontFamily: 'Inter', fontSize: 13, fontWeight: '600', color: C.accent },
    current: { paddingHorizontal: S.lg, fontSize: 12, color: C.accent, fontFamily: 'Inter', marginBottom: S.xs },
    scroll: { flex: 1 },
    scrollContent: { paddingHorizontal: S.lg, paddingBottom: 40 },
    testItem: { borderTopWidth: S.border, borderTopColor: 'rgba(255,255,255,0.05)' },
    testHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 10 },
    testLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    testInfo: { flex: 1 },
    testName: { fontFamily: 'Inter', fontSize: 13, fontWeight: '500', color: C.text },
    testMsg: { fontFamily: 'Inter', fontSize: 11, color: C.textSecondary, marginTop: 2 },
    testRight: { alignItems: 'flex-end', gap: 4 },
    duration: { fontFamily: 'Inter', fontSize: 10, color: C.textMuted },
    expanded: { backgroundColor: 'rgba(0,0,0,0.3)', padding: 10, borderRadius: S.radius, marginBottom: 6 },
    detailRow: { marginBottom: 6 },
    detailLabel: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', marginBottom: 2 },
    detailVal: { fontFamily: 'Inter', fontSize: 12, color: C.text },
    detailMono: { fontFamily: 'Courier', fontSize: 11, color: C.textSecondary },
    dfuWarning: { flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: 'rgba(255,59,48,0.1)', borderWidth: S.border, borderColor: 'rgba(255,59,48,0.3)', borderRadius: S.radius, padding: S.md, marginTop: S.xs },
    dfuText: { fontFamily: 'Inter', fontSize: 12, color: C.error, flex: 1 },
});
