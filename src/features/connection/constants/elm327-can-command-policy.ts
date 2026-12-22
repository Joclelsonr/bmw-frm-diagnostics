export const ELM327_CAN_CONFIGURATION_COMMAND_PATTERNS: readonly RegExp[] = [
  // Seleção de protocolo.
  /^ATSP[06789]$/,

  // Cabeçalho de transmissão.
  /^ATSH(?:[0-9A-F]{3}|[0-9A-F]{8})$/,

  // Filtro de recebimento.
  /^ATCRA(?:[0-9A-F]{3}|[0-9A-F]{8})?$/,

  // Formatação automática.
  /^ATCAF[01]$/,

  // Flow Control automático.
  /^ATCFC[01]$/,

  // Cabeçalho de Flow Control.
  /^ATFCSH(?:[0-9A-F]{3}|[0-9A-F]{8})$/,

  // Dados de Flow Control.
  /^ATFCSD30[0-9A-F]{4}$/,

  // Modo de Flow Control.
  /^ATFCSM[012]$/,
];
