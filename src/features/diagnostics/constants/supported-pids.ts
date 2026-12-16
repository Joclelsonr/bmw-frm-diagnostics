import type { SupportedPidRange } from "../types/supported-pids.types";

export const SUPPORTED_PID_RANGES: SupportedPidRange[] = Array.from(
  { length: 7 },
  (_, index) => {
    const basePid = index * 0x20;

    const hexadecimalPid = basePid.toString(16).toUpperCase().padStart(2, "0");

    return {
      basePid,
      command: `01${hexadecimalPid}`,
      startPid: basePid + 1,
      endPid: basePid + 0x20,
    };
  },
);

export const SUPPORTED_PID_RANGE_MAP = new Map<number, SupportedPidRange>(
  SUPPORTED_PID_RANGES.map((range) => [range.basePid, range]),
);
