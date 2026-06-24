import NordicDFU from 'react-native-nordic-dfu';

export type DFUProgressCallback = (progress: number, statusText: string) => void;
export type DFUErrorCallback = (error: string) => void;
export type DFUCompleteCallback = () => void;

export interface DFUOptions {
    zipUri: string;
    deviceId: string;
    onProgress: DFUProgressCallback;
    onError: DFUErrorCallback;
    onComplete: DFUCompleteCallback;
}

export async function startDFU(options: DFUOptions): Promise<void> {
    try {
        await NordicDFU.startDFU({
            deviceAddress: options.deviceId,
            zipFile: options.zipUri,
            onProgress: (progress: number, currentStep: string) => {
                options.onProgress(progress, currentStep);
            },
            onComplete: () => {
                options.onComplete();
            },
            onError: (error: string) => {
                options.onError(error);
            },
        });
    } catch (error) {
        options.onError(error instanceof Error ? error.message : String(error));
    }
}

export function cancelDFU(): void {
    NordicDFU.abortDFU();
}
