import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { MathText } from './MathText';

export interface OlympiadProblem {
  id: string;
  title: string;
  level: string;
  statementParts: Array<{ text?: string; tex?: string; display?: boolean }>;
  hintParts: Array<{ text?: string; tex?: string; display?: boolean }>;
  solutionSteps: Array<{ heading?: string; text?: string; tex?: string; display?: boolean }>;
  takeaway: string;
}

interface RichContentProps {
  parts: Array<{ text?: string; tex?: string; display?: boolean }>;
}

function RichContent({ parts }: RichContentProps) {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-[#313D39]">
      <p>
        {parts.map((part, i) => {
          if (part.display && part.tex) {
            return <MathText key={i} tex={part.tex} display className="my-2 text-[#141918]" />;
          }
          if (part.tex) {
            return <MathText key={i} tex={part.tex} className="text-[#141918]" />;
          }
          return <span key={i}>{part.text}</span>;
        })}
      </p>
    </div>
  );
}

interface OlympiadSectionProps {
  problems: OlympiadProblem[];
  heading?: string;
}

export function OlympiadSection({
  problems,
  heading = 'Olympiad problems & worked derivations',
}: OlympiadSectionProps) {
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});

  if (problems.length === 0) return null;

  return (
    <section className="space-y-5 border-t border-[#DDE2DD] pt-8">
      <div className="space-y-1">
        <h2 className="font-display text-xl font-semibold text-[#141918] sm:text-2xl">
          {heading}
        </h2>
        <p className="text-sm text-[#52605C]">
          Attempt each problem geometrically on the phase plane before opening the hint or derivation.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {problems.map((prob, idx) => {
          const hintOpen = Boolean(openHints[prob.id]);
          const solOpen = Boolean(openSolutions[prob.id]);
          return (
            <article
              key={prob.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-[#DCE2DC] bg-white p-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#52605C]">
                  <span className="font-mono tabular-nums">Problem {idx + 1}</span>
                  <span>{prob.level}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#141918]">{prob.title}</h3>
                <RichContent parts={prob.statementParts} />
              </div>

              <div className="space-y-3 border-t border-[#E6EAE6] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={hintOpen}
                    onClick={() =>
                      setOpenHints((prev) => ({ ...prev, [prob.id]: !prev[prob.id] }))
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#CBD3CD] bg-[#F6F7F5] px-3 py-1.5 text-xs font-medium text-[#141918] cursor-pointer hover:bg-[#ECEFEA] transition-colors"
                  >
                    {hintOpen ? 'Hide hint' : 'Show hint'}
                    {hintOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-expanded={solOpen}
                    onClick={() =>
                      setOpenSolutions((prev) => ({ ...prev, [prob.id]: !prev[prob.id] }))
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#1D4ED8]/40 bg-[#EEF2FF] px-3 py-1.5 text-xs font-medium text-[#1D4ED8] cursor-pointer hover:bg-[#E0E7FF] transition-colors"
                  >
                    {solOpen ? 'Hide solution' : 'Show solution'}
                    {solOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {hintOpen && (
                  <div className="rounded-md border border-[#E6EAE6] bg-[#FAFBFA] p-3.5">
                    <p className="mb-1 text-xs font-medium text-[#0F766E]">Geometric hint</p>
                    <RichContent parts={prob.hintParts} />
                  </div>
                )}

                {solOpen && (
                  <div className="space-y-3 rounded-md border border-[#DCE2DC] bg-[#F8FAF8] p-4">
                    <p className="text-xs font-medium text-[#1D4ED8]">Worked derivation</p>
                    <ol className="space-y-2.5 text-sm leading-relaxed text-[#313D39]">
                      {prob.solutionSteps.map((step, sIdx) => (
                        <li key={sIdx} className="space-y-1">
                          {step.heading && (
                            <p className="text-xs font-semibold text-[#141918]">
                              {sIdx + 1}. {step.heading}
                            </p>
                          )}
                          {step.text && <p>{step.text}</p>}
                          {step.tex && (
                            <MathText
                              tex={step.tex}
                              display={step.display !== false}
                              className="text-[#141918]"
                            />
                          )}
                        </li>
                      ))}
                    </ol>
                    <p className="border-t border-[#E2E6E1] pt-2.5 text-xs text-[#43504C]">
                      <strong className="text-[#141918]">Olympiad takeaway:</strong> {prob.takeaway}
                    </p>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
