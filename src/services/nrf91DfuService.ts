import { Buffer } from 'buffer';
import * as FileSystem from 'expo-file-system';
import { bleManager } from './ble';

// UUIDs matching the nRF5340 firmware
const SSP_SERVICE_UUID = '00000001-1234-5678-9ABC-DEF012345678';
const NRF91_DFU_CTRL_UUID = '00000008-1234-5678-9ABC-DEF012345678';
const NRF91_DFU_DATA_UUID = '00000009-1234-5678-9ABC-DEF012345678';
const NRF91_DFU_STATUS_UUID = '0000000A-1234-5678-9ABC-DEF012345678';

// Sentinel offsets for metadata conveyance
const OFFSET_INIT_METADATA = 0xFFFFFFFF;  // First data write = FW_INIT metadata
const OFFSET_DONE_HASH = 0xFFFFFFFE;      // Last data write = SHA-256 hash for FW_DONE

// Chunk size: 4 bytes offset + 180 bytes data = 184 bytes per GATT write
const CHUNK_DATA_SIZE = 180;

export type Nrf91DfuPhase = 'idle' | 'init' | 'transferring' | 'writing_flash' | 'rebooting' | 'complete' | 'error';

export interface Nrf91DfuProgressCallback {
    (phase: Nrf91DfuPhase, progressPct: number, statusText: string): void;
}

export interface Nrf91DfuErrorCallback {
    (error: string): void;
}

export interface Nrf91DfuCompleteCallback {
    (): void;
}

export interface Nrf91DfuOptions {
    deviceId: string;
    firmwareBinUri: string;      // Local file URI of the .bin firmware
    imageSize: number;           // Total firmware size in bytes
    sha256Hash: Uint8Array;      // 32-byte SHA-256 hash of the firmware
    sha256Prefix: Uint8Array;    // First 4 bytes of SHA-256 (for FW_INIT)
    onProgress: Nrf91DfuProgressCallback;
    onError: Nrf91DfuErrorCallback;
    onComplete: Nrf91DfuCompleteCallback;
}

let activeDevice: any = null;
let statusSubscription: { remove: () => void } | null = null;
let cancelled = false;

function phaseNumberToPhase(phase: number): Nrf91DfuPhase {
    switch (phase) {
        case 0: return 'idle';
        case 1: return 'init';
        case 2: return 'transferring';
        case 3: return 'writing_flash';
        case 4: return 'rebooting';
        case 5: return 'complete';
        case 0xff: return 'error';
        default: return 'error';
    }
}

function phaseStatusText(phase: Nrf91DfuPhase, progressPct: number, errorCode: number): string {
    switch (phase) {
        case 'idle': return 'Idle';
        case 'init': return 'Initializing transfer...';
        case 'transferring': return `Transferring: ${progressPct}%`;
        case 'writing_flash': return 'Writing to flash...';
        case 'rebooting': return 'Rebooting nRF9151...';
        case 'complete': return 'Update complete!';
        case 'error': return `Error (code ${errorCode})`;
        default: return 'Unknown';
    }
}

/**
 * Reads a file URI and returns its contents as a Uint8Array.
 * Uses expo-file-system to read the cached file.
 */
async function readFileAsUint8Array(uri: string): Promise<Uint8Array> {
    const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
    });
    return new Uint8Array(Buffer.from(base64, 'base64'));
}

/**
 * Computes SHA-256 hash of a Uint8Array using the Web Crypto API.
 * Returns a 32-byte Uint8Array.
 */
async function computeSHA256(data: Uint8Array): Promise<Uint8Array> {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data.buffer as ArrayBuffer);
    return new Uint8Array(hashBuffer);
}

async function ensureConnected(deviceId: string): Promise<any> {
    try {
        const connected = await bleManager.connectToDevice(deviceId);
        await (connected as any).discoverAllServicesAndCharacteristics();
        return connected;
    } catch (error) {
        throw new Error(`Failed to connect to device: ${error instanceof Error ? error.message : String(error)}`);
    }
}

async function writeCharacteristic(uuid: string, data: Uint8Array): Promise<void> {
    if (!activeDevice) throw new Error('No connected device');
    const base64 = Buffer.from(data).toString('base64');
    await activeDevice.writeCharacteristicWithResponseForDevice(
        SSP_SERVICE_UUID,
        uuid,
        base64
    );
}

