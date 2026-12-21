import type { CanProtocol } from "./can-addressing.types";

export interface IsoTpFlowControlData {
  flowStatus: 0;
  blockSize: number;
  separationTime: number;
}

export type Elm327FlowControlOptions =
  | {
      automatic: false;
      mode: 0;
      header?: never;
      data?: never;
    }
  | {
      automatic: true;
      mode: 0;
      header?: never;
      data?: never;
    }
  | {
      automatic: true;
      mode: 1;
      header: string;
      data: IsoTpFlowControlData;
    }
  | {
      automatic: true;
      mode: 2;
      header?: never;
      data: IsoTpFlowControlData;
    };

export interface Elm327CanTransportOptions {
  protocol: CanProtocol;
  autoFormatting: boolean;
  flowControl: Elm327FlowControlOptions;
}
