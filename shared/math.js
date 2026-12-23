/* Shared numerical functions. Pure maths: no DOM, no storage, no dependencies.
   Load before app.js, which re-exports everything here on window.PS. */
(function () {
  'use strict';
  function factorial(n) {
    if (n < 0 || Math.floor(n) !== n) return NaN;
    var r = 1; for (var i = 2; i <= n; i++) r *= i; return r;
  }
  function nPr(n, r) {
    if (r < 0 || r > n) return 0;
    var p = 1; for (var i = 0; i < r; i++) p *= n - i; return p;
  }
  function nCr(n, r) {
    if (r < 0 || r > n) return 0;
    r = Math.min(r, n - r);
    var c = 1; for (var i = 1; i <= r; i++) c = c * (n - r + i) / i;
    return c < 9e15 ? Math.round(c) : c;
  }
  var LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1;
    var a = LANCZOS[0], t = x + 7.5;
    for (var i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  /* regularized incomplete gamma: returns [P, Q] */
  function gammaPQ(a, x) {
    if (x <= 0) return [0, 1];
    if (x === Infinity) return [1, 0];
    var lead = Math.exp(-x + a * Math.log(x) - lgamma(a)), i;
    if (x < a + 1) {
      var term = 1 / a, sum = term;
      for (i = 1; i < 1000; i++) { term *= x / (a + i); sum += term; if (Math.abs(term) < Math.abs(sum) * 1e-16) break; }
      return [sum * lead, 1 - sum * lead];
    }
    var b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (i = 1; i < 1000; i++) {
      var an = -i * (i - a); b += 2;
      d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d; var del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return [1 - lead * h, lead * h];
  }
  /* regularized incomplete beta I_x(a, b) */
  function betaI(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    if (x > (a + 1) / (a + b + 2)) return 1 - betaI(b, a, 1 - x);
    var lead = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    var tiny = 1e-300, c = 1, d = 1 - (a + b) * x / (a + 1);
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d; var h = d;
    for (var m = 1; m < 1000; m++) {
      var m2 = 2 * m, aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d; var del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return lead * h / a;
  }
  function erf(x) { var p = gammaPQ(0.5, x * x)[0]; return x < 0 ? -p : p; }
  function normalPDF(x, mu, sd) {
    mu = mu === undefined ? 0 : mu; sd = sd === undefined ? 1 : sd;
    var z = (x - mu) / sd; return Math.exp(-z * z / 2) / (sd * Math.sqrt(2 * Math.PI));
  }
  function normalCDF(x, mu, sd) {
    mu = mu === undefined ? 0 : mu; sd = sd === undefined ? 1 : sd;
    var z = (x - mu) / sd, q = 0.5 * gammaPQ(0.5, z * z / 2)[1];
    return z < 0 ? q : 1 - q;
  }
  function tPDF(t, v) {
    return Math.exp(lgamma((v + 1) / 2) - lgamma(v / 2) - 0.5 * Math.log(v * Math.PI) - (v + 1) / 2 * Math.log(1 + t * t / v));
  }
  function tCDF(t, v) { var q = 0.5 * betaI(v / 2, 0.5, v / (v + t * t)); return t > 0 ? 1 - q : q; }
  function chi2PDF(x, k) {
    if (x < 0) return 0;
    if (x === 0) return k < 2 ? Infinity : k === 2 ? 0.5 : 0;
    return Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - k / 2 * Math.LN2 - lgamma(k / 2));
  }
  function chi2CDF(x, k) { return gammaPQ(k / 2, x / 2)[0]; }
  function chi2SF(x, k) { return gammaPQ(k / 2, x / 2)[1]; }
  function poissonPMF(k, lam) {
    if (k < 0 || Math.floor(k) !== k) return 0;
    if (lam === 0) return k === 0 ? 1 : 0;
    return Math.exp(k * Math.log(lam) - lam - lgamma(k + 1));
  }
  function binomialPMF(k, n, p) {
    if (k < 0 || k > n || Math.floor(k) !== k) return 0;
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    if (n <= 60) return nCr(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
    return Math.exp(lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }
  function invert(cdf, p, lo, hi) {
    for (var i = 0; i < 100; i++) { var mid = (lo + hi) / 2; if (cdf(mid) < p) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  function normalInv(p) { return invert(normalCDF, p, -40, 40); }
  function tInv(p, v) { return invert(function (t) { return tCDF(t, v); }, p, -1e4, 1e4); }
  function chi2Inv(p, k) { return invert(function (x) { return chi2CDF(x, k); }, p, 0, 1e4); }
  /* small seeded generator (mulberry32) so the first view of each simulation is reproducible */
  function rng(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussian(rand) { return Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()); }
  function mean(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
  function sd(a, population) {
    var m = mean(a), ss = a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0);
    return Math.sqrt(ss / (population ? a.length : a.length - 1));
  }
  /* Taylor coefficients c[k] = (kth derivative at a) / k! for 'exp', 'sin', 'cos' and 'log', where 'log' is ln(1 + x) with a > -1 */
  function taylorCoeffs(name, a, n) {
    var s = Math.sin(a), c = Math.cos(a), out = [];
    for (var k = 0; k <= n; k++) {
      if (name === 'log') out.push(k === 0 ? Math.log(1 + a) : (k % 2 ? 1 : -1) / (k * Math.pow(1 + a, k)));
      else out.push((name === 'exp' ? Math.exp(a) : (name === 'sin' ? [s, c, -s, -c] : [c, -s, -c, s])[k % 4]) / factorial(k));
    }
    return out;
  }
  /* c[0] + c[1] u + c[2] u^2 + ... by Horner's rule */
  function polyAt(c, u) { var r = 0; for (var k = c.length - 1; k >= 0; k--) r = r * u + c[k]; return r; }
  /* ln(e^x + e^-x) without overflow */
  function logTwoCosh(x) { x = Math.abs(x); return x + Math.log(1 + Math.exp(-2 * x)); }
  function fmt(x, d) {
    if (!isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '–';
    var s = x.toFixed(d === undefined ? 4 : d);
    if (Number(s) === 0) s = s.replace('-', '');
    return s.replace('-', '−');
  }
  function fmtP(p) { return p < 0.0001 ? '< 0.0001' : fmt(p, 4); }

  window.PSMath = {
    factorial: factorial, nCr: nCr, nPr: nPr, lgamma: lgamma, erf: erf, normalPDF: normalPDF, normalCDF: normalCDF,
    normalInv: normalInv, tPDF: tPDF, tCDF: tCDF, tInv: tInv, chi2PDF: chi2PDF, chi2CDF: chi2CDF, chi2SF: chi2SF,
    chi2Inv: chi2Inv, poissonPMF: poissonPMF, binomialPMF: binomialPMF, rng: rng, gaussian: gaussian, mean: mean, sd: sd,
    taylorCoeffs: taylorCoeffs, polyAt: polyAt, logTwoCosh: logTwoCosh,
    fmt: fmt, fmtP: fmtP
  };
})();
