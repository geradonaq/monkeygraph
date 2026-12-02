import { createSignal } from "solid-js";

export interface GraphDrill {
  id: string;
  category: "all" | "sat_regressions" | "sat_quadratics" | "sat_linear" | "sat_circles" | "sat_inequalities";
  categoryLabel: string;
  title: string;
  description: string;
  targetExpression: string;
  desmosLatex: string;
  shortcutsUsed: string[];
  hint: string;
}

export const GRAPH_DRILLS: GraphDrill[] = [
  {
    id: "lin-1",
    category: "sat_linear",
    categoryLabel: "SAT Linear",
    title: "Slope-Intercept Form",
    description: "Instant slope m = 2 and y-intercept (0, 4)",
    targetExpression: "y = 2x + 4",
    desmosLatex: "y = 2x + 4",
    shortcutsUsed: ["basic equation"],
    hint: "Type directly: y = 2x + 4",
  },
  {
    id: "reg-1",
    category: "sat_regressions",
    categoryLabel: "SAT Hack: Regression",
    title: "Linear Regression (The #1 SAT Hack)",
    description: "Solves for m and b instantly from given points or tables",
    targetExpression: "y_1 ~ mx_1 + b",
    desmosLatex: "y_{1} ~ mx_{1} + b",
    shortcutsUsed: ["_ subscript", "~ tilde"],
    hint: "Use _ for subscript, ~ for regression tilde",
  },
  {
    id: "quad-1",
    category: "sat_quadratics",
    categoryLabel: "SAT Quadratics",
    title: "Vertex Form Parabola",
    description: "Parabola with vertex at (3, 4) opening upward",
    targetExpression: "y = (x - 3)^2 + 4",
    desmosLatex: "y = (x - 3)^2 + 4",
    shortcutsUsed: ["^ exponent", "→ escape power"],
    hint: "Type ^ for exponent, right arrow to return to baseline",
  },
  {
    id: "circ-1",
    category: "sat_circles",
    categoryLabel: "SAT Circles",
    title: "Circle Center-Radius Equation",
    description: "Center at (2, -3) with radius = 5",
    targetExpression: "(x - 2)^2 + (y + 3)^2 = 25",
    desmosLatex: "(x - 2)^2 + (y + 3)^2 = 25",
    shortcutsUsed: ["^ exponent", "→ escape"],
    hint: "Type ^2 then → to exit exponent before typing +",
  },
  {
    id: "reg-2",
    category: "sat_regressions",
    categoryLabel: "SAT Hack: Regression",
    title: "Quadratic Regression",
    description: "Finds vertex and coefficients a, b, c from data points",
    targetExpression: "y_1 ~ ax_1^2 + bx_1 + c",
    desmosLatex: "y_{1} ~ ax_{1}^2 + bx_{1} + c",
    shortcutsUsed: ["_ subscript", "~ tilde", "^ exponent"],
    hint: "Subscripts on y1 and x1, power on x1^2",
  },
  {
    id: "lin-2",
    category: "sat_linear",
    categoryLabel: "SAT Linear",
    title: "Fraction Slope Navigation",
    description: "Steep negative fractional slope",
    targetExpression: "y = -3/4x + 6",
    desmosLatex: "y = -\\frac{3}{4}x + 6",
    shortcutsUsed: ["/ fraction", "→ escape denominator"],
    hint: "Type -3/4 then right arrow → to place x next to the fraction",
  },
  {
    id: "ineq-1",
    category: "sat_inequalities",
    categoryLabel: "SAT Inequalities",
    title: "Inequality Shading",
    description: "Shades area below the boundary line",
    targetExpression: "y <= -x + 4",
    desmosLatex: "y \\le -x + 4",
    shortcutsUsed: ["<= inequality"],
    hint: "Type <= for less-than-or-equal sign (auto-renders as ≤)",
  },
  {
    id: "quad-2",
    category: "sat_quadratics",
    categoryLabel: "SAT Quadratics",
    title: "Factored X-Intercept Form",
    description: "Parabola with roots at x = -1 and x = 5",
    targetExpression: "y = -2(x + 1)(x - 5)",
    desmosLatex: "y = -2(x + 1)(x - 5)",
    shortcutsUsed: ["parentheses grouping"],
    hint: "Great for questions asking for vertex midway between zeros",
  },
  {
    id: "ineq-2",
    category: "sat_inequalities",
    categoryLabel: "SAT Domain Bounds",
    title: "Domain Restriction Bound",
    description: "Line restricted to positive x domain",
    targetExpression: "y = 2x - 1 {x > 0}",
    desmosLatex: "y = 2x - 1 \\left\\{x > 0\\right\\}",
    shortcutsUsed: ["{ } domain restriction"],
    hint: "Curly braces { } define domain in Desmos",
  },
  {
    id: "rad-1",
    category: "sat_linear",
    categoryLabel: "SAT Radicals",
    title: "Square Root Transformation",
    description: "Square root curve shifted left 4, down 2",
    targetExpression: "y = sqrt(x + 4) - 2",
    desmosLatex: "y = \\sqrt{x + 4} - 2",
    shortcutsUsed: ["sqrt radical", "→ escape radical"],
    hint: "Type sqrt then right arrow → to exit under the radical",
  },
];

export const [isGraphMode, setIsGraphMode] = createSignal<boolean>(true);
export const [selectedCategory, setSelectedCategory] = createSignal<string>("all");
export const [currentDrillIndex, setCurrentDrillIndex] = createSignal<number>(0);
