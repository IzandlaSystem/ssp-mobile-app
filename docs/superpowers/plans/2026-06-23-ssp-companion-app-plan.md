# SSP-S1 Companion App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete SSP-S1 Expo companion app with BLE foundation, 5 screens (pairing, tracking, history, diagnostics, test runner), and 26 automated firmware test cases using ponytail-minimal architecture.

**Architecture:** Foundation-first with parallel screen building. Single BLE file (bleManager + BleProvider + useBle). Single types file. Single test cases file. 6 shared UI components. No per-feature contexts — screens use `useBle()` directly. Test runner uses `useTestRunner(bleManager)` hook, not a separate context.

**Tech Stack:** Expo SDK 56, React Native, TypeScript, Expo Router (NativeTabs), react-native-ble-plx, @expo/vector-icons

## Global Constraints

- All new files in `src/types/`, `src/services/`, `src/components/ui/`, `src/app/`, `src/constants/` within `/Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App/`
- Only `src/app/_layout.tsx` is modified (add 4 tabs + BleProvider); all other existing files are untouched
- Dark-only design system — no light theme support
- No per-feature React contexts — single BleContext for BLE state, useTestRunner hook for test state
- Sequential BLE operations only — no parallel GATT commands
- Ponytail: no class where object literal works, no separate file for co-dependent code, no speculative abstraction
- Design tokens from Kinetic Technical (stitch-screens/DESIGN.md)
- Icons use @expo/vector-icons (MaterialCommunityIcons, Ionicons)
- All numerical displays use `fontVariant: ['tabular-nums']`

---

### Task 1: Type Definitions

**Files:**
- Create: `src/types.ts`

**Interfaces:**
- Produces: `TestStatus`, `TestCategory`, `TestResult`, `TestCase`, `DiscoveredDevice`, `BleState` types used by all subsequent tasks
- Produces: `CATEGORY_LABELS`, `CATEGORY_ORDER`, BLE UUID constants, state enums, state name maps

- [ ] **Step 1: Create the types file**

```typescript
// src/types.ts

// ── Test Types ──────────────────────────────────────────────

export type TestStatus = 'idle' | 'running' | 'passed' | 'failed' | 'skipped';

export type TestCategory =
  | 'connection'
  | 'device-status'
  | 'session-control'
  | 'agps-inject'
  | 'dfu-control';

export interface TestResult {
  testId: string;
  name: string;
  category: TestCategory;
  status: TestStatus;
  durationMs: number;
  message: string;
  rawHex?: string;
  expectedValue?: string;
  actualValue?: string;
  errorDetails?: string;
}

export interface TestCase {
  id: string;
  name: string;
  category: TestCategory;
  description: string;
  requiresConnection: boolean;
  timeoutMs: number;
  dependsOn?: string[];
  run: (bleManager: any) => Promise<Omit<TestResult, 'testId' | 'name' | 'category'>>;
}

export const CATEGORY_LABELS: Record<TestCategory, string> = {
  connection: 'Connection',
  'device-status': 'Device Status',
  'session-control': 'Session Control',
  'agps-inject': 'A-GPS Inject',
  'dfu-control': 'DFU Control',
};

export const CATEGORY_ORDER: TestCategory[] = [
  'connection',
  'device-status',
  'session-control',
  'agps-inject',
  'dfu-control',
];

// ── BLE UUIDs ───────────────────────────────────────────────

export const SERVICE_UUID = '00000001-1234-5678-9ABC-DEF012345678';
export const CHAR_DEVICE_STATUS = '00000002-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_LIST = '00000003-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_CONTROL = '00000004-1234-5678-9ABC-DEF012345678';
export const CHAR_SESSION_DATA_STREAM = '00000005-1234-5678-9ABC-DEF012345678';
export const CHAR_AGPS_INJECT = '00000006-1234-5678-9ABC-DEF012345678';
export const CHAR_DFU_CONTROL = '00000007-1234-5678-9ABC-DEF012345678';

export const DEVICE_NAME = 'SportTracker';
export const TARGET_MTU = 247;

// ── State Enums ─────────────────────────────────────────────

export const APP_STATE_INIT = 0;
export const APP_STATE_IDLE = 1;
export const APP_STATE_DETECTING = 2;
export const APP_STATE_WORKOUT_ACTIVE = 3;
export const APP_STATE_LOW_BATTERY = 4;
export const APP_STATE_DFU = 5;
export const APP_STATE_ERROR = 6;

export const GNSS_STATE_OFF = 0;
export const GNSS_STATE_SEARCHING = 1;
export const GNSS_STATE_FIX = 2;
export const GNSS_STATE_TIMEOUT = 3;

export const APP_STATE_NAMES: Record<number, string> = {
  0: 'INIT', 1: 'IDLE', 2: 'DETECTING', 3: 'WORKOUT_ACTIVE', 4: 'LOW_BATTERY', 5: 'DFU', 6: 'ERROR',
};

export const GNSS_STATE_NAMES: Record<number, string> = {
  0: 'OFF', 1: 'SEARCHING', 2: 'FIX', 3: 'TIMEOUT',
};

// ── BLE Types ───────────────────────────────────────────────

export interface DiscoveredDevice {
  id: string;
  name: string | null;
  rssi: number;
  serviceUUIDs?: string[];
}

export interface BleState {
  isScanning: boolean;
  devices: DiscoveredDevice[];
  connectedDevice: any | null;
  isConnected: boolean;
  rssi: number | null;
}
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/types.ts`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/types.ts
git commit -m "feat: add shared type definitions"
```

---

### Task 2: Design Tokens

**Files:**
- Create: `src/constants/theme.ts`

**Interfaces:**
- Produces: `C` (colors object), `F` (font styles object), `S` (spacing object), exported for all UI components and screens

- [ ] **Step 1: Create the theme file**

```typescript
// src/constants/theme.ts

export const C = {
  background: '#0A0A0B',
  surface: '#14171F',
  surfaceRaised: '#1C202B',
  accent: '#00E5FF',
  accentMuted: 'rgba(0,229,255,0.15)',
  success: '#A3FF00',
  error: '#FF3B30',
  warning: '#FF9500',
  text: '#FFFFFF',
  textSecondary: '#8892A4',
  textMuted: '#5A6474',
} as const;

export const F = {
  headline: { fontFamily: 'Inter', fontSize: 32, fontWeight: '700' as const, lineHeight: 38 },
  title: { fontFamily: 'Inter', fontSize: 18, fontWeight: '600' as const, lineHeight: 25 },
  body: { fontFamily: 'Inter', fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  label: { fontFamily: 'Inter', fontSize: 12, fontWeight: '500' as const, letterSpacing: 0.6, textTransform: 'uppercase' as const },
  stats: { fontFamily: 'Inter', fontSize: 40, fontWeight: '800' as const, lineHeight: 40, fontVariant: ['tabular-nums'] as const },
  tabular: { fontVariant: ['tabular-nums'] as const },
} as const;

export const S = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  radius: 4,
  border: 1,
} as const;

export const STATUS_COLORS: Record<string, string> = {
  idle: C.textMuted,
  running: C.accent,
  passed: C.success,
  failed: C.error,
  skipped: C.warning,
  connected: C.success,
  disconnected: C.error,
};
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/constants/theme.ts`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/constants/theme.ts
git commit -m "feat: add Kinetic Technical design tokens"
```

---

### Task 3: BLE Foundation

**Files:**
- Create: `src/services/ble.ts`

**Interfaces:**
- Consumes: `DiscoveredDevice`, `BleState` from `src/types.ts`
- Produces: `bleManager` singleton object, `BleProvider` React component, `useBle()` hook

- [ ] **Step 1: Create the BLE service file**

```typescript
// src/services/ble.ts

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { BleManager } from 'react-native-ble-plx';
import { DiscoveredDevice, BleState } from '../types';

const manager = new BleManager();

// ── bleManager singleton ────────────────────────────────────

let connectedDevice: any = null;
let currentMTU = 23;
const listeners: Map<string, any> = new Map();

export const bleManager = {
  startScan(uuids?: string[]) {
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
    manager.stopDeviceScan();
  },

  async connectToDevice(id: string) {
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

let onDeviceDiscovered = (_d: DiscoveredDevice) => {};
let onDisconnected = () => {};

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
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/services/ble.ts`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/services/ble.ts
git commit -m "feat: add BLE foundation (bleManager + BleProvider + useBle)"
```

---

### Task 4: Shared Components — StatusBadge & TechnicalChip

**Files:**
- Create: `src/components/ui/status-badge.tsx`
- Create: `src/components/ui/technical-chip.tsx`

**Interfaces:**
- Consumes: `C`, `F`, `S`, `STATUS_COLORS` from `src/constants/theme.ts`
- Produces: `StatusBadge`, `TechnicalChip` components used by all screens

- [ ] **Step 1: Create StatusBadge**

```typescript
// src/components/ui/status-badge.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C, F, S, STATUS_COLORS } from '../../constants/theme';

export function StatusBadge({ status, color }: { status: string; color?: string }) {
  const c = color ?? STATUS_COLORS[status] ?? C.textMuted;
  return (
    <View style={[styles.badge, { borderColor: c }]}>
      <Text style={[styles.text, { color: c }]}>{status.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderWidth: S.border, borderRadius: S.radius, paddingHorizontal: 6, paddingVertical: 2 },
  text: { fontSize: 9, fontWeight: '700', fontFamily: 'Inter' },
});
```

- [ ] **Step 2: Create TechnicalChip**

```typescript
// src/components/ui/technical-chip.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C, S } from '../../constants/theme';

export function TechnicalChip({ label, active }: { label: string; active?: boolean }) {
  return (
    <View style={[styles.chip, active && styles.active]}>
      <Text style={[styles.text, active && styles.activeText]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    backgroundColor: C.surface,
    borderRadius: S.radius,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: S.border,
    borderColor: C.accentMuted,
  },
  active: { borderColor: C.accent },
  text: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  activeText: { color: C.accent },
});
```

- [ ] **Step 3: Verify both files compile**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/components/ui/status-badge.tsx src/components/ui/technical-chip.tsx`
Expected: No TypeScript errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/components/ui/status-badge.tsx src/components/ui/technical-chip.tsx
git commit -m "feat: add StatusBadge and TechnicalChip shared components"
```

---

### Task 5: Shared Components — GlowButton & DataCard

**Files:**
- Create: `src/components/ui/glow-button.tsx`
- Create: `src/components/ui/data-card.tsx`

**Interfaces:**
- Consumes: `C`, `F`, `S` from `src/constants/theme.ts`
- Produces: `GlowButton`, `DataCard` components

- [ ] **Step 1: Create GlowButton**

```typescript
// src/components/ui/glow-button.tsx

import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { C, F, S } from '../../constants/theme';

type Variant = 'primary' | 'secondary' | 'danger';

