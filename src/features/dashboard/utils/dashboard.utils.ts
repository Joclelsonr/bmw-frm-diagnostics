export function formatTimestamp(timestamp: number | null): string {
  if (timestamp === null) {
    return "Não consultado";
  }

  return new Date(timestamp).toLocaleTimeString("pt-BR");
}

export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits,
  }).format(value);
}

export function formatVoltage(voltage: number | null | undefined): string {
  if (voltage === null || voltage === undefined) {
    return "—";
  }

  return `${voltage.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  })} V`;
}

export function toHex(value: number): string {
  return value.toString(16).toUpperCase().padStart(2, "0");
}
