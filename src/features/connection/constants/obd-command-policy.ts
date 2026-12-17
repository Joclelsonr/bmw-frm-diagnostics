import { ELM327_COMMANDS } from "./elm327-commands";
import { OBD_PID_LIST } from "../../diagnostics/constants/obd-pids";
import { DTC_COMMANDS } from "../../diagnostics/constants/obd-dtcs";
import { ELM327_FORMATTING_COMMANDS } from "./elm327-configuration";
import { SUPPORTED_PID_RANGES } from "../../diagnostics/constants/supported-pids";

export const ADAPTER_READ_COMMANDS: ReadonlySet<string> = new Set([
  ELM327_COMMANDS.IDENTIFY,
  ELM327_COMMANDS.READ_VOLTAGE,
  ELM327_COMMANDS.READ_PROTOCOL,
  "AT@1",
  "AT@2",
  "ATDPN",
]);

export const VEHICLE_READ_COMMANDS: ReadonlySet<string> = new Set([
  ELM327_COMMANDS.SUPPORTED_PIDS,

  ...OBD_PID_LIST.map((definition) => definition.command),

  ...SUPPORTED_PID_RANGES.map((range) => range.command),

  ...Object.values(DTC_COMMANDS),

  "0902",
]);

export const ADAPTER_CONFIGURATION_PATTERNS: readonly RegExp[] = [
  /^ATZ$/,
  /^ATWS$/,
  /^ATD$/,
  /^ATSP/,
  /^ATTP/,
  /^ATSH/,
  /^ATCRA/,
  /^ATCAF/,
  /^ATCFC/,
  /^ATFC/,
  /^ATE[01]$/,
  /^ATL[01]$/,
  /^ATS[01]$/,
  /^ATH[01]$/,
];

export const TERMINAL_QUICK_COMMANDS = [
  "ATI",
  "ATRV",
  "ATDP",
  "ATDPN",
  "0100",
  "010C",
  "0902",
  "03",
] as const;

export const ADAPTER_CONFIGURATION_COMMANDS: ReadonlySet<string> = new Set(
  Object.values(ELM327_FORMATTING_COMMANDS).flatMap(({ enabled, disabled }) => [
    enabled,
    disabled,
  ]),
);
