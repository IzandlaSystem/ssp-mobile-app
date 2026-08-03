import { useEffect, useState } from 'react';
import { bleService, type DeviceStatus, type GpsFix, type ImuSample } from '../services/ble';

export function useBleDevice() {
  const [connected, setConnected] = useState(bleService.isConnected());
  const [status, setStatus]       = useState<DeviceStatus | null>(bleService.getLastStatus());
  const [lastImu, setLastImu]     = useState<ImuSample | null>(bleService.getLastImu());
  const [lastGps, setLastGps]     = useState<GpsFix | null>(bleService.getLastGps());

  useEffect(() => {
    const unsubs = [
      bleService.onConnectionChange(setConnected),
      bleService.onDeviceStatus(setStatus),
      bleService.onImuSample(setLastImu),
      bleService.onGpsFix(setLastGps),
    ];
    return () => unsubs.forEach(u => u());
  }, []);

  return { connected, status, lastImu, lastGps, disconnect: bleService.disconnect.bind(bleService) };
}
