export type RepasoCategoryId =
  | "pruebas"
  | "bacterias"
  | "virus"
  | "parasitos"
  | "hongos"
  | "otros";

/** Tabla educativa opcional dentro de una ficha (p. ej. lectura de una prueba). */
export interface RepasoTable {
  title: string;
  headers: string[];
  rows: string[][];
  note?: string;
}

/** Pregunta redactada a mano sobre una ficha (opción múltiple). */
export interface AuthoredQuestion {
  prompt: string;
  /** Respuesta correcta. */
  answer: string;
  /** Exactamente tres distractores plausibles. */
  wrong: [string, string, string];
  explanation: string;
}

export interface RepasoCard {
  id: string;
  name: string;
  abbr?: string;
  /** Explicación breve y fácil de entender. */
  summary: string;
  /** Para qué sirve / característica importante. */
  usefulness: string;
  /** Idea clave para recordarlo. */
  keyIdea: string;
  /** Qué imagen real o equipo conviene buscar (texto, no una imagen). */
  visualRef: string;
  /** Clave de la ilustración esquemática en `visuals.ts`. */
  visual: string;
  table?: RepasoTable;
  question: AuthoredQuestion;
}

export interface RepasoCategory {
  id: RepasoCategoryId;
  name: string;
  description: string;
  /** Nombre de ícono lucide (ver `CATEGORY_ICONS`). */
  icon: string;
  /** Aviso específico de la categoría. */
  note?: string;
  cards: RepasoCard[];
}

export type QuizQuestionType = "multiple" | "abbr" | "image";

export interface QuizQuestion {
  /** Estable entre sesiones: `${cardId}:${type}`. */
  id: string;
  categoryId: RepasoCategoryId;
  cardId: string;
  type: QuizQuestionType;
  prompt: string;
  /** Clave de ilustración, solo en preguntas de tipo "image". */
  visual?: string;
  options: string[];
  answer: string;
  explanation: string;
}
