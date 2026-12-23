/* Course manifest for this guide. Load before shared/math.js and shared/app.js.
   courseId prefixes every saved key: here 'co1-done' and 'co1-toc'.
   Never change it, or readers lose their ticks. Every guide needs its own unique courseId. */
window.COURSE = {
  courseId: 'co1',
  modules: [
    { n: 1, file: 'module-1-functions.html', title: 'Functions of a Single Variable', topics: [
      ['functions', 'Functions: Domain, Codomain & Range'],
      ['injective-surjective', 'One-to-One, Onto & Inverse Functions'],
      ['symmetry', 'Even, Odd & Periodic Functions'],
      ['monotone', 'Bounded & Monotone Functions'],
      ['composition', 'Composition & Piecewise Rules'],
      ['families', 'The Function Families You Will Meet'],
      ['activations', 'Sigmoid, ReLU & Softplus']] },
    { n: 2, file: 'module-2-limits.html', title: 'Limits, Continuity & Differentiability', topics: [
      ['limits', 'Limits & the ε–δ Definition'],
      ['one-sided', 'One-Sided Limits, Limit Laws & the Squeeze Theorem'],
      ['infinity', 'Limits at Infinity & Infinite Limits'],
      ['lhopital', 'Indeterminate Forms & L’Hôpital’s Rule'],
      ['continuity', 'Continuity & Types of Discontinuity'],
      ['ivt', 'Intermediate Value Theorem & Bisection'],
      ['derivative', 'The Derivative: From Secant to Tangent'],
      ['differentiability', 'Differentiable Implies Continuous, Not the Reverse'],
      ['rules', 'Differentiation Rules & the Chain Rule'],
      ['implicit', 'Inverse, Implicit & Logarithmic Differentiation'],
      ['mean-value', 'Rolle’s Theorem & the Mean Value Theorem']] },
    { n: 3, file: 'module-3-taylor.html', title: 'Taylor Series & Local Approximation', topics: [
      ['taylor-polynomial', 'Taylor Polynomials'],
      ['remainder', 'Taylor’s Theorem: How Big Is the Error?'],
      ['standard-series', 'Standard Maclaurin Series & Where They Converge'],
      ['smooth-not-analytic', 'A Smooth Function Its Series Cannot See'],
      ['bridge', 'The Bridge to Optimization']] },
    { n: 4, file: 'module-4-extrema.html', title: 'Maxima & Minima', topics: [
      ['extrema', 'Local & Global Extrema'],
      ['extreme-value', 'Extreme Value Theorem'],
      ['critical-points', 'Critical Points & Fermat’s Theorem'],
      ['first-derivative-test', 'First Derivative Test'],
      ['second-derivative-test', 'Second Derivative Test & Inflection Points'],
      ['higher-order-test', 'Higher-Order Derivative Test'],
      ['closed-interval', 'The Closed-Interval Method']] },
    { n: 5, file: 'module-5-optimization.html', title: 'Single-Variable Optimization', topics: [
      ['formulation', 'Setting Up an Optimization Problem'],
      ['convexity', 'Convex Functions: The Chord Test'],
      ['convexity-tests', 'Testing Convexity with Derivatives'],
      ['global-optimality', 'Why Convexity Gives Global Answers'],
      ['gradient-descent', 'Gradient Descent & the Step Size'],
      ['newton', 'Newton’s Method for Optimization'],
      ['box-problem', 'Worked Problem: The Best Open Box'],
      ['least-squares', 'Worked Problem: Least Squares & Regularization']] }
  ]
};
