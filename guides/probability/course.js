/* Course manifest for this guide. Load before shared/math.js and shared/app.js.
   courseId prefixes every saved key: here 'ps1-done' and 'ps1-toc'.
   Never change it, or readers lose their ticks. Every guide needs its own unique courseId. */
window.COURSE = {
  courseId: 'ps1',
  modules: [
    { n: 1, file: 'module-1-foundations.html', title: 'Foundations & Probability Rules', topics: [
      ['sample-space', 'Sample Space & Events'], ['counting', 'Permutations & Combinations'], ['axioms', 'Probability Axioms'],
      ['mutually-exclusive', 'Mutually Exclusive Events'], ['independent', 'Independent Events'],
      ['conditional', 'Marginal, Conditional & Joint'], ['bayes', 'Bayes’ Theorem']] },
    { n: 2, file: 'module-2-stats-discrete.html', title: 'Descriptive Stats & Discrete', topics: [
      ['center-spread', 'Mean, Median, Mode & SD'], ['correlation', 'Covariance & Correlation'], ['random-variables', 'Random Variables'],
      ['pmf', 'Discrete Random Variables & PMF'], ['conditional-expectation', 'Conditional Expectation & Variance'],
      ['discrete-uniform', 'Discrete Uniform Distribution'], ['bernoulli', 'Bernoulli Distribution'],
      ['binomial', 'Binomial Distribution'], ['poisson', 'Poisson Distribution']] },
    { n: 3, file: 'module-3-continuous.html', title: 'Continuous Distributions', topics: [
      ['pdf', 'Continuous Variables & PDF'], ['cdf', 'Cumulative Distribution Function'], ['conditional-pdf', 'Conditional PDF'],
      ['uniform', 'Continuous Uniform Distribution'], ['exponential', 'Exponential Distribution'], ['normal', 'Normal Distribution'],
      ['standard-normal', 'Standard Normal (Z)'], ['student-t', 'Student’s t-Distribution'], ['chi-squared', 'Chi-Squared (χ²) Distribution']] },
    { n: 4, file: 'module-4-inference.html', title: 'CLT, Inference & Tests', topics: [
      ['clt', 'Central Limit Theorem'], ['confidence-intervals', 'Confidence Intervals'], ['hypothesis-testing', 'Hypothesis Testing Primer'],
      ['z-test', 'z-Test'], ['t-test', 't-Test'], ['chi-squared-test', 'Chi-Squared (χ²) Test']] }
  ]
};
