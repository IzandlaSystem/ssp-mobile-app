// Web stub — react-native-ble-plx is native-only.
// On web (npm run dev / Expo web) all BLE operations are silent no-ops.
// On Android/iOS the bundler loads ble.native.ts instead of this file.

export const SERVICE_UUID       = '00000001-1234-5678-9abc-def012345678';
export const CHAR_DEVICE_STATUS = '00000002-1234-5678-9abc-def012345678';
export const CHAR_LIVE_DATA     = '00000008-1234-5678-9abc-def012345678';
export const DEVICE_NAME        = 'SportTracker';

export interface DeviceStatus {
  batteryPct: number;
  gnssState:  number;
  appState:   number;
  sessionId:  number;
}

export interface ImuSample {
  accelX: number;
  accelY: number;
  accelZ: number;
  gyroX:  number;
  gyroY:  number;
  gyroZ:  number;
}

export interface GpsFix {
  latitude:   number;
  longitude:  number;
  altitudeM:  number;
  speedMps:   number;
  satellites: number;
  fixValid:   boolean;
}

type CB<T> = (value: T) => void;
type Unsubscribe = () => void;

class BleServiceStub {
  isConnected()   { return false; }
  getLastStatus() { return null; }
  getLastImu()    { return null; }
  getLastGps()    { return null; }

  async requestPermissions() { return true; }
  startScan(_onFound: (device: any) => void, _onError?: (err: Error) => void) {}
  stopScan() {}
  async connectToDevice(_id: string) {}
  disconnect() {}

  onConnectionChange(_cb: CB<boolean>): Unsubscribe  { return () => {}; }
  onDeviceStatus(_cb: CB<DeviceStatus>): Unsubscribe { return () => {}; }
  onImuSample(_cb: CB<ImuSample>): Unsubscribe       { return () => {}; }
  onGpsFix(_cb: CB<GpsFix>): Unsubscribe             { return () => {}; }
}

export const bleService = new BleServiceStub();
