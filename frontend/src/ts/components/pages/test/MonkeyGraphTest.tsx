import {
  createEffect,
  createMemo,
  createSignal,
  For,
  JSXElement,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import { playClick, playError } from "../../../controllers/sound-controller";
import {
  GRAPH_DRILLS,
  GraphDrill,
  isGraphMode,
  setIsGraphMode,
  selectedCategory,
  setSelectedCategory,
} from "../../../states/monkeygraph";

declare global {
  interface Window {
    Desmos?: {
      GraphingCalculator: (
        element: HTMLElement,
        options?: Record<string, unknown>,
      ) => any;
      Styles: {
        SOLID: string;
        DASHED: string;
        DOTTED: string;
      };
      Colors: {
        RED: string;
        GREEN: string;
        BLUE: string;
        ORANGE: string;
        PURPLE: string;
        BLACK: string;
      };
    };
  }
}

export function MonkeyGraphTest(): JSXElement {
  let calcContainerRef: HTMLDivElement | undefined;
  let inputRef: HTMLInputElement | undefined;
  let calculator: any = null;

  const [currentIndex, setCurrentIndex] = createSignal(0);
  const [userInput, setUserInput] = createSignal("");
  const [isCompleted, setIsCompleted] = createSignal(false);
  const [startTime, setStartTime] = createSignal<number | null>(null);
  const [totalKeystrokes, setTotalKeystrokes] = createSignal(0);
  const [correctKeystrokes, setCorrectKeystrokes] = createSignal(0);
  const [completedDrills, setCompletedDrills] = createSignal<string[]>([]);
  const [roundFinished, setRoundFinished] = createSignal(false);
  const [elapsedSeconds, setElapsedSeconds] = createSignal(0);

  // Filter drills by selected category
  const filteredDrills = createMemo(() => {
    const cat = selectedCategory();
    if (cat === "all") return GRAPH_DRILLS;
    return GRAPH_DRILLS.filter((d) => d.category === cat);
  });

  const currentDrill = createMemo<GraphDrill>(() => {
    const drills = filteredDrills();
    const idx = currentIndex();
    return drills[idx] ?? drills[0];
  });

  // Calculate stats
  const accuracy = createMemo(() => {
    if (totalKeystrokes() === 0) return 100;
    return Math.round((correctKeystrokes() / totalKeystrokes()) * 100);
  });

  const epm = createMemo(() => {
    const secs = elapsedSeconds();
    if (secs < 3) return 0;
    const completed = completedDrills().length;
    return Math.round((completed / (secs / 60)) * 10) / 10;
  });

  // Timer interval
  let timerInterval: any = null;
  const startTimerIfNeeded = () => {
    if (startTime() === null) {
      setStartTime(Date.now());
      timerInterval = setInterval(() => {
        const start = startTime();
        if (start !== null) {
          setElapsedSeconds(Math.floor((Date.now() - start) / 1000));
        }
      }, 500);
    }
  };

  const stopTimer = () => {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  };

  // Convert raw text into Desmos-compatible LaTeX
  const toLatex = (raw: string): string => {
    let s = raw;
    s = s.replace(/_(\w+)/g, "_{$1}");
    s = s.replace(/<=/g, "\\le");
    s = s.replace(/>=/g, "\\ge");
    s = s.replace(/sqrt\(([^)]+)\)/g, "\\sqrt{$1}");
    s = s.replace(/\{([^}]+)\}/g, "\\left\\{$1\\right\\}");
    return s;
  };

  // Sync with Desmos
  const updateDesmos = () => {
    if (!calculator) return;
    const drill = currentDrill();
    if (!drill) return;

    try {
      // Plot target as dashed line
      calculator.setExpression({
        id: "target_equation",
        latex: drill.desmosLatex,
        color: "#e2b714",
        lineStyle: window.Desmos?.Styles?.DASHED ?? "DASHED",
        lineWidth: 3,
      });

      // Plot user equation
      const currentInput = userInput().trim();
      if (currentInput.length > 0) {
        calculator.setExpression({
          id: "user_equation",
          latex: toLatex(currentInput),
          color: "#38bdf8",
          lineWidth: 3,
        });
      } else {
        calculator.removeExpression({ id: "user_equation" });
      }
    } catch {
      // Desmos silently ignores syntax while being typed
    }
  };

  // Initialize Desmos
  onMount(() => {
    if (calcContainerRef && window.Desmos) {
      calculator = window.Desmos.GraphingCalculator(calcContainerRef, {
        keypad: false,
        expressions: false,
        settingsMenu: false,
        zoomButtons: true,
        border: false,
        lockViewport: false,
      });

      updateDesmos();
    }

    if (inputRef) {
      inputRef.focus();
    }
  });

  onCleanup(() => {
    stopTimer();
    if (calculator) {
      try {
        calculator.destroy();
      } catch {
        // ignore
      }
    }
  });

  // Whenever drill changes or input changes, update Desmos
  createEffect(() => {
    currentDrill();
    userInput();
    updateDesmos();
  });

  // Handle drill advancement
  const handleSuccess = () => {
    setIsCompleted(true);
    const drill = currentDrill();
    setCompletedDrills([...completedDrills(), drill.id]);

    setTimeout(() => {
      setIsCompleted(false);
      setUserInput("");
      const nextIdx = currentIndex() + 1;
      if (nextIdx < filteredDrills().length) {
        setCurrentIndex(nextIdx);
        if (inputRef) inputRef.focus();
      } else {
        stopTimer();
        setRoundFinished(true);
      }
    }, 450);
  };

  // Key input handler
  const handleKeyDown = (e: KeyboardEvent) => {
    // Escape or Tab to reset
    if (e.key === "Escape") {
      e.preventDefault();
      resetRound();
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      resetRound();
      return;
    }

    startTimerIfNeeded();

    if (e.key === "Backspace") {
      void playClick();
      setUserInput((prev) => prev.slice(0, -1));
      return;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const char = e.key;
      const current = userInput();
      const target = currentDrill().targetExpression;
      const expectedChar = target[current.length];

      setTotalKeystrokes((n) => n + 1);

      if (char === expectedChar) {
        setCorrectKeystrokes((n) => n + 1);
        void playClick();
      } else {
        void playError();
      }

      const nextInput = current + char;
      setUserInput(nextInput);

      // Check for completion (normalize spaces)
      const cleanUser = nextInput.replace(/\s+/g, " ").trim();
      const cleanTarget = target.replace(/\s+/g, " ").trim();

      if (cleanUser === cleanTarget) {
        handleSuccess();
      }
    }
  };

  const resetRound = () => {
    stopTimer();
    setCurrentIndex(0);
    setUserInput("");
    setIsCompleted(false);
    setStartTime(null);
    setElapsedSeconds(0);
    setTotalKeystrokes(0);
    setCorrectKeystrokes(0);
    setCompletedDrills([]);
    setRoundFinished(false);
    if (calculator) {
      try {
        calculator.removeExpression({ id: "user_equation" });
      } catch {
        // ignore
      }
    }
    updateDesmos();
    if (inputRef) inputRef.focus();
  };

  return (
    <div
      class="monkeygraph-container mx-auto flex w-full max-w-[1100px] flex-col gap-6 py-4"
      onClick={() => inputRef?.focus()}
    >
      {/* Hidden input to catch focus & keyboard input */}
      <input
        ref={inputRef}
        type="text"
        class="pointer-events-none absolute -left-[9999px] opacity-0"
        onKeyDown={handleKeyDown}
        readOnly
      />

      {/* Top Bar Navigation / Filter */}
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-sub-alt pb-4">
        <div class="flex items-center gap-2 text-sm text-sub">
          <span class="rounded bg-sub-alt px-2.5 py-1 font-mono font-medium text-main">
            MONKEYGRAPH
          </span>
          <span class="text-xs">Desmos Speedrun Mode</span>
        </div>

        {/* Category Pills */}
        <div class="flex flex-wrap items-center gap-1 text-xs">
          <button
            class={`rounded px-2.5 py-1 transition-colors ${
              selectedCategory() === "all"
                ? "bg-sub-alt text-main font-semibold"
                : "text-sub hover:text-text"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCategory("all");
              resetRound();
            }}
          >
            All Drills
          </button>
          <button
            class={`rounded px-2.5 py-1 transition-colors ${
              selectedCategory() === "sat_regressions"
                ? "bg-sub-alt text-main font-semibold"
                : "text-sub hover:text-text"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCategory("sat_regressions");
              resetRound();
            }}
          >
            Regressions (Hacks)
          </button>
          <button
            class={`rounded px-2.5 py-1 transition-colors ${
              selectedCategory() === "sat_quadratics"
                ? "bg-sub-alt text-main font-semibold"
                : "text-sub hover:text-text"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCategory("sat_quadratics");
              resetRound();
            }}
          >
            Quadratics
          </button>
          <button
            class={`rounded px-2.5 py-1 transition-colors ${
              selectedCategory() === "sat_circles"
                ? "bg-sub-alt text-main font-semibold"
                : "text-sub hover:text-text"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCategory("sat_circles");
              resetRound();
            }}
          >
            Circles
          </button>
          <button
            class={`rounded px-2.5 py-1 transition-colors ${
              selectedCategory() === "sat_inequalities"
                ? "bg-sub-alt text-main font-semibold"
                : "text-sub hover:text-text"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedCategory("sat_inequalities");
              resetRound();
            }}
          >
            Inequalities & Bounds
          </button>
        </div>

        {/* Mode Exit Button */}
        <button
          class="rounded bg-sub-alt px-3 py-1 text-xs text-sub transition-colors hover:text-text"
          onClick={(e) => {
            e.stopPropagation();
            setIsGraphMode(false);
          }}
        >
          Exit to Words Mode
        </button>
      </div>

      <Show
        when={!roundFinished()}
        fallback={
          /* Round Finished Summary Card */
          <div class="flex flex-col items-center justify-center gap-6 rounded-xl bg-sub-alt/40 p-10 text-center">
            <h2 class="text-3xl font-bold text-main">Set Complete!</h2>
            <div class="grid grid-cols-3 gap-8">
              <div class="flex flex-col gap-1">
                <span class="text-xs uppercase tracking-wider text-sub">EPM</span>
                <span class="text-4xl font-extrabold text-main">{epm()}</span>
                <span class="text-[10px] text-sub">equations / min</span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="text-xs uppercase tracking-wider text-sub">Accuracy</span>
                <span class="text-4xl font-extrabold text-text">{accuracy()}%</span>
                <span class="text-[10px] text-sub">syntax precision</span>
              </div>
              <div class="flex flex-col gap-1">
                <span class="text-xs uppercase tracking-wider text-sub">Time</span>
                <span class="text-4xl font-extrabold text-sub">{elapsedSeconds()}s</span>
                <span class="text-[10px] text-sub">total elapsed</span>
              </div>
            </div>

            <button
              class="mt-4 flex items-center gap-2 rounded-lg bg-main px-6 py-2.5 font-semibold text-bg transition-opacity hover:opacity-90"
              onClick={(e) => {
                e.stopPropagation();
                resetRound();
              }}
            >
              Restart Set (Tab / Esc)
            </button>
          </div>
        }
      >
        {/* Main Arena: Left = Typing & Target, Right = Live Desmos Graph */}
        <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Column (7 cols): Target Prompt & Live Typing */}
          <div class="flex flex-col gap-5 lg:col-span-7">
            {/* Header info */}
            <div class="flex items-center justify-between text-xs text-sub">
              <div class="flex items-center gap-2">
                <span class="rounded bg-sub-alt px-2 py-0.5 text-main">
                  {currentDrill().categoryLabel}
                </span>
                <span class="font-medium text-text">{currentDrill().title}</span>
              </div>
              <div>
                Drill {currentIndex() + 1} / {filteredDrills().length}
              </div>
            </div>

            {/* Prompt Box */}
            <div
              class={`relative flex min-h-[140px] flex-col justify-center rounded-xl border bg-sub-alt/30 p-6 transition-all duration-200 ${
                isCompleted()
                  ? "border-main shadow-[0_0_20px_rgba(226,183,20,0.25)]"
                  : "border-sub-alt"
              }`}
            >
              <div class="mb-2 text-xs text-sub">{currentDrill().description}</div>

              {/* Character by character display */}
              <div class="font-mono text-2xl font-medium tracking-wider md:text-3xl">
                {(() => {
                  const target = currentDrill().targetExpression;
                  const input = userInput();
                  const elements: JSXElement[] = [];

                  for (let i = 0; i < target.length; i++) {
                    const targetChar = target[i];
                    const inputChar = input[i];

                    let charClass = "text-sub/50";
                    if (inputChar !== undefined) {
                      if (inputChar === targetChar) {
                        charClass = "text-text font-semibold";
                      } else {
                        charClass = "text-error underline";
                      }
                    }

                    const isCursor = i === input.length;

                    elements.push(
                      <span class={`relative ${charClass}`}>
                        <Show when={isCursor}>
                          <span class="animate-pulse text-main font-light">|</span>
                        </Show>
                        {targetChar}
                      </span>,
                    );
                  }

                  // If user typed beyond target
                  if (input.length > target.length) {
                    for (let i = target.length; i < input.length; i++) {
                      elements.push(
                        <span class="text-error underline">{input[i]}</span>,
                      );
                    }
                  }

                  return elements;
                })()}
              </div>

              {/* Hint */}
              <div class="mt-4 flex items-center gap-2 text-xs text-sub">
                <span class="text-main font-mono">Tip:</span>
                <span>{currentDrill().hint}</span>
              </div>
            </div>

            {/* Shortcut Keys Guide */}
            <div class="flex flex-wrap items-center gap-2 text-xs text-sub">
              <span class="font-medium">Active Shortcuts:</span>
              <For each={currentDrill().shortcutsUsed}>
                {(sc) => (
                  <span class="rounded bg-sub-alt px-2 py-0.5 font-mono text-[11px] text-text">
                    {sc}
                  </span>
                )}
              </For>
            </div>

            {/* Live Stats Bar */}
            <div class="flex items-center gap-6 text-sm text-sub">
              <div>
                EPM: <span class="font-bold text-main">{epm()}</span>
              </div>
              <div>
                Accuracy: <span class="font-bold text-text">{accuracy()}%</span>
              </div>
              <div>
                Time: <span class="font-bold text-sub">{elapsedSeconds()}s</span>
              </div>
              <div class="ml-auto text-xs text-sub/70">
                Press <kbd class="rounded bg-sub-alt px-1.5 py-0.5 text-text">Esc</kbd> to restart
              </div>
            </div>
          </div>

          {/* Right Column (5 cols): Embedded Live Desmos Graph */}
          <div class="flex flex-col gap-2 lg:col-span-5">
            <div class="flex items-center justify-between text-xs text-sub">
              <span class="font-medium">Live Desmos Canvas</span>
              <span class="text-[11px] text-main">Dashed = Target, Solid = Your Input</span>
            </div>

            <div
              ref={calcContainerRef}
              class="relative h-[360px] w-full overflow-hidden rounded-xl border border-sub-alt bg-bg shadow-inner"
              style={{
                "box-shadow": "inset 0 2px 8px rgba(0,0,0,0.4)",
              }}
            />
          </div>
        </div>
      </Show>
    </div>
  );
}
