export interface NovenaDay {
  dayNumber: number;
  title: string;
  content: string;
}

export interface NovenaData {
  isNovena: boolean;
  totalDays: number;
  initialPrayers?: string;
  days: NovenaDay[];
  closingPrayers?: string;
}

interface DayPattern {
  num: number;
  regex: RegExp;
}

const DAY_PATTERNS: DayPattern[] = [
  { num: 1, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:1[º°ªa]?\s*Dia|Dia\s*1|Primeiro\s*Dia)\b[^\n]*/i },
  { num: 2, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:2[º°ªa]?\s*Dia|Dia\s*2|Segundo\s*Dia)\b[^\n]*/i },
  { num: 3, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:3[º°ªa]?\s*Dia|Dia\s*3|Terceiro\s*Dia)\b[^\n]*/i },
  { num: 4, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:4[º°ªa]?\s*Dia|Dia\s*4|Quarto\s*Dia)\b[^\n]*/i },
  { num: 5, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:5[º°ªa]?\s*Dia|Dia\s*5|Quinto\s*Dia)\b[^\n]*/i },
  { num: 6, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:6[º°ªa]?\s*Dia|Dia\s*6|Sexto\s*Dia)\b[^\n]*/i },
  { num: 7, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:7[º°ªa]?\s*Dia|Dia\s*7|S[eé]timo\s*Dia)\b[^\n]*/i },
  { num: 8, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:8[º°ªa]?\s*Dia|Dia\s*8|Oitavo\s*Dia)\b[^\n]*/i },
  { num: 9, regex: /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:9[º°ªa]?\s*Dia|Dia\s*9|Nono\s*Dia)\b[^\n]*/i },
];

const CLOSING_PATTERN = /(?:^|\n)\s*(?:[•\-\*]\s*)?(?:Oraç(?:ão|ões)\s+Fina(?:l|is)|Conclusão|Oraç(?:ão|ões)\s+para\s+todos\s+os\s+dias(?:\s+depois)?|Oraç(?:ão|ões)\s+para\s+o\s+último\s+dia|Consagração(?:\s+ao\s+Menino\s+Jesus(?:\s+no\s+Natal)?)?)\b[^\n]*/i;

export function parseNovena(content: string): NovenaData | null {
  if (!content || typeof content !== 'string') return null;

  const matches: Array<{ num: number; index: number; rawHeader: string }> = [];

  for (const pattern of DAY_PATTERNS) {
    const match = pattern.regex.exec(content);
    if (match) {
      const leadingNewline = match[0].startsWith('\n') ? 1 : 0;
      matches.push({
        num: pattern.num,
        index: match.index + leadingNewline,
        rawHeader: match[0].trim()
      });
    }
  }

  // Require at least 2 distinct days to qualify as a structured Novena
  if (matches.length < 2) return null;

  // Sort by appearance in text
  matches.sort((a, b) => a.index - b.index);

  const initialPrayers = content
    .slice(0, matches[0].index)
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim();
      return trimmed.length > 0 && !/^\d+$/.test(trimmed) && !/^Novena de Natal\b/i.test(trimmed);
    })
    .join("\n")
    .trim();
  const days: NovenaDay[] = [];

  // Check for closing prayer section after the last day
  const lastMatch = matches[matches.length - 1];
  const remainingText = content.slice(lastMatch.index);
  const closingMatch = CLOSING_PATTERN.exec(remainingText);

  let closingPrayers: string | undefined = undefined;
  let closingCutoffIndex = content.length;

  if (closingMatch && closingMatch.index > 0) {
    closingCutoffIndex = lastMatch.index + closingMatch.index + (closingMatch[0].startsWith('\n') ? 1 : 0);
    closingPrayers = content.slice(closingCutoffIndex).trim();
  }

  for (let i = 0; i < matches.length; i++) {
    const curr = matches[i];
    const next = matches[i + 1];
    const endIndex = next ? next.index : closingCutoffIndex;
    const dayText = content.slice(curr.index, endIndex).trim();

    const lines = dayText.split('\n');
    const dayTitle = lines[0].replace(/^[•\-\*\t\s]+/, '').trim();
    const dayBody = lines.slice(1).join('\n').trim();

    days.push({
      dayNumber: curr.num,
      title: dayTitle,
      content: dayBody
    });
  }

  return {
    isNovena: true,
    totalDays: days.length,
    initialPrayers: initialPrayers.length > 0 ? initialPrayers : undefined,
    days,
    closingPrayers: closingPrayers && closingPrayers.length > 0 ? closingPrayers : undefined
  };
}