async function writeCharacteristicWithoutResponse(uuid: string, data: Uint8Array): Promise<void> {
    if (!activeDevice) throw new Error('No connected device');
    const base64 = Buffer.from(data).toString('base64');
    await activeDevice.writeCharacteristicWithoutResponseForDevice(
        SSP_SERVICE_UUID,
        uuid,
        base64
    );
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Starts the nRF9151 DFU relay flow.
 */
export async function startNrf91DFU(options: Nrf91DfuOptions): Promise<void> {
    cancelled = false;

    try {
        // 1. Connect to device if not already connected
        activeDevice = await ensureConnected(options.deviceId);

        // 2. Subscribe to nRF91 DFU Status notifications
        statusSubscription = activeDevice.monitorCharacteristicForDevice(
            SSP_SERVICE_UUID,
            NRF91_DFU_STATUS_UUID,
            (error: any, characteristic: any) => {
                if (error || !characteristic?.value) return;
                const data = Buffer.from(characteristic.value, 'base64');
                if (data.length < 4) return;

                const phaseNum = data[0];
                const progressPct = data[1];
                const errorCode = data[2];
                const phase = phaseNumberToPhase(phaseNum);
                const statusText = phaseStatusText(phase, progressPct, errorCode);

                options.onProgress(phase, progressPct, statusText);

                if (phase === 'complete') {
                    options.onComplete();
                } else if (phase === 'error') {
                    options.onError(`nRF9151 DFU error: code ${errorCode}`);
                }
            }
        );

        // 3. Write 0x01 to nRF91 DFU Control to start relay
        options.onProgress('init', 0, phaseStatusText('init', 0, 0));
        await writeCharacteristic(NRF91_DFU_CTRL_UUID, new Uint8Array([0x01]));

        // 4. Send FW_INIT metadata as first DFU Data write
        // Build 10-byte payload: [imageSize_le32, sha256Prefix_4bytes, chunkSize_le16=180]
        const initPayload = new Uint8Array(10);
        const initView = new DataView(initPayload.buffer);
        initView.setUint32(0, options.imageSize, true);
        initPayload.set(options.sha256Prefix, 4);
        initView.setUint16(8, CHUNK_DATA_SIZE, true);

        const initData = new Uint8Array(14);
        const initDataView = new DataView(initData.buffer);
        initDataView.setUint32(0, OFFSET_INIT_METADATA, true);
        initData.set(initPayload, 4);

        await writeCharacteristicWithoutResponse(NRF91_DFU_DATA_UUID, initData);

        // 5. Read the .bin firmware file
        const firmwareBytes = await readFileAsUint8Array(options.firmwareBinUri);
        if (firmwareBytes.byteLength !== options.imageSize) {
            throw new Error(`Firmware file size mismatch: expected ${options.imageSize}, got ${firmwareBytes.byteLength}`);
        }

        // 6. Loop through firmware in 180-byte chunks
        options.onProgress('transferring', 0, phaseStatusText('transferring', 0, 0));
        const total = options.imageSize;
        let offset = 0;
        while (offset < total) {
            if (cancelled) {
                options.onError('DFU cancelled by user');
                return;
            }

            const chunkLen = Math.min(CHUNK_DATA_SIZE, total - offset);
            const chunkData = new Uint8Array(4 + chunkLen);
            const chunkView = new DataView(chunkData.buffer);
            chunkView.setUint32(0, offset, true);
            chunkData.set(firmwareBytes.slice(offset, offset + chunkLen), 4);

            await writeCharacteristicWithoutResponse(NRF91_DFU_DATA_UUID, chunkData);

            offset += chunkLen;
            const pct = Math.round((offset / total) * 100);
            options.onProgress('transferring', pct, phaseStatusText('transferring', pct, 0));

            // Small delay between writes to avoid overwhelming BLE
            await sleep(20);
        }

        // 7. After all chunks: send FW_DONE hash
        const doneData = new Uint8Array(36);
        const doneView = new DataView(doneData.buffer);
        doneView.setUint32(0, OFFSET_DONE_HASH, true);
        doneData.set(options.sha256Hash, 4);

        await writeCharacteristicWithoutResponse(NRF91_DFU_DATA_UUID, doneData);

        // 8. Write 0x03 to nRF91 DFU Control to trigger nRF9151 reboot
        await writeCharacteristic(NRF91_DFU_CTRL_UUID, new Uint8Array([0x03]));
        options.onProgress('rebooting', 100, phaseStatusText('rebooting', 100, 0));

        // 9. Wait for status notification indicating complete or error
        // The notification monitor above handles state transitions.
    } catch (error) {
        options.onError(error instanceof Error ? error.message : String(error));
    }
}

/**
 * Cancels an in-progress nRF9151 DFU transfer.
 */
export async function cancelNrf91DFU(): Promise<void> {
    cancelled = true;
    if (activeDevice) {
        try {
            await writeCharacteristic(NRF91_DFU_CTRL_UUID, new Uint8Array([0x02]));
        } catch {
            // Ignore errors during cancel
        }
    }
    if (statusSubscription) {
        statusSubscription.remove();
        statusSubscription = null;
    }
}

/**
 * Convenience helper: read a .bin file and compute its SHA-256 hash and prefix.
 */
export async function prepareNrf91Firmware(binUri: string): Promise<{
    imageSize: number;
    sha256Hash: Uint8Array;
    sha256Prefix: Uint8Array;
    firmwareBytes: Uint8Array;
}> {
    const firmwareBytes = await readFileAsUint8Array(binUri);
    const imageSize = firmwareBytes.byteLength;
    const sha256Hash = await computeSHA256(firmwareBytes);
    const sha256Prefix = sha256Hash.slice(0, 4);
    return { imageSize, sha256Hash, sha256Prefix, firmwareBytes };
}
