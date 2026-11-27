/**
 * Multilingual streaming sentence chunker for low-latency voice synthesis.
 *
 * Extracts complete speakable sentences incrementally while Gemini text is still
 * streaming so TTS synthesis for sentence 1 starts immediately in parallel with
 * generation of sentences 2..N — preserving exact sentence order, zero truncation,
 * and full compatibility across all 32 supported scripts (Latin, Tamil, Telugu,
 * Devanagari, Malayalam, Kannada, Bengali, Gujarati, Arabic, CJK, Cyrillic, etc.).
 */

const SENTENCE_TERMINATORS = new Set([
  '.',
  '!',
  '?',
  '\n',
  '।', // Devanagari / Indic danda (U+0964)
  '॥', // Devanagari double danda (U+0965)
  '。', // CJK ideographic full stop
  '！', // Fullwidth exclamation
  '？', // Fullwidth question
  '؟', // Arabic question mark
  '۔', // Urdu/Arabic full stop
]);

const CLAUSE_BREAKS = new Set([',', ';', ':', '،', '、', '—', '–']);

const COMMON_ABBREVIATIONS = new Set([
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'sr',
  'jr',
  'st',
  'vs',
  'etc',
  'eg',
  'ie',
  'e.g',
  'i.e',
  'fig',
  'no',
  'vol',
]);

export interface SentenceChunkOptions {
  /** Minimum characters required before flushing the very first sentence (low for fast TTFA). */
  minFirstChunkChars?: number;
  /** Minimum characters for subsequent sentences (coalesces tiny sentences to avoid choppy audio). */
  minNextChunkChars?: number;
  /** Soft upper limit where a clause break (comma/semicolon) can flush a very long first sentence early. */
  maxFirstChunkClauseChars?: number;
  /** Maximum characters for any single chunk before forcing a clean word-boundary split. */
  maxChunkChars?: number;
}

function isDecimalOrVersionDot(text: string, idx: number): boolean {
  if (text[idx] !== '.') return false;
  const prev = idx > 0 ? text[idx - 1] : '';
  const next = idx + 1 < text.length ? text[idx + 1] : '';
  return /\d/.test(prev) && /\d/.test(next);
}

function isNumberedListDot(text: string, idx: number): boolean {
  if (text[idx] !== '.') return false;
  // Look back up to 3 chars to see if this is start-of-line "1." / "2." / "10."
  const prefix = text.slice(Math.max(0, idx - 4), idx);
  return /(?:^|\n|\s)\d{1,2}$/.test(prefix);
}

function isAbbreviationDot(text: string, idx: number): boolean {
  if (text[idx] !== '.') return false;
  const before = text.slice(Math.max(0, idx - 8), idx);
  const wordMatch = before.match(/([A-Za-z.]+)$/);
  if (!wordMatch) return false;
  const token = wordMatch[1].toLowerCase().replace(/^\.+/, '');
  if (token.length === 1) return true; // Single-letter initials like "A." or "U.S."
  return COMMON_ABBREVIATIONS.has(token);
}

