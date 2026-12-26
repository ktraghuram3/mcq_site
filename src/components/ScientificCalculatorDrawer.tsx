import { useState } from 'react';
import { Calculator, Delete, X } from 'lucide-react';
import { evaluateScientificExpression, type AngleUnit } from '../utils/scientificCalc';

interface ScientificCalculatorDrawerProps {
  open: boolean;
  onClose: () => void;
  onInsertValue?: (value: string) => void;
}

const SCI_KEYS: Array<{ label: string; insert: string }> = [
  { label: 'sin', insert: 'sin(' },
  { label: 'cos', insert: 'cos(' },
  { label: 'tan', insert: 'tan(' },
  { label: 'log', insert: 'log(' },
  { label: 'ln', insert: 'ln(' },
  { label: '√', insert: 'sqrt(' },
  { label: 'x²', insert: '^2' },
  { label: 'xʸ', insert: '^' },
  { label: 'π', insert: 'pi' },
  { label: 'e', insert: 'e' },
];

const NUM_PAD: Array<{ label: string; insert?: string; action?: 'clear' | 'back' | 'eval' | 'ans' }> = [
  { label: '(', insert: '(' },
  { label: ')', insert: ')' },
  { label: 'Ans', action: 'ans' },
  { label: '÷', insert: '/' },
  { label: '7', insert: '7' },
  { label: '8', insert: '8' },
  { label: '9', insert: '9' },
  { label: '×', insert: '*' },
  { label: '4', insert: '4' },
  { label: '5', insert: '5' },
  { label: '6', insert: '6' },
  { label: '−', insert: '-' },
  { label: '1', insert: '1' },
  { label: '2', insert: '2' },
  { label: '3', insert: '3' },
  { label: '+', insert: '+' },
  { label: 'C', action: 'clear' },
  { label: '0', insert: '0' },
  { label: '.', insert: '.' },
  { label: '=', action: 'eval' },
];

export function ScientificCalculatorDrawer({
  open,
  onClose,
  onInsertValue,
}: ScientificCalculatorDrawerProps) {
  const [expression, setExpression] = useState('');
  const [resultText, setResultText] = useState<string>('0');
  const [lastAnswer, setLastAnswer] = useState<number>(0);
  const [angleUnit, setAngleUnit] = useState<AngleUnit>('DEG');
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!open) return null;

  const handleEvaluate = () => {
    const res = evaluateScientificExpression(expression, angleUnit, lastAnswer);
    if (res.ok) {
      setResultText(res.formatted);
      setLastAnswer(res.value);
      setErrorText(null);
    } else {
      setErrorText(res.error);
    }
  };

  const appendText = (chunk: string) => {
    setErrorText(null);
    setExpression((prev) => prev + chunk);
  };

  return (
    <div
      role="dialog"
      aria-label="Virtual GATE Scientific Calculator"
      className="fixed bottom-4 right-4 z-40 w-[330px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-[#167C73] shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#167C73] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 shrink-0" />
          <span className="font-display font-bold text-xs tracking-wide">
            Virtual GATE Scientific Calculator
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
            className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-[11px] font-mono-tabular font-bold"
            aria-label="Toggle angle unit between degrees and radians"
          >
            {angleUnit}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calculator"
            className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Display */}
      <div className="p-3.5 bg-[#F8FAFB] border-b border-[#E2E8EA]">
        <div className="flex items-center gap-1.5 mb-1.5">
          <input
            type="text"
            value={expression}
            onChange={(e) => {
              setErrorText(null);
              setExpression(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleEvaluate();
              }
            }}
            aria-label="Calculator expression input"
            placeholder="e.g., (2/3)*600 or sin(30)"
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#DCE5E4] bg-white font-mono-tabular text-xs text-[#1C1E21] focus:outline-none focus:border-[#167C73]"
          />
          <button
            type="button"
            onClick={() => setExpression((prev) => prev.slice(0, -1))}
            aria-label="Backspace"
            className="px-2 py-1.5 rounded-lg border border-[#DCE5E4] bg-white hover:bg-[#F3F6F7] text-[#5A6570]"
          >
            <Delete className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 min-h-[28px]">
          {errorText ? (
            <span className="text-xs font-medium text-[#DC2626]">{errorText}</span>
          ) : (
            <span className="text-xs text-[#5A6570]">Result ({angleUnit})</span>
          )}
          <span
            data-testid="calc-result"
            className="font-mono-tabular font-bold text-lg text-[#167C73] tabular-nums"
          >
            {resultText}
          </span>
        </div>

        {onInsertValue && !errorText && resultText !== '0' && (
          <button
            type="button"
            onClick={() => onInsertValue(resultText)}
            className="mt-2 w-full py-1.5 rounded-lg bg-[#EEF7F6] border border-[#C5E2DF] hover:bg-[#167C73] hover:text-white text-[11px] font-semibold text-[#0F625A] transition-colors"
          >
            Insert {resultText} into NAT Answer Box
          </button>
        )}
      </div>

      {/* Scientific Function Row */}
      <div className="p-3 space-y-2.5">
        <div className="grid grid-cols-5 gap-1.5">
          {SCI_KEYS.map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={() => appendText(k.insert)}
              className="py-1.5 rounded-lg border border-[#E2E8EA] bg-[#F8FAFB] hover:border-[#167C73] hover:text-[#167C73] font-mono-tabular text-xs font-semibold text-[#1C1E21] transition-colors"
            >
              {k.label}
            </button>
          ))}
        </div>

        {/* Numeric & Operator Keypad */}
        <div className="grid grid-cols-4 gap-1.5">
          {NUM_PAD.map((btn) => {
            const isEval = btn.action === 'eval';
            const isClear = btn.action === 'clear';
            return (
              <button
                key={btn.label}
                type="button"
                onClick={() => {
                  if (btn.action === 'clear') {
                    setExpression('');
                    setResultText('0');
                    setErrorText(null);
                  } else if (btn.action === 'ans') {
                    appendText('ans');
                  } else if (btn.action === 'eval') {
                    handleEvaluate();
                  } else if (btn.insert) {
                    appendText(btn.insert);
                  }
                }}
                className={`py-2 rounded-lg border font-mono-tabular text-xs font-bold transition-colors ${
                  isEval
                    ? 'bg-[#167C73] hover:bg-[#0F625A] border-[#167C73] text-white'
                    : isClear
                    ? 'bg-[#FEF2F2] hover:bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
                    : 'bg-white hover:border-[#167C73] border-[#DCE5E4] text-[#1C1E21]'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
