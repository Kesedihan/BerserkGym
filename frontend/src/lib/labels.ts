import type { DayOfWeek, EquipmentStatus, GoalType, Level, Mechanic, MembershipTerm, MuscleGroup, PaymentMethod, SubscriptionStatus } from '@/types/api';

export const MUSCLE_LABEL: Record<MuscleGroup, string> = {
  CHEST: 'Pecho',
  BACK: 'Espalda',
  SHOULDERS: 'Hombros',
  BICEPS: 'Bíceps',
  TRICEPS: 'Tríceps',
  FOREARMS: 'Antebrazos',
  ARMS: 'Brazos (sin detallar)',
  CORE: 'Core',
  QUADRICEPS: 'Cuádriceps',
  HAMSTRINGS: 'Isquiotibiales',
  ADDUCTORS: 'Aductores',
  ABDUCTORS: 'Abductores',
  LEGS: 'Piernas (sin detallar)',
  GLUTES: 'Glúteos',
  CALVES: 'Gemelos',
  NECK: 'Cuello',
  CARDIO: 'Cardio',
};

export const MECHANIC_LABEL: Record<Mechanic, string> = {
  COMPOUND: 'Compuesto',
  ISOLATION: 'Aislamiento',
  GUIDED: 'Guiado',
  UNKNOWN: 'No clasificada',
};

export const LEVEL_LABEL: Record<Level, string> = {
  BEGINNER: 'Principiante',
  INTERMEDIATE: 'Intermedio',
  ADVANCED: 'Avanzado',
  ALL: 'Todos los niveles',
};

export const EQUIPMENT_STATUS_LABEL: Record<EquipmentStatus, string> = {
  AVAILABLE: 'Disponible',
  MAINTENANCE: 'En mantenimiento',
  OUT_OF_SERVICE: 'Fuera de servicio',
};

export const SUB_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  ACTIVE: 'Activo',
  EXPIRING: 'Por vencer',
  EXPIRED: 'Vencido',
};

export const GOAL_LABEL: Record<GoalType, { title: string; hint: string; unit: string }> = {
  VOLUME_KG: { title: 'Volumen en KG', hint: 'Peso total acumulado', unit: 'KG' },
  DAYS_TRAINED: { title: 'Días entrenados', hint: 'Cada sesión cuenta', unit: 'DÍAS' },
  ONE_RM: { title: 'Peso máximo', hint: 'Gana quien registre la carga real más alta en el ejercicio', unit: 'KG' },
  CONSECUTIVE_ATTENDANCE: { title: 'Asistencia consecutiva', hint: 'Sin romper la racha', unit: 'DÍAS' },
};

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
};

export const MEMBERSHIP_TERM_LABEL: Record<MembershipTerm, string> = {
  DAY: 'día',
  WEEK: 'semana',
  FORTNIGHT: 'quincena',
  MONTH: 'mes',
  CUSTOM: 'personalizado',
};

export const DAYS: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export const DAY_LETTER: Record<DayOfWeek, string> = {
  MONDAY: 'L',
  TUESDAY: 'M',
  WEDNESDAY: 'X',
  THURSDAY: 'J',
  FRIDAY: 'V',
  SATURDAY: 'S',
  SUNDAY: 'D',
};

export const DAY_SHORT: Record<DayOfWeek, string> = {
  MONDAY: 'Lun',
  TUESDAY: 'Mar',
  WEDNESDAY: 'Mié',
  THURSDAY: 'Jue',
  FRIDAY: 'Vie',
  SATURDAY: 'Sáb',
  SUNDAY: 'Dom',
};

export const DAY_LONG: Record<DayOfWeek, string> = {
  MONDAY: 'lunes',
  TUESDAY: 'martes',
  WEDNESDAY: 'miércoles',
  THURSDAY: 'jueves',
  FRIDAY: 'viernes',
  SATURDAY: 'sábado',
  SUNDAY: 'domingo',
};

/** JS Date.getDay() (0=domingo) -> DayOfWeek */
export const jsDayToDow = (d: number): DayOfWeek => DAYS[(d + 6) % 7];
