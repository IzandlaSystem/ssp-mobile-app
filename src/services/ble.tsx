/// <reference types="node" />
// src/services/ble.tsx

import React, { createContext, useCallback, useContext, useState } from 'react';
import { BleManager } from 'react-native-ble-plx';
import { Platform } from 'react-native';
import { BleState, DiscoveredDevice } from '../types';

const manager = Platform.OS !== 'web' ? new BleManager() : null as any;

// ── bleManager singleton ────────────────────────────────────

let connectedDevice: any = null;
let currentMTU = 23;
const listeners: Map<string, any> = new Map();

export const bleManager = {
    startScan(uuids?: string[]) {
        if (!manager) return;
        manager.startDeviceScan(uuids ?? null, null, (error, device) => {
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
        device.onDisconnected((_error, _d) => {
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
};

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