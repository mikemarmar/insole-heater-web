// The pack's Bluetooth protocol (docs/ble-protocol.md in the hardware project). Byte layouts match the
// firmware's logic.h and the iOS app's HeaterProtocol.swift; tests/protocol.test.mjs checks them.

const custom = (n) => `4298${n.toString(16).padStart(4, '0')}-6475-45ed-87d0-2ae71e64053a`;

export const UUID = {
  service: custom(1),
  level: custom(2),
  status: custom(3),
  settings: custom(4),
  name: custom(5),
  command: custom(6),
  deviceInfo: 0x180a,
  firmwareRevision: 0x2a26,
};

export const MAX_LEVEL = 10;

export const Flag = {
  usb: 1 << 0,
  charging: 1 << 1,
  charged: 1 << 2,
  heating: 1 << 3,
  lowBattery: 1 << 4,
  updateArmed: 1 << 5,
  tooHot: 1 << 6,
  waitingForButton: 1 << 7,
};

export const Command = {
  identify: 0x01,
  armUpdate: 0x02,
  reboot: 0x03,
  powerOff: 0x04,
  usbUpdate: 0x05,
  cancelUpdate: 0x06,
};

const bytesOf = (v) => (v instanceof DataView ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : new Uint8Array(v));

/** 13-byte status record -> object, or null if it isn't one this page understands. */
export function parseStatus(value) {
  const b = bytesOf(value);
  if (b.length < 13 || b[0] !== 1) return null;
  const u16 = (i) => b[i] | (b[i + 1] << 8);
  const flags = b[2];
  return {
    level: b[1],
    flags,
    millivolts: u16(3),
    percent: b[5],
    dutyPercent: b[6],
    chipTempC: b[7] > 127 ? b[7] - 256 : b[7],
    powerMilliwatts: u16(8),
    autoOffMinutes: u16(10),
    usb: !!(flags & Flag.usb),
    charging: !!(flags & Flag.charging),
    charged: !!(flags & Flag.charged),
    heating: !!(flags & Flag.heating),
    lowBattery: !!(flags & Flag.lowBattery),
    updateArmed: !!(flags & Flag.updateArmed),
    tooHot: !!(flags & Flag.tooHot),
    waitingForButton: !!(flags & Flag.waitingForButton),
  };
}

export const DEFAULT_SETTINGS = { heaterOhms: 12, ledBrightness: 60, autoOffHours: 0, presets: [3, 6, 10] };

/** 8-byte settings record -> object, or null. */
export function parseSettings(value) {
  const b = bytesOf(value);
  if (b.length < 8 || b[0] !== 1) return null;
  return {
    heaterOhms: (b[1] | (b[2] << 8)) / 100,
    ledBrightness: b[3],
    autoOffHours: b[4],
    presets: [b[5], b[6], b[7]],
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** object -> 8-byte settings record (clamped like the firmware does). */
export function encodeSettings(s) {
  const centi = Math.round(clamp(s.heaterOhms, 2, 100) * 100);
  const presets = [...(s.presets ?? DEFAULT_SETTINGS.presets)].slice(0, 3).map((p) => clamp(Math.round(p), 1, MAX_LEVEL)).sort((a, b) => a - b);
  return new Uint8Array([1, centi & 0xff, centi >> 8, clamp(s.ledBrightness, 0, 100), clamp(s.autoOffHours, 0, 24), ...presets]);
}

/** "Off", "Low", "Medium", "High" for preset levels, else "Level n". */
export function levelName(level, presets = DEFAULT_SETTINGS.presets) {
  if (!level) return 'Off';
  const i = presets.indexOf(level);
  return i >= 0 ? ['Low', 'Medium', 'High'][i] : `Level ${level}`;
}

/** Which foot a pack is for, from its name: "... L" / "Left ..." -> 'L', likewise 'R', else ''. */
export function sideFromName(name = '') {
  const n = name.trim();
  if (/(^|\s)(L|left)$/i.test(n) || /^left\b/i.test(n)) return 'L';
  if (/(^|\s)(R|right)$/i.test(n) || /^right\b/i.test(n)) return 'R';
  return '';
}
