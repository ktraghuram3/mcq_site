/**
 * Safe recursive-descent mathematical expression evaluator for the
 * Virtual GATE / NTA Scientific Calculator (zero eval / zero Function constructor).
 * Supports +, -, *, /, ^, parentheses, unary minus, constants (pi, e),
 * and scientific functions (sin, cos, tan, asin, acos, atan, log, ln, sqrt, abs, exp).
 */

export type AngleUnit = 'DEG' | 'RAD';

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi');

  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < s.length && /[0-9.]/.test(s[i])) {
        if (s[i] === '.') dotCount += 1;
        if (dotCount > 1) throw new Error('Invalid decimal number');
        numStr += s[i];
        i += 1;
      }
      // Scientific notation e.g. 1.5e-3
      if (i < s.length && (s[i] === 'e' || s[i] === 'E')) {
        const nextCh = s[i + 1];
        if (nextCh && /[0-9+-]/.test(nextCh)) {
          numStr += s[i];
          i += 1;
          if (s[i] === '+' || s[i] === '-') {
            numStr += s[i];
            i += 1;
          }
          let expDigits = '';
          while (i < s.length && /[0-9]/.test(s[i])) {
            expDigits += s[i];
            i += 1;
          }
          if (!expDigits) throw new Error('Invalid exponent');
          numStr += expDigits;
        }
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) throw new Error('Invalid number');
      tokens.push({ type: 'number', value });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        ident += s[i];
        i += 1;
      }
      tokens.push({ type: 'ident', value: ident.toLowerCase() });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected character "${ch}"`);
  }

  return tokens;
}

export function evaluateScientificExpression(
  expression: string,
  angleUnit: AngleUnit = 'DEG',
  lastAnswer = 0
): { ok: true; value: number; formatted: string } | { ok: false; error: string } {
  const trimmed = expression.trim();
  if (!trimmed) return { ok: false, error: 'Enter an expression' };

  try {
    const tokens = tokenize(trimmed);
    let pos = 0;

    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    const toRad = (v: number) => (angleUnit === 'DEG' ? (v * Math.PI) / 180 : v);
    const fromRad = (v: number) => (angleUnit === 'DEG' ? (v * 180) / Math.PI : v);

    const parseExpression = (): number => {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: '+' | '-' }).value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parsePower();
      while (true) {
        const next = peek();
        if (next?.type === 'op' && (next.value === '*' || next.value === '/')) {
          const op = (consume() as { type: 'op'; value: '*' | '/' }).value;
          const right = parsePower();
          if (op === '/' && right === 0) throw new Error('Division by zero');
          left = op === '*' ? left * right : left / right;
        } else if (next?.type === 'lparen' || next?.type === 'ident') {
          // Implicit multiplication like 2pi or 3(4+5)
          left *= parsePower();
        } else {
          break;
        }
      }
      return left;
    };

    const parsePower = (): number => {
      const base = parseUnary();
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
        consume();
        const exponent = parsePower();
        return Math.pow(base, exponent);
      }
      return base;
    };

    const parseUnary = (): number => {
      const next = peek();
      if (next?.type === 'op' && (next.value === '+' || next.value === '-')) {
        consume();
        const val = parseUnary();
        return next.value === '-' ? -val : val;
      }
      return parsePrimary();
    };

    const parsePrimary = (): number => {
      const next = peek();
      if (!next) throw new Error('Incomplete expression');

      if (next.type === 'number') {
        consume();
        return next.value;
      }

      if (next.type === 'lparen') {
        consume();
        const val = parseExpression();
        if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
        consume();
        return val;
      }

      if (next.type === 'ident') {
        consume();
        const name = next.value;
        if (name === 'pi') return Math.PI;
        if (name === 'e') return Math.E;
        if (name === 'ans') return lastAnswer;

        let arg: number;
        if (peek()?.type === 'lparen') {
          consume();
          arg = parseExpression();
          if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
          consume();
        } else {
          arg = parseUnary();
        }

        switch (name) {
          case 'sin':
            return Math.sin(toRad(arg));
          case 'cos':
            return Math.cos(toRad(arg));
          case 'tan':
            return Math.tan(toRad(arg));
          case 'asin':
            return fromRad(Math.asin(arg));
          case 'acos':
            return fromRad(Math.acos(arg));
          case 'atan':
            return fromRad(Math.atan(arg));
          case 'log':
            if (arg <= 0) throw new Error('log domain error');
            return Math.log10(arg);
          case 'ln':
            if (arg <= 0) throw new Error('ln domain error');
            return Math.log(arg);
          case 'sqrt':
            if (arg < 0) throw new Error('sqrt domain error');
            return Math.sqrt(arg);
          case 'abs':
            return Math.abs(arg);
          case 'exp':
            return Math.exp(arg);
          default:
            throw new Error(`Unknown function "${name}"`);
        }
      }

      throw new Error('Syntax error');
    };

    const raw = parseExpression();
    if (pos < tokens.length) throw new Error('Unexpected trailing token');
    if (!Number.isFinite(raw)) throw new Error('Math overflow / NaN');

    // Clean floating-point noise like sin(30°) = 0.49999999999999994 -> 0.5
    const cleaned = Math.abs(raw) < 1e-12 ? 0 : Number(raw.toPrecision(10));
    return {
      ok: true,
      value: cleaned,
      formatted: String(cleaned),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid expression',
    };
  }
}
