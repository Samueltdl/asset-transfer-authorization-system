import { startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";

/**
 * Fuso horário oficial da aplicação (Brasil / GMT-3).
 */
export const APP_TIMEZONE = "America/Sao_Paulo";

export type DateInput = Date | string | number;

/**
 * Formata uma data (armazenada em UTC) no fuso horário da aplicação (GMT-3) com locale pt-BR.
 */
export function formatInAppTimezone(
  date: DateInput,
  pattern: string = "dd/MM/yyyy HH:mm",
): string {
  return formatInTimeZone(date, APP_TIMEZONE, pattern, { locale: ptBR });
}

/**
 * Formato curto para listagens em tabelas (ex: "15/12/26 14:30").
 */
export function formatTableDateTime(date: DateInput): string {
  return formatInAppTimezone(date, "dd/MM/yy HH:mm");
}

/**
 * Formato por extenso para modais de detalhes (ex: "15 de dezembro de 2026, 14:30").
 */
export function formatFullDateTime(date: DateInput): string {
  return formatInAppTimezone(date, "dd 'de' MMMM 'de' yyyy, HH:mm");
}

/**
 * Formato por extenso apenas da data para modais de detalhes (ex: "15 de dezembro de 2026").
 */
export function formatFullDate(date: DateInput): string {
  return formatInAppTimezone(date, "dd 'de' MMMM 'de' yyyy");
}

/**
 * Formata uma data no padrão "yyyy-MM-dd" no fuso horário da aplicação (GMT-3),
 * para uso em campos `<input type="date" />` e comparações de dia civil.
 */
export function formatDateInputValue(date: DateInput = new Date()): string {
  return formatInAppTimezone(date, "yyyy-MM-dd");
}

/**
 * Converte uma data civil ("yyyy-MM-dd") no fuso horário da aplicação para um
 * objeto Date em UTC (12:00:00 no horário de Brasília), evitando deslocamento
 * de dia em conversões de fuso horário.
 */
export function parseAppDateToUTC(dateString: string): Date {
  return fromZonedTime(`${dateString}T12:00:00`, APP_TIMEZONE);
}

/**
 * Formato para impressão do termo de responsabilidade (ex: "15/12/2026 às 14:30").
 */
export function formatReceiptDateTime(date: DateInput): string {
  return formatInAppTimezone(date, "dd/MM/yyyy 'às' HH:mm");
}

/**
 * Retorna o instante UTC correspondente ao início do mês atual (dia 1 às 00:00:00)
 * no fuso horário da aplicação (America/Sao_Paulo / GMT-3), para filtros no Prisma.
 */
export function getStartOfCurrentMonthUTC(
  referenceDate: Date = new Date(),
): Date {
  const zonedNow = toZonedTime(referenceDate, APP_TIMEZONE);
  const zonedStartOfMonth = startOfMonth(zonedNow);
  return fromZonedTime(zonedStartOfMonth, APP_TIMEZONE);
}
