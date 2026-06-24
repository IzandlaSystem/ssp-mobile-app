/// <reference types="node" />
// src/services/ble.tsx

import React, { createContext, useCallback, useContext, useState } from 'react';
import { Platform } from 'react-native';
import { BleManager } from 'react-native-ble-plx';
import {
    BleState,
    CHAR_LIVE_DATA,
    CHAR_SESSION_CONTROL,
    CHAR_SESSION_DATA_STREAM,
    CHAR_SESSION_LIST,
    DiscoveredDevice,
    LIVE_DATA_START,
    LIVE_DATA_STOP,
    LiveGpsFix,
    LiveImuSample,
    SESSION_CMD_DELETE,
    SESSION_CMD_STREAM,
    SessionDataPoint,
    SessionListEntry,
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
}

const BleContext = createContext<BleContextValue | null>(null);

export function BleProvider({ children }: { children: React.ReactNode }) {
    const [isScanning, setIsScanning] = useState(false);
    const [devices, setDevices] = useState<DiscoveredDevice[]>([]);
    const [connectedDevice, setConnectedDevice] = useState<any>(null);
    const [rssi, setRssi] = useState<number | null>(null);

    onDeviceDiscovered = useCallback((d: DiscoveredDevice) => {
        setDevices(prev => {
            const idx = prev.findIndex(x => x.id === d.id);
            if (idx >= 0) {
                const next = [...prev];
                next[idx] = d;
                return next;
            }
            return [...prev, d];
        });
    }, []);

    onDisconnected = useCallback(() => {
        setConnectedDevice(null);
        setRssi(null);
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

    return (
        <BleContext.Provider
            value={{
                isScanning,
                devices,
                connectedDevice,
                isConnected: connectedDevice !== null,
                rssi,
                startScan,
                stopScan,
                connectToDevice,
                disconnect,
            }}
        >
            {children}
        </BleContext.Provider>
    );
}

export function useBle() {
    const ctx = useContext(BleContext);
    if (!ctx) throw new Error('useBle must be used within BleProvider');
    return ctx;
}