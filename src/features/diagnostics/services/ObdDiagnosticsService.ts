import { OBD_PIDS, OBD_PID_LIST } from "../constants/obd-pids";

import { DTC_COMMANDS } from "../constants/obd-dtcs";

import {
  SUPPORTED_PID_RANGES,
  SUPPORTED_PID_RANGE_MAP,
} from "../constants/supported-pids";

import { parseCanResponse } from "../parsers/can.parser";
import { parseIsoTpFrames } from "../parsers/iso-tp.parser";
import { parsePidMessages } from "../parsers/pid.parser";
import { parseVinMessages } from "../parsers/vin.parser";
import { parseDtcMessages } from "../parsers/dtc.parser";

import { parseSupportedPidMessages } from "../parsers/supported-pids.parser";

import type {
  ObdCommandExecutor,
  DiagnosticError,
  DiagnosticResult,
  DiagnosticBatchResult,
  DiagnosticTransportResult,
  DiagnosticParserResult,
} from "../types/diagnostics.types";
import type { VinReading } from "../types/vin.types";
import type { IsoTpMessage } from "../types/iso-tp.types";
import type { ObdPidKey, ObdPidReading } from "../types/pid.types";
import type { DtcStatus, DtcModuleReading } from "../types/dtc.types";
import type { SupportedPidReading } from "../types/supported-pids.types";

export class ObdDiagnosticsService {
  private readonly sendCommand: ObdCommandExecutor;

  constructor(sendCommand: ObdCommandExecutor) {
    this.sendCommand = sendCommand;
  }

  private async executeCommand(
    command: string,
  ): Promise<DiagnosticTransportResult> {
    const result: DiagnosticTransportResult = {
      command,
      rawResponse: "",
      frames: [],
      messages: [],
      adapterMessages: [],
      errors: [],
    };

    try {
      result.rawResponse = await this.sendCommand(command);
    } catch (error) {
      result.errors.push({
        command,
        stage: "transport",
        message:
          error instanceof Error
            ? error.message
            : "Falha na comunicação com o adaptador.",
      });

      return result;
    }

    const canResult = parseCanResponse(result.rawResponse);

    result.frames = canResult.frames;
    result.adapterMessages = canResult.messages;

    result.errors.push(
      ...canResult.errors.map(
        (error): DiagnosticError => ({
          command,
          stage: "can",
          message: error.message,
        }),
      ),
    );

    const isoTpResult = parseIsoTpFrames(canResult.frames);

    result.messages = isoTpResult.messages;

    result.errors.push(
      ...isoTpResult.errors.map(
        (error): DiagnosticError => ({
          command,
          stage: "iso-tp",
          ecuId: error.ecuId,
          message: error.message,
        }),
      ),
    );

    for (const message of canResult.messages) {
      if (/^SEARCHING\.{3}$/i.test(message)) {
        continue;
      }

      result.errors.push({
        command,
        stage: "adapter",
        message,
      });
    }

    return result;
  }

  private async executeDiagnostic<T>(
    command: string,
    parser: (messages: IsoTpMessage[]) => DiagnosticParserResult<T>,
  ): Promise<DiagnosticResult<T>> {
    const startedAt = performance.now();

    const transport = await this.executeCommand(command);

    const errors: DiagnosticError[] = [...transport.errors];

    let data: T[] = [];

    if (transport.messages.length > 0) {
      try {
        const parsed = parser(transport.messages);

        data = parsed.data;

        errors.push(
          ...parsed.errors.map(
            (error): DiagnosticError => ({
              command,
              stage: "parser",
              ecuId: error.ecuId,
              message: error.message,
            }),
          ),
        );
      } catch (error) {
        errors.push({
          command,
          stage: "parser",
          message:
            error instanceof Error
              ? error.message
              : "Falha ao interpretar resposta.",
        });
      }
    }

    if (data.length === 0 && errors.length === 0) {
      errors.push({
        command,
        stage: "parser",
        message: "Nenhuma resposta válida recebida.",
      });
    }

    return {
      command,
      success: data.length > 0 && errors.length === 0,
      data,
      errors,
      messages: transport.adapterMessages,
      rawResponse: transport.rawResponse,
      timestamp: Date.now(),
      durationMs: Math.round(performance.now() - startedAt),
    };
  }

  private createBatchResult<T>(
    results: DiagnosticResult<T>[],
  ): DiagnosticBatchResult<T> {
    return {
      success: results.length > 0 && results.every((result) => result.success),

      data: results.flatMap((result) => result.data),

      errors: results.flatMap((result) => result.errors),

      results,
    };
  }

  private hasTransportError<T>(result: DiagnosticResult<T>): boolean {
    return result.errors.some((error) => error.stage === "transport");
  }

  async readPid(key: ObdPidKey): Promise<DiagnosticResult<ObdPidReading>> {
    const definition = OBD_PIDS[key];

    return this.executeDiagnostic(definition.command, (messages) => {
      const result = parsePidMessages(messages, definition.pid);

      return {
        data: result.readings,
        errors: result.errors,
      };
    });
  }

  async readAllPids(
    keys: ObdPidKey[] = OBD_PID_LIST.map((definition) => definition.key),
  ): Promise<DiagnosticBatchResult<ObdPidReading>> {
    const results: DiagnosticResult<ObdPidReading>[] = [];

    for (const key of keys) {
      const result = await this.readPid(key);

      results.push(result);

      if (this.hasTransportError(result)) {
        break;
      }
    }

    return this.createBatchResult(results);
  }

  async readVin(): Promise<DiagnosticResult<VinReading>> {
    return this.executeDiagnostic("0902", (messages) => {
      const result = parseVinMessages(messages);

      return {
        data: result.readings,
        errors: result.errors,
      };
    });
  }

  async readDtcs(
    status: DtcStatus,
  ): Promise<DiagnosticResult<DtcModuleReading>> {
    return this.executeDiagnostic(DTC_COMMANDS[status], (messages) => {
      const result = parseDtcMessages(messages, status);

      return {
        data: result.modules,
        errors: result.errors,
      };
    });
  }

  async readAllDtcs(): Promise<DiagnosticBatchResult<DtcModuleReading>> {
    const statuses: DtcStatus[] = ["stored", "pending", "permanent"];

    const results: DiagnosticResult<DtcModuleReading>[] = [];

    for (const status of statuses) {
      const result = await this.readDtcs(status);

      results.push(result);

      if (this.hasTransportError(result)) {
        break;
      }
    }

    return this.createBatchResult(results);
  }

  async readSupportedPids(
    basePid: number,
  ): Promise<DiagnosticResult<SupportedPidReading>> {
    const range = SUPPORTED_PID_RANGE_MAP.get(basePid);

    if (!range) {
      throw new Error("Intervalo de PIDs inválido.");
    }

    return this.executeDiagnostic(range.command, (messages) => {
      const result = parseSupportedPidMessages(messages, basePid);

      return {
        data: result.readings,
        errors: result.errors,
      };
    });
  }

  async discoverSupportedPids(): Promise<
    DiagnosticBatchResult<SupportedPidReading>
  > {
    const results: DiagnosticResult<SupportedPidReading>[] = [];

    let expectedEcus: Set<string> | null = null;

    for (const range of SUPPORTED_PID_RANGES) {
      const result = await this.readSupportedPids(range.basePid);

      const currentExpectedEcus: Set<string> | null = expectedEcus;

      const validReadings: SupportedPidReading[] = currentExpectedEcus
        ? result.data.filter((reading) =>
            currentExpectedEcus.has(reading.ecuId),
          )
        : result.data;

      if (currentExpectedEcus) {
        const receivedEcus = new Set<string>(
          validReadings.map((reading) => reading.ecuId),
        );

        for (const ecuId of currentExpectedEcus) {
          if (!receivedEcus.has(ecuId)) {
            result.errors.push({
              command: range.command,
              stage: "discovery",
              ecuId,
              message:
                "A ECU anunciou este intervalo, mas não retornou uma resposta válida.",
            });
          }
        }
      }

      result.data = validReadings;

      result.success = validReadings.length > 0 && result.errors.length === 0;

      results.push(result);

      if (this.hasTransportError(result)) {
        break;
      }

      expectedEcus = new Set<string>(
        validReadings
          .filter((reading) => reading.hasNextRange)
          .map((reading) => reading.ecuId),
      );

      if (expectedEcus.size === 0) {
        break;
      }
    }

    return this.createBatchResult(results);
  }
}
