// Simulated home scan. The real scanner is a separate existing capability (D8 §8);
// these screens are "Proposed UI". Findings are fictional fixtures; no camera, image
// processing or scoring is used, and no score is ever calculated.
import type { Scan } from './types';

export const ROOMS = ['Bathroom', 'Bedroom', 'Living room', 'Kitchen', 'Entrance', 'Corridor'] as const;
export type Room = (typeof ROOMS)[number];

// Each finding is paired with a general (non-personalised) recommendation, as in storyboard C3.
export const ROOM_FINDINGS: Record<Room, { finding: string; general: string }[]> = {
  Bathroom: [
    { finding: 'Possible obstacle near the shower entrance', general: 'Keep the route to the shower clear.' },
    { finding: 'Wet floor area', general: 'Consider non-slip surfaces.' },
  ],
  Bedroom: [
    { finding: 'Possible loose rug beside the bed', general: 'Keep floors along regular routes clear.' },
    { finding: 'Low lighting along the route to the door', general: 'Consider whether night-time lighting is adequate.' },
  ],
  'Living room': [
    { finding: 'Possible cable crossing a walkway', general: 'Keep walkways clear of cables and objects.' },
  ],
  Kitchen: [
    { finding: 'Frequently used items stored on high shelves', general: 'Consider keeping everyday items within easy reach.' },
  ],
  Entrance: [
    { finding: 'Possible raised threshold at the door', general: 'A professional can advise on threshold adaptations.' },
  ],
  Corridor: [
    { finding: 'Possible clutter along the walkway', general: 'Keep walkways clear.' },
  ],
};

export const SCAN_LIMITATIONS =
  'Fictional demonstration findings. Findings are preliminary, not a professional assessment. They do not show that a room is safe and do not indicate any health condition.';

export const hasFinding = (scan: Scan | null, text: string) => !!scan?.findings.some((f) => f.toLowerCase().includes(text));

export function simulateScan(room: Room, householdId: string, date: string, seq: number): Scan {
  return {
    scan_id: `scan_demo_${seq}`,
    household_id: householdId,
    room,
    captured_at: date,
    findings: ROOM_FINDINGS[room].map((f) => f.finding),
    limitations: SCAN_LIMITATIONS,
    fictional: true,
  };
}

/** Freshness threshold is a placeholder pending scanner-owner review (D9 §5). */
export const STALE_DAYS = 90;
export function isStale(scan: Scan, today: string): boolean {
  return (Date.parse(today) - Date.parse(scan.captured_at)) / 86_400_000 > STALE_DAYS;
}
