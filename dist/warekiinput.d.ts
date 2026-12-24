/*! WarekiInput 型定義 | BSD-3-Clause */

/** 表示・送信の形 */
type WarekiStyle = 'wareki' | 'short' | 'slash' | 'kanji' | 'iso' | 'code';

/** 失敗したときの理由 */
type WarekiErrorCode =
  | 'empty' | 'format' | 'ambiguous' | 'no-year' | 'not-exist'
  | 'era-range' | 'too-old' | 'min' | 'max';

interface ParseOptions {
  /** 'suggest'（既定）: 平成35年などはエラーにして候補を出す / 'convert': 正しい年に換算する */
  overflow?: 'suggest' | 'convert';
  /** 'error'（既定）/ 'current': 月日だけの入力を今年とみなす */
  noYear?: 'error' | 'current';
  /** '2026-01-01' / 'today' / 'today-18y' / 'today+30d' / 'today-6m' */
  min?: string | null;
  max?: string | null;
  /** 基準にする今日（ISO 形式）。省略時は日本時間の今日 */
  today?: string;
}

interface ParseSuccess {
  ok: true;
  /** 2026-12-23 の形 */
  iso: string;
  /** 元号名（令和など） */
  era: string;
  /** overflow: 'convert' で換算したとき、正しい和暦表記 */
  notice?: string;
}

interface ParseFailure {
  ok: false;
  code: WarekiErrorCode;
  /** 利用者に見せる日本語の説明 */
  message: string;
  /** era-range のとき、正しいと思われる日付（ISO 形式） */
  suggestion?: string | null;
  iso?: null;
}

type ParseResult = ParseSuccess | ParseFailure;

interface WarekiParts {
  era: string | null;
  key: string | null;
  year: number | null;
  westernYear: number;
  month: number;
  day: number;
  weekday: string;
}

interface Era {
  key: string;
  name: string;
  short: string;
  code: number;
  from: string;
  to: string | null;
}

interface FieldOptions {
  format?: WarekiStyle;
  submit?: WarekiStyle;
  overflow?: 'suggest' | 'convert';
  noYear?: 'error' | 'current';
  /** true で満年齢、'legal' で法律上の年齢（誕生日の前日に加算）を表示 */
  age?: boolean | 'legal';
  picker?: boolean;
  hint?: boolean;
  min?: string | null;
  max?: string | null;
  /** カレンダーボタンの文字（既定: 選択） */
  pickerLabel?: string;
}

interface GlobalConfig extends FieldOptions {
  /** false で自動の取り付けをしない */
  autoInit?: boolean;
  /** false で CSS を埋め込まない（dist/warekiinput.css を自分で読み込む） */
  css?: boolean;
  /** Content-Security-Policy の nonce */
  nonce?: string;
}

interface WarekiField {
  readonly input: HTMLInputElement;
  readonly hidden: HTMLInputElement;
  readonly options: FieldOptions;
  /** 読み取れた日付（ISO 形式）。読めないときは空文字 */
  readonly iso: string;
  getValue(): string;
  setValue(value: string): void;
  setOptions(options: FieldOptions): void;
  /** 取り付ける前の状態に戻す */
  destroy(): void;
}

interface WarekiChangeDetail {
  iso: string;
  /** 送信される値（submit の形） */
  value: string;
  result: ParseResult;
}

interface WarekiInputStatic {
  readonly version: string;
  readonly eras: readonly Era[];
  readonly css: string;
  parse(input: unknown, options?: ParseOptions): ParseResult;
  format(iso: string, style?: WarekiStyle): string;
  parts(iso: string): WarekiParts | null;
  weekday(iso: string): string;
  age(birthIso: string, on?: string | null, legal?: boolean): number;
  resolveDate(value: string | null | undefined, today?: string): string | null;
  mount(input: HTMLInputElement, options?: FieldOptions): WarekiField;
  init(root?: ParentNode): WarekiField[];
}

declare const WarekiInput: WarekiInputStatic;
declare namespace WarekiInput {
  export {
    WarekiStyle, WarekiErrorCode, ParseOptions, ParseSuccess, ParseFailure, ParseResult,
    WarekiParts, Era, FieldOptions, GlobalConfig, WarekiField, WarekiChangeDetail, WarekiInputStatic,
  };
}
export = WarekiInput;

declare global {
  interface Window {
    WarekiInput: WarekiInputStatic;
    WAREKIINPUT_CONFIG?: GlobalConfig;
  }
  interface HTMLElementEventMap {
    'warekiinput:change': CustomEvent<WarekiChangeDetail>;
  }
}