export type NovenaSectionKind =
  | "prayer"
  | "scripture"
  | "hymn"
  | "antiphon"
  | "magnificat"
  | "rubric"
  | "text";

export interface NovenaContentSection {
  title: string;
  subtitle?: string;
  content: string;
  kind: NovenaSectionKind;
}

/**
 * Splits a novena day into its liturgical parts without rewriting the prayer text.
 * Unknown lines remain attached to the preceding section so no source text is lost.
 */
export function parseNovenaContentSections(content: string): NovenaContentSection[] {
  if (!content || typeof content !== "string") return [];

  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const sections: NovenaContentSection[] = [];
  const leadingLines: string[] = [];
  let current: NovenaContentSection | null = null;

  const flush = () => {
    if (!current) return;
    current.content = current.content.trim();
    current.subtitle = current.subtitle?.trim() || undefined;
    if (current.content || current.subtitle) sections.push(current);
    current = null;
  };

  const begin = (
    title: string,
    kind: NovenaSectionKind,
    contentText = "",
    subtitle?: string
  ) => {
    flush();
    current = { title, kind, content: contentText.trim(), subtitle };
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (current?.content) current.content += "\n";
      continue;
    }

    const lastDayPrayer = trimmed.match(/^Oração\s+para\s+o\s+último\s+dia\s*:\s*(.*)$/i);
    if (lastDayPrayer) {
      begin("Oração do último dia", "prayer", lastDayPrayer[1]);
      continue;
    }

    const dailyPrayer = trimmed.match(/^Oração\s*\(para todos os dias\)\s*:\s*(.*)$/i);
    if (dailyPrayer) {
      begin("Oração diária", "prayer", dailyPrayer[1]);
      continue;
    }

    const scripture = trimmed.match(/^Texto\s+Bíblico(?:\s*\(([^)]*)\))?\s*:\s*(.*)$/i);
    if (scripture) {
      const subtitle = [scripture[1], scripture[2]].filter(Boolean).join(" · ") || undefined;
      begin("Leitura bíblica", "scripture", "", subtitle);
      continue;
    }

    const hymn = trimmed.match(/^Hino(?:\s+Litúrgico|\s+\(de origem espanhola\))?\s*:?\s*(.*)$/i);
    if (hymn) {
      const subtitle = /\(de origem espanhola\)/i.test(trimmed) ? "De origem espanhola" : undefined;
      begin("Hino litúrgico", "hymn", hymn[1], subtitle);
      continue;
    }

    const antiphon = trimmed.match(/^Antífona\s+do\s+Magn[ií]ficat\b(.*)$/i);
    if (antiphon) {
      const subtitle = antiphon[1].replace(/^\s*[:\-–]\s*/, "").replace(/:\s*$/, "").trim() || undefined;
      begin("Antífona do Magnificat", "antiphon", "", subtitle);
      continue;
    }

    // Keep a wrapped explanatory parenthetical attached to the antiphon subtitle.
    // Check the subtitle itself: the first line may already have been captured inline
    // on the "Antífona do Magnificat" heading, so the continuation will not start with "(".
    if (
      current?.kind === "antiphon" &&
      current.subtitle?.trim().startsWith("(") &&
      !/\)\s*:?\s*$/.test(current.subtitle) &&
      !current.content.trim()
    ) {
      const nextSectionHeading = /^(?:Texto\s+Bíblico|Hino\b|Antífona\b|Oremos\b|Oração\b|\[Fazer o sinal da cruz\]|Pai[\s-]*Nosso\b)/i.test(trimmed);
      if (!nextSectionHeading) {
        current.subtitle = [current.subtitle, trimmed].filter(Boolean).join(" ");
        continue;
      }
    }

    // Also capture a parenthetical that begins on a separate line after the heading.
    if (
      current?.kind === "antiphon" &&
      !current.content.trim() &&
      !current.subtitle?.trim() &&
      /^\((?:do dia\s+\d+\s+ao\s+\d+|.*antífonas?\s+Ó).*$/i.test(trimmed)
    ) {
      current.subtitle = trimmed;
      continue;
    }

    const spokenAntiphon = trimmed.match(/^Antífona\s*\[dizer\]\s*:{1,2}\s*(.*)$/i);
    if (spokenAntiphon) {
      begin("Antífona em português", "antiphon", spokenAntiphon[1]);
      continue;
    }

    const magnificat = trimmed.match(/^\[Fazer o sinal da cruz\]\s*(.*)$/i);
    if (magnificat) {
      begin("Magnificat", "magnificat", magnificat[1], "Após o sinal da cruz");
      continue;
    }

    if (/^(?:E\s+reza-se\s+o\s+Magn[ií]ficat|Repete-se\s+a\s+antífona)\b/i.test(trimmed)) {
      begin("Indicação litúrgica", "rubric", trimmed);
      continue;
    }

    const oremos = trimmed.match(/^Oremos\s*:\s*(.*)$/i);
    if (oremos) {
      const isDaily = /^\(para todos os dias\)$/i.test(oremos[1].trim());
      begin("Oração conclusiva", "prayer", isDaily ? "" : oremos[1], isDaily ? "Para todos os dias" : undefined);
      continue;
    }

    const prayer = trimmed.match(/^Oração\s*:\s*(.*)$/i);
    if (prayer) {
      begin("Oração conclusiva", "prayer", prayer[1]);
      continue;
    }

    if (/^(?:\d+\s*)?Pai[\s-]*Nosso\b.*(?:Ave[\s-]*Maria|Glória).*$/i.test(trimmed)) {
      begin("Orações finais", "prayer", trimmed);
      continue;
    }

    if (/^Consagração\s+ao\s+Menino\s+Jesus(?:\s+no\s+Natal)?\s*$/i.test(trimmed)) {
      begin("Consagração ao Menino Jesus no Natal", "prayer");
      continue;
    }

    if (current) {
      current.content = current.content ? current.content + "\n" + line : line;
    } else {
      leadingLines.push(line);
    }
  }

  flush();

  if (leadingLines.length) {
    sections.unshift({
      title: "Texto complementar",
      kind: "text",
      content: leadingLines.join("\n").trim(),
    });
  }

  // The first day has a Latin Magnificat antiphon without an explicit heading.
  // Split it from the hymn so it receives the same visual treatment as later days.
  const portugueseIndex = sections.findIndex((section) => section.title === "Antífona em português");
  const hasEarlierAntiphon = portugueseIndex > 0 &&
    sections.slice(0, portugueseIndex).some((section) => section.kind === "antiphon");
  if (portugueseIndex > 0 && !hasEarlierAntiphon) {
    const previous = sections[portugueseIndex - 1];
    const previousLines = previous.content.split("\n");
    const latinStart = /^(?:Tu\s+es\s+qui\s+venturus|O\s+(?:sapientia|Adonai|radix|clavis|Oriens|Rex\s+gentium|Emmanuel)|Cum\s+ortus)\b/i;
    const latinIndex = previousLines.findIndex((line) => latinStart.test(line.trim()));
    if (latinIndex >= 0) {
      const latinText = previousLines.slice(latinIndex).join("\n").trim();
      previous.content = previousLines.slice(0, latinIndex).join("\n").trim();
      sections.splice(portugueseIndex, 0, {
        title: "Antífona do Magnificat",
        subtitle: "Em latim",
        content: latinText,
        kind: "antiphon",
      });
    }
  }

  return sections.filter((section) => section.content.length > 0 || !!section.subtitle);
}
