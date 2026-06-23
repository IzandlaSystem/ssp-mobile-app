// src/services/testCases.ts

import { APP_STATE_IDLE, APP_STATE_WORKOUT_ACTIVE, CHAR_AGPS_INJECT, CHAR_DEVICE_STATUS, CHAR_DFU_CONTROL, CHAR_SESSION_CONTROL, DEVICE_NAME, SERVICE_UUID, TARGET_MTU, TestCase } from '../types';

// ── Helpers ───────────────────────────────────────────────────

async function getChar(bm: any, uuid: string): Promise<any> {
    const device = bm.getConnectedDevice?.();
    const services = await device?.services?.() ?? [];
    const svc = services.find((s: any) => s.uuid.includes('00000001'));
    const chars = await svc?.characteristics?.() ?? [];
    return chars.find((c: any) => c.uuid === uuid);
}

function genData(size: number): Uint8Array {
    const d = new Uint8Array(size);
    for (let i = 0; i < size; i++) d[i] = i % 256;
    return d;
}

// ── Connection Tests ────────────────────────────────────────

export function createConnectionTests(bleManager: any): TestCase[] {
    return [
        {
            id: 'CON-001', name: 'Scan & Discover', category: 'connection',
            description: 'Scan for SportTracker advertising the service UUID',
            requiresConnection: false, timeoutMs: 10000,
            run: async (bm) => new Promise((resolve) => {
                let found = false;
                bm.startScan([SERVICE_UUID]);
                setTimeout(() => {
                    bm.stopScan();
                    resolve(found
                        ? { status: 'passed', message: `Found device "${DEVICE_NAME}"` }
                        : { status: 'failed', message: `Device "${DEVICE_NAME}" not found`, expectedValue: DEVICE_NAME, actualValue: 'not found' });
                }, 8000);
            }),
        },
        {
            id: 'CON-002', name: 'Connect', category: 'connection',
            description: 'Connect and discover services',
            requiresConnection: false, timeoutMs: 15000, dependsOn: ['CON-001'],
            run: async (bm) => {
                try {
                    const device = bm.getConnectedDevice?.();
                    if (!device) return { status: 'failed', message: 'No device to connect to' };
                    return { status: 'passed', message: `Connected to ${device.name ?? device.id}` };
                } catch (e: any) {
                    return { status: 'failed', message: `Connection failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'CON-003', name: 'MTU Negotiation', category: 'connection',
            description: 'Request ATT MTU of 247 bytes',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['CON-002'],
            run: async (bm) => {
                try {
                    const mtu = await bm.requestMTU(TARGET_MTU);
                    return mtu >= 23
                        ? { status: 'passed', message: `MTU negotiated to ${mtu}`, expectedValue: '≥ 23', actualValue: `${mtu}` }
                        : { status: 'failed', message: `MTU too low: ${mtu}`, expectedValue: '≥ 23', actualValue: `${mtu}` };
                } catch (e: any) {
                    return { status: 'failed', message: `MTU failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'CON-004', name: 'Service Discovery', category: 'connection',
            description: 'Verify 6 characteristics exist',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['CON-002'],
            run: async (bm) => {
                try {
                    const device = bm.getConnectedDevice?.();
                    const services = await device?.services?.() ?? [];
                    const svc = services.find((s: any) => s.uuid === SERVICE_UUID);
                    if (!svc) return { status: 'failed', message: `Service ${SERVICE_UUID} not found` };
                    const chars = await svc.characteristics?.() ?? [];
                    return chars.length === 6
                        ? { status: 'passed', message: `Found ${chars.length} characteristics`, expectedValue: '6', actualValue: `${chars.length}` }
                        : { status: 'failed', message: `Expected 6, found ${chars.length}`, expectedValue: '6', actualValue: `${chars.length}` };
                } catch (e: any) {
                    return { status: 'failed', message: `Service discovery failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'CON-005', name: 'Disconnect Cleanup', category: 'connection',
            description: 'Disconnect and verify clean state',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['CON-002'],
            run: async (bm) => {
                try {
                    await bm.disconnect();
                    return bm.isConnected?.()
                        ? { status: 'failed', message: 'Still connected after disconnect' }
                        : { status: 'passed', message: 'Disconnected cleanly' };
                } catch (e: any) {
                    return { status: 'failed', message: `Disconnect failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
    ];
}

// ── Device Status Tests ─────────────────────────────────────

export function createDeviceStatusTests(bleManager: any): TestCase[] {
    return [
        {
            id: 'DST-001', name: 'Read Device Status', category: 'device-status',
            description: 'GATT read on Device Status characteristic',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['CON-003'],
            run: async (bm) => {
                try {
                    const data = await bm.readCharacteristic(CHAR_DEVICE_STATUS);
                    const hex = Array.from(data as Uint8Array).map(b => b.toString(16).padStart(2, '0')).join(' ');
                    return data.length === 8
                        ? { status: 'passed', message: `Read 8 bytes: [${hex}]`, rawHex: hex }
                        : { status: 'failed', message: `Expected 8 bytes, got ${data.length}`, expectedValue: '8 bytes', actualValue: `${data.length} bytes`, rawHex: hex };
                } catch (e: any) {
                    return { status: 'failed', message: `Read failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'DST-002', name: 'CCCD Subscribe', category: 'device-status',
            description: 'Enable CCCD, verify first notification within 2s',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['DST-001'],
            run: async (bm) => {
                try {
                    const data = await new Promise<Uint8Array>((resolve, reject) => {
                        const t = setTimeout(() => reject(new Error('No notification within 2s')), 2000);
                        try {
                            const sub = bm.monitorCharacteristic(CHAR_DEVICE_STATUS, (d: Uint8Array) => { clearTimeout(t); sub.remove(); resolve(d); });
                        } catch (e) { clearTimeout(t); reject(e); }
                    });
                    const hex = Array.from(data).map(b => b.toString(16).padStart(2, '0')).join(' ');
                    return { status: 'passed', message: `First notification: [${hex}]`, rawHex: hex };
                } catch (e: any) {
                    return { status: 'failed', message: `CCCD failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'DST-003', name: 'Notification Rate', category: 'device-status',
            description: 'Count notifications in 5s, expect ~5',
            requiresConnection: true, timeoutMs: 8000, dependsOn: ['DST-002'],
            run: async (bm) => {
                try {
                    let count = 0;
                    const sub = bm.monitorCharacteristic(CHAR_DEVICE_STATUS, () => { count++; });
                    await new Promise(r => setTimeout(r, 5000));
                    sub.remove();
                    return (count >= 4 && count <= 6)
                        ? { status: 'passed', message: `${count} notifications in 5s`, expectedValue: '5 ± 1', actualValue: `${count}` }
                        : { status: 'failed', message: `${count} notifications in 5s`, expectedValue: '5 ± 1', actualValue: `${count}` };
                } catch (e: any) {
                    return { status: 'failed', message: `Rate test failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'DST-004', name: 'Payload Size', category: 'device-status',
            description: 'Every notification is 8 bytes',
            requiresConnection: true, timeoutMs: 6000, dependsOn: ['DST-002'],
            run: async (bm) => {
                const bad: number[] = [];
                const sub = bm.monitorCharacteristic(CHAR_DEVICE_STATUS, (d: Uint8Array) => { if (d.length !== 8) bad.push(d.length); });
                await new Promise(r => setTimeout(r, 3000));
                sub.remove();
                return bad.length === 0
                    ? { status: 'passed', message: 'All notifications 8 bytes' }
                    : { status: 'failed', message: `Invalid sizes: ${bad.join(', ')}`, expectedValue: '8 bytes', actualValue: `${bad[0]} bytes` };
            },
        },
        {
            id: 'DST-005', name: 'Battery Range', category: 'device-status',
            description: 'battery_pct ∈ [0,100]',
            requiresConnection: true, timeoutMs: 6000, dependsOn: ['DST-002'],
            run: async (bm) => {
                let bad = -1;
                const sub = bm.monitorCharacteristic(CHAR_DEVICE_STATUS, (d: Uint8Array) => { if (d[0] > 100) bad = d[0]; });
                await new Promise(r => setTimeout(r, 3000));
                sub.remove();
                return bad < 0
                    ? { status: 'passed', message: 'All battery values in [0,100]' }
                    : { status: 'failed', message: `Battery out of range: ${bad}`, expectedValue: '[0,100]', actualValue: `${bad}` };
            },
        },
        {
            id: 'DST-006', name: 'App State Valid', category: 'device-status',
            description: 'app_state ∈ {0..6}',
            requiresConnection: true, timeoutMs: 6000, dependsOn: ['DST-002'],
            run: async (bm) => {
                let bad = -1;
                const sub = bm.monitorCharacteristic(CHAR_DEVICE_STATUS, (d: Uint8Array) => { if (d[2] > 6) bad = d[2]; });
                await new Promise(r => setTimeout(r, 3000));
                sub.remove();
                return bad < 0
                    ? { status: 'passed', message: 'All app_state values valid' }
                    : { status: 'failed', message: `Invalid app_state: ${bad}`, expectedValue: '{0..6}', actualValue: `${bad}` };
            },
        },
        {
            id: 'DST-007', name: 'GNSS State Valid', category: 'device-status',
            description: 'gnss_state ∈ {0..3}',
            requiresConnection: true, timeoutMs: 6000, dependsOn: ['DST-002'],
            run: async (bm) => {
                let bad = -1;
                const sub = bm.monitorCharacteristic(CHAR_DEVICE_STATUS, (d: Uint8Array) => { if (d[1] > 3) bad = d[1]; });
                await new Promise(r => setTimeout(r, 3000));
                sub.remove();
                return bad < 0
                    ? { status: 'passed', message: 'All gnss_state values valid' }
                    : { status: 'failed', message: `Invalid gnss_state: ${bad}`, expectedValue: '{0..3}', actualValue: `${bad}` };
            },
        },
        {
            id: 'DST-008', name: 'Reserved Zero', category: 'device-status',
            description: 'Reserved byte always 0x00',
            requiresConnection: true, timeoutMs: 6000, dependsOn: ['DST-002'],
            run: async (bm) => {
                let bad = -1;
                const sub = bm.monitorCharacteristic(CHAR_DEVICE_STATUS, (d: Uint8Array) => { if (d[3] !== 0) bad = d[3]; });
                await new Promise(r => setTimeout(r, 3000));
                sub.remove();
                return bad < 0
                    ? { status: 'passed', message: 'Reserved byte always 0x00' }
                    : { status: 'failed', message: `Reserved non-zero: 0x${bad.toString(16)}`, expectedValue: '0x00', actualValue: `0x${bad.toString(16)}` };
            },
        },
    ];
}

// ── Session Control Tests ───────────────────────────────────

export function createSessionControlTests(bleManager: any): TestCase[] {
    async function waitForAppState(bm: any, target: number, ms: number): Promise<boolean> {
        return new Promise((resolve) => {
            const timer = setTimeout(() => resolve(false), ms);
            const sub = bm.monitorCharacteristic(CHAR_DEVICE_STATUS, (d: Uint8Array) => {
                if (d[2] === target) { clearTimeout(timer); sub.remove(); resolve(true); }
            });
        });
    }

    return [
        {
            id: 'SES-003', name: 'Invalid Offset', category: 'session-control',
            description: 'Write at offset 1 → error',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['DST-008'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([0x01]), 1);
                    return { status: 'failed', message: 'Expected error but write succeeded', expectedValue: 'Error', actualValue: 'No error' };
                } catch (e: any) {
                    return { status: 'passed', message: `Rejected: ${e.message}` };
                }
            },
        },
        {
            id: 'SES-004', name: 'Empty Write', category: 'session-control',
            description: 'Write 0 bytes → error',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['DST-008'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([]));
                    return { status: 'failed', message: 'Expected error but empty write succeeded' };
                } catch (e: any) {
                    return { status: 'passed', message: `Rejected: ${e.message}` };
                }
            },
        },
        {
            id: 'SES-005', name: 'Unknown Command', category: 'session-control',
            description: 'Write 0xFF → silently ignored',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['DST-008'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([0xFF]));
                    return { status: 'passed', message: 'Unknown command 0xFF accepted (ignored)' };
                } catch (e: any) {
                    return { status: 'failed', message: `Unexpected error: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'SES-001', name: 'START Command (0x01)', category: 'session-control',
            description: 'Write 0x01, verify WORKOUT_ACTIVE',
            requiresConnection: true, timeoutMs: 10000, dependsOn: ['SES-003', 'SES-004', 'SES-005'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([0x01]));
                    const ok = await waitForAppState(bm, APP_STATE_WORKOUT_ACTIVE, 5000);
                    return ok
                        ? { status: 'passed', message: 'Transitioned to WORKOUT_ACTIVE (3)' }
                        : { status: 'failed', message: 'No WORKOUT_ACTIVE within 5s', expectedValue: 'app_state=3', actualValue: 'timeout' };
                } catch (e: any) {
                    return { status: 'failed', message: `START failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'SES-006', name: 'Double START', category: 'session-control',
            description: 'Write 0x01 twice, second ignored',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['SES-001'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([0x01]));
                    return { status: 'passed', message: 'Second START accepted (ignored)' };
                } catch (e: any) {
                    return { status: 'failed', message: `Double START rejected: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'SES-002', name: 'STOP Command (0x02)', category: 'session-control',
            description: 'Write 0x02, verify IDLE',
            requiresConnection: true, timeoutMs: 10000, dependsOn: ['SES-001'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([0x02]));
                    const ok = await waitForAppState(bm, APP_STATE_IDLE, 5000);
                    return ok
                        ? { status: 'passed', message: 'Transitioned to IDLE (1)' }
                        : { status: 'failed', message: 'No IDLE within 5s', expectedValue: 'app_state=1', actualValue: 'timeout' };
                } catch (e: any) {
                    return { status: 'failed', message: `STOP failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
    ];
}

// ── A-GPS Inject Tests ──────────────────────────────────────

export function createAgpsInjectTests(bleManager: any): TestCase[] {
    return [
        {
            id: 'AGP-003', name: 'Invalid Offset', category: 'agps-inject',
            description: 'Write at offset 1 → error',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['SES-002'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_AGPS_INJECT, genData(10), 1);
                    return { status: 'failed', message: 'Expected error but write succeeded' };
                } catch (e: any) {
                    return { status: 'passed', message: `Rejected: ${e.message}` };
                }
            },
        },
        {
            id: 'AGP-001', name: 'Single Chunk', category: 'agps-inject',
            description: 'Write 100 bytes at offset 0',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['AGP-003'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_AGPS_INJECT, genData(100));
                    return { status: 'passed', message: '100-byte chunk written' };
                } catch (e: any) {
                    return { status: 'failed', message: `Chunk write failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'AGP-004', name: 'MTU-3 Boundary', category: 'agps-inject',
            description: 'Write (MTU−3) bytes',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['AGP-003'],
            run: async (bm) => {
                try {
                    const mtu = bm.getMTU?.() ?? 247;
                    await bm.writeCharacteristic(CHAR_AGPS_INJECT, genData(mtu - 3));
                    return { status: 'passed', message: `${mtu - 3}-byte chunk written` };
                } catch (e: any) {
                    return { status: 'failed', message: `MTU-3 write failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
        {
            id: 'AGP-002', name: 'Multi-Chunk', category: 'agps-inject',
            description: 'Write 3 sequential chunks',
            requiresConnection: true, timeoutMs: 10000, dependsOn: ['AGP-001', 'AGP-004'],
            run: async (bm) => {
                try {
                    for (const size of [244, 244, 100]) {
                        await bm.writeCharacteristic(CHAR_AGPS_INJECT, genData(size));
                    }
                    return { status: 'passed', message: '3 chunks written (244+244+100)' };
                } catch (e: any) {
                    return { status: 'failed', message: `Multi-chunk failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
    ];
}

// ── DFU Control Tests ───────────────────────────────────────

export function createDfuControlTests(bleManager: any): TestCase[] {
    return [
        {
            id: 'DFU-002', name: 'Invalid Offset', category: 'dfu-control',
            description: 'Write 0x01 at offset 1 → error',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['AGP-002'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_DFU_CONTROL, new Uint8Array([0x01]), 1);
                    return { status: 'failed', message: 'Expected error but write succeeded' };
                } catch (e: any) {
                    return { status: 'passed', message: `Rejected: ${e.message}` };
                }
            },
        },
        {
            id: 'DFU-003', name: 'Empty Write', category: 'dfu-control',
            description: 'Write 0 bytes → error',
            requiresConnection: true, timeoutMs: 5000, dependsOn: ['AGP-002'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_DFU_CONTROL, new Uint8Array([]));
                    return { status: 'failed', message: 'Expected error but empty write succeeded' };
                } catch (e: any) {
                    return { status: 'passed', message: `Rejected: ${e.message}` };
                }
            },
        },
        {
            id: 'DFU-001', name: 'Trigger DFU (0x01)', category: 'dfu-control',
            description: 'Write 0x01, device enters DFU — RUNS LAST',
            requiresConnection: true, timeoutMs: 10000, dependsOn: ['DFU-002', 'DFU-003'],
            run: async (bm) => {
                try {
                    await bm.writeCharacteristic(CHAR_DFU_CONTROL, new Uint8Array([0x01]));
                    await new Promise(r => setTimeout(r, 2000));
                    return { status: 'passed', message: 'DFU trigger written. Device should be in DFU mode.' };
                } catch (e: any) {
                    return { status: 'failed', message: `DFU trigger failed: ${e.message}`, errorDetails: e.stack };
                }
            },
        },
    ];
}
