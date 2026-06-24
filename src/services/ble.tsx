/// <reference types="node" />
// src/services/ble.tsx

import React, { createContext, useCallback, useContext, useState, useMemo, useEffect } from 'react';
import { Platform } from 'react-native';
import { BleManager } from 'react-native-ble-plx';
import * as DocumentPicker from 'expo-document-picker';
import * as dfuService from './dfuService';
import * as nrf91DfuService from './nrf91DfuService';
import {
    BleState,
    CHAR_LIVE_DATA,
    CHAR_SESSION_CONTROL,
    CHAR_SESSION_DATA_STREAM,
    CHAR_SESSION_LIST,
    CHAR_DFU_CONTROL,
    DiscoveredDevice,
    LIVE_DATA_START,
    LIVE_DATA_STOP,
    LiveGpsFix,
    LiveImuSample,
    SESSION_CMD_DELETE,
    SESSION_CMD_STREAM,
    SessionDataPoint,
    SessionListEntry,
    DFUState,
    SelectedFile,
} from '../types';

const manager = Platform.OS !== 'web' ? new BleManager() : null as any;

// ── bleManager singleton ────────────────────────────────────

let connectedDevice: any = null;
let currentMTU = 23;
const listeners: Map<string, any> = new Map();

export const bleManager = {
    startScan(uuids?: string[]) {
        if (!manager) return;
        manager.startDeviceScan(uuids ?? null, null, (error: any, device: any) => {
            if (error) return;
            if (device) {
                const d: DiscoveredDevice = {
                    id: device.id,
                    name: device.name ?? device.localName,
                    rssi: device.rssi ?? -100,
                    serviceUUIDs: device.serviceUUIDs ?? undefined,
                };
                onDeviceDiscovered(d);
            }
        });
    },

    stopScan() {
        if (!manager) return;
        manager.stopDeviceScan();
    },

    async connectToDevice(id: string) {
        if (!manager) throw { code: 'NOT_SUPPORTED', message: 'BLE is not supported on this platform' };
        const device = await manager.connectToDevice(id);
        await device.discoverAllServicesAndCharacteristics();
        connectedDevice = device;
        device.onDisconnected((_error: any, _d: any) => {
            connectedDevice = null;
            onDisconnected();
        });
    },


    async disconnect() {
        if (connectedDevice) {
            await connectedDevice.cancelConnection();
            connectedDevice = null;
        }
    },

    isConnected() {
        return connectedDevice !== null;
    },

    getConnectedDevice() {
        return connectedDevice;
    },

    async readCharacteristic(uuid: string) {
        if (!connectedDevice) throw { code: 'NOT_CONNECTED', message: 'No device connected' };
        const services = await connectedDevice.services();
        for (const svc of services) {
            const chars = await svc.characteristics();
            const char = chars.find((c: any) => c.uuid === uuid);
            if (char) {
                const result = await char.read();
                return result.value ? new Uint8Array(Buffer.from(result.value, 'base64')) : new Uint8Array(0);
            }
        }
        throw { code: 'CHAR_NOT_FOUND', message: `Characteristic ${uuid} not found` };
    },

    async writeCharacteristic(uuid: string, data: Uint8Array, offset = 0) {
        if (!connectedDevice) throw { code: 'NOT_CONNECTED', message: 'No device connected' };
        const services = await connectedDevice.services();
        for (const svc of services) {
            const chars = await svc.characteristics();
            const char = chars.find((c: any) => c.uuid === uuid);
            if (char) {
                const base64 = Buffer.from(data).toString('base64');
                await char.writeWithResponse(base64);
                return;
            }
        }
        throw { code: 'CHAR_NOT_FOUND', message: `Characteristic ${uuid} not found` };
    },

    monitorCharacteristic(uuid: string, callback: (data: Uint8Array) => void) {
        if (!connectedDevice) throw { code: 'NOT_CONNECTED', message: 'No device connected' };
        const sub = connectedDevice.monitorCharacteristicForService(
            '00000001-1234-5678-9ABC-DEF012345678',
            uuid,
            (error: any, char: any) => {
                if (!error && char?.value) {
                    callback(new Uint8Array(Buffer.from(char.value, 'base64')));
                }
            }
        );
        return { remove: () => sub?.remove?.() };
    },

    async requestMTU(size: number) {
        if (!connectedDevice) throw { code: 'NOT_CONNECTED', message: 'No device connected' };
        const mtu = await connectedDevice.requestMTU(size);
        currentMTU = mtu;
        return mtu;
    },

    getMTU() {
        return currentMTU;
    },

    // ── Session List (Characteristic 0x03) ────────────────────

    async readSessionList(): Promise<SessionListEntry[]> {
        const data = await this.readCharacteristic(CHAR_SESSION_LIST);
        return parseSessionList(data);
    },

    monitorSessionList(callback: (entries: SessionListEntry[]) => void) {
        return this.monitorCharacteristic(CHAR_SESSION_LIST, (data: Uint8Array) => {
            callback(parseSessionList(data));
        });
    },

    // ── Session Control (Characteristic 0x04) ─────────────────

    async requestSessionStream(sessionId: number) {
        const payload = new Uint8Array(5);
        payload[0] = SESSION_CMD_STREAM;
        const view = new DataView(payload.buffer);
        view.setUint32(1, sessionId, true);
        await this.writeCharacteristic(CHAR_SESSION_CONTROL, payload);
    },

    async deleteSession(sessionId: number) {
        const payload = new Uint8Array(5);
        payload[0] = SESSION_CMD_DELETE;
        const view = new DataView(payload.buffer);
        view.setUint32(1, sessionId, true);
        await this.writeCharacteristic(CHAR_SESSION_CONTROL, payload);
    },

    // ── Session Data Stream (Characteristic 0x05) ─────────────

    monitorSessionStream(
        callback: (event:
            | { type: 'data'; points: SessionDataPoint[] }
            | { type: 'complete' }
            | { type: 'error'; code: number }
        ) => void
    ) {
        return this.monitorCharacteristic(CHAR_SESSION_DATA_STREAM, (data: Uint8Array) => {
            if (data.length < 1) return;
            const messageType = data[0];

            if (messageType === 0xFF && data.length >= 6) {
                const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
                const errorCode = view.getUint8(5);
                callback({ type: 'error', code: errorCode });
                return;
            }

            if (messageType === 0x00) {
                callback({ type: 'complete' });
                return;
            }

            if (messageType === 0x01 && data.length >= 10) {
                const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
                const pointCount = view.getUint8(9);
                const points: SessionDataPoint[] = [];
                const pointSize = 36;
                let offset = 10;
                for (let i = 0; i < pointCount && offset + pointSize <= data.length; i++) {
                    const pv = new DataView(data.buffer, data.byteOffset + offset, pointSize);
                    points.push({
                        timestampMs: readInt64LE(pv, 0),
                        lat: pv.getFloat64(8, true),
                        lng: pv.getFloat64(16, true),
                        alt: pv.getFloat32(24, true),
                        speed: pv.getFloat32(28, true),
                        accelMagnitude: pv.getFloat32(32, true),
                        impactCount: pv.getUint16(36, true),
                        stepCountDelta: pv.getUint16(38, true),
                    });
                    offset += pointSize;
                }
                callback({ type: 'data', points });
            }
        });
    },

    // ── Live Data (Characteristic 0x08) ─────────────────────────

    async startLiveData() {
        await this.writeCharacteristic(CHAR_LIVE_DATA, new Uint8Array([LIVE_DATA_START]));
    },

    async stopLiveData() {
        await this.writeCharacteristic(CHAR_LIVE_DATA, new Uint8Array([LIVE_DATA_STOP]));
    },

    monitorLiveData(
        callback: (event:
            | { type: 'imu'; sample: LiveImuSample }
            | { type: 'gps'; fix: LiveGpsFix }
        ) => void
    ) {
        return this.monitorCharacteristic(CHAR_LIVE_DATA, (data: Uint8Array) => {
            if (data.length < 1) return;
            const dataType = data[0];
            const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

            if (dataType === 0x01 && data.length >= 21) {
                callback({
                    type: 'imu',
                    sample: {
                        accelX: view.getInt16(1, true),
                        accelY: view.getInt16(3, true),
                        accelZ: view.getInt16(5, true),
                        gyroX: view.getInt16(7, true),
                        gyroY: view.getInt16(9, true),
                        gyroZ: view.getInt16(11, true),
                        timestampMs: readInt64LE(view, 13),
                    },
                });
            } else if (dataType === 0x02 && data.length >= 43) {
                callback({
                    type: 'gps',
                    fix: {
                        lat: view.getFloat64(1, true),
                        lng: view.getFloat64(9, true),
                        alt: view.getFloat32(17, true),
                        speed: view.getFloat32(21, true),
                        heading: view.getFloat32(25, true),
                        hdop: view.getFloat32(29, true),
                        satellites: view.getUint8(33),
                        fixValid: view.getUint8(34) === 1,
                        timestampMs: readInt64LE(view, 35),
                    },
                });
            }
        });
    },
};