function isValidSentenceEnd(text: string, idx: number): boolean {
  const ch = text[idx];
  if (!SENTENCE_TERMINATORS.has(ch)) return false;

  if (ch === '\n') return true;

  // CJK / Arabic / Devanagari terminators don't require trailing whitespace
  if (ch !== '.' && ch !== '!' && ch !== '?') {
    return true;
  }

  // Require end-of-buffer? Only if we know the stream ended (caller handles final flush).
  // While streaming, require the NEXT character to be whitespace, quote/bracket, or newline
  // so we never split inside URLs, file names, or decimals like "3.14" or "Node.js".
  const next = text[idx + 1];
  if (next === undefined) return false;
  if (!/[\s"'”’)\]]/.test(next)) return false;

  if (isDecimalOrVersionDot(text, idx)) return false;
  if (isNumberedListDot(text, idx)) return false;
  if (isAbbreviationDot(text, idx)) return false;

  return true;
}

/**
 * Stateful incremental sentence buffer used during live SSE text streaming.
 * Call `push(delta)` for each streamed text delta and `flush()` when the stream ends.
 */
export class StreamingSentenceChunker {
  private buffer = '';
  private emittedCount = 0;
  private readonly minFirstChunkChars: number;
  private readonly minNextChunkChars: number;
  private readonly maxFirstChunkClauseChars: number;
  private readonly maxChunkChars: number;

  constructor(options?: SentenceChunkOptions) {
    this.minFirstChunkChars = options?.minFirstChunkChars ?? 18;
    this.minNextChunkChars = options?.minNextChunkChars ?? 75;
    this.maxFirstChunkClauseChars = options?.maxFirstChunkClauseChars ?? 105;
    this.maxChunkChars = options?.maxChunkChars ?? 280;
  }

  push(delta: string): string[] {
    if (!delta) return [];
    this.buffer += delta;
    return this.extractReadyChunks();
  }

  /**
   * Flushes any remaining buffered text when the LLM stream completes.
   * Guarantees zero truncation — every trailing character is returned.
   */
  flush(): string[] {
    const ready = this.extractReadyChunks();
    const tail = this.buffer.trim();
    this.buffer = '';
    if (tail) {
      ready.push(tail);
      this.emittedCount++;
    }
    return ready;
  }

  getEmittedCount(): number {
    return this.emittedCount;
  }

  private extractReadyChunks(): string[] {
    const out: string[] = [];

    while (this.buffer.length > 0) {
      const isFirst = this.emittedCount === 0;
      const minChars = isFirst ? this.minFirstChunkChars : this.minNextChunkChars;

      // 1. Scan for a clean sentence terminator once we have at least `minChars`
      let splitAt = -1;
      for (let i = 0; i < this.buffer.length; i++) {
        if (isValidSentenceEnd(this.buffer, i)) {
          const candidate = this.buffer.slice(0, i + 1).trim();
          if (candidate.length >= minChars) {
            splitAt = i + 1;
            break;
          }
        }
      }

      // 2. If the very first sentence is unusually long, allow flushing at a natural clause break
      //    (comma/semicolon/colon) so the user starts hearing speech quickly without waiting
      if (splitAt === -1 && isFirst && this.buffer.length >= this.maxFirstChunkClauseChars) {
        for (let i = this.maxFirstChunkClauseChars - 1; i >= this.minFirstChunkChars; i--) {
          if (CLAUSE_BREAKS.has(this.buffer[i]) && /\s/.test(this.buffer[i + 1] ?? '')) {
            splitAt = i + 1;
            break;
          }
        }
      }

      // 3. Safety valve: if a single run-on paragraph exceeds maxChunkChars without punctuation,
      //    split cleanly on the nearest whitespace boundary
      if (splitAt === -1 && this.buffer.length >= this.maxChunkChars) {
        const spaceIdx = this.buffer.lastIndexOf(' ', this.maxChunkChars);
        if (spaceIdx >= minChars) {
          splitAt = spaceIdx + 1;
        }
      }

      if (splitAt === -1) break;

      const chunk = this.buffer.slice(0, splitAt).trim();
      this.buffer = this.buffer.slice(splitAt).replace(/^\s+/, '');
      if (chunk) {
        out.push(chunk);
        this.emittedCount++;
      }
    }

    return out;
  }
}

/**
 * Splits a complete text string into ordered, speakable sentence chunks (used for
 * long non-streamed "Read Aloud" clicks so chunk 0 plays quickly while chunks 1..N prefetch).
 */
export function splitTextIntoSpeechChunks(
  text: string,
  options?: SentenceChunkOptions
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const chunker = new StreamingSentenceChunker(options);
  const chunks = chunker.push(`${trimmed} `);
  const tail = chunker.flush();
  return [...chunks, ...tail];
}
