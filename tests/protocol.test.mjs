// node --test tests/   (same records as firmware/tests and app/InsoleKit/Tests)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UUID, parseStatus, parseSettings, encodeSettings, levelName, sideFromName, Flag } from '../protocol.js';

test('UUIDs match the firmware bytes', () => {
  const fw = (lo, hi) => {
    const le = [0x3a, 0x05, 0x64, 0x1e, 0xe7, 0x2a, 0xd0, 0x87, 0xed, 0x45, 0x75, 0x64, lo, hi, 0x98, 0x42];
    const h = le.reverse().map((b) => b.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };
  assert.equal(UUID.service, fw(0x01, 0));
  assert.equal(UUID.level, fw(0x02, 0));
  assert.equal(UUID.status, fw(0x03, 0));
  assert.equal(UUID.settings, fw(0x04, 0));
  assert.equal(UUID.name, fw(0x05, 0));
  assert.equal(UUID.command, fw(0x06, 0));
  for (const k of ['service', 'level', 'status', 'settings', 'name', 'command']) assert.equal(UUID[k], UUID[k].toLowerCase());
});

test('decodes status', () => {
  const s = parseStatus(new Uint8Array([1, 6, 0x09, 0x48, 0x0f, 68, 54, 0xfb, 0xbc, 0x02, 0x2c, 0x01, 0]));
  assert.equal(s.level, 6);
  assert.equal(s.flags, Flag.heating | Flag.usb);
  assert.ok(s.heating && s.usb && !s.charging);
  assert.equal(s.millivolts, 3912);
  assert.equal(s.percent, 68);
  assert.equal(s.dutyPercent, 54);
  assert.equal(s.chipTempC, -5);
  assert.equal(s.powerMilliwatts, 700);
  assert.equal(s.autoOffMinutes, 300);
  assert.equal(parseStatus(new Uint8Array([1, 2, 3])), null);
  assert.equal(parseStatus(new Uint8Array([2, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])), null);
  // works on a DataView with an offset, as Web Bluetooth delivers
  const buf = new Uint8Array([9, 9, 1, 3, 0, 0x10, 0x0e, 50, 0, 20, 0, 0, 0, 0, 0]);
  assert.equal(parseStatus(new DataView(buf.buffer, 2, 13)).level, 3);
});

test('settings round trip and the firmware default record', () => {
  const d = encodeSettings({ heaterOhms: 11.5, ledBrightness: 40, autoOffHours: 6, presets: [8, 2, 5] });
  assert.deepEqual([...d], [1, 0x7e, 0x04, 40, 6, 2, 5, 8]);
  assert.deepEqual(parseSettings(d), { heaterOhms: 11.5, ledBrightness: 40, autoOffHours: 6, presets: [2, 5, 8] });
  assert.deepEqual(parseSettings(new Uint8Array([1, 0xb0, 0x04, 60, 0, 3, 6, 10])),
    { heaterOhms: 12, ledBrightness: 60, autoOffHours: 0, presets: [3, 6, 10] });
  assert.deepEqual([...encodeSettings({ heaterOhms: 12, ledBrightness: 250, autoOffHours: 99, presets: [0, 20, 4] })].slice(3), [100, 24, 1, 4, 10]);
  assert.equal(parseSettings(new Uint8Array([2, 0, 0, 0, 0, 0, 0, 0])), null);
});

test('names', () => {
  assert.equal(levelName(0), 'Off');
  assert.equal(levelName(6), 'Medium');
  assert.equal(levelName(7), 'Level 7');
  assert.equal(levelName(2, [2, 5, 9]), 'Low');
  assert.equal(sideFromName('Heater L'), 'L');
  assert.equal(sideFromName('Left boot'), 'L');
  assert.equal(sideFromName('heater right'), 'R');
  assert.equal(sideFromName('Insole Heater'), '');
  assert.equal(sideFromName('Lava'), '');
});