// ── Binary Parsing Helpers ───────────────────────────────��──

function readInt64LE(view: DataView, offset: number): number {
    const low = view.getUint32(offset, true);
    const high = view.getInt32(offset + 4, true);
    return high * 0x100000000 + low;
}

function parseSessionList(data: Uint8Array): SessionListEntry[] {
    if (data.length < 1) return [];
    const count = data[0];
    const entries: SessionListEntry[] = [];
    let offset = 1;
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    for (let i = 0; i < count && offset + 17 <= data.length; i++) {
        entries.push({
            sessionId: view.getUint32(offset, true),
            startTimeUtc: view.getUint32(offset + 4, true),
            durationS: view.getUint32(offset + 8, true),
            sport: view.getUint8(offset + 12),
            pointCount: view.getUint16(offset + 13, true),
            crc16: view.getUint16(offset + 15, true),
        });
        offset += 17;
    }
    return entries;
}

// ── Callback hooks (populated by context) ───────────────────

let onDeviceDiscovered = (_d: DiscoveredDevice) => { };
let onDisconnected = () => { };

// ── BleContext ──────────────────────────────────────────────

interface BleContextValue extends BleState {
    startScan: (uuids?: string[]) => void;
    stopScan: () => void;
    connectToDevice: (id: string) => Promise<void>;
    disconnect: () => Promise<void>;
    selectFile: () => Promise<void>;
    startDFU: () => Promise<void>;
    cancelDFU: () => void;
    selectChip: (chip: import('../types').ChipTarget) => void;
    selectNrf91File: () => Promise<void>;
    startNrf91DFU: () => Promise<void>;
    cancelNrf91DFU: () => void;
}

