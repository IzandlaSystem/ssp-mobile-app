import React from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useBle } from '../services/ble';

export default function MaintenanceScreen() {
    const {
        // Existing nRF5340 DFU
        dfuState,
        dfuProgress,
        dfuStatusText,
        dfuError,
        selectedFile,
        selectFile,
        startDFU,
        cancelDFU,
        // New: chip selector + nRF9151 DFU
        selectedChip,
        selectChip,
        nrf91DfuState,
        nrf91DfuProgress,
        nrf91DfuStatusText,
        nrf91DfuError,
        nrf91SelectedFile,
        selectNrf91File,
        startNrf91DFU,
        cancelNrf91DFU,
    } = useBle();

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Maintenance</Text>
                <Text style={styles.subtitle}>Hardware health, A-GPS injection, and firmware updates</Text>
            </View>

            {/* Chip Target Selector */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Target Chip</Text>
                <View style={styles.chipSelector}>
                    <TouchableOpacity
                        style={[
                            styles.chipButton,
                            selectedChip === 'nrf5340' && styles.chipButtonActive,
                        ]}
                        onPress={() => selectChip('nrf5340')}
                    >
                        <Text style={styles.chipButtonText}>
                            nRF5340 (BLE Gateway)
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[
                            styles.chipButton,
                            selectedChip === 'nrf9151' && styles.chipButtonActive,
                        ]}
                        onPress={() => selectChip('nrf9151')}
                    >
                        <Text style={styles.chipButtonText}>
                            nRF9151 (Modem)
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            {selectedChip === 'nrf5340' && (
                <>
                    {/* DFU Trigger Reference Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>DFU Control</Text>
                        <TouchableOpacity
                            style={styles.button}
                            disabled={true}
                        >
                            <Text style={styles.buttonText}>Write 0x01 (Trigger DFU Mode)</Text>
                        </TouchableOpacity>
                        <Text style={styles.hint}>Use the Firmware Update section below for the full OTA flow.</Text>
                    </View>

                    {/* Firmware Update Section */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Firmware Update</Text>

                {/* File picker */}
                <TouchableOpacity
                    style={styles.button}
                    onPress={selectFile}
                    disabled={dfuState !== 'idle'}
                >
                    <Text style={styles.buttonText}>Select Firmware Package (.zip)</Text>
                </TouchableOpacity>

                {/* Selected file info */}
                {selectedFile && (
                    <View style={styles.fileInfo}>
                        <Text style={styles.fileText}>Selected: {selectedFile.name}</Text>
                        <Text style={styles.fileText}>
                            Size: {(selectedFile.size / 1024).toFixed(0)} KB
                        </Text>
                    </View>
                )}

                {/* Start button */}
                <TouchableOpacity
                    style={[styles.button, styles.primaryButton]}
                    onPress={startDFU}
                    disabled={!selectedFile || dfuState !== 'idle'}
                >
                    <Text style={styles.buttonText}>Start Firmware Update</Text>
                </TouchableOpacity>

                {/* Progress bar */}
                {(dfuState === 'uploading' ||
                    dfuState === 'triggering_dfu' ||
                    dfuState === 'waiting_for_reconnect') && (
                        <View style={styles.progressContainer}>
                            <Text style={styles.statusText}>Status: {dfuStatusText}</Text>
                            <View style={styles.progressBar}>
                                <View
                                    style={[styles.progressFill, { width: `${dfuProgress}%` }]}
                                />
                            </View>
                            <Text style={styles.progressText}>{dfuProgress}%</Text>
                        </View>
                    )}

                {/* Cancel button */}
                {dfuState === 'uploading' && (
                    <TouchableOpacity
                        style={[styles.button, styles.dangerButton]}
                        onPress={cancelDFU}
                    >
                        <Text style={styles.buttonText}>Cancel</Text>
                    </TouchableOpacity>
                )}

                {/* Complete message */}
                {dfuState === 'complete' && (
                    <View style={styles.successContainer}>
                        <Text style={styles.successText}>
                            ✓ Firmware update complete! Device will reboot.
                        </Text>
                    </View>
                )}

                {/* Error message */}
                {dfuState === 'error' && (
                    <View style={styles.errorContainer}>
                        <Text style={styles.errorText}>✗ {dfuError}</Text>
                        <TouchableOpacity
                            style={styles.button}
                            onPress={cancelDFU}
                        >
                            <Text style={styles.buttonText}>Dismiss</Text>
                        </TouchableOpacity>
                    </View>
                )}
                    </View>
                </>
            )}

            {selectedChip === 'nrf9151' && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                        nRF9151 Firmware Update
                    </Text>

                    {/* File picker for .bin files */}
                    <TouchableOpacity
                        style={styles.button}
                        onPress={selectNrf91File}
                        disabled={nrf91DfuState !== 'idle'}
                    >
                        <Text style={styles.buttonText}>
                            Select Firmware (.bin)
                        </Text>
                    </TouchableOpacity>

                    {/* Selected file info */}
                    {nrf91SelectedFile && (
                        <View style={styles.fileInfo}>
                            <Text style={styles.fileText}>
                                Selected: {nrf91SelectedFile.name}
                            </Text>
                            <Text style={styles.fileText}>
                                Size: {(nrf91SelectedFile.size / 1024).toFixed(0)} KB
                            </Text>
                        </View>
                    )}

                    {/* Start button */}
                    <TouchableOpacity
                        style={[styles.button, styles.primaryButton]}
                        onPress={startNrf91DFU}
                        disabled={
                            !nrf91SelectedFile ||
                            nrf91DfuState !== 'idle'
                        }
                    >
                        <Text style={styles.buttonText}>
                            Start nRF9151 Update
                        </Text>
                    </TouchableOpacity>

                    {/* Progress bar */}
                    {(nrf91DfuState === 'nrf9151_init_sent' ||
                        nrf91DfuState === 'nrf9151_transferring' ||
                        nrf91DfuState === 'nrf9151_waiting_reboot') && (
                            <View style={styles.progressContainer}>
                                <Text style={styles.statusText}>
                                    Status: {nrf91DfuStatusText}
                                </Text>
                                <View style={styles.progressBar}>
                                    <View
                                        style={[
                                            styles.progressFill,
                                            { width: `${nrf91DfuProgress}%` },
                                        ]}
                                    />
                                </View>
                                <Text style={styles.progressText}>
                                    {nrf91DfuProgress}%
                                </Text>
                            </View>
                        )}

                    {/* Cancel button */}
                    {(nrf91DfuState === 'nrf9151_init_sent' ||
                        nrf91DfuState === 'nrf9151_transferring') && (
                            <TouchableOpacity
                                style={[styles.button, styles.dangerButton]}
                                onPress={cancelNrf91DFU}
                            >
                                <Text style={styles.buttonText}>Cancel</Text>
                            </TouchableOpacity>
                        )}

                    {/* Complete message */}
                    {nrf91DfuState === 'nrf9151_complete' && (
                        <View style={styles.successContainer}>
                            <Text style={styles.successText}>
                                ✓ nRF9151 firmware update complete!
                            </Text>
                        </View>
                    )}

                    {/* Error message */}
                    {nrf91DfuState === 'nrf9151_error' && (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>
                                ✗ {nrf91DfuError}
                            </Text>
                            <TouchableOpacity
                                style={styles.button}
                                onPress={cancelNrf91DFU}
                            >
                                <Text style={styles.buttonText}>Dismiss</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f0f23',
    },
    header: {
        padding: 16,
        paddingTop: 24,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
    },
    subtitle: {
        fontSize: 14,
        color: '#a0a0a0',
        marginTop: 4,
    },
    section: {
        padding: 16,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 12,
    },
    chipSelector: {
        flexDirection: 'row',
        gap: 8,
    },
    chipButton: {
        flex: 1,
        backgroundColor: '#1a1a2e',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
    },
    chipButtonActive: {
        backgroundColor: '#0f3460',
    },
    chipButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    button: {
        backgroundColor: '#1a1a2e',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 8,
    },
    primaryButton: {
        backgroundColor: '#0f3460',
    },
    dangerButton: {
        backgroundColor: '#c0392b',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    hint: {
        color: '#a0a0a0',
        fontSize: 12,
        marginTop: 8,
    },
    fileInfo: {
        padding: 12,
        backgroundColor: '#16213e',
        borderRadius: 8,
        marginBottom: 8,
    },
    fileText: {
        color: '#a0a0a0',
        fontSize: 14,
    },
    progressContainer: {
        marginTop: 16,
    },
    statusText: {
        color: '#fff',
        fontSize: 14,
        marginBottom: 8,
    },
    progressBar: {
        height: 8,
        backgroundColor: '#1a1a2e',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: '#0f3460',
    },
    progressText: {
        color: '#a0a0a0',
        fontSize: 12,
        textAlign: 'right',
        marginTop: 4,
    },
    successContainer: {
        padding: 16,
        backgroundColor: '#1a3a2e',
        borderRadius: 8,
        marginTop: 8,
    },
    successText: {
        color: '#2ecc71',
        fontSize: 14,
    },
    errorContainer: {
        padding: 16,
        backgroundColor: '#3a1a1a',
        borderRadius: 8,
        marginTop: 8,
    },
    errorText: {
        color: '#e74c3c',
        fontSize: 14,
        marginBottom: 8,
    },
});