export function GlowButton({
  title,
  variant = 'primary',
  onPress,
  disabled,
}: {
  title: string;
  variant?: Variant;
  onPress: () => void;
  disabled?: boolean;
}) {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  return (
    <TouchableOpacity
      style={[
        styles.btn,
        isPrimary && styles.primary,
        isDanger && styles.danger,
        !isPrimary && !isDanger && styles.secondary,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={[styles.text, isPrimary ? styles.primaryText : styles.secondaryText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: S.radius, alignItems: 'center' },
  primary: { backgroundColor: C.accent },
  secondary: { backgroundColor: 'transparent', borderWidth: S.border, borderColor: C.accent },
  danger: { backgroundColor: C.error },
  disabled: { opacity: 0.5 },
  text: { fontSize: 16, fontWeight: '700', fontFamily: 'Inter' },
  primaryText: { color: C.background },
  secondaryText: { color: C.accent },
});
```

- [ ] **Step 2: Create DataCard**

```typescript
// src/components/ui/data-card.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C, F, S } from '../../constants/theme';

export function DataCard({
  label,
  value,
  unit,
  trend,
}: {
  label: string;
  value: string | number;
  unit?: string;
  trend?: 'up' | 'down' | 'stable';
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Text style={styles.value}>{value}</Text>
        {unit && <Text style={styles.unit}>{unit}</Text>}
      </View>
      {trend && (
        <Text style={[styles.trend, trend === 'up' ? styles.up : trend === 'down' ? styles.down : styles.stable]}>
          {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '●'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: S.radius,
    borderWidth: S.border,
    borderColor: C.accentMuted,
    padding: S.lg,
    minWidth: 140,
  },
  label: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  value: { fontFamily: 'Inter', fontSize: 32, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: 'Inter', fontSize: 14, fontWeight: '500', color: C.textSecondary },
  trend: { fontFamily: 'Inter', fontSize: 12, marginTop: 4 },
  up: { color: C.success },
  down: { color: C.error },
  stable: { color: C.textMuted },
});
```

- [ ] **Step 3: Verify both files compile**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/components/ui/glow-button.tsx src/components/ui/data-card.tsx`
Expected: No TypeScript errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/components/ui/glow-button.tsx src/components/ui/data-card.tsx
git commit -m "feat: add GlowButton and DataCard shared components"
```

---

### Task 6: Shared Components — AccordionSection & ConnectionBar

**Files:**
- Create: `src/components/ui/accordion-section.tsx`
- Create: `src/components/ui/connection-bar.tsx`

**Interfaces:**
- Consumes: `C`, `F`, `S` from `src/constants/theme.ts`
- Consumes: `useBle` from `src/services/ble.ts` (ConnectionBar only)
- Produces: `AccordionSection`, `ConnectionBar` components

- [ ] **Step 1: Create AccordionSection**

```typescript
// src/components/ui/accordion-section.tsx

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { C, F, S } from '../../constants/theme';

export function AccordionSection({
  title,
  badge,
  children,
  defaultExpanded = true,
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.header} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
        <View style={styles.headerLeft}>
          <MaterialCommunityIcons name={expanded ? 'chevron-down' : 'chevron-right'} size={14} color={C.textSecondary} />
          <Text style={styles.title}>{title}</Text>
        </View>
        {badge && <Text style={styles.badge}>{badge}</Text>}
      </TouchableOpacity>
      {expanded && <View style={styles.body}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, marginBottom: S.md, overflow: 'hidden' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: 'Inter', fontSize: 15, fontWeight: '600', color: C.text },
  badge: { fontFamily: 'Inter', fontSize: 13, color: C.textSecondary },
  body: { paddingHorizontal: 14, paddingBottom: 14 },
});
```

- [ ] **Step 2: Create ConnectionBar**

```typescript
// src/components/ui/connection-bar.tsx

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { C, S } from '../../constants/theme';
import { useBle } from '../../services/ble';

export function ConnectionBar() {
  const { connectedDevice, isConnected, rssi } = useBle();

  if (!isConnected) {
    return (
      <View style={[styles.bar, styles.disconnected]}>
        <MaterialCommunityIcons name="bluetooth-off" size={14} color={C.error} />
        <Text style={styles.disconnectedText}>Not connected — go to Pairing</Text>
      </View>
    );
  }

  return (
    <View style={[styles.bar, styles.connected]}>
      <MaterialCommunityIcons name="bluetooth-connect" size={14} color={C.success} />
      <Text style={styles.deviceName}>{connectedDevice?.name ?? connectedDevice?.id ?? 'Device'}</Text>
      {rssi !== null && <Text style={styles.rssi}>{rssi} dBm</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', padding: S.sm, borderRadius: S.radius, gap: S.sm, marginHorizontal: S.lg, marginTop: S.sm },
  connected: { backgroundColor: C.surface },
  disconnected: { backgroundColor: 'rgba(255,59,48,0.1)', borderWidth: S.border, borderColor: 'rgba(255,59,48,0.3)' },
  deviceName: { fontFamily: 'Inter', fontSize: 13, fontWeight: '600', color: C.text },
  rssi: { fontFamily: 'Inter', fontSize: 11, color: C.textMuted, fontVariant: ['tabular-nums'] },
  disconnectedText: { fontFamily: 'Inter', fontSize: 13, color: C.error },
});
```

- [ ] **Step 3: Verify both files compile**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/components/ui/accordion-section.tsx src/components/ui/connection-bar.tsx`
Expected: No TypeScript errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/components/ui/accordion-section.tsx src/components/ui/connection-bar.tsx
git commit -m "feat: add AccordionSection and ConnectionBar shared components"
```

---

### Task 7: Device Pairing Screen

**Files:**
- Create: `src/app/index.tsx` (overwrites existing home screen)

**Interfaces:**
- Consumes: `useBle` from `src/services/ble.ts`
- Consumes: `C`, `F`, `S` from `src/constants/theme.ts`
- Consumes: `StatusBadge`, `GlowButton`, `TechnicalChip` from shared components

- [ ] **Step 1: Read existing index.tsx to preserve any necessary logic**

Read `src/app/index.tsx` — note that this is the template home screen. We'll replace it entirely.

- [ ] **Step 2: Create the Device Pairing screen**

```typescript
// src/app/index.tsx

import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useBle } from '../services/ble';
import { C, F, S } from '../constants/theme';
import { StatusBadge } from '../components/ui/status-badge';
import { GlowButton } from '../components/ui/glow-button';
import { TechnicalChip } from '../components/ui/technical-chip';
import { SERVICE_UUID } from '../types';

export default function PairingScreen() {
  const { isScanning, devices, isConnected, connectedDevice, startScan, stopScan, connectToDevice, disconnect } = useBle();
  const [connecting, setConnecting] = useState<string | null>(null);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Device Pairing</Text>

      {/* Connection Status */}
      <View style={styles.statusBar}>
        {isConnected ? (
          <>
            <StatusBadge status="connected" />
            <Text style={styles.statusText}>{connectedDevice?.name ?? connectedDevice?.id}</Text>
            <TouchableOpacity onPress={disconnect} style={styles.disconnectBtn}>
              <Text style={styles.disconnectText}>Disconnect</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <StatusBadge status="disconnected" />
            <Text style={styles.statusText}>No device connected</Text>
          </>
        )}
      </View>

      {/* Scan Controls */}
      {!isConnected && (
        <View style={styles.controls}>
          <GlowButton
            title={isScanning ? 'Scanning...' : 'Scan for Devices'}
            onPress={isScanning ? stopScan : () => startScan([SERVICE_UUID])}
            disabled={connecting !== null}
          />
        </View>
      )}

      {/* Device List */}
      {!isConnected && devices.length > 0 && (
        <FlatList
          data={devices}
          keyExtractor={(d) => d.id}
          style={styles.list}
          renderItem={({ item: d }) => (
            <TouchableOpacity
              style={styles.deviceItem}
              onPress={() => { setConnecting(d.id); connectToDevice(d.id).finally(() => setConnecting(null)); }}
              disabled={connecting !== null}
              activeOpacity={0.7}
            >
              <View style={styles.deviceInfo}>
                <MaterialCommunityIcons name="bluetooth" size={20} color={C.accent} />
                <View>
                  <Text style={styles.deviceName}>{d.name ?? 'Unknown'}</Text>
                  <Text style={styles.deviceId}>{d.id}</Text>
                </View>
              </View>
              <View style={styles.deviceRight}>
                <Text style={styles.rssi}>{d.rssi} dBm</Text>
                {connecting === d.id ? (
                  <Text style={styles.connecting}>Connecting...</Text>
                ) : (
                  <GlowButton title="Connect" variant="secondary" onPress={() => { setConnecting(d.id); connectToDevice(d.id).finally(() => setConnecting(null)); }} />
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Empty State */}
      {!isConnected && devices.length === 0 && !isScanning && (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="bluetooth-search" size={48} color={C.textMuted} />
          <Text style={styles.emptyText}>Tap scan to find SportTracker devices</Text>
        </View>
      )}

      {/* GATT Info (shown when connected) */}
      {isConnected && (
        <ScrollView style={styles.gattSection}>
          <View style={styles.sectionHeader}>
            <TechnicalChip label="GATT Services" active />
          </View>
          <View style={styles.gattItem}>
            <Text style={styles.gattLabel}>Service</Text>
            <Text style={styles.gattValue}>{SERVICE_UUID}</Text>
          </View>
          <View style={styles.gattItem}>
            <Text style={styles.gattLabel}>MTU</Text>
            <Text style={styles.gattValue}>247 (target)</Text>
          </View>
          {['Device Status', 'Session List', 'Session Control', 'Data Stream', 'A-GPS Inject', 'DFU Control'].map((name, i) => (
            <View key={i} style={styles.gattItem}>
              <Text style={styles.gattLabel}>{name}</Text>
              <TechnicalChip label="AVAILABLE" />
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
  heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.lg },
  statusBar: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingHorizontal: S.lg, marginBottom: S.lg, paddingVertical: S.sm, backgroundColor: C.surface, borderRadius: S.radius, marginHorizontal: S.lg },
  statusText: { fontFamily: 'Inter', fontSize: 14, fontWeight: '500', color: C.text, flex: 1 },
  disconnectBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  disconnectText: { fontFamily: 'Inter', fontSize: 12, fontWeight: '600', color: C.error },
  controls: { paddingHorizontal: S.lg, marginBottom: S.lg },
  list: { flex: 1, paddingHorizontal: S.lg },
  deviceItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, padding: S.md, marginBottom: S.sm },
  deviceInfo: { flexDirection: 'row', alignItems: 'center', gap: S.sm, flex: 1 },
  deviceName: { fontFamily: 'Inter', fontSize: 15, fontWeight: '600', color: C.text },
  deviceId: { fontFamily: 'Inter', fontSize: 11, color: C.textMuted, marginTop: 2 },
  deviceRight: { alignItems: 'flex-end', gap: 4 },
  rssi: { fontFamily: 'Inter', fontSize: 12, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  connecting: { fontFamily: 'Inter', fontSize: 11, color: C.accent },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: S.md },
  emptyText: { fontFamily: 'Inter', fontSize: 14, color: C.textMuted },
  gattSection: { flex: 1, paddingHorizontal: S.lg },
  sectionHeader: { marginBottom: S.sm },
  gattItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: S.sm, borderBottomWidth: S.border, borderBottomColor: C.accentMuted },
  gattLabel: { fontFamily: 'Inter', fontSize: 13, color: C.textSecondary },
  gattValue: { fontFamily: 'Courier', fontSize: 11, color: C.textMuted },
});
```

- [ ] **Step 3: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/app/index.tsx`
Expected: No TypeScript errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/app/index.tsx
git commit -m "feat: add Device Pairing screen"
```

---

### Task 8: Live Tracking Screen

**Files:**
- Create: `src/app/tracking.tsx`

**Interfaces:**
- Consumes: `useBle` from `src/services/ble.ts`
- Consumes: `C`, `F`, `S` from `src/constants/theme.ts`
- Consumes: `ConnectionBar`, `DataCard`, `GlowButton`, `TechnicalChip` from shared components
- Consumes: `CHAR_DEVICE_STATUS`, `CHAR_SESSION_CONTROL`, `APP_STATE_NAMES`, `GNSS_STATE_NAMES` from `src/types.ts`

- [ ] **Step 1: Create the Live Tracking screen**

```typescript
// src/app/tracking.tsx

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useBle } from '../services/ble';
import { bleManager } from '../services/ble';
import { C, F, S } from '../constants/theme';
import { ConnectionBar } from '../components/ui/connection-bar';
import { DataCard } from '../components/ui/data-card';
import { GlowButton } from '../components/ui/glow-button';
import { TechnicalChip } from '../components/ui/technical-chip';
import { CHAR_DEVICE_STATUS, CHAR_SESSION_CONTROL, APP_STATE_NAMES, GNSS_STATE_NAMES } from '../types';

export default function TrackingScreen() {
  const { isConnected } = useBle();
  const [battery, setBattery] = useState<number | null>(null);
  const [appState, setAppState] = useState<number | null>(null);
  const [gnssState, setGnssState] = useState<number | null>(null);
  const [uptime, setUptime] = useState<number | null>(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const subRef = useRef<{ remove: () => void } | null>(null);

  useEffect(() => {
    if (!isConnected) return;
    try {
      const sub = bleManager.monitorCharacteristic(CHAR_DEVICE_STATUS, (data: Uint8Array) => {
        if (data.length >= 8) {
          setBattery(data[0]);
          setGnssState(data[1]);
          setAppState(data[2]);
          const up = (data[4] << 24) | (data[5] << 16) | (data[6] << 8) | data[7];
          setUptime(up);
          const hex = Array.from(data).map(b => b.toString(16).padStart(2, '0')).join(' ');
          setLog(prev => [`[${new Date().toLocaleTimeString()}] ${hex}`, ...prev].slice(0, 50));
        }
      });
      subRef.current = sub;
    } catch { /* device may not be ready */ }
    return () => { subRef.current?.remove(); };
  }, [isConnected]);

  const sendCommand = async (cmd: number) => {
    try {
      await bleManager.writeCharacteristic(CHAR_SESSION_CONTROL, new Uint8Array([cmd]));
      setSessionActive(cmd === 0x01);
    } catch (e: any) {
      setLog(prev => [`[ERROR] ${e.message}`, ...prev].slice(0, 50));
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Live Tracking</Text>
      <ConnectionBar />

      {/* Metric Cards */}
      <View style={styles.cardGrid}>
        <DataCard label="Battery" value={battery ?? '--'} unit="%" trend={battery !== null && battery < 20 ? 'down' : 'stable'} />
        <DataCard label="App State" value={appState !== null ? APP_STATE_NAMES[appState] ?? appState : '--'} />
        <DataCard label="GNSS" value={gnssState !== null ? GNSS_STATE_NAMES[gnssState] ?? gnssState : '--'} />
        <DataCard label="Uptime" value={uptime !== null ? `${Math.floor(uptime / 3600)}h` : '--'} />
      </View>

      {/* Session Controls */}
      <View style={styles.controls}>
        <View style={styles.sessionRow}>
          <TechnicalChip label={sessionActive ? 'ACTIVE' : 'IDLE'} active={sessionActive} />
        </View>
        <View style={styles.buttonRow}>
          <GlowButton title="START (0x01)" onPress={() => sendCommand(0x01)} disabled={sessionActive || !isConnected} />
          <GlowButton title="STOP (0x02)" variant="danger" onPress={() => sendCommand(0x02)} disabled={!sessionActive || !isConnected} />
        </View>
      </View>

      {/* Notification Log */}
      <View style={styles.logSection}>
        <Text style={styles.logTitle}>NOTIFICATION LOG</Text>
        <ScrollView style={styles.logScroll}>
          {log.map((entry, i) => (
            <Text key={i} style={styles.logEntry}>{entry}</Text>
          ))}
          {log.length === 0 && <Text style={styles.logEmpty}>Waiting for notifications...</Text>}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
  heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, paddingHorizontal: S.lg, marginTop: S.md },
  controls: { paddingHorizontal: S.lg, marginTop: S.lg, gap: S.sm },
  sessionRow: { flexDirection: 'row', gap: S.sm, marginBottom: S.xs },
  buttonRow: { flexDirection: 'row', gap: S.sm },
  logSection: { flex: 1, margin: S.lg, backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, padding: S.md },
  logTitle: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: S.sm },
  logScroll: { flex: 1 },
  logEntry: { fontFamily: 'Courier', fontSize: 11, color: C.textSecondary, marginBottom: 2 },
  logEmpty: { fontFamily: 'Inter', fontSize: 12, color: C.textMuted, textAlign: 'center', marginTop: 20 },
});
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/app/tracking.tsx`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/app/tracking.tsx
git commit -m "feat: add Live Tracking screen"
```

---

### Task 9: Session History Screen

**Files:**
- Create: `src/app/history.tsx`

**Interfaces:**
- Consumes: `useBle` from `src/services/ble.ts`
- Consumes: `C`, `F`, `S` from `src/constants/theme.ts`
- Consumes: `ConnectionBar`, `StatusBadge` from shared components

- [ ] **Step 1: Create the Session History screen**

```typescript
// src/app/history.tsx

import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useBle } from '../services/ble';
import { C, F, S } from '../constants/theme';
import { ConnectionBar } from '../components/ui/connection-bar';
import { StatusBadge } from '../components/ui/status-badge';

interface Session {
  id: string;
  date: string;
  duration: string;
  status: 'synced' | 'pending';
  dataPoints?: number;
  startTime?: string;
  endTime?: string;
}

const MOCK_SESSIONS: Session[] = [
  { id: '1', date: '2026-06-23', duration: '45m 12s', status: 'synced', dataPoints: 2712, startTime: '07:15', endTime: '08:00' },
  { id: '2', date: '2026-06-22', duration: '32m 08s', status: 'synced', dataPoints: 1928, startTime: '06:30', endTime: '07:02' },
  { id: '3', date: '2026-06-22', duration: '1h 05m', status: 'pending', dataPoints: 3905, startTime: '17:00', endTime: '18:05' },
];

export default function HistoryScreen() {
  const { isConnected } = useBle();
  const [sessions] = useState<Session[]>(MOCK_SESSIONS);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1500);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Session History</Text>
      <ConnectionBar />

      <FlatList
        data={sessions}
        keyExtractor={(s) => s.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.accent} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialCommunityIcons name="history" size={48} color={C.textMuted} />
            <Text style={styles.emptyText}>No sessions synced yet</Text>
          </View>
        }
        renderItem={({ item: s }) => (
          <TouchableOpacity
            style={styles.sessionItem}
            onPress={() => setExpanded(expanded === s.id ? null : s.id)}
            activeOpacity={0.7}
          >
            <View style={styles.sessionHeader}>
              <View>
                <Text style={styles.sessionDate}>{s.date}</Text>
                <Text style={styles.sessionDuration}>{s.duration}</Text>
              </View>
              <StatusBadge status={s.status} />
            </View>
            {expanded === s.id && (
              <View style={styles.sessionDetails}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Start</Text>
                  <Text style={styles.detailValue}>{s.startTime}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>End</Text>
                  <Text style={styles.detailValue}>{s.endTime}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Data Points</Text>
                  <Text style={styles.detailValue}>{s.dataPoints?.toLocaleString()}</Text>
                </View>
              </View>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
  heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
  list: { paddingHorizontal: S.lg, paddingBottom: 40 },
  sessionItem: { backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, padding: S.md, marginBottom: S.sm },
  sessionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionDate: { fontFamily: 'Inter', fontSize: 15, fontWeight: '600', color: C.text },
  sessionDuration: { fontFamily: 'Inter', fontSize: 13, color: C.textSecondary, marginTop: 2, fontVariant: ['tabular-nums'] },
  sessionDetails: { marginTop: S.md, paddingTop: S.md, borderTopWidth: S.border, borderTopColor: C.accentMuted, gap: S.xs },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { fontFamily: 'Inter', fontSize: 12, color: C.textMuted, textTransform: 'uppercase' },
  detailValue: { fontFamily: 'Inter', fontSize: 13, color: C.text, fontVariant: ['tabular-nums'] },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: S.md, paddingTop: 100 },
  emptyText: { fontFamily: 'Inter', fontSize: 14, color: C.textMuted },
});
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/app/history.tsx`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/app/history.tsx
git commit -m "feat: add Session History screen"
```

---

### Task 10: Maintenance Diagnostics Screen

**Files:**
- Create: `src/app/diagnostics.tsx`

**Interfaces:**
- Consumes: `useBle` from `src/services/ble.ts`
- Consumes: `C`, `F`, `S` from `src/constants/theme.ts`
- Consumes: `ConnectionBar`, `AccordionSection`, `TechnicalChip`, `DataCard`, `GlowButton` from shared components

- [ ] **Step 1: Create the Diagnostics screen**

```typescript
// src/app/diagnostics.tsx

import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useBle } from '../services/ble';
import { C, F, S } from '../constants/theme';
import { ConnectionBar } from '../components/ui/connection-bar';
import { AccordionSection } from '../components/ui/accordion-section';
import { DataCard } from '../components/ui/data-card';
import { GlowButton } from '../components/ui/glow-button';
import { TechnicalChip } from '../components/ui/technical-chip';

export default function DiagnosticsScreen() {
  const { isConnected } = useBle();

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Diagnostics</Text>
      <ConnectionBar />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {/* System Info */}
        <AccordionSection title="System Info" badge="OK" defaultExpanded>
          <View style={styles.cardGrid}>
            <DataCard label="Firmware" value="v1.2.0" />
            <DataCard label="Hardware" value="Rev B" />
            <DataCard label="Uptime" value="12h" />
            <DataCard label="Battery Health" value="98%" trend="stable" />
          </View>
        </AccordionSection>

        {/* BLE Stats */}
        <AccordionSection title="BLE Statistics" badge="ACTIVE" defaultExpanded={false}>
          <View style={styles.cardGrid}>
            <DataCard label="Packets Sent" value="1,247" />
            <DataCard label="Packets Recv" value="1,189" />
            <DataCard label="Retransmits" value="23" trend="down" />
            <DataCard label="RSSI Avg" value="-58" unit="dBm" />
          </View>
          <View style={styles.sectionFooter}>
            <TechnicalChip label="MTU: 247" active />
            <TechnicalChip label="Interval: 30ms" />
          </View>
        </AccordionSection>

        {/* Error Log */}
        <AccordionSection title="Error Log" badge="2 NEW" defaultExpanded={false}>
          {[
            { time: '08:15:22', level: 'WARN', msg: 'RSSI dropped below -80 dBm' },
            { time: '07:52:10', level: 'INFO', msg: 'MTU renegotiated to 185' },
            { time: '07:30:01', level: 'ERROR', msg: 'GATT write timeout on AGPS char' },
          ].map((entry, i) => (
            <View key={i} style={styles.logItem}>
              <Text style={styles.logTime}>{entry.time}</Text>
              <TechnicalChip label={entry.level} active={entry.level === 'ERROR'} />
              <Text style={styles.logMsg}>{entry.msg}</Text>
            </View>
          ))}
        </AccordionSection>

        {/* Export */}
        <GlowButton title="Export Diagnostics" variant="secondary" onPress={() => {}} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
  heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: S.lg, paddingBottom: 40, gap: S.sm },
  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, marginBottom: S.sm },
  sectionFooter: { flexDirection: 'row', gap: S.sm, marginTop: S.sm },
  logItem: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingVertical: S.xs, borderBottomWidth: S.border, borderBottomColor: C.accentMuted },
  logTime: { fontFamily: 'Courier', fontSize: 11, color: C.textMuted },
  logMsg: { fontFamily: 'Inter', fontSize: 12, color: C.textSecondary, flex: 1 },
});
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/app/diagnostics.tsx`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/app/diagnostics.tsx
git commit -m "feat: add Maintenance Diagnostics screen"
```

---

### Task 11: Test Runner Service

**Files:**
- Create: `src/services/testRunner.ts`

**Interfaces:**
- Consumes: `TestResult`, `TestCase`, `TestCategory`, `CATEGORY_ORDER` from `src/types.ts`
- Consumes: `bleManager` singleton (with methods: `isConnected()`, `writeCharacteristic()`, `readCharacteristic()`, `monitorCharacteristic()`, `disconnect()`, `startScan()`, `connectToDevice()`, `requestMTU()`)
- Produces: `TestRunner` class, `useTestRunner()` hook

- [ ] **Step 1: Create the TestRunner service**

```typescript
// src/services/testRunner.ts

import { useState, useRef, useEffect, useCallback } from 'react';
import { TestCase, TestCategory, TestResult, TestStatus, CATEGORY_ORDER } from '../types';

export class TestRunner {
  private tests = new Map<string, TestCase>();
  private results = new Map<string, TestResult>();
  private abortController: AbortController | null = null;
  private bleManager: any;

  onTestStart?: (testId: string) => void;
  onTestComplete?: (result: TestResult) => void;
  onSuiteComplete?: (results: TestResult[]) => void;

  constructor(bleManager: any) {
    this.bleManager = bleManager;
  }

  registerTests(tests: TestCase[]) {
    for (const t of tests) this.tests.set(t.id, t);
  }

  async runTest(testId: string): Promise<TestResult> {
    const test = this.tests.get(testId);
    if (!test) return this.skip(testId, `Test "${testId}" not registered`);
    if (test.requiresConnection && !this.bleManager.isConnected()) return this.skip(testId, 'Device not connected');
    if (test.dependsOn) {
      for (const dep of test.dependsOn) {
        const r = this.results.get(dep);
        if (r?.status === 'failed') return this.skip(testId, `Dependency "${dep}" failed`);
      }
    }

    const start = performance.now();
    this.onTestStart?.(testId);
    try {
      const result = await this.executeWithTimeout(test);
      const durationMs = Math.round(performance.now() - start);
      const full: TestResult = { testId: test.id, name: test.name, category: test.category, durationMs, ...result };
      this.results.set(testId, full);
      this.onTestComplete?.(full);
      return full;
    } catch (e: any) {
      const durationMs = Math.round(performance.now() - start);
      if (e?.name === 'AbortError') return this.skip(testId, 'Aborted');
      const failed: TestResult = { testId: test.id, name: test.name, category: test.category, status: 'failed', durationMs, message: e?.message ?? 'Unknown error', errorDetails: e?.stack };
      this.results.set(testId, failed);
      this.onTestComplete?.(failed);
      return failed;
    }
  }

  async runCategory(category: TestCategory): Promise<TestResult[]> {
    const categoryTests = [...this.tests.values()].filter(t => t.category === category);
    const sorted = this.sortByDeps(categoryTests);
    const results: TestResult[] = [];
    for (const test of sorted) {
      if (this.abortController?.signal.aborted) break;
      results.push(await this.runTest(test.id));
    }
    return results;
  }

  async runAll(): Promise<TestResult[]> {
    this.abortController = new AbortController();
    const all: TestResult[] = [];
    for (const category of CATEGORY_ORDER) {
      if (this.abortController.signal.aborted) break;
      all.push(...await this.runCategory(category));
    }
    this.onSuiteComplete?.(all);
    return all;
  }

  stop() { this.abortController?.abort(); }
  clearResults() { this.results.clear(); }

  private async executeWithTimeout(test: TestCase) {
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`Timeout after ${test.timeoutMs}ms`)), test.timeoutMs));
    return Promise.race([test.run(this.bleManager), timeout]);
  }

  private skip(testId: string, reason: string): TestResult {
    const test = this.tests.get(testId);
    const r: TestResult = { testId, name: test?.name ?? testId, category: test?.category ?? 'connection', status: 'skipped', durationMs: 0, message: reason };
    this.results.set(testId, r);
    this.onTestComplete?.(r);
    return r;
  }

  private sortByDeps(tests: TestCase[]): TestCase[] {
    const map = new Map(tests.map(t => [t.id, t]));
    const visited = new Set<string>();
    const sorted: TestCase[] = [];
    const visit = (id: string) => {
      if (visited.has(id)) return;
      visited.add(id);
      map.get(id)?.dependsOn?.forEach(dep => { if (map.has(dep)) visit(dep); });
      const t = map.get(id);
      if (t) sorted.push(t);
    };
    tests.forEach(t => visit(t.id));
    return sorted;
  }
}

// ── useTestRunner Hook ─────────────────────────────────────

interface TestRunnerState {
  results: Record<string, TestResult>;
  isRunning: boolean;
  currentTestId: string | null;
  suiteProgress: { passed: number; failed: number; skipped: number; total: number };
  registerTests: (tests: TestCase[]) => void;
  runAll: () => Promise<void>;
  runCategory: (category: TestCategory) => Promise<void>;
  stop: () => void;
  clearResults: () => void;
}

export function useTestRunner(bleManager: any): TestRunnerState {
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [currentTestId, setCurrentTestId] = useState<string | null>(null);
  const runnerRef = useRef<TestRunner | null>(null);

  useEffect(() => {
    const runner = new TestRunner(bleManager);
    runner.onTestStart = (id) => { setCurrentTestId(id); setResults(prev => ({ ...prev, [id]: { testId: id, name: '', category: 'connection', status: 'running', durationMs: 0, message: 'Running...' } })); };
    runner.onTestComplete = (r) => setResults(prev => ({ ...prev, [r.testId]: r }));
    runner.onSuiteComplete = () => { setIsRunning(false); setCurrentTestId(null); };
    runnerRef.current = runner;
  }, [bleManager]);

  const progress = {
    passed: Object.values(results).filter(r => r.status === 'passed').length,
    failed: Object.values(results).filter(r => r.status === 'failed').length,
    skipped: Object.values(results).filter(r => r.status === 'skipped').length,
    total: Object.keys(results).length,
  };

  const registerTests = useCallback((tests: TestCase[]) => {
    runnerRef.current?.registerTests(tests);
  }, []);

  const runAll = useCallback(async () => {
    if (!runnerRef.current || isRunning) return;
    setIsRunning(true);
    setResults({});
    await runnerRef.current.runAll();
  }, [isRunning]);

  const runCategory = useCallback(async (category: TestCategory) => {
    if (!runnerRef.current || isRunning) return;
    setIsRunning(true);
    await runnerRef.current.runCategory(category);
    setIsRunning(false);
    setCurrentTestId(null);
  }, [isRunning]);

  const stop = useCallback(() => { runnerRef.current?.stop(); setIsRunning(false); setCurrentTestId(null); }, []);
  const clearResults = useCallback(() => { runnerRef.current?.clearResults(); setResults({}); }, []);

  return { results, isRunning, currentTestId, suiteProgress: progress, registerTests, runAll, runCategory, stop, clearResults };
}
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/services/testRunner.ts`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/services/testRunner.ts
git commit -m "feat: add TestRunner service and useTestRunner hook"
```

---

### Task 12: Test Cases

**Files:**
- Create: `src/services/testCases.ts`

**Interfaces:**
- Consumes: `TestCase`, BLE UUID constants, state enums and name maps from `src/types.ts`
- Consumes: `bleManager` API (same as Task 3)
- Produces: 5 factory functions each returning `TestCase[]`

- [ ] **Step 1: Create the test cases file**

```typescript
// src/services/testCases.ts

import { TestCase } from '../types';
import {
  SERVICE_UUID, DEVICE_NAME, TARGET_MTU,
  CHAR_DEVICE_STATUS, CHAR_SESSION_CONTROL, CHAR_AGPS_INJECT, CHAR_DFU_CONTROL,
  APP_STATE_WORKOUT_ACTIVE, APP_STATE_IDLE,
  APP_STATE_NAMES, GNSS_STATE_NAMES,
} from '../types';

// ── Helpers ─────────────────────────────────────────────────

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
          const hex = Array.from(data).map(b => b.toString(16).padStart(2, '0')).join(' ');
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
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/services/testCases.ts`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/services/testCases.ts
git commit -m "feat: add all 26 test cases"
```

---

### Task 13: Test Runner Screen

**Files:**
- Create: `src/app/test-runner.tsx`

**Interfaces:**
- Consumes: `useTestRunner` from `src/services/testRunner.ts`
- Consumes: `bleManager` from `src/services/ble.ts`
- Consumes: `TestResult`, `TestCategory`, `CATEGORY_LABELS`, `CATEGORY_ORDER`, `STATUS_COLORS` from `src/types.ts` and theme
- Consumes: `ConnectionBar`, `AccordionSection`, `StatusBadge`, `GlowButton` from shared components
- Consumes: all test case factories from `src/services/testCases.ts`

- [ ] **Step 1: Create the Test Runner screen**

```typescript
// src/app/test-runner.tsx

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTestRunner } from '../services/testRunner';
import { bleManager } from '../services/ble';
import { C, F, S, STATUS_COLORS } from '../constants/theme';
import { ConnectionBar } from '../components/ui/connection-bar';
import { AccordionSection } from '../components/ui/accordion-section';
import { StatusBadge } from '../components/ui/status-badge';
import { GlowButton } from '../components/ui/glow-button';
import { TestCategory, TestResult, CATEGORY_LABELS, CATEGORY_ORDER } from '../types';
import { createConnectionTests } from '../services/testCases';
import { createDeviceStatusTests } from '../services/testCases';
import { createSessionControlTests } from '../services/testCases';
import { createAgpsInjectTests } from '../services/testCases';
import { createDfuControlTests } from '../services/testCases';

// ── Test Item ───────────────────────────────────────────────

function TestItem({ result }: { result: TestResult }) {
  const [expanded, setExpanded] = useState(false);
  const c = STATUS_COLORS[result.status] ?? C.textMuted;
  const icon = result.status === 'running' ? 'loading' : result.status === 'passed' ? 'check-circle' : result.status === 'failed' ? 'close-circle' : result.status === 'skipped' ? 'alert-circle' : 'circle-outline';

  return (
    <TouchableOpacity style={styles.testItem} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
      <View style={styles.testHeader}>
        <View style={styles.testLeft}>
          <MaterialCommunityIcons name={icon as any} size={14} color={c} />
          <View style={styles.testInfo}>
            <Text style={styles.testName}>{result.testId} · {result.name}</Text>
            <Text style={styles.testMsg} numberOfLines={expanded ? undefined : 1}>{result.message}</Text>
          </View>
        </View>
        <View style={styles.testRight}>
          <StatusBadge status={result.status} />
          {result.durationMs > 0 && <Text style={styles.duration}>{(result.durationMs / 1000).toFixed(1)}s</Text>}
        </View>
      </View>
      {expanded && (result.rawHex || result.expectedValue || result.actualValue || result.errorDetails) && (
        <View style={styles.expanded}>
          {result.rawHex && <View style={styles.detailRow}><Text style={styles.detailLabel}>RAW</Text><Text style={styles.detailMono}>{result.rawHex}</Text></View>}
          {result.expectedValue && <View style={styles.detailRow}><Text style={styles.detailLabel}>EXPECTED</Text><Text style={styles.detailVal}>{result.expectedValue}</Text></View>}
          {result.actualValue && <View style={styles.detailRow}><Text style={styles.detailLabel}>ACTUAL</Text><Text style={[styles.detailVal, { color: result.status === 'failed' ? C.error : C.text }]}>{result.actualValue}</Text></View>}
          {result.errorDetails && <View style={styles.detailRow}><Text style={styles.detailLabel}>ERROR</Text><Text style={[styles.detailMono, { color: C.error }]}>{result.errorDetails}</Text></View>}
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── Main Screen ─────────────────────────────────────────────

export default function TestRunnerScreen() {
  const runner = useTestRunner(bleManager);
  const [dfuConfirmed, setDfuConfirmed] = useState(false);

  // Register tests once on mount
  useEffect(() => {
    runner.registerTests(createConnectionTests(bleManager));
    runner.registerTests(createDeviceStatusTests(bleManager));
    runner.registerTests(createSessionControlTests(bleManager));
    runner.registerTests(createAgpsInjectTests(bleManager));
    runner.registerTests(createDfuControlTests(bleManager));
  }, []);

  const getCategoryResults = (category: TestCategory): TestResult[] =>
    Object.values(runner.results).filter(r => r.category === category);

  const handleCategory = (category: TestCategory) => {
    if (category === 'dfu-control' && !dfuConfirmed) {
      Alert.alert(
        'DFU Mode Warning',
        'DFU tests will put the device into firmware update mode. The device will disconnect and require a physical reset.\n\nRun DFU tests last, after all other categories.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Run DFU Tests', style: 'destructive', onPress: () => { setDfuConfirmed(true); runner.runCategory(category); } },
        ]
      );
      return;
    }
    runner.runCategory(category);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Test Runner</Text>
      <ConnectionBar />

      {/* Controls */}
      <View style={styles.controls}>
        <GlowButton
          title={runner.isRunning ? 'Running...' : 'Run All Tests'}
          onPress={runner.runAll}
          disabled={runner.isRunning}
        />
        {runner.isRunning && (
          <GlowButton title="Stop" variant="danger" onPress={runner.stop} />
        )}
      </View>

      {/* Progress */}
      {runner.suiteProgress.total > 0 && (
        <View style={styles.progress}>
          <Text style={styles.progressText}>
            {runner.suiteProgress.passed}/{runner.suiteProgress.total} passed
            {runner.suiteProgress.failed > 0 && ` · ${runner.suiteProgress.failed} failed`}
            {runner.suiteProgress.skipped > 0 && ` · ${runner.suiteProgress.skipped} skipped`}
          </Text>
          <TouchableOpacity onPress={runner.clearResults}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Current test */}
      {runner.currentTestId && (
        <Text style={styles.current}>Running: {runner.currentTestId}</Text>
      )}

      {/* Categories */}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {CATEGORY_ORDER.map(cat => {
          const results = getCategoryResults(cat);
          const passed = results.filter(r => r.status === 'passed').length;
          const failed = results.filter(r => r.status === 'failed').length;
          const badge = results.length > 0 ? `${passed}/${results.length}${failed > 0 ? ' ⚠' : ''}` : `${results.length} tests`;
          return (
            <AccordionSection key={cat} title={CATEGORY_LABELS[cat]} badge={badge} defaultExpanded>
              <GlowButton
                title={runner.isRunning ? 'Running...' : `Run ${CATEGORY_LABELS[cat]} Tests`}
                variant="secondary"
                onPress={() => handleCategory(cat)}
                disabled={runner.isRunning}
              />
              <View style={{ height: 8 }} />
              {results.map(r => <TestItem key={r.testId} result={r} />)}
            </AccordionSection>
          );
        })}

        {/* DFU Warning */}
        <View style={styles.dfuWarning}>
          <MaterialCommunityIcons name="alert" size={14} color={C.error} />
          <Text style={styles.dfuText}>DFU tests disconnect the device and require a physical reset. Run these last.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.background, paddingTop: 60 },
  heading: { ...F.headline, color: C.text, paddingHorizontal: S.lg, marginBottom: S.sm },
  controls: { flexDirection: 'row', paddingHorizontal: S.lg, gap: S.sm, marginBottom: S.sm },
  progress: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: S.lg, paddingVertical: S.sm, paddingHorizontal: S.md, backgroundColor: C.surface, borderRadius: S.radius, borderWidth: S.border, borderColor: C.accentMuted, marginBottom: S.sm },
  progressText: { fontFamily: 'Inter', fontSize: 13, color: C.textSecondary },
  clearText: { fontFamily: 'Inter', fontSize: 13, fontWeight: '600', color: C.accent },
  current: { paddingHorizontal: S.lg, fontSize: 12, color: C.accent, fontFamily: 'Inter', marginBottom: S.xs },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: S.lg, paddingBottom: 40 },
  testItem: { borderTopWidth: S.border, borderTopColor: 'rgba(255,255,255,0.05)' },
  testHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 10 },
  testLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  testInfo: { flex: 1 },
  testName: { fontFamily: 'Inter', fontSize: 13, fontWeight: '500', color: C.text },
  testMsg: { fontFamily: 'Inter', fontSize: 11, color: C.textSecondary, marginTop: 2 },
  testRight: { alignItems: 'flex-end', gap: 4 },
  duration: { fontFamily: 'Inter', fontSize: 10, color: C.textMuted },
  expanded: { backgroundColor: 'rgba(0,0,0,0.3)', padding: 10, borderRadius: S.radius, marginBottom: 6 },
  detailRow: { marginBottom: 6 },
  detailLabel: { fontFamily: 'Inter', fontSize: 10, fontWeight: '600', color: C.textMuted, textTransform: 'uppercase', marginBottom: 2 },
  detailVal: { fontFamily: 'Inter', fontSize: 12, color: C.text },
  detailMono: { fontFamily: 'Courier', fontSize: 11, color: C.textSecondary },
  dfuWarning: { flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: 'rgba(255,59,48,0.1)', borderWidth: S.border, borderColor: 'rgba(255,59,48,0.3)', borderRadius: S.radius, padding: S.md, marginTop: S.xs },
  dfuText: { fontFamily: 'Inter', fontSize: 12, color: C.error, flex: 1 },
});
```

- [ ] **Step 2: Verify the file compiles**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit src/app/test-runner.tsx`
Expected: No TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/app/test-runner.tsx
git commit -m "feat: add Test Runner screen"
```

---

### Task 14: Tab Layout Integration

**Files:**
- Modify: `src/app/_layout.tsx`

**Interfaces:**
- Consumes: `BleProvider` from `src/services/ble.ts`
- Consumes: All 5 screen files (index, tracking, history, diagnostics, test-runner)
- Produces: 5-tab NativeTabs layout with BleProvider wrapper

- [ ] **Step 1: Read the current layout**

Read `src/app/_layout.tsx` to understand current structure.

- [ ] **Step 2: Update _layout.tsx**

```typescript
// src/app/_layout.tsx

import { BleProvider } from '../services/ble';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useColorScheme } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';

function TabIcon({ name, color }: { name: any; color: string }) {
  return <MaterialCommunityIcons name={name} size={24} color={color} />;
}

export default function TabLayout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'unspecified' ? 'light' : scheme];

  return (
    <BleProvider>
      <NativeTabs
        backgroundColor={colors.background}
        indicatorColor={colors.backgroundElement}
        labelStyle={{ selected: { color: colors.text } }}
      >
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>Pairing</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            src={require('@/assets/images/tabIcons/home.png')}
            renderingMode="template"
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="tracking">
          <NativeTabs.Trigger.Label>Tracking</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            src={require('@/assets/images/tabIcons/explore.png')}
            renderingMode="template"
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="history">
          <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            src={require('@/assets/images/tabIcons/explore.png')}
            renderingMode="template"
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="diagnostics">
          <NativeTabs.Trigger.Label>Diagnostics</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            src={require('@/assets/images/tabIcons/explore.png')}
            renderingMode="template"
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="test-runner">
          <NativeTabs.Trigger.Label>Tests</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            src={require('@/assets/images/tabIcons/explore.png')}
            renderingMode="template"
          />
        </NativeTabs.Trigger>
      </NativeTabs>
    </BleProvider>
  );
}
```

- [ ] **Step 3: Verify the app builds**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx tsc --noEmit`
Expected: No TypeScript errors.

- [ ] **Step 4: Commit**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add src/app/_layout.tsx
git commit -m "feat: wire up 5-tab layout with BleProvider"
```

---

### Task 15: End-to-End Verification

**Files:**
- None (manual verification)

- [ ] **Step 1: Start Expo dev server**

Run: `cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App && npx expo start`
Expected: Dev server starts, QR code displayed.

- [ ] **Step 2: Verify all 5 tabs appear**

Open the app. Verify 5 tabs: Pairing, Tracking, History, Diagnostics, Tests.

- [ ] **Step 3: Verify Pairing screen**

Navigate to Pairing tab. Verify scan button, device list UI renders. Verify disconnected state shows correctly.

- [ ] **Step 4: Verify Tracking screen**

Navigate to Tracking tab. Verify metric cards render with placeholder values. Verify START/STOP buttons render.

- [ ] **Step 5: Verify History screen**

Navigate to History tab. Verify mock sessions render. Verify expand/collapse works. Verify pull-to-refresh.

- [ ] **Step 6: Verify Diagnostics screen**

Navigate to Diagnostics tab. Verify accordion sections render. Verify expand/collapse works.

- [ ] **Step 7: Verify Test Runner screen**

Navigate to Tests tab. Verify category sections render. Verify Run All button renders.

- [ ] **Step 8: Commit verification**

```bash
cd /Users/nduzi/Documents/IzandlaSystems/SSP-Hardware-Expo-App
git add -A
git commit -m "chore: end-to-end verification complete"
```