const BleContext = createContext<BleContextValue | null>(null);

export function BleProvider({ children }: { children: React.ReactNode }) {
    const [isScanning, setIsScanning] = useState(false);
    const [devices, setDevices] = useState<DiscoveredDevice[]>([]);
    const [connectedDevice, setConnectedDevice] = useState<any>(null);
    const [rssi, setRssi] = useState<number | null>(null);

    /* DFU state */
    const [dfuState, setDfuState] = useState<DFUState>('idle');
    const [dfuProgress, setDfuProgress] = useState(0);
    const [dfuStatusText, setDfuStatusText] = useState('');
    const [dfuError, setDfuError] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<SelectedFile | null>(null);

    /* nRF9151 DFU state */
    const [selectedChip, setSelectedChip] = useState<import('../types').ChipTarget>('nrf5340');
    const [nrf91DfuState, setNrf91DfuState] = useState<import('../types').Nrf91DfuState>('idle');
    const [nrf91DfuProgress, setNrf91DfuProgress] = useState(0);
    const [nrf91DfuStatusText, setNrf91DfuStatusText] = useState('');
    const [nrf91DfuError, setNrf91DfuError] = useState<string | null>(null);
    const [nrf91SelectedFile, setNrf91SelectedFile] = useState<SelectedFile | null>(null);

    useEffect(() => {
        onDeviceDiscovered = (d: DiscoveredDevice) => {
            setDevices(prev => {
                const idx = prev.findIndex(x => x.id === d.id);
                if (idx >= 0) {
                    const next = [...prev];
                    next[idx] = d;
                    return next;
                }
                return [...prev, d];
            });
        };

        onDisconnected = () => {
            setConnectedDevice(null);
            setRssi(null);
        };

        return () => {
            onDeviceDiscovered = (_d: DiscoveredDevice) => { };
            onDisconnected = () => { };
        };
    }, []);

    const startScan = useCallback((uuids?: string[]) => {
        setDevices([]);
        setIsScanning(true);
        bleManager.startScan(uuids);
        setTimeout(() => {
            bleManager.stopScan();
            setIsScanning(false);
        }, 10000);
    }, []);

    const stopScan = useCallback(() => {
        bleManager.stopScan();
        setIsScanning(false);
    }, []);

    const connectToDevice = useCallback(async (id: string) => {
        await bleManager.connectToDevice(id);
        const dev = bleManager.getConnectedDevice();
        setConnectedDevice(dev);
        setRssi(dev?.rssi ?? null);
    }, []);

    const disconnect = useCallback(async () => {
        await bleManager.disconnect();
        setConnectedDevice(null);
        setRssi(null);
    }, []);

    const selectChip = useCallback((chip: import('../types').ChipTarget) => {
        setSelectedChip(chip);
        // Reset both DFU states when switching targets
        setDfuState('idle');
        setDfuProgress(0);
        setDfuStatusText('');
        setDfuError(null);
        setSelectedFile(null);
        setNrf91DfuState('idle');
        setNrf91DfuProgress(0);
        setNrf91DfuStatusText('');
        setNrf91DfuError(null);
        setNrf91SelectedFile(null);
    }, []);

    const selectFile = useCallback(async () => {
        setDfuState('picking_file');
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/zip',
                copyToCacheDirectory: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const file = result.assets[0];
                if (!file.name.toLowerCase().endsWith('.zip')) {
                    setDfuError('Please select a .zip firmware package');
                    setDfuState('error');
                    return;
                }
                setSelectedFile({
                    name: file.name,
                    size: file.size ?? 0,
                    uri: file.uri,
                });
                setDfuError(null);
                setDfuState('idle');
            } else {
                setDfuState('idle');
            }
        } catch {
            setDfuError('Failed to pick file');
            setDfuState('error');
        }
    }, []);

    const selectNrf91File = useCallback(async () => {
        setNrf91DfuState('nrf9151_picking_file');
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/octet-stream',
                copyToCacheDirectory: true,
            });

            if (!result.canceled && result.assets && result.assets.length > 0) {
                const file = result.assets[0];
                if (!file.name.toLowerCase().endsWith('.bin')) {
                    setNrf91DfuError('Please select a .bin firmware file');
                    setNrf91DfuState('nrf9151_error');
                    return;
                }
                setNrf91SelectedFile({
                    name: file.name,
                    size: file.size ?? 0,
                    uri: file.uri,
                });
                setNrf91DfuError(null);
                setNrf91DfuState('idle');
            } else {
                setNrf91DfuState('idle');
            }
        } catch {
            setNrf91DfuError('Failed to pick file');
            setNrf91DfuState('nrf9151_error');
        }
    }, []);

    const waitForDFUReconnect = useCallback(
        (timeoutMs: number): Promise<boolean> => {
            return new Promise((resolve) => {
                if (!manager) {
                    resolve(false);
                    return;
                }
                const timeout = setTimeout(() => {
                    manager.stopDeviceScan();
                    resolve(false);
                }, timeoutMs);

                manager.startDeviceScan(null, null, (_: any, device: any) => {
                    if (_) {
                        clearTimeout(timeout);
                        manager.stopDeviceScan();
                        resolve(false);
                        return;
                    }
                    const name = device?.name ?? device?.localName;
                    if (
                        name === 'SportTracker' ||
                        name === 'DfuTarg'
                    ) {
                        clearTimeout(timeout);
                        manager.stopDeviceScan();
                        resolve(true);
                    }
                });
            });
        },
        []
    );

    const startDFU = useCallback(async () => {
        const dev = bleManager.getConnectedDevice();
        if (!selectedFile || !dev) {
            return;
        }

        setDfuError(null);
        setDfuProgress(0);

        // Phase 1: Trigger DFU mode
        setDfuState('triggering_dfu');
        setDfuStatusText('Triggering DFU mode...');
        try {
            await bleManager.writeCharacteristic(CHAR_DFU_CONTROL, new Uint8Array([0x01]));
        } catch {
            setDfuError('Failed to write DFU trigger');
            setDfuState('error');
            return;
        }

        // Phase 2: Wait for reconnect
        setDfuState('waiting_for_reconnect');
        setDfuStatusText('Waiting for device to enter DFU mode...');
        const reconnected = await waitForDFUReconnect(30000);
        if (!reconnected) {
            setDfuError('Device did not enter DFU mode within 30 seconds');
            setDfuState('error');
            return;
        }

        // Phase 3: Upload via Nordic DFU
        setDfuState('uploading');
        setDfuStatusText('Uploading firmware...');
        await dfuService.startDFU({
            zipUri: selectedFile.uri,
            deviceId: dev.id,
            onProgress: (progress, status) => {
                setDfuProgress(progress);
                setDfuStatusText(status);
            },
            onError: (error) => {
                setDfuError(error);
                setDfuState('error');
            },
            onComplete: () => {
                setDfuState('complete');
                setDfuStatusText('Firmware update complete! Device will reboot.');
            },
        });
    }, [selectedFile, waitForDFUReconnect]);

    const cancelDFU = useCallback(() => {
        dfuService.cancelDFU();
        setDfuState('idle');
        setDfuProgress(0);
        setDfuStatusText('');
        setDfuError(null);
        setSelectedFile(null);
    }, []);

    const startNrf91DFU = useCallback(async () => {
        const dev = bleManager.getConnectedDevice();
        if (!nrf91SelectedFile || !dev) {
            return;
        }

        setNrf91DfuError(null);
        setNrf91DfuProgress(0);
        setNrf91DfuState('nrf9151_init_sent');
        setNrf91DfuStatusText('Initializing nRF9151 transfer...');

        try {
            const { imageSize, sha256Hash, sha256Prefix } =
                await nrf91DfuService.prepareNrf91Firmware(nrf91SelectedFile.uri);

            await nrf91DfuService.startNrf91DFU({
                deviceId: dev.id,
                firmwareBinUri: nrf91SelectedFile.uri,
                imageSize,
                sha256Hash,
                sha256Prefix,
                onProgress: (phase, progress, statusText) => {
                    if (phase === 'transferring') {
                        setNrf91DfuState('nrf9151_transferring');
                        setNrf91DfuProgress(progress);
                        setNrf91DfuStatusText(statusText);
                    } else if (phase === 'rebooting') {
                        setNrf91DfuState('nrf9151_waiting_reboot');
                        setNrf91DfuProgress(100);
                        setNrf91DfuStatusText(statusText);
                    } else if (phase === 'init') {
                        setNrf91DfuState('nrf9151_init_sent');
                        setNrf91DfuStatusText(statusText);
                    } else if (phase === 'writing_flash') {
                        setNrf91DfuState('nrf9151_waiting_reboot');
                        setNrf91DfuStatusText(statusText);
                    }
                },
                onError: (error) => {
                    setNrf91DfuError(error);
                    setNrf91DfuState('nrf9151_error');
                },
                onComplete: () => {
                    setNrf91DfuState('nrf9151_complete');
                    setNrf91DfuStatusText('nRF9151 update complete!');
                },
            });

            setNrf91DfuState('nrf9151_waiting_reboot');
            setNrf91DfuStatusText('Waiting for nRF9151 to reboot...');
        } catch (error) {
            setNrf91DfuError(
                error instanceof Error ? error.message : String(error)
            );
            setNrf91DfuState('nrf9151_error');
        }
    }, [nrf91SelectedFile]);

    const cancelNrf91DFU = useCallback(() => {
        nrf91DfuService.cancelNrf91DFU();
        setNrf91DfuState('idle');
        setNrf91DfuProgress(0);
        setNrf91DfuStatusText('');
        setNrf91DfuError(null);
        setNrf91SelectedFile(null);
    }, []);

    const contextValue = useMemo(() => ({
        isScanning,
        devices,
        connectedDevice,
        isConnected: connectedDevice !== null,
        rssi,
        startScan,
        stopScan,
        connectToDevice,
        disconnect,
        dfuState,
        dfuProgress,
        dfuStatusText,
        dfuError,
        selectedFile,
        selectFile,
        startDFU,
        cancelDFU,
        selectedChip,
        nrf91DfuState,
        nrf91DfuProgress,
        nrf91DfuStatusText,
        nrf91DfuError,
        nrf91SelectedFile,
        selectChip,
        selectNrf91File,
        startNrf91DFU,
        cancelNrf91DFU,
    }), [
        isScanning,
        devices,
        connectedDevice,
        rssi,
        startScan,
        stopScan,
        connectToDevice,
        disconnect,
        dfuState,
        dfuProgress,
        dfuStatusText,
        dfuError,
        selectedFile,
        selectFile,
        startDFU,
        cancelDFU,
        selectedChip,
        nrf91DfuState,
        nrf91DfuProgress,
        nrf91DfuStatusText,
        nrf91DfuError,
        nrf91SelectedFile,
        selectChip,
        selectNrf91File,
        startNrf91DFU,
        cancelNrf91DFU,
    ]);

    return (
        <BleContext.Provider value={contextValue}>
            {children}
        </BleContext.Provider>
    );
}

export function useBle() {
    const ctx = useContext(BleContext);
    if (!ctx) throw new Error('useBle must be used within BleProvider');
    return ctx;
}