declare module 'react-native-nordic-dfu' {
    export interface NordicDFUOptions {
        deviceAddress: string;
        zipFile: string;
        onProgress?: (progress: number, currentStep: string) => void;
        onComplete?: () => void;
        onError?: (error: string) => void;
    }

    export default class NordicDFU {
        static startDFU(options: NordicDFUOptions): Promise<void>;
        static abortDFU(): void;
    }
}
