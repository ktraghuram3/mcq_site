import { useMemo } from 'react';

interface FormattedQuestionTextProps {
  text: string;
  className?: string;
  listClassName?: string;
  accentLabelClass?: string;
  leadPrefix?: string;
}

const STATEMENT_ITEM_RE =
  /^(\((?:i|ii|iii|iv|v|vi|a|b|c|d|p|q|r|s|1|2|3|4|5|6)\)|(?:I|II|III|IV|V|VI)\.|[1-6]\.|[A-D]\.|•|Statement\s+(?:I|II|1|2):|कथन\s*(?:I|II|1|2):|अभिकथन\s*\(A\):|कारण\s*\(R\):)\s*([\s\S]+)$/i;

const HEADING_LINE_RE =
  /^(List[\s\-]*I|List[\s\-]*II|Column[\s\-]*I|Column[\s\-]*II|सूची[\s\-]*I|सूची[\s\-]*II)\s*:?$/i;

function splitInlineStatements(raw: string): string[] {
  const normalized = String(raw || '')
    .replace(/\r\n/g, '\n')
    .replace(
      /([:.?!\)])\s*(?=\((?:i|ii|iii|iv|v|vi)\)\s)/gi,
      '$1\n'
    )
    .replace(
      /([:.?!\)])\s*(?=(?:I|II|III|IV|V)\.\s)/g,
      '$1\n'
    )
    .replace(
      /([:.?!\)])\s*(?=(?:Statement\s+(?:I|II|1|2)|Assertion\s*\(A\)|Reason\s*\(R\)|कथन\s*(?:I|II|1|2)|अभिकथन\s*\(A\)|कारण\s*\(R\))\s*:)/gi,
      '$1\n'
    )
    .replace(
      /([:.?!\)])\s*(?=(?:List[\s\-]*I|List[\s\-]*II|Column[\s\-]*I|Column[\s\-]*II|सूची[\s\-]*I|सूची[\s\-]*II)\b)/gi,
      '$1\n'
    )
    .replace(
      /([:.?!\)])\s*(?=(?:Choose the correct|Select the correct|Which of the above|सही विकल्प चुन))/gi,
      '$1\n'
    );

  return normalized
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

type Block =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'list'; items: Array<{ label: string; body: string }> };

export function FormattedQuestionText({
  text,
  className = 'text-[15px] sm:text-base text-[#1C1E21] leading-relaxed',
  listClassName = 'text-sm sm:text-[15px] text-[#1C1E21] leading-relaxed',
  accentLabelClass = 'text-[#167C73]',
  leadPrefix,
}: FormattedQuestionTextProps) {
  const blocks = useMemo<Block[]>(() => {
    const lines = splitInlineStatements(text);
    const out: Block[] = [];
    for (const ln of lines) {
      if (HEADING_LINE_RE.test(ln)) {
        out.push({ kind: 'heading', text: ln });
        continue;
      }
      const m = ln.match(STATEMENT_ITEM_RE);
      if (m) {
        const item = { label: m[1].trim(), body: m[2].trim() };
        const last = out[out.length - 1];
        if (last && last.kind === 'list') {
          last.items.push(item);
        } else {
          out.push({ kind: 'list', items: [item] });
        }
        continue;
      }
      out.push({ kind: 'paragraph', text: ln });
    }
    return out;
  }, [text]);

  if (blocks.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {blocks.map((block, idx) => {
        if (block.kind === 'heading') {
          return (
            <p
              key={idx}
              className={`text-xs font-bold uppercase tracking-wide pt-1 ${accentLabelClass}`}
            >
              {block.text}
            </p>
          );
        }
        if (block.kind === 'list') {
          return (
            <ul
              key={idx}
              className={`space-y-1.5 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB] px-4 py-3 ${listClassName}`}
            >
              {block.items.map((item, j) => (
                <li key={j} className="flex items-start gap-2.5">
                  <span
                    className={`font-semibold shrink-0 tabular-nums ${accentLabelClass}`}
                  >
                    {item.label}
                  </span>
                  <span className="flex-1 font-normal">{item.body}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className={className}>
            {idx === 0 && leadPrefix ? (
              <span className={`font-bold mr-1.5 ${accentLabelClass}`}>{leadPrefix}</span>
            ) : null}
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
