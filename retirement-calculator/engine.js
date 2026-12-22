// Someday's engine, version 2026.12-11. somedayretire.com
var SomedayEngine = (function () { var module = { exports: {} }; (function (module, exports) {
'use strict';
const ENGINE_VERSION = '2026.12-11';
const ENGINE_CHANGES = Object.freeze({
  '2026.11-1': 'method',
  '2026.11-2': 'method',
  '2026.11-3': 'rules',
  '2026.11-4': 'method',
  '2026.11-5': 'method',
  '2026.11-6': 'method',
  '2026.11-7': 'method',
  '2026.11-8': 'method',
  '2026.11-9': 'method',
  '2026.11-10': 'method',
  '2026.11-11': 'method',
  '2026.12-1': 'method',
  '2026.12-2': 'method',
  '2026.12-3': 'method',
  '2026.12-4': 'method',
  '2026.12-5': 'method',
  '2026.12-6': 'method',
  '2026.12-7': 'method',
  '2026.12-8': 'method',
  '2026.12-9': 'rules',
  '2026.12-10': 'none',
  '2026.12-11': 'none'
});
const ENGINE_CHANGE_NOTES = Object.freeze({
  '2026.12-1': Object.freeze(['homeLoanPaidAtStop', 'homeLoanRateDefault']),
  '2026.12-2': Object.freeze(['savingsEarningsTaxed', 'payslipAddBack']),
  '2026.12-6': Object.freeze(['division293']),
  '2026.12-7': Object.freeze(['helpRepaidPayslip', 'helpRepaidRedirect', 'division293']),
  '2026.12-8': Object.freeze(['helpRedirectPayslip'])
});
const MAX_WEEKLY_AMOUNT = 10000;
const PAY_PERIOD_WEEKS = Object.freeze({ week: 1, fortnight: 2, month: 52 / 12 });
const weeksIn = (period) => PAY_PERIOD_WEEKS[period] || 1;
function displayPeriod(input = {}, { retired = false } = {}) {
  return PAY_PERIOD_WEEKS[input.payPeriod] ? input.payPeriod : retired ? 'fortnight' : 'week';
}
const perPeriod = (weekly, period) => weekly * weeksIn(period);
const perPeriodShown = (weekly, period) => round10(perPeriod(weekly, period));
const weeklyFromPeriod = (amount, period) => amount / weeksIn(period);
const maxPerPeriod = (period) => Math.floor(MAX_WEEKLY_AMOUNT * weeksIn(period) / 10) * 10;
const ageFromBirth = (birth, asAt) => monthsBetween(birth, asAt) / 12;
const birthFromAge = (age, asAt) => ymOf(monthIndex(asAt) - Math.round(age * 12));
function withAgeFromBirth(input, asAt) {
  const out = Object.assign({}, input);
  if (input.birth) out.age = ageFromBirth(input.birth, asAt);
  if (input.partner && input.partner.birth) out.partner = Object.assign({}, input.partner, { age: ageFromBirth(input.partner.birth, asAt) });
  return out;
}
const DEFAULTS = Object.freeze({
  asAt: { year: 2026, month: 11 },
  ratesAsAt: { year: 2026, month: 11 },
  returnNominal: 0.079,
  returnLowNominal: 0.060,
  cpi: 0.025,
  wageDeflator: 0.037,
  wageGrowthNominal: 0.037,
  sgRate: 0.12,
  concessionalCap: 32500,
  contributionsTax: 0.15,
  adminFeePct: 0.002,
  outsideReturnWorkingReal: 0.03,
  outsideReturnRetiredReal: 0.035,
  preservationAge: 60,
  superReleaseAge: 65,
  agePensionAge: 67,
  horizonAge: 92,
  maxSearchAge: 75,
  pension: {
    single: { maxFn: 1237.70, assetsFreeHomeowner: 333000, assetsFreeRenter: 600000, incomeFreeFn: 226, deemingThreshold: 66800 },
    couple: { maxFnCombined: 1866.00, assetsFreeHomeowner: 499000, assetsFreeRenter: 766000, incomeFreeFn: 396, deemingThreshold: 110600 },
    assetsTaperPerThousandFn: 3,
    incomeTaper: 0.5,
    deemingLow: 0.0175, deemingHigh: 0.0375
  },
  rentAssistance: {
    single: { thresholdFn: 157.80, maxFn: 223.80 },
    couple: { thresholdFn: 255.80, maxFn: 211.00 },
    rate: 0.75
  },
  help: { threshold: 69528, upper: 129717, lowRate: 0.15, baseAtUpper: 9028, highRate: 0.17, topFrom: 186050, topRate: 0.10 },
  tax: { brackets: [[18200, 0], [45000, 0.15], [135000, 0.30], [190000, 0.37], [Infinity, 0.45]], medicare: 0.02,
         lito: { full: 700, fullTo: 37500, midTo: 45000, midAmount: 325, endTo: 66667, taper1: 0.05, taper2: 0.015 } },
  division293: { threshold: 250000, rate: 0.15 },
  surcharge: { rates: [0.01, 0.0125, 0.015], single: [105000, 123000, 164000], family: [210000, 246000, 328000], ownIncomeExempt: 28011 },
  targetReplacement: 0.80,
  asfa: { comfortableSingle: 1100, comfortableCouple: 1540, modestSingle: 710, modestCouple: 1030 },
  laterYearsAge: 75,
  homeLoanRate: 0.0614,
  nonConcessionalCap: 130000,
  taxOnSavingsEarnings: true,
  saleCostShare: 0.10,
  gifting: { freeAreaYear: 10000, freeAreaFiveYears: 30000, financialYears: 5, countedMonths: 60 }
});
const real = (n, cpi) => (1 + n) / (1 + cpi) - 1;
const realW = (n, P) => (1 + n) / (1 + P.wageDeflator) - 1;
const round10 = (v) => Math.round(v / 10) * 10;
const round1000 = (v) => Math.round(v / 1000) * 1000;
const monthIndex = (ym) => ym.year * 12 + (ym.month - 1);
const monthsBetween = (from, to) => monthIndex(to) - monthIndex(from);
const ymOf = (i) => ({ year: Math.floor(i / 12), month: i % 12 + 1 });
const financialYear = (i) => { const ym = ymOf(i); return ym.month >= 7 ? ym.year + 1 : ym.year; };
function inPlanDollars(P) {
  if (!P.ratesAsAt || !P.asAt) return P;
  const d = monthsBetween(P.ratesAsAt, P.asAt);
  if (!d) return P;
  const f = Math.pow(1 + P.wageDeflator, d / 12);
  const sc = (o, ks) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, ks.includes(k) ? v * f : v]));
  return Object.assign({}, P, {
    ratesAsAt: P.asAt,
    ratesFactor: (P.ratesFactor || 1) * f,
    concessionalCap: P.concessionalCap * f,
    nonConcessionalCap: (P.nonConcessionalCap || 0) * f,
    pension: Object.assign({}, P.pension, {
      single: sc(P.pension.single, ['maxFn', 'assetsFreeHomeowner', 'assetsFreeRenter', 'incomeFreeFn', 'deemingThreshold']),
      couple: sc(P.pension.couple, ['maxFnCombined', 'assetsFreeHomeowner', 'assetsFreeRenter', 'incomeFreeFn', 'deemingThreshold']) }),
    rentAssistance: Object.assign({}, P.rentAssistance, {
      single: sc(P.rentAssistance.single, ['thresholdFn', 'maxFn']), couple: sc(P.rentAssistance.couple, ['thresholdFn', 'maxFn']) }),
    help: sc(P.help, ['threshold', 'upper', 'baseAtUpper', 'topFrom']),
    tax: Object.assign({}, P.tax, { brackets: P.tax.brackets.map(([u, r]) => [u * f, r]),
      lito: sc(P.tax.lito, ['full', 'fullTo', 'midTo', 'midAmount', 'endTo']) }),
    surcharge: P.surcharge && Object.assign({}, P.surcharge, { single: P.surcharge.single.map(v => v * f),
      family: P.surcharge.family.map(v => v * f), ownIncomeExempt: P.surcharge.ownIncomeExempt * f }),
    asfa: sc(P.asfa, Object.keys(P.asfa))
  });
}
function incomeTax(salary, P = DEFAULTS) {
  P = inPlanDollars(P);
  let tax = 0, lower = 0;
  for (const [upper, rate] of P.tax.brackets) {
    if (salary > lower) tax += (Math.min(salary, upper) - lower) * rate;
    lower = upper;
  }
  const L = P.tax.lito;
  let lito = 0;
  if (salary <= L.fullTo) lito = L.full; else if (salary <= L.midTo) lito = L.full - (salary - L.fullTo) * L.taper1; else if (salary <= L.endTo) lito = L.midAmount - (salary - L.midTo) * L.taper2;
  return Math.max(0, tax - lito) + salary * P.tax.medicare;
}
const takeHomeWeeklyExact = (salary, P = DEFAULTS) => (salary - incomeTax(salary, P)) / 52;
function takeHomeWeekly(salary, P = DEFAULTS) { return round10(takeHomeWeeklyExact(salary, P)); }
function netPayWeekly(netPay, P) {
  if (!netPay || !(netPay.amount > 0)) return null;
  const d = netPay.asAt ? monthsBetween(netPay.asAt, P.asAt) : 0;
  return weeklyFromPeriod(netPay.amount, netPay.period) * Math.pow(1 + P.wageGrowthNominal, d / 12);
}
function takeHomeOf(person, P) {
  const np = netPayWeekly(person && person.netPay, P);
  const base = np != null ? np : person && person.salary ? takeHomeWeeklyExact(person.salary, P) : 0;
  return base + variableNetWeekly(person, P);
}
const variableAnnual = (person) => person && person.variablePay && person.variablePay.amount > 0
  ? weeklyFromPeriod(person.variablePay.amount, person.variablePay.period) * 52 : 0;
function variableNetWeekly(person, P) {
  const v = variableAnnual(person);
  if (!(v > 0)) return 0;
  const s = person.salary || 0;
  return (v - (incomeTax(s + v, P) - incomeTax(s, P))) / 52;
}
const payslipAfterHelp = (person) => !!(person.help && (person.help.balance > 0 || (person.help.repaidFrom && person.netPay
  && person.netPay.asAt && monthsBetween(person.netPay.asAt, person.help.repaidFrom) > 0)));
function payslipAddBackWeekly(person, P) {
  if (!person || netPayWeekly(person.netPay, P) == null) return 0;
  const s = person.salary || 0;
  const help = payslipAfterHelp(person) || (person.help && person.help.redirectToSuper) ? helpRepaymentAnnual(s, P) / 52 : 0;
  const sac = person.extraConcessionalAnnual > 0 ? takeHomeCostWeekly(s, person.extraConcessionalAnnual, P) : 0;
  return help + sac;
}
const takeHomeForTarget = (person, P) => takeHomeOf(person, P) + payslipAddBackWeekly(person, P);
function helpRepaymentAnnual(salary, P = DEFAULTS) {
  const h = inPlanDollars(P).help;
  if (salary <= h.threshold) return 0;
  if (salary <= h.upper) return h.lowRate * (salary - h.threshold);
  if (salary > h.topFrom) return h.topRate * salary;
  return h.baseAtUpper + h.highRate * (salary - h.upper);
}
function division293Annual(gross, voluntary, counted, P = DEFAULTS, deflator = 1) {
  const D = P.division293;
  if (!D) return 0;
  return D.rate * Math.max(0, Math.min(counted, gross - voluntary + counted - D.threshold / deflator));
}
function surchargeAnnual(people, couple, P = DEFAULTS) {
  const S = inPlanDollars(P).surcharge, total = people.reduce((s, p) => s + p.gross, 0);
  const starts = couple ? S.family : S.single;
  let rate = 0;
  for (let i = 0; i < starts.length; i++) if (total > starts[i]) rate = S.rates[i];
  return people.map(p => couple && p.gross <= S.ownIncomeExempt ? 0 : rate * Math.max(0, p.gross - p.voluntary));
}
function suggestedTarget(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const couple = input.household === 'couple';
  const mine = takeHomeForTarget(input, P), theirs = hasPartner(input) ? takeHomeForTarget(input.partner, P) : 0;
  if (!(mine > 0) && !(theirs > 0)) return couple && hasPartner(input) ? P.asfa.comfortableCouple : P.asfa.comfortableSingle;
  const th = mine + theirs;
  const F = P.ratesFactor || 1;
  return Math.min(MAX_WEEKLY_AMOUNT, round10(th * P.targetReplacement / F)) * F;
}
function agePensionAnnual(assets, { couple = false, homeowner = true, income = 0, nonDeemed = 0 } = {}, P = DEFAULTS) {
  const g = inPlanDollars(P).pension;
  if (couple) {
    const c = g.couple, B = 2 * assets, free = homeowner ? c.assetsFreeHomeowner : c.assetsFreeRenter;
    const byAssets = Math.max(0, c.maxFnCombined - g.assetsTaperPerThousandFn * Math.max(0, B - free) / 1000);
    const D = B - 2 * nonDeemed;
    const deemed = g.deemingLow * Math.min(D, c.deemingThreshold) + g.deemingHigh * Math.max(0, D - c.deemingThreshold);
    const byIncome = Math.max(0, c.maxFnCombined - g.incomeTaper * Math.max(0, (deemed + income) / 26 - c.incomeFreeFn));
    return Math.min(byAssets, byIncome) * 26 / 2;
  }
  const s = g.single, free = homeowner ? s.assetsFreeHomeowner : s.assetsFreeRenter;
  const byAssets = Math.max(0, s.maxFn - g.assetsTaperPerThousandFn * Math.max(0, assets - free) / 1000);
  const D = assets - nonDeemed;
  const deemed = g.deemingLow * Math.min(D, s.deemingThreshold) + g.deemingHigh * Math.max(0, D - s.deemingThreshold);
  const byIncome = Math.max(0, s.maxFn - g.incomeTaper * Math.max(0, (deemed + income) / 26 - s.incomeFreeFn));
  return Math.min(byAssets, byIncome) * 26;
}
function agePensionCoupleCombinedAnnual(B, { homeowner = true, income = 0, nonDeemed = 0 } = {}, P = DEFAULTS) {
  return agePensionAnnual(B / 2, { couple: true, homeowner, income, nonDeemed: nonDeemed / 2 }, P) * 2;
}
function agePensionCoupleHousehold(B, eligible, { homeowner = true, income = 0, nonDeemed = 0 } = {}, P = DEFAULTS) {
  return eligible === 0 ? 0 : agePensionCoupleCombinedAnnual(B, { homeowner, income, nonDeemed }, P) * (eligible / 2);
}
function rentAssistanceAnnual(rentWeekly, { couple = false } = {}, P = DEFAULTS) {
  const ra = inPlanDollars(P).rentAssistance, fn = rentWeekly * 2;
  if (couple) return Math.min(ra.couple.maxFn, Math.max(0, ra.rate * (fn - ra.couple.thresholdFn))) * 13;
  return Math.min(ra.single.maxFn, Math.max(0, ra.rate * (fn - ra.single.thresholdFn))) * 26;
}
function helpPayoffMonths(balance, salary, P = DEFAULTS) {
  P = inPlanDollars(P);
  if (!balance) return 0;
  const g = Math.pow(1 + real(P.wageGrowthNominal, P.cpi), 1 / 12);
  let b = balance, s = salary, m = 0;
  while (b > 0 && m < 600) { const rep = helpRepaymentAnnual(s, P) / 12; if (rep <= 0) return Infinity; b -= rep; s *= g; m++; }
  return m;
}
function mortgagePayoffMonths(balance, repaymentMonthly, rate) {
  if (!balance) return 0;
  const r = rate / 12;
  if (repaymentMonthly <= balance * r + 1e-9) return Infinity;
  if (r <= 0) return Math.ceil(balance / repaymentMonthly - 1e-9);
  return Math.ceil(-Math.log(1 - r * balance / repaymentMonthly) / Math.log(1 + r));
}
function mortgageBalanceAfter(balance, repaymentMonthly, rate, months) {
  const r = rate / 12;
  if (r <= 0) return Math.max(0, balance - repaymentMonthly * months);
  const g = Math.pow(1 + r, months);
  return Math.max(0, balance * g - repaymentMonthly * (g - 1) / r);
}
const loanRate = (home, P) => home.rate != null ? home.rate : P.homeLoanRate;
const defaultTarget = (i, P) => i.spendingWeekly > 0 ? Math.min(MAX_WEEKLY_AMOUNT, i.spendingWeekly) : suggestedTarget(i, P);
const costsOnTopOf = (i) => i.costsOnTop != null ? !!i.costsOnTop : i.weeklyTarget == null && i.spendingWeekly > 0;
function normalise(i, P) {
  return Object.assign({
    weeklyTarget: defaultTarget(i, P), laterWeeklyTarget: null, lumpSums: [], household: 'single',
    employerSuper: true, ownContribAnnual: 0, help: null, home: { status: 'own' }, outside: { value: 0, monthlyAdd: 0 },
    pensionEligible: true, hospitalCover: true, horizonAge: P.horizonAge,
    afterTaxContribAnnual: 0, spendingWeekly: null, property: null, sideIncome: null, taxRefundAnnual: 0, stoppingCosts: [],
    deposit: null, leftoverCounted: 0, drawFromSavings: null, sacrificeWhatIfAnnual: 0
  }, i, { costsOnTop: costsOnTopOf(i), home: normaliseHome(i.home, P), outside: Object.assign({ value: 0, monthlyAdd: 0 }, i.outside || {}),
    partner: hasPartner(i) ? normalisePartner(i.partner) : null,
    leftoverCounted: spendingAwaitsPartner(i) ? 0 : (i.leftoverCounted || 0) });
}
const spendingAwaitsPartner = (i) => hasPartner(i) && i.spendingForCouple === false;
function normaliseHome(h, P) {
  const home = Object.assign({ status: 'own' }, h || {});
  if (home.status === 'mortgage') { home.rate = loanRate(home, P); home.payOffAtStop = home.payOffAtStop !== false; }
  return home;
}
const normalisePartner = (p) => Object.assign({ superBalance: 0, salary: 0, employerSuper: true, ownContribAnnual: 0, stopAge: null,
  help: null, extraConcessionalAnnual: 0, afterTaxContribAnnual: 0 }, p);
const hasPartner = (i) => i.household === 'couple' && !!i.partner;
const partnerPay = (i) => hasPartner(i) ? (i.partner.salary || 0) : 0;
const partnerGap = (i) => hasPartner(i) ? i.age - i.partner.age : 0;
const searchLimitAge = (i, P) => P.maxSearchAge - Math.max(0, -partnerGap(i));
const bothPreservedAge = (i, P) => P.preservationAge + Math.max(0, partnerGap(i));
const partnerWorking = (p) => p.stopAge != null && p.stopAge > p.age + EPS;
const partnerSuperFrom = (p, P) => partnerWorking(p) ? Math.min(Math.max(P.preservationAge, p.stopAge), P.superReleaseAge) : P.preservationAge;
const EPS = 1e-9;
const propertyHeldAt = (x, idx) => !!(x.property && (x.property.saleYear == null || idx < x.property.saleYear * 12));
const sideActiveAt = (x, idx) => !!(x.sideIncome && (x.sideIncome.untilYear == null || idx < (x.sideIncome.untilYear + 1) * 12));
function otherIncomeRetiredAnnual(x, idx) {
  const rent = propertyHeldAt(x, idx) ? Math.max(0, x.property.rentWeekly || 0) * 52 : 0;
  const side = x.sideIncome && x.sideIncome.carriesOn && sideActiveAt(x, idx) ? Math.max(0, x.sideIncome.weekly || 0) * 52 : 0;
  return rent + side;
}
const propRepaying = (x) => !!(x.property && x.property.loanRepaymentMonthly > 0 && x.property.loan > 0);
const propLoanRate = (x, P) => x.property.loanRate != null ? x.property.loanRate : P.homeLoanRate;
function propertyLoanOwing(x, idx, P, defl) {
  const p = x.property;
  if (!propRepaying(x)) return p.loan || 0;
  return mortgageBalanceAfter(p.loan, p.loanRepaymentMonthly, propLoanRate(x, P), idx - monthIndex(P.asAt)) / defl;
}
function propertyRepaymentWeekly(x, idx, P, defl) {
  if (!propRepaying(x) || !propertyHeldAt(x, idx)) return 0;
  if (idx - monthIndex(P.asAt) >= mortgagePayoffMonths(x.property.loan, x.property.loanRepaymentMonthly, propLoanRate(x, P))) return 0;
  return x.property.loanRepaymentMonthly * 12 / 52 / defl;
}
const rentInterestAnnual = (x, idx, P, defl) => propertyHeldAt(x, idx)
  ? Math.min(Math.max(0, x.property.rentWeekly || 0) * 52, Math.max(0, propertyLoanOwing(x, idx, P, defl)) * propLoanRate(x, P)) : 0;
const propertyAssetsAt = (x, idx, P, defl) => propertyHeldAt(x, idx) ? Math.max(0, (x.property.value || 0) - propertyLoanOwing(x, idx, P, defl)) : 0;
const saleProceedsAt = (x, idx, P, defl) => x.property && x.property.saleYear != null && idx === x.property.saleYear * 12
  ? Math.max(0, (x.property.value || 0) * (1 - P.saleCostShare) - propertyLoanOwing(x, idx, P, defl)) : 0;
const costActiveAt = (c, idx) => c.endYear == null || idx < (c.endYear + 1) * 12;
const activeCostsWeekly = (x, idx) => (x.stoppingCosts || []).reduce((s, c) => s + (costActiveAt(c, idx) ? Math.max(0, c.weekly || 0) : 0), 0);
const clamp01 = (v) => Math.min(1, Math.max(0, v || 0));
const drawing = (x, idx) => !!(x.drawFromSavings && x.drawFromSavings.until && idx < monthIndex(x.drawFromSavings.until));
const stoppedCostsWeekly = (x, idx) => {
  let aside = 0, spent = 0;
  for (const c of x.stoppingCosts || []) {
    if (costActiveAt(c, idx)) continue;
    const w = Math.max(0, c.weekly || 0), s = clamp01(c.putAsideShare);
    aside += w * s; spent += w * (1 - s);
  }
  return { aside, spent };
};
function retirementPhase(R, b0, o0, x, P, opts) {
  const paid = retirementRun(R, b0, o0, x, P, opts);
  if (paid.payoffAge == null) return paid;
  const horizon = Math.max(x.horizonAge, opts.retireeMode ? x.age + 5 : R + 5);
  if (paid.failAge >= horizon - EPS) return paid;
  const kept = retirementRun(R, b0, o0, Object.assign({}, x, { home: Object.assign({}, x.home, { payOffAtStop: false }) }), P, opts);
  return Object.assign(kept, { keptRepaying: true });
}
function retirementRun(R, b0, o0, x, P, opts) {
  const rm = Math.pow(1 + real(opts.returnNominal, P.cpi), 1 / 12) - 1;
  const rom = Math.pow(1 + P.outsideReturnRetiredReal, 1 / 12) - 1, feeM = P.adminFeePct / 12;
  const couple = x.household === 'couple', renter = x.home.status === 'rent', homeowner = !renter;
  const mortgage = x.home.status === 'mortgage';
  const age0 = x.age;
  const mMonths = mortgage ? mortgagePayoffMonths(x.home.loanBalance, x.home.repaymentMonthly, x.home.rate) : 0;
  const mEndAge = age0 + mMonths / 12;
  const deflator = (at) => Math.pow(1 + P.wageDeflator, R - age0) * Math.pow(1 + P.cpi, at - R);
  const two = !!x.partner, gap = two ? x.age - x.partner.age : 0;
  const eligible = x.pensionEligible && !(couple && !two);
  const horizon = Math.max(x.horizonAge, opts.retireeMode ? x.age + 5 : R + 5);
  const stopAt = opts.stopAtAge || horizon;
  const n = Math.round((stopAt - R) * 12);
  let payoffAge = null, keptRepaying = false;
  let b = b0, pb = 0, o = o0, cleared = false, lumpUsed = 0, short = 0, shortPV = 0, firstPension = null, outsideShortAge = null;
  const paidBefore60 = { rent: false, homeLoan: false, oneOffCosts: false };
  let pensionBefore60 = 0;
  const GF = P.gifting, giftShare = couple && !two ? 0.5 : 1, usedInYear = {}, excesses = [], gifts = [];
  const month0 = monthIndex(P.asAt) + Math.round((R - age0) * 12);
  if (two) pb = opts.partnerSuper || 0;
  const pStop = two && opts.retireeMode && partnerWorking(x.partner) ? x.partner.stopAge : null;
  const pPay = pStop != null ? (x.partner.salary || 0) : 0;
  const pTakeHomeM = pPay > 0 ? takeHomeOf(x.partner, P) * 52 / 12 : 0;
  const pCounted = pStop != null ? Math.min(x.partner.employerSuper ? P.sgRate * pPay : (x.partner.ownContribAnnual || 0), P.concessionalCap) : 0;
  const pGross = pStop != null ? pPay + variableAnnual(x.partner) : 0, pVoluntary = pStop != null && !x.partner.employerSuper ? pCounted : 0;
  const pContribM = (at) => pCounted / 12 * (1 - P.contributionsTax) - division293Annual(pGross, pVoluntary, pCounted, P, deflator(at)) / 12;
  const partnerPayM = (otherGross) => x.hospitalCover !== false ? pTakeHomeM
    : pTakeHomeM - surchargeAnnual([{ gross: otherGross, voluntary: 0 }, { gross: pGross, voluntary: pVoluntary }], true, P).reduce((s, v) => s + v, 0) / 12;
  const pReach = pStop != null ? partnerSuperFrom(x.partner, P) : P.preservationAge;
  let pooled = false, poolShare = 0;
  let youPaying = false, partnerPaying = false;
  const counted = (age, paying) => paying || age >= P.agePensionAge - EPS;
  const pensions = [];
  const tr = opts.trace || null;
  let failAt = null;
  const end = (ok, failAge) => Object.assign({ ok, failAge, shortBefore60: short, shortPV, lumpUsed, payoffAge, keptRepaying, firstPension, outsideShortAge, gifts },
    opts.trackShortfall ? { paidBefore60, pensionBefore60 } : {}, opts.pensionTrace ? { pensions } : {});
  const giveGift = (amount, m, a) => {
    const dAt = deflator(Math.max(a, R));
    const nominal = amount * dAt, fy = financialYear(month0 + m);
    let window = 0;
    for (let y = fy - GF.financialYears + 1; y <= fy; y++) window += usedInYear[y] || 0;
    const room = Math.max(0, Math.min(GF.freeAreaYear * giftShare - (usedInYear[fy] || 0), GF.freeAreaFiveYears * giftShare - window));
    const inside = Math.min(nominal, room);
    usedInYear[fy] = (usedInYear[fy] || 0) + inside;
    if (nominal - inside > 0) excesses.push({ m, nominal: nominal - inside });
    const counted = giftShare < 1 ? Math.max(0, nominal - inside / giftShare) : nominal - inside;
    if (m + GF.countedMonths > 0) gifts.push({ age: a, counted: counted / dAt, untilAge: a + GF.countedMonths / 12 });
  };
  if (opts.retireeMode) {
    const past = x.lumpSums.filter(l => l.gift && l.amount > 0 && l.age < Math.floor(R + EPS)).sort((p, q) => p.age - q.age);
    for (const l of past) giveGift(l.amount, Math.round((l.age - R) * 12), l.age);
  }
  for (let m = 0; m < n; m++) {
    const a = R + m / 12, pa = a - gap;
    const pWorking = pStop != null && pa < pStop - EPS;
    let deprived = 0;
    for (const g of excesses) if (m > g.m && m < g.m + GF.countedMonths) deprived += g.nominal / deflator(a);
    const yourSuper = pooled ? b * (1 - poolShare) : b, partnerSuper = pooled ? b * poolShare : pb;
    const idx = month0 + m, otherGross = otherIncomeRetiredAnnual(x, idx);
    o += saleProceedsAt(x, idx, P, deflator(a));
    if (tr && !tr.end && !(a < tr.until - EPS)) tr.end = { super: yourSuper, partnerSuper, savings: o };
    const propAssets = propertyAssetsAt(x, idx, P, deflator(a));
    const assets = (counted(a, youPaying) ? yourSuper : 0) + (two && counted(pa, partnerPaying) ? partnerSuper : 0) + o + deprived + propAssets;
    let pension, elig = 0;
    if (two) {
      elig = x.pensionEligible ? (a >= P.agePensionAge - EPS ? 1 : 0) + (pa >= P.agePensionAge - EPS ? 1 : 0) : 0;
      pension = agePensionCoupleHousehold(assets, elig, { homeowner, income: (pWorking ? pPay : 0) + otherGross, nonDeemed: propAssets }, P) / 12;
    } else {
      pension = eligible && a >= P.agePensionAge - EPS ? agePensionAnnual(assets, { couple, homeowner, income: otherGross, nonDeemed: propAssets }, P) / 12 : 0;
    }
    const otherNetM = otherGross > 0 ? (otherGross - incomeTax(otherGross, P)) / 12 : 0;
    const costsM = x.costsOnTop ? (activeCostsWeekly(x, idx) + stoppedCostsWeekly(x, idx).spent) * 52 / 12 : 0;
    const propRepM = propertyRepaymentWeekly(x, idx, P, deflator(a)) * 52 / 12;
    if (opts.pensionTrace) pensions.push(pension);
    if (pension > 0 && firstPension === null) firstPension = { age: a, annual: pension * 12,
      you: a >= P.agePensionAge - EPS, partner: two && pa >= P.agePensionAge - EPS,
      test: { two, elig, couple, homeowner, assets, income: two ? (pWorking ? pPay : 0) + otherGross : otherGross, nonDeemed: propAssets } };
    const ra = renter && pension > 0 ? (two ? rentAssistanceAnnual(x.home.rentWeekly || 0, { couple: true }, P) * elig / 12
      : rentAssistanceAnnual(x.home.rentWeekly || 0, { couple }, P) / 12) : 0;
    const weekly = (x.laterWeeklyTarget != null && a >= P.laterYearsAge - EPS) ? x.laterWeeklyTarget : x.weeklyTarget;
    let oneOff = 0;
    for (let li = 0; li < x.lumpSums.length; li++) {
      const l = x.lumpSums[li];
      if (opts.retireeMode && l.age < Math.floor(R + EPS)) continue;
      const at = Math.max(l.age, R);
      if (!(at >= a - EPS && at < a + 1 / 12 - EPS)) continue;
      oneOff += l.amount;
      if (tr) tr.oneOffs.push({ m, index: li, amount: l.amount, gift: !!l.gift });
      if (l.gift && l.amount > 0) giveGift(l.amount, m, a);
    }
    let housing = renter ? (x.home.rentWeekly || 0) * 52 / 12 : 0, lump = 0;
    if (mortgage && a < mEndAge - EPS && !cleared) {
      let payNow = false, owing = 0;
      if (x.home.payOffAtStop && !opts.retireeMode && !keptRepaying && a >= P.preservationAge - EPS) {
        owing = mortgageBalanceAfter(x.home.loanBalance, x.home.repaymentMonthly, x.home.rate, Math.round((a - age0) * 12)) / deflator(a);
        const reach = o + (two ? ((!opts.respectPreservation || a >= P.preservationAge - EPS ? b : 0)
          + (!opts.respectPreservation || pa >= pReach - EPS ? pb : 0)) : b);
        const rest = Math.max(0, weekly * 52 / 12 + costsM + propRepM + housing - pension - ra - otherNetM - (pWorking ? partnerPayM(otherGross - rentInterestAnnual(x, idx, P, deflator(a))) : 0)) + oneOff;
        payNow = reach >= rest + owing - 1e-6;
        if (!payNow) keptRepaying = true;
      }
      if (payNow) {
        lump = owing; cleared = true; lumpUsed = lump; payoffAge = a;
      } else {
        housing += x.home.repaymentMonthly / deflator(a);
      }
    }
    const loanPaid = mortgage ? housing + lump : 0;
    lump += oneOff;
    if (opts.trackShortfall && (a < P.preservationAge - EPS || (two && pa < P.preservationAge - EPS))) {
      if (renter && (x.home.rentWeekly || 0) > 0) paidBefore60.rent = true;
      if (loanPaid > 0) paidBefore60.homeLoan = true;
      if (oneOff > 0) paidBefore60.oneOffCosts = true;
      pensionBefore60 += pension;
    }
    let need = Math.max(0, weekly * 52 / 12 + costsM + propRepM + housing - pension - ra - otherNetM - (pWorking ? partnerPayM(otherGross - rentInterestAnnual(x, idx, P, deflator(a))) : 0)) + lump;
    let rec = null;
    if (tr && a < tr.until - EPS) {
      const fixedW = (mortgage && housing > 0 ? x.home.repaymentMonthly * 12 / 52 / deflator(a) : 0) + propertyRepaymentWeekly(x, idx, P, deflator(a));
      rec = { m, age: a, super: yourSuper, partnerSuper, savings: o, property: propAssets, fixedW, weekly,
        costsW: x.costsOnTop ? activeCostsWeekly(x, idx) + stoppedCostsWeekly(x, idx).spent : 0, propW: propertyRepaymentWeekly(x, idx, P, deflator(a)),
        homeLoan: mortgage && !cleared && a < mEndAge - EPS
          ? mortgageBalanceAfter(x.home.loanBalance, x.home.repaymentMonthly, x.home.rate, Math.round((a - age0) * 12)) / deflator(a) : 0,
        spendW: weekly + (x.costsOnTop ? activeCostsWeekly(x, idx) + stoppedCostsWeekly(x, idx).spent : 0) + (renter ? (x.home.rentWeekly || 0) : 0) + fixedW,
        pension, ra, other: otherNetM,
        pensionShown: pension > 0 ? pensionAtPublishedAnnual({ two, elig, couple, homeowner, assets,
          income: two ? (pWorking ? pPay : 0) + otherGross : otherGross, nonDeemed: propAssets }, P) / 12 : 0,
        pay: pWorking ? partnerPayM(otherGross - rentInterestAnnual(x, idx, P, deflator(a))) : 0,
        lump, fromSavings: Math.min(o, need), fromSuper: 0, fromPartnerSuper: 0, unmet: 0, waiting: false };
      tr.months.push(rec);
    }
    if (o0 > 0 && outsideShortAge === null && need > o + 1e-6) outsideShortAge = a;
    const fromOutside = Math.min(o, need); o = (o - fromOutside) * (1 + rom); need -= fromOutside;
    if (two) {
      const youAt60 = a >= P.preservationAge - EPS, partnerAt60 = pa >= pReach - EPS;
      const youOpen = !opts.respectPreservation || youAt60;
      const partnerOpen = !opts.respectPreservation || partnerAt60;
      if (youAt60 && partnerAt60 && !pooled) { poolShare = b + pb > 0 ? pb / (b + pb) : 0; b += pb; pb = 0; pooled = true; }
      const open = (youOpen ? b : 0) + (partnerOpen ? pb : 0);
      if (need > 1e-6 && need > open + 1e-6) {
        const ranOut = (youOpen && partnerOpen) || !opts.trackShortfall
          || (opts.retireeMode && (youOpen ? 0 : b) + (partnerOpen ? 0 : pb) <= 1e-6);
        if (ranOut) { if (!tr) return end(false, a); if (failAt === null) failAt = a; }
        else { short += need - open; shortPV += (need - open) / Math.pow(1 + rom, m); }
        if (rec) { rec.unmet = need - open; rec.waiting = !ranOut; }
        need = open;
      }
      let fromYou, fromPartner;
      if (pooled) { fromYou = need; fromPartner = 0; }
      else {
        let rest = need;
        const y1 = youAt60 ? Math.min(rest, b) : 0; rest -= y1;
        const p1 = partnerAt60 ? Math.min(rest, pb) : 0; rest -= p1;
        const y2 = !youAt60 && youOpen ? Math.min(rest, b) : 0; rest -= y2;
        const p2 = !partnerAt60 && partnerOpen ? Math.min(rest, pb) : 0; rest -= p2;
        fromYou = y1 + y2; fromPartner = p1 + p2;
        if (rest > 0) { if (youOpen) fromYou += rest; else fromPartner += rest; }
      }
      if (rec) { rec.fromSuper = pooled ? fromYou * (1 - poolShare) : fromYou; rec.fromPartnerSuper = pooled ? fromYou * poolShare : fromPartner; }
      if (fromYou > 1e-6 && a >= P.preservationAge - EPS && (!pooled || poolShare < 1)) youPaying = true;
      if ((pooled ? fromYou : fromPartner) > 1e-6 && partnerAt60 && (!pooled || poolShare > 0)) partnerPaying = true;
      b = (b - fromYou) * (1 + rm) - (b - fromYou) * feeM;
      pb = (pb - fromPartner) * (1 + rm) - (pb - fromPartner) * feeM;
      const theirContrib = pWorking ? pContribM(a) : 0;
      if (theirContrib > 0) {
        if (pooled) { const theirs = b * poolShare + theirContrib; b += theirContrib; poolShare = b > 0 ? theirs / b : 0; }
        else pb += theirContrib;
      }
      continue;
    }
    const superOpen = !opts.respectPreservation || a >= P.preservationAge - EPS;
    if (need > 1e-6) {
      if (!superOpen) {
        if (opts.trackShortfall) { short += need; shortPV += need / Math.pow(1 + rom, m); if (rec) { rec.unmet = need; rec.waiting = true; } need = 0; }
        else return end(false, a);
      } else if (need > b + 1e-6) {
        if (!tr) return end(false, a);
        if (failAt === null) failAt = a;
        if (rec) rec.unmet = need - Math.max(0, b);
        need = Math.max(0, b);
      }
    }
    if (rec) rec.fromSuper = need;
    if (need > 1e-6 && a >= P.preservationAge - EPS) youPaying = true;
    b = (b - need) * (1 + rm) - (b - need) * feeM;
  }
  if (tr && !tr.end) tr.end = { super: pooled ? b * (1 - poolShare) : b, partnerSuper: pooled ? b * poolShare : pb, savings: o };
  return failAt === null ? end(true, R + n / 12) : end(false, failAt);
}
function someday(input, P = DEFAULTS, { returnNominal = P.returnNominal, respectPreservation = false } = {}) {
  P = inPlanDollars(P);
  const x = normalise(input, P);
  const w = workingSetup(x, P, returnNominal);
  const st = startState(x);
  const kMax = Math.max(0, (searchLimitAge(x, P) - x.age) * 12) + EPS;
  for (let k = 0; k <= kMax; k++) {
    const R = x.age + k / 12;
    const res = retirementPhase(R, st.b, st.o, x, P, { returnNominal, respectPreservation, partnerSuper: st.pb });
    if (res.ok) {
      const months = k, date = monthLabel(months, P);
      const r = { months, age: R, date, lumpUsed: res.lumpUsed, helpPayoffMonths: w.helpM,
        mortgagePayoffMonths: x.home.status === 'mortgage' ? mortgagePayoffMonths(x.home.loanBalance, x.home.repaymentMonthly, x.home.rate) : 0 };
      if (x.partner) r.partnerAge = R - partnerGap(x);
      if (x.home.status === 'mortgage' && x.home.loanBalance > 0) r.homeLoan = homeLoanAt(x, R, P, res);
      return r;
    }
    workingMonth(st, k, x, P, w);
  }
  return null;
}
function homeLoanAt(x, R, P, res = null) {
  const h = x.home, age0 = x.age;
  const n = mortgagePayoffMonths(h.loanBalance, h.repaymentMonthly, h.rate), endAge = age0 + n / 12;
  const owingNominal = (at) => mortgageBalanceAfter(h.loanBalance, h.repaymentMonthly, h.rate, Math.round((at - age0) * 12));
  const wagesTo = (at) => Math.pow(1 + P.wageDeflator, at - age0);
  const owingAtStop = R < endAge - EPS ? owingNominal(R) / wagesTo(R) : 0;
  const clearAt = Math.max(R, P.preservationAge);
  const cleared = res ? res.payoffAge != null : h.payOffAtStop !== false && clearAt < endAge - EPS;
  const paidOff = cleared ? owingNominal(clearAt) / (wagesTo(R) * Math.pow(1 + P.cpi, clearAt - R)) : 0;
  const paidAtStop = cleared && clearAt <= R + EPS;
  const repaying = R < endAge - EPS && !paidAtStop;
  const untilMonths = !repaying ? null : cleared ? Math.round((clearAt - age0) * 12) : n === Infinity ? null : n;
  return { payoffMonths: n === Infinity ? null : n, payoffDate: n === Infinity ? null : monthLabel(n, P),
    owingAtStop: Math.round(owingAtStop), owingAtStopShown: round1000(owingAtStop),
    paidOffAge: cleared ? clearAt : null, paidOff: Math.round(paidOff), paidOffShown: round1000(paidOff),
    repaidBefore60: R < P.preservationAge - EPS && R < endAge - EPS, keptRepaying: !!(res && res.keptRepaying),
    repaymentAtStopWeekly: repaying ? h.repaymentMonthly * 12 / 52 / wagesTo(R) : 0,
    repaidUntil: untilMonths == null ? null : monthLabel(untilMonths, P) };
}
const startState = (x) => ({ b: x.superBalance, o: x.outside.value, s: x.salary,
  pb: x.partner ? x.partner.superBalance : 0, ps: x.partner ? x.partner.salary : 0 });
function workingSetup(x, P, returnNominal) {
  const r = realW(returnNominal, P), rm = Math.pow(1 + r, 1 / 12) - 1;
  const gw = Math.pow(1 + realW(P.wageGrowthNominal, P), 1 / 12) - 1;
  const otherNow = otherTaxableBeforeAnnual(x, true, true), payAnnual = (x.salary || 0) + variableAnnual(x);
  const savingsTax = P.taxOnSavingsEarnings ? marginalRate(payAnnual + otherNow, P) : 0;
  const om = savingsTax > 0
    ? Math.pow((1 + ((1 + P.outsideReturnWorkingReal) * (1 + P.cpi) - 1) * (1 - savingsTax)) / (1 + P.wageDeflator), 1 / 12) - 1
    : Math.pow((1 + P.outsideReturnWorkingReal) * (1 + P.cpi) / (1 + P.wageDeflator), 1 / 12) - 1;
  const scenario = !!(x.workPattern || (x.breaks && x.breaks.length));
  const helpM = !x.help ? 0 : scenario ? helpPayoffMonthsScenario(x, P) : helpPayoffMonths(x.help.balance, x.salary, P);
  const marginal = 0.30 + P.tax.medicare;
  const redirectOn = !!(x.help && x.help.redirectToSuper && helpM !== Infinity);
  const redirectAnnual = redirectOn ? helpRepaymentAnnual(x.salary, P) / (1 - marginal) : 0;
  const cash = x.spendingWeekly != null;
  const afterTaxRate = (g) => g > 0 ? (g - (incomeTax(payAnnual + g, P) - incomeTax(payAnnual, P))) / 52 : 0;
  return { rm, gw, om, helpM, redirectAnnual, redirectOn, marginal, savingsTax,
    variableAnnual: variableAnnual(x),
    cash,
    payW: cash ? takeHomeOf(x, P) : 0, partnerPayW: cash && x.partner ? takeHomeOf(x.partner, P) : 0,
    otherW: cash ? [[afterTaxRate(otherTaxableBeforeAnnual(x, false, false)), afterTaxRate(otherTaxableBeforeAnnual(x, false, true))],
      [afterTaxRate(otherTaxableBeforeAnnual(x, true, false)), afterTaxRate(otherTaxableBeforeAnnual(x, true, true))]] : null,
    slip: netPayWeekly(x.netPay, P) != null,
    helpRepW: cash && x.help ? helpRepaymentAnnual(x.salary, P) / 52 : 0,
    slipAfterHelp: payslipAfterHelp(x),
    sacCostW: !cash ? 0 : netPayWeekly(x.netPay, P) != null
      ? (x.sacrificeWhatIfAnnual ? takeHomeCostWeekly(x.salary, x.extraConcessionalAnnual || 0, P)
        - takeHomeCostWeekly(x.salary, (x.extraConcessionalAnnual || 0) - x.sacrificeWhatIfAnnual, P) : 0)
      : (x.extraConcessionalAnnual > 0 ? takeHomeCostWeekly(x.salary, x.extraConcessionalAnnual, P) : 0),
    loanMonths: x.home.status === 'mortgage' ? mortgagePayoffMonths(x.home.loanBalance, x.home.repaymentMonthly, x.home.rate) : 0 };
}
const marginalRate = (income, P) => (incomeTax(income + 1000, P) - incomeTax(income, P)) / 1000;
const otherTaxableBeforeAnnual = (x, held, side) => (held && x.property ? Math.max(0, x.property.rentWeekly || 0) * 52 : 0)
  + (side && x.sideIncome ? Math.max(0, x.sideIncome.weekly || 0) * 52 : 0);
const otherWeekly = (x, w, idx) => w.otherW[propertyHeldAt(x, idx) ? 1 : 0][sideActiveAt(x, idx) ? 1 : 0];
const payForLeftWeekly = (w, k) => w.payW + (!w.slip ? (k < w.helpM || w.redirectOn ? -w.helpRepW : 0)
  : w.redirectOn ? 0 : w.slipAfterHelp ? (k >= w.helpM ? w.helpRepW : 0) : (k < w.helpM ? -w.helpRepW : 0)) - w.sacCostW;
function surchargeWeekly(x, P, w, k, idx, payShare) {
  if (x.hospitalCover !== false) return 0;
  const people = [{ gross: ((x.salary || 0) + w.variableAnnual) * payShare + otherTaxableBeforeAnnual(x, propertyHeldAt(x, idx), sideActiveAt(x, idx))
      - rentInterestAnnual(x, idx, P, Math.pow(1 + P.wageDeflator, k / 12)),
    voluntary: concessionalYear(x, (x.salary || 0) * payShare, payShare, payShare === 0, 1, k, P, w).voluntary }];
  if (x.partner) people.push({ gross: (x.partner.salary || 0) + variableAnnual(x.partner),
    voluntary: partnerConcessionalYear(x.partner, x.partner.salary || 0, 1, P).voluntary });
  const s = surchargeAnnual(people, x.household === 'couple', P);
  return ((x.taxRefundAnnual > 0 ? 0 : s[0]) + (s[1] || 0)) / 52;
}
const leftWeekly = (x, P, w, k, idx, payShare, stopped) => cashflowWeekly(x, P, w, k, idx, payShare, stopped).left;
function cashflowWeekly(x, P, w, k, idx, payShare, stopped) {
  const inW = payForLeftWeekly(w, k) * payShare + w.partnerPayW + otherWeekly(x, w, idx) + (x.taxRefundAnnual || 0) / 52
    - surchargeWeekly(x, P, w, k, idx, payShare);
  const h = x.home;
  const homeW = h.status === 'rent' ? (h.rentWeekly || 0)
    : h.status === 'mortgage' && k < w.loanMonths ? h.repaymentMonthly * 12 / 52 / Math.pow(1 + P.wageDeflator, k / 12) : 0;
  const asideW = (x.outside.monthlyAdd + (x.deposit ? x.deposit.monthlyAdd || 0 : 0)) * payShare * 12 / 52
    + (x.afterTaxContribAnnual || 0) * payShare / 52 + (x.partner ? x.partner.afterTaxContribAnnual || 0 : 0) / 52
    + stopped.aside;
  const propW = propertyRepaymentWeekly(x, idx, P, Math.pow(1 + P.wageDeflator, k / 12));
  return { inW, homeW, propW, asideW, left: inW - (homeW + propW + activeCostsWeekly(x, idx) + stopped.spent + asideW + x.spendingWeekly) };
}
const onBreakAt = (x, a) => (x.breaks || []).some(b => a >= b.fromAge - EPS && a < b.fromAge + b.months / 12 - EPS);
const shareAt = (x, a) => x.workPattern && a >= x.workPattern.fromAge - EPS ? x.workPattern.fraction : 1;
function helpPayoffMonthsScenario(x, P) {
  if (!x.help.balance) return 0;
  const g = Math.pow(1 + real(P.wageGrowthNominal, P.cpi), 1 / 12);
  let b = x.help.balance, s = x.salary, m = 0;
  while (b > 0 && m < 600) {
    const a = x.age + m / 12;
    const pay = onBreakAt(x, a) ? 0 : s * shareAt(x, a);
    b -= helpRepaymentAnnual(pay, P) / 12; s *= g; m++;
  }
  return b > 0 ? Infinity : m;
}
const typedOnPay = (amount, pay, share) => share === 1 ? amount : Math.min(amount, pay);
function concessionalYear(x, pay, share, onBreak, growth, k, P, w) {
  const base = onBreak ? 0 : (x.employerSuper ? P.sgRate * pay : typedOnPay(x.ownContribAnnual, pay, share));
  const redirect = share === 1 ? w.redirectAnnual : (w.redirectOn ? helpRepaymentAnnual(x.salary * share, P) / (1 - w.marginal) : 0);
  const extra = onBreak ? 0 : (k >= w.helpM ? redirect : 0);
  const sacrifice = onBreak ? 0 : typedOnPay(x.extraConcessionalAnnual || 0, pay, share);
  const varSuper = x.employerSuper && x.variablePay && x.variablePay.superOnIt
    ? P.sgRate * w.variableAnnual * growth * (onBreak ? 0 : share) : 0;
  const counted = Math.min(base + extra + sacrifice + varSuper, P.concessionalCap);
  return { counted, voluntary: counted - Math.min(counted, (x.employerSuper ? base : 0) + varSuper), sacrificed: extra + sacrifice };
}
function partnerConcessionalYear(p, pay, growth, P) {
  const varSuper = p.employerSuper && p.variablePay && p.variablePay.superOnIt ? P.sgRate * variableAnnual(p) * growth : 0;
  const all = (p.employerSuper ? P.sgRate * pay : p.ownContribAnnual) + (p.extraConcessionalAnnual || 0) + varSuper;
  const counted = Math.min(all, P.concessionalCap);
  return { counted, voluntary: counted - Math.min(counted, (p.employerSuper ? P.sgRate * pay : 0) + varSuper) };
}
function workingMonth(st, k, x, P, w, tr = null) {
  const a = x.age + k / 12;
  const onBreak = onBreakAt(x, a);
  const share = shareAt(x, a), pay = st.s * share;
  const payShare = onBreak ? 0 : share, growth = Math.pow(1 + w.gw, k), idx = monthIndex(P.asAt) + k;
  const sup = concessionalYear(x, pay, share, onBreak, growth, k, P, w);
  const gross = (onBreak ? 0 : pay) + w.variableAnnual * growth * payShare + otherTaxableBeforeAnnual(x, propertyHeldAt(x, idx), sideActiveAt(x, idx))
    - rentInterestAnnual(x, idx, P, Math.pow(1 + P.wageDeflator, k / 12));
  const tax293 = division293Annual(gross, sup.voluntary, sup.counted, P, Math.pow(1 + P.wageDeflator, k / 12));
  if (tax293 > 0) st.d293 = true;
  const c = sup.counted / 12 * (1 - P.contributionsTax) - tax293 / 12;
  const nc = Math.min((x.afterTaxContribAnnual || 0) * payShare, P.nonConcessionalCap) / 12;
  st.b = st.b * (1 + w.rm) + c - st.b * P.adminFeePct / 12 + nc;
  const stopped = stoppedCostsWeekly(x, idx);
  let add = x.outside.monthlyAdd * payShare + stopped.aside * 52 / 12 + saleProceedsAt(x, idx, P, Math.pow(1 + P.wageDeflator, k / 12));
  let counted = 0;
  if (w.cash) {
    const left = leftWeekly(x, P, w, k, idx, payShare, stopped) * 52 / 12;
    if (left > 0) counted = clamp01(x.leftoverCounted) * left;
    else if (left < 0 && x.drawFromSavings && drawing(x, idx)) counted = left;
    add += counted;
  }
  if (tr) Object.assign(tr, { payShare, sacrificed: sup.sacrificed, counted, stopped, unpaid: Math.max(0, -(st.o * (1 + w.om) + add)) });
  st.o = Math.max(0, st.o * (1 + w.om) + add);
  st.s *= 1 + w.gw;
  if (x.partner) partnerMonth(st, x.partner, P, w, k);
}
function partnerMonth(st, p, P, w, k) {
  const growth = Math.pow(1 + w.gw, k), sup = partnerConcessionalYear(p, st.ps, growth, P);
  const tax293 = division293Annual(st.ps + variableAnnual(p) * growth, sup.voluntary, sup.counted, P, Math.pow(1 + P.wageDeflator, k / 12));
  if (tax293 > 0) st.pd293 = true;
  const nc = Math.min(p.afterTaxContribAnnual || 0, P.nonConcessionalCap) / 12;
  st.pb = st.pb * (1 + w.rm) + (sup.counted / 12 * (1 - P.contributionsTax) - tax293 / 12) - st.pb * P.adminFeePct / 12 + nc;
  st.ps *= 1 + w.gw;
}
function bridgeNeeded(input, months, P = DEFAULTS, returnNominal = P.returnNominal) {
  return round1000(bridgeFigures(inPlanDollars(P), input, months, returnNominal).need);
}
const BRIDGE_STEPS = 4, BRIDGE_HALVINGS = 16, BRIDGE_TOL = 1, BRIDGE_MIN_SLOPE = 0.05;
const NOTHING_PAID = Object.freeze({ rent: false, homeLoan: false, oneOffCosts: false });
function bridgeFigures(P, input, months, returnNominal, forReveal = false) {
  const x = normalise(input, P), R = x.age + months / 12;
  const w = workingSetup(x, P, returnNominal), st = startState(x);
  for (let k = 0; k < months; k++) workingMonth(st, k, x, P, w);
  const held = st.o;
  const none = { need: 0, held, paid: NOTHING_PAID, covered: true, lowersPension: false };
  if (R >= P.preservationAge - EPS && R - partnerGap(x) >= P.preservationAge - EPS) return none;
  const run = (o) => retirementPhase(R, st.b, o, x, P, { returnNominal, respectPreservation: true, trackShortfall: true, partnerSuper: st.pb });
  const shortPV = (o) => run(o).shortPV;
  const run0 = run(0), h0 = run0.shortPV;
  if (!(h0 > 0)) return none;
  if (!x.partner) return { need: h0, held, paid: run0.paidBefore60, covered: held >= h0 - BRIDGE_TOL, lowersPension: false };
  let lo = 0, hLo = h0, hi = h0, hHi = shortPV(hi);
  for (let i = 0; i < BRIDGE_STEPS && hHi > BRIDGE_TOL; i++) {
    const slope = Math.max((hLo - hHi) / (hi - lo), BRIDGE_MIN_SLOPE);
    lo = hi; hLo = hHi; hi += hHi / slope; hHi = shortPV(hi);
  }
  for (let i = 0; i < BRIDGE_HALVINGS; i++) {
    const mid = (lo + hi) / 2;
    if (shortPV(mid) > BRIDGE_TOL) lo = mid; else hi = mid;
  }
  if (!forReveal) return { need: hi, held };
  return { need: hi, held, paid: run0.paidBefore60, covered: shortPV(held) <= BRIDGE_TOL,
    lowersPension: run(hi).pensionBefore60 < run0.pensionBefore60 - BRIDGE_TOL };
}
function laterAtShare(x) {
  if (x.laterWeeklyTarget == null || !(x.weeklyTarget > 0)) return () => null;
  const share = x.laterWeeklyTarget / x.weeklyTarget;
  return (t) => t * share;
}
const MAX_WEEKLY_SEARCH_CAP = 20000;
const SHORT_HEADLINE_MONTHS = 60;
function maxWeeklyAtPreservation(input, P = DEFAULTS, { returnNominal = P.returnNominal } = {}) {
  P = inPlanDollars(P);
  const by = hasPartner(input) ? bothPreservedAge(input, P) : P.preservationAge;
  if (input.age >= by - EPS) return null;
  const later = laterAtShare(normalise(input, P));
  const works = (t) => {
    const r = someday(Object.assign({}, input, { weeklyTarget: t, laterWeeklyTarget: later(t) }), P, { returnNominal, respectPreservation: true });
    return r !== null && r.age < by + 1 / 12 - EPS;
  };
  const cap = MAX_WEEKLY_SEARCH_CAP;
  if (!works(10)) return 0;
  let lo = 10, hi = 1000;
  while (works(hi)) { lo = hi; if (hi >= cap) return cap; hi = Math.min(hi * 2, cap); }
  while (hi - lo > 10) { const mid = lo + Math.floor((hi - lo) / 20) * 10; if (works(mid)) lo = mid; else hi = mid; }
  return lo;
}
function searchWeekly(works) {
  const cap = MAX_WEEKLY_SEARCH_CAP;
  if (!works(10)) return 0;
  let lo = 10, hi = 1000;
  while (works(hi)) { lo = hi; if (hi >= cap) return cap; hi = Math.min(hi * 2, cap); }
  while (hi - lo > 10) { const mid = lo + Math.floor((hi - lo) / 20) * 10; if (works(mid)) lo = mid; else hi = mid; }
  return lo;
}
function stopAgeCore(input, stopAge, P, returnNominal) {
  const x0 = normalise(input, P);
  const k = Math.max(0, Math.round((stopAge - x0.age) * 12));
  const w = workingSetup(x0, P, returnNominal);
  const st = startState(x0);
  for (let m = 0; m < k; m++) workingMonth(st, m, x0, P, w);
  const R = x0.age + k / 12, gap = partnerGap(x0);
  const later = laterAtShare(x0);
  const withT = (t) => Object.assign({}, x0, { weeklyTarget: t, laterWeeklyTarget: later(t) });
  const weekly = searchWeekly(t => retirementPhase(R, st.b, st.o, withT(t), P, { returnNominal, partnerSuper: st.pb }).ok);
  const beforePreservation = R < P.preservationAge - EPS || (!!x0.partner && R - gap < P.preservationAge - EPS);
  const weeklyAccessible = beforePreservation
    ? searchWeekly(t => retirementPhase(R, st.b, st.o, withT(t), P, { returnNominal, respectPreservation: true, partnerSuper: st.pb }).ok) : weekly;
  const bridge = !beforePreservation ? 0
    : bridgeNeeded(Object.assign({}, input, { weeklyTarget: weekly, laterWeeklyTarget: later(weekly), costsOnTop: x0.costsOnTop }), k, P, returnNominal);
  const r = { weekly, stopAge: R, months: k, date: monthLabel(k, P), beforePreservation, bridgeNeeded: bridge, weeklyAccessible };
  if (x0.partner) r.partnerStopAge = R - gap;
  return r;
}
function weeklyAtStopAge(input, stopAge, P = DEFAULTS, { returnNominal = P.returnNominal } = {}) {
  P = inPlanDollars(P);
  if (stopAge > Math.max(searchLimitAge(input, P), input.age) + EPS) return null;
  const r = stopAgeCore(input, stopAge, P, returnNominal);
  const low = P.returnLowNominal < returnNominal ? stopAgeCore(input, stopAge, P, P.returnLowNominal) : null;
  r.weeklyLower = low ? low.weekly : null;
  r.weeklyAccessibleLower = low ? low.weeklyAccessible : null;
  return r;
}
function whatIfDate(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const lowerApplies = P.returnLowNominal < P.returnNominal;
  return { result: someday(input, P), resultLower: lowerApplies ? someday(input, P, { returnNominal: P.returnLowNominal }) : null };
}
function salarySacrificeRoom(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const x = normalise(input, P), share = shareAt(x, x.age), w = workingSetup(x, P, P.returnNominal), pay = x.salary * share;
  const base = x.employerSuper ? P.sgRate * pay : typedOnPay(x.ownContribAnnual, pay, share);
  const redirect = 0 >= w.helpM ? w.redirectAnnual : 0;
  return Math.max(0, P.concessionalCap - base - redirect);
}
function whatIfSacrifice(input, annual, P = DEFAULTS) {
  P = inPlanDollars(P);
  const x = normalise(input, P), share = shareAt(x, x.age), F = P.ratesFactor || 1;
  const room = salarySacrificeRoom(input, P);
  const counted = typedOnPay(annual, x.salary * share, share);
  const effectiveAnnual = Math.max(0, Math.min(counted, room));
  const scenario = Object.assign({}, input, { extraConcessionalAnnual: annual, sacrificeWhatIfAnnual: annual - (input.extraConcessionalAnnual || 0) });
  const d = whatIfDate(scenario, P);
  return { result: d.result, resultLower: d.resultLower, effectiveAnnual, capped: counted > room + 1e-9, room,
    takeHomeCostWeekly: takeHomeCostWeekly(x.salary * share, effectiveAnnual, P),
    supported: x.salary >= 37000 * F,
    division293: division293Ahead(scenario, P, { months: d.result ? d.result.months : null }).you };
}
function takeHomeCostWeekly(salary, sacrificeAnnual, P = DEFAULTS) {
  P = inPlanDollars(P);
  const sac = Math.min(Math.max(0, sacrificeAnnual), salary);
  return ((salary - incomeTax(salary, P)) - ((salary - sac) - incomeTax(salary - sac, P))) / 52;
}
function moneyNow(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const x = normalise(Object.assign({}, input, { spendingWeekly: input.spendingWeekly != null ? input.spendingWeekly : 0 }), P);
  const w = workingSetup(x, P, P.returnNominal), idx = monthIndex(P.asAt), stopped = stoppedCostsWeekly(x, idx);
  const share = onBreakAt(x, x.age) ? 0 : shareAt(x, x.age);
  const leftBeforeSpending = leftWeekly(x, P, w, 0, idx, share, stopped) + x.spendingWeekly;
  const h = x.home;
  const home = h.status === 'rent' ? (h.rentWeekly || 0) : h.status === 'mortgage' && w.loanMonths > 0 ? h.repaymentMonthly * 12 / 52 : 0;
  const costs = activeCostsWeekly(x, idx) + stopped.spent;
  const surcharge = surchargeWeekly(x, P, w, 0, idx, share);
  const comingIn = payForLeftWeekly(w, 0) * share + w.partnerPayW + otherWeekly(x, w, idx) + (x.taxRefundAnnual || 0) / 52 - surcharge;
  const propertyLoan = propertyRepaymentWeekly(x, idx, P, 1);
  const putAside = comingIn - home - propertyLoan - costs - leftBeforeSpending;
  const given = input.spendingWeekly != null;
  const left = given ? leftBeforeSpending - input.spendingWeekly : null;
  const counted = !given ? 0 : left > 0 ? clamp01(x.leftoverCounted) * left
    : left < 0 && x.drawFromSavings && drawing(x, idx) ? left : 0;
  return { comingIn, home, propertyLoan, costs, putAside, workedBack: leftBeforeSpending, spending: given ? input.spendingWeekly : null, left,
    shortfall: given && left < 0, counted, surcharge, period: displayPeriod(input) };
}
function reveal(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const suggested = suggestedTarget(input, P);
  const fromSpending = input.weeklyTarget == null && input.spendingWeekly > 0;
  const targetIsSuggested = input.weeklyTarget == null && !fromSpending;
  const weeklyTarget = input.weeklyTarget != null ? input.weeklyTarget : defaultTarget(input, P);
  const targetSource = input.weeklyTarget != null ? 'own' : fromSpending ? 'spending' : 'suggested';
  const plan = Object.assign({}, input, { weeklyTarget, costsOnTop: costsOnTopOf(input) });
  const ready = someday(plan, P);
  const lowerApplies = P.returnLowNominal < P.returnNominal;
  const lower = lowerApplies ? someday(plan, P, { returnNominal: P.returnLowNominal }) : null;
  const two = hasPartner(input);
  const beforePreservation = ready !== null && (ready.age < P.preservationAge - EPS || (two && ready.partnerAge < P.preservationAge - EPS));
  const bridge = beforePreservation ? bridgeFigures(P, plan, ready.months, P.returnNominal, true) : { need: 0, held: 0 };
  const needsSavingsBefore60 = two ? bridge.need > 0 : beforePreservation;
  const covered = needsSavingsBefore60 ? bridge.covered : null;
  const bridgeShown = round1000(bridge.need), heldShown = round1000(bridge.held);
  const accessible = needsSavingsBefore60 && !covered ? someday(plan, P, { respectPreservation: true }) : null;
  const accessibleLower = needsSavingsBefore60 && !covered && lowerApplies
    ? someday(plan, P, { respectPreservation: true, returnNominal: P.returnLowNominal }) : null;
  const maxAt60 = needsSavingsBefore60 ? maxWeeklyAtPreservation(plan, P) : null;
  const isNow = ready !== null && ready.months === 0 &&
    (!beforePreservation || (someday(plan, P, { respectPreservation: true }) || { months: -1 }).months === 0);
  const bridgeShortUncovered = ready !== null && !isNow && needsSavingsBefore60 && covered === false;
  const shortBefore60Headline = bridgeShortUncovered && ready.months <= SHORT_HEADLINE_MONTHS;
  const shortShown = needsSavingsBefore60 && !covered ? Math.max(0, bridgeShown - heldShown) : 0;
  const home = homeAtStop(plan.home, ready);
  return {
    weeklyTarget, weeklyTargetShown: round10(weeklyTarget), targetIsSuggested,
    homeAtStopWeekly: home.weekly, homeAtStopUntil: home.until, headlineWeekly: weeklyTarget + home.weekly,
    usesASFA: targetIsSuggested && !(takeHomeOf(input, P) > 0) && !(two && takeHomeOf(input.partner, P) > 0),
    takeHomeWeekly: takeHomeWeeklyHousehold(input, P), takeHomeWeeklyExact: takeHomeWeeklyHouseholdExact(input, P),
    takeHomeFromPayslip: payslipGiven(input),
    takeHomeEstimateWeekly: takeHomeEstimateHousehold(input, P),
    homeLoan: ready && ready.homeLoan ? ready.homeLoan : null,
    lowerHomeLoan: lower && lower.homeLoan ? lower.homeLoan : null,
    targetSource,
    ready, lowerApplies, lower,
    bridgeNeeded: bridgeShown,
    bridgeHeld: needsSavingsBefore60 ? Math.round(bridge.held) : null, bridgeCovered: covered,
    bridgeHeldShown: needsSavingsBefore60 ? heldShown : null,
    bridgeShort: needsSavingsBefore60 && !covered ? Math.max(0, round1000(bridge.need - bridge.held)) : 0,
    bridgeShortShown: shortShown,
    bridgeShortUnderStep: bridgeShortUncovered && shortShown === 0,
    bridgePays: needsSavingsBefore60 ? Object.assign({}, bridge.paid) : null,
    bridgeLowersPension: needsSavingsBefore60 && !!bridge.lowersPension,
    bridgeAccessible: accessible, bridgeAccessibleLower: accessibleLower,
    bridgeShortUncovered, shortBefore60Headline,
    twoPerson: two, beforePreservation, needsSavingsBefore60,
    maxWeeklyAtPreservation: maxAt60,
    maxWeeklyAtPreservationCapped: maxAt60 === MAX_WEEKLY_SEARCH_CAP,
    isNow, now: isNow ? revealNow(input, P) : null,
  };
}
function homeAtStop(home, ready) {
  const h = home || {};
  if (h.status === 'rent') return { weekly: Math.max(0, h.rentWeekly || 0), until: null };
  const loan = h.status === 'mortgage' && ready && ready.homeLoan;
  return loan && loan.repaymentAtStopWeekly > 0 ? { weekly: loan.repaymentAtStopWeekly, until: loan.repaidUntil } : { weekly: 0, until: null };
}
function pinTarget(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  return input.weeklyTarget == null ? Object.assign({}, input, { weeklyTarget: defaultTarget(input, P), costsOnTop: costsOnTopOf(input) }) : input;
}
function revealNow(input, P) {
  const pick = (s) => s === null ? null : { weekly: s.beforePreservation ? s.weeklyAccessible : s.weekly,
    weeklyLower: s.beforePreservation ? s.weeklyAccessibleLower : s.weeklyLower, stopAge: s.stopAge };
  const today = pick(weeklyAtStopAge(input, input.age, P)), next = pick(weeklyAtStopAge(input, input.age + 1, P));
  return { weekly: today.weekly, weeklyLower: today.weeklyLower, weeklyNextYear: next ? next.weekly : null,
    weeklyNextYearLower: next ? next.weeklyLower : null, nextYearAge: next ? next.stopAge : null };
}
function takeHomeWeeklyHousehold(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const th = takeHomeWeeklyHouseholdExact(input, P);
  return th != null ? round10(th) : null;
}
function takeHomeWeeklyHouseholdExact(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const th = takeHomeOf(input, P) + (hasPartner(input) ? takeHomeOf(input.partner, P) : 0);
  return th > 0 ? th : null;
}
const payslipGiven = (input) => netPayWeekly(input.netPay, DEFAULTS) != null || (hasPartner(input) && netPayWeekly(input.partner.netPay, DEFAULTS) != null);
function takeHomeEstimateHousehold(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const est = (s) => s ? takeHomeWeeklyExact(s, P) : 0;
  const th = est(input.salary) + est(partnerPay(input));
  return th > 0 ? round10(th) : null;
}
function incomeOptions(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const couple = input.household === 'couple';
  const takeHome = takeHomeWeeklyHousehold(input, P), takeHomeExact = takeHomeWeeklyHouseholdExact(input, P);
  const D = DEFAULTS;
  const asfaSource = (k) => ({ amount: D.asfa[k], asAt: D.ratesAsAt });
  const presets = [{ id: 'suggested', weekly: suggestedTarget(input, P) }];
  if (input.spendingWeekly > 0) presets.push({ id: 'spending', weekly: input.spendingWeekly });
  if (takeHomeExact) presets.push({ id: 'lifestyle', weekly: takeHomeExact });
  const ck = couple ? 'comfortableCouple' : 'comfortableSingle', mk = couple ? 'modestCouple' : 'modestSingle';
  presets.push({ id: 'comfortable', weekly: P.asfa[ck], source: asfaSource(ck) });
  presets.push({ id: 'modest', weekly: P.asfa[mk], source: asfaSource(mk) });
  for (const p of presets) { p.weekly = Math.min(MAX_WEEKLY_AMOUNT, p.weekly); p.shown = round10(p.weekly); }
  const bottom = Math.min(500, ...presets.map(p => p.weekly), input.weeklyTarget != null ? input.weeklyTarget : Infinity);
  const min = Math.max(10, Math.floor(bottom / 10) * 10);
  const max = Math.min(MAX_WEEKLY_AMOUNT, Math.max(2000, Math.ceil(Math.max(...presets.map(p => p.weekly)) * 1.25 / 100) * 100,
    Math.ceil((input.weeklyTarget || 0) / 100) * 100));
  const period = displayPeriod(input);
  for (const p of presets) p.shownPerPeriod = perPeriodShown(p.weekly, period);
  return { presets, takeHomeWeekly: takeHome, takeHomeWeeklyExact: takeHomeExact, min, max, step: 10, period,
    perPeriod: { min: Math.max(10, Math.floor(perPeriod(min, period) / 10) * 10),
      max: Math.min(maxPerPeriod(period), Math.ceil(perPeriod(max, period) / 100 - 1e-9) * 100), step: 10 } };
}
function weeklyContext(weekly, input, P = DEFAULTS) {
  P = inPlanDollars(P);
  const takeHome = takeHomeWeeklyHousehold(input, P);
  return { yearly: Math.round(weekly * 52 / 100) * 100, takeHomeWeekly: takeHome,
    takeHomeWeeklyExact: takeHomeWeeklyHouseholdExact(input, P),
    shareOfTakeHome: takeHome ? Math.round(weekly / takeHome * 100) / 100 : null };
}
function asAtOf(date) {
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}
function monthLabel(monthsFromNow, P = DEFAULTS) {
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const t = P.asAt.year * 12 + (P.asAt.month - 1) + monthsFromNow;
  return names[t % 12] + ' ' + Math.floor(t / 12);
}
function bringUpToDate(input, asAt = {}, P = DEFAULTS, { returnNominal = P.returnNominal, salaryForGap = null, retired = false } = {}) {
  if (retired) throw engineError('retiree_not_built', 'carrying a retiree forward is not built yet');
  P = inPlanDollars(P);
  const hasDates = Object.keys(asAt).some(k => asAt[k]);
  const hasAmounts = input.weeklyTarget != null || input.laterWeeklyTarget != null || (input.lumpSums && input.lumpSums.length) ||
    input.ownContribAnnual || input.extraConcessionalAnnual || (input.home && input.home.rentWeekly) || (input.outside && input.outside.monthlyAdd) ||
    MONEY_NOW_AMOUNTS.some(k => answerGiven(k, input[k]));
  if (hasDates && hasAmounts && !asAt.amounts) throw engineError('amounts_date_missing', 'typed amounts need asAt.amounts');
  if (hasDates && hasPartner(input) && !asAt.partner) throw engineError('partner_date_missing', "a partner's details need asAt.partner");
  if (asAt.salary && asAt.superBalance && monthsBetween(asAt.superBalance, asAt.salary) > 0 && salaryForGap == null && input.salary) {
    throw engineError('salary_for_gap_missing', 'the salary is newer than the balance: pass salaryForGap');
  }
  const gap = (ym) => ym ? Math.max(0, monthsBetween(ym, P.asAt)) : 0;
  const c = carriedMonths(asAt, P);
  const wf = (d) => Math.pow(1 + P.wageDeflator, d / 12);
  const gapSalary = (ym) => salaryForGap != null ? salaryForGap
    : (asAt.salary && ym && monthsBetween(asAt.salary, ym) > 0 ? input.salary * Math.pow(1 + P.wageGrowthNominal, monthsBetween(asAt.salary, ym) / 12) : input.salary);
  const out = Object.assign({}, input, { age: input.age + c.age / 12 });
  let repaidFrom = null;
  if (c.help > 0 && input.help && input.help.balance) {
    const g = Math.pow(1 + real(P.wageGrowthNominal, P.cpi), 1 / 12);
    const start = monthIndex(P.asAt) - c.help;
    let b = input.help.balance, s = gapSalary(asAt.help || asAt.superBalance);
    for (let k = 0; k < c.help && b > 0; k++) {
      const Pk = Object.assign({}, P, { asAt: ymOf(start + k) });
      b -= helpRepaymentAnnual(s, Pk) / 12; s *= g;
      if (b <= 0) repaidFrom = ymOf(start + k + 1);
    }
    out.help = Object.assign({}, input.help, { balance: Math.max(0, b) * Math.pow(1 + P.cpi, c.help / 12) }, repaidFrom ? { repaidFrom } : {});
  }
  const repaidAt = repaidFrom || (input.help && !(input.help.balance > 0) && input.help.repaidFrom) || null;
  if (c.superBalance > 0 || c.outside > 0) {
    const grow = (d, which, ym) => {
      if (d <= 0) return null;
      const Pe = inPlanDollars(Object.assign({}, P, { asAt: ymOf(monthIndex(P.asAt) - d) }));
      const x = normalise(Object.assign({}, input, { salary: gapSalary(ym) }), Pe);
      const w = workingSetup(x, Pe, returnNominal);
      const owing = !!(input.help && input.help.balance > 0);
      if (owing || repaidAt) {
        if (!owing || c.help !== d) w.helpM = repaidAt ? Math.max(0, monthIndex(repaidAt) - (monthIndex(P.asAt) - d)) : Infinity;
        w.slipAfterHelp = !(repaidAt && input.netPay && input.netPay.asAt && monthsBetween(repaidAt, input.netPay.asAt) >= 0);
      }
      const st = { b: x.superBalance, o: x.outside.value, s: x.salary };
      for (let k = 0; k < d; k++) workingMonth(st, k, x, Pe, w);
      return (which === 'b' ? st.b : st.o) * wf(d);
    };
    if (c.superBalance > 0) out.superBalance = grow(c.superBalance, 'b', asAt.superBalance);
    if (c.outside > 0) {
      const value = grow(c.outside, 'o', asAt.outside || asAt.superBalance);
      if (input.outside || value !== 0) out.outside = Object.assign({ monthlyAdd: 0 }, input.outside, { value });
    }
  }
  if (c.salary > 0) {
    const g = Math.pow(1 + P.wageGrowthNominal, c.salary / 12);
    out.salary = input.salary * g;
    if (input.partnerSalary) out.partnerSalary = input.partnerSalary * g;
  }
  if (c.home > 0 && input.home && input.home.status === 'mortgage') {
    out.home = Object.assign({}, input.home, { loanBalance: mortgageBalanceAfter(input.home.loanBalance, input.home.repaymentMonthly, loanRate(input.home, P), c.home) });
  }
  if (c.partner > 0 && input.partner) {
    const Pe = inPlanDollars(Object.assign({}, P, { asAt: ymOf(monthIndex(P.asAt) - c.partner) }));
    const p = normalisePartner(input.partner), w = workingSetup(normalise(input, Pe), Pe, returnNominal);
    const st = { pb: p.superBalance, ps: p.salary };
    for (let k = 0; k < c.partner; k++) partnerMonth(st, p, Pe, w, k);
    const f = wf(c.partner);
    out.partner = Object.assign({}, input.partner, { age: p.age + c.partner / 12, superBalance: st.pb * f,
      salary: p.salary * Math.pow(1 + P.wageGrowthNominal, c.partner / 12) });
    if (p.ownContribAnnual) out.partner.ownContribAnnual = p.ownContribAnnual * f;
    if (p.extraConcessionalAnnual) out.partner.extraConcessionalAnnual = p.extraConcessionalAnnual * f;
    if (p.afterTaxContribAnnual) out.partner.afterTaxContribAnnual = p.afterTaxContribAnnual * f;
    if (p.variablePay && p.variablePay.amount) out.partner.variablePay = Object.assign({}, p.variablePay, { amount: p.variablePay.amount * f });
  }
  if (c.amounts > 0) {
    const f = wf(c.amounts);
    if (input.weeklyTarget != null) out.weeklyTarget = input.weeklyTarget * f;
    if (input.laterWeeklyTarget != null) out.laterWeeklyTarget = input.laterWeeklyTarget * f;
    if (input.lumpSums) out.lumpSums = input.lumpSums.map(l => Object.assign({}, l, { amount: l.amount * f }));
    if (input.ownContribAnnual) out.ownContribAnnual = input.ownContribAnnual * f;
    if (input.extraConcessionalAnnual) out.extraConcessionalAnnual = input.extraConcessionalAnnual * f;
    const homeNow = out.home || input.home;
    if (homeNow && homeNow.rentWeekly) out.home = Object.assign({}, homeNow, { rentWeekly: homeNow.rentWeekly * f });
    const outsideNow = out.outside || input.outside;
    if (outsideNow && outsideNow.monthlyAdd) out.outside = Object.assign({}, outsideNow, { monthlyAdd: outsideNow.monthlyAdd * f });
    Object.assign(out, carryMoneyNow(input, f, c.amounts, P));
  }
  return out;
}
const MONEY_NOW_AMOUNTS = ['spendingWeekly', 'variablePay', 'afterTaxContribAnnual', 'property', 'sideIncome', 'taxRefundAnnual', 'stoppingCosts', 'deposit'];
const answerGiven = (k, v) => k === 'spendingWeekly' ? v != null : v != null && v !== 0 && !(Array.isArray(v) && v.length === 0);
function carryMoneyNow(input, f, months = 0, P = DEFAULTS) {
  const out = {}, m = (o, ks) => Object.assign({}, o, Object.fromEntries(ks.filter(k => o[k] != null).map(k => [k, o[k] * f])));
  if (input.spendingWeekly != null) out.spendingWeekly = input.spendingWeekly * f;
  if (input.variablePay) out.variablePay = m(input.variablePay, ['amount']);
  if (input.afterTaxContribAnnual != null) out.afterTaxContribAnnual = input.afterTaxContribAnnual * f;
  if (input.property) {
    const p = input.property, rep = p.loanRepaymentMonthly > 0 && p.loan > 0;
    out.property = m(p, rep ? ['rentWeekly', 'value'] : ['rentWeekly', 'value', 'loan']);
    if (rep) out.property.loan = mortgageBalanceAfter(p.loan, p.loanRepaymentMonthly, p.loanRate != null ? p.loanRate : P.homeLoanRate, months);
  }
  if (input.sideIncome) out.sideIncome = m(input.sideIncome, ['weekly']);
  if (input.taxRefundAnnual != null) out.taxRefundAnnual = input.taxRefundAnnual * f;
  if (input.stoppingCosts) out.stoppingCosts = input.stoppingCosts.map(c => m(c, ['weekly']));
  if (input.deposit) out.deposit = m(input.deposit, ['held', 'monthlyAdd']);
  return out;
}
function engineError(code, message) { const e = new Error('Someday engine: ' + message); e.code = code; return e; }
const REBASE_GROUPS = { amounts: ['weeklyTarget', 'laterWeeklyTarget', 'lumpSums', 'ownContribAnnual', 'extraConcessionalAnnual', ...MONEY_NOW_AMOUNTS], salary: ['salary', 'partnerSalary'],
  superBalance: ['superBalance'], outside: ['outside'], home: ['home'], help: ['help'], age: ['age'], partner: ['partner'] };
function rebase(input, asAt, P = DEFAULTS, opts = {}, groups = ['amounts']) {
  const carried = bringUpToDate(input, asAt, P, opts);
  const out = Object.assign({}, input), at = Object.assign({}, asAt);
  for (const g of groups) {
    if (!REBASE_GROUPS[g]) throw engineError('unknown_group', 'unknown answer group ' + g);
    for (const k of REBASE_GROUPS[g]) if (k in carried) out[k] = carried[k];
    at[g] = P.asAt;
  }
  if (groups.includes('amounts')) {
    if (carried.home && carried.home.rentWeekly != null) out.home = Object.assign({}, out.home, { rentWeekly: carried.home.rentWeekly });
    if (out.outside && carried.outside && carried.outside.monthlyAdd != null) out.outside = Object.assign({}, out.outside, { monthlyAdd: carried.outside.monthlyAdd });
  }
  return { input: out, asAt: at };
}
function carriedMonths(asAt = {}, P = DEFAULTS) {
  const gap = (ym) => ym ? Math.max(0, monthsBetween(ym, P.asAt)) : 0;
  return { age: gap(asAt.age), superBalance: gap(asAt.superBalance), outside: gap(asAt.outside || asAt.superBalance),
    salary: gap(asAt.salary), home: gap(asAt.home || asAt.superBalance), help: gap(asAt.help || asAt.superBalance), amounts: gap(asAt.amounts),
    partner: gap(asAt.partner) };
}
function reconcileAge(carriedAge, enteredWholeYears) {
  return Math.floor(carriedAge + EPS) === enteredWholeYears ? carriedAge : enteredWholeYears;
}
const MOVE_ORDER = ['time', 'balance', 'salary', 'age', 'weekly', 'spending', 'partner', 'income', 'costs', 'savings', 'details', 'assumptions'];
const MOVE_KEYS = Object.freeze({ spending: ['spendingWeekly'], income: ['property', 'sideIncome', 'taxRefundAnnual'],
  costs: ['stoppingCosts'], savings: ['deposit', 'leftoverCounted', 'drawFromSavings'] });
function versionParts(v) { const m = /^(\d+)\.(\d+)-(\d+)$/.exec(v || ''); return m ? [+m[1], +m[2], +m[3]] : null; }
function versionAfter(a, b) {
  const x = versionParts(a), y = versionParts(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
function changeCause(fromVersion) {
  if (!versionParts(fromVersion)) return 'method';
  const vs = Object.keys(ENGINE_CHANGES).filter(v => ENGINE_CHANGES[v] !== 'none' && versionAfter(v, fromVersion) && !versionAfter(v, ENGINE_VERSION));
  return vs.length && vs.every(v => ENGINE_CHANGES[v] === 'rules') ? 'rules' : 'method';
}
const NOTE_APPLIES = {
  homeLoanPaidAtStop: (i) => !!(i.home && i.home.status === 'mortgage' && i.home.loanBalance > 0 && i.home.payOffAtStop !== false),
  homeLoanRateDefault: (i) => !!(i.home && i.home.status === 'mortgage' && i.home.loanBalance > 0 && i.home.rate == null),
  savingsEarningsTaxed: (i) => !!(i.outside && (i.outside.value > 0 || i.outside.monthlyAdd > 0)),
  payslipAddBack: (i) => [i, i.household === 'couple' ? i.partner : null].some(p => !!(p && p.netPay && p.netPay.amount > 0
    && ((p.help && p.help.balance > 0) || p.extraConcessionalAnnual > 0))),
  division293: (i, P, retired) => paysDivision293(i, P, retired),
  helpRepaidPayslip: (i, P, retired) => helpRepaid(i, P, retired) && netPayWeekly(i.netPay, P) != null && payslipAfterHelp(i)
    && ((i.weeklyTarget == null && !(i.spendingWeekly > 0)) || (leftCounts(i) && !i.help.redirectToSuper)),
  helpRepaidRedirect: (i, P, retired) => helpRepaid(i, P, retired) && netPayWeekly(i.netPay, P) == null && !!i.help.redirectToSuper && leftCounts(i),
  helpRedirectPayslip: (i, P, retired) => helpRepaid(i, P, retired) && !!i.help.redirectToSuper && netPayWeekly(i.netPay, P) != null && !payslipAfterHelp(i)
    && i.weeklyTarget == null && !(i.spendingWeekly > 0)
};
const helpRepaid = (i, P, retired) => !retired && !!i.help && !(i.help.balance > 0) && helpRepaymentAnnual(i.salary || 0, P) > 0;
const leftCounts = (i) => i.spendingWeekly != null && ((i.leftoverCounted > 0 && !spendingAwaitsPartner(i)) || !!i.drawFromSavings);
function division293Ahead(input, P = DEFAULTS, { retired = false, months = null } = {}) {
  P = inPlanDollars(P);
  const x = normalise(input, P);
  if (retired) {
    const p = x.partner;
    if (!p || !(p.stopAge > p.age + EPS)) return { you: false, partner: false };
    const t = partnerConcessionalYear(p, p.salary || 0, 1, P), last = (months != null ? months : Math.ceil((p.stopAge - p.age) * 12 - EPS)) - 1;
    return { you: false, partner: last >= 0 && division293Annual((p.salary || 0) + variableAnnual(p), t.voluntary, t.counted, P, Math.pow(1 + P.cpi, last / 12)) > 0 };
  }
  if (months == null) {
    const r = someday(input, P);
    months = r ? r.months : Math.max(0, Math.floor((searchLimitAge(x, P) - x.age) * 12 + EPS));
  }
  const w = workingSetup(x, P, P.returnNominal), st = startState(x);
  for (let k = 0; k < months; k++) workingMonth(st, k, x, P, w);
  return { you: !!st.d293, partner: !!st.pd293 };
}
function paysDivision293(input, P = DEFAULTS, retired = false, months = null) {
  const d = division293Ahead(input, P, { retired, months });
  return d.you || d.partner;
}
function changeNotes(fromVersion, input = null, P = DEFAULTS, retired = false) {
  const known = !!versionParts(fromVersion);
  const vs = Object.keys(ENGINE_CHANGE_NOTES).filter(v => (!known || versionAfter(v, fromVersion)) && !versionAfter(v, ENGINE_VERSION))
    .sort((a, b) => versionAfter(a, b) ? 1 : versionAfter(b, a) ? -1 : 0);
  const out = [];
  for (const v of vs) for (const n of ENGINE_CHANGE_NOTES[v]) {
    if (out.includes(n) || (input && NOTE_APPLIES[n] && !NOTE_APPLIES[n](input, P, retired))) continue;
    out.push(n);
  }
  return out;
}
function absoluteMonth(input, P) { const r = someday(input, P); return r ? monthIndex(P.asAt) + r.months : null; }
function dateMoves(before, after, { previous = null, entered = null } = {}) {
  if (entered == null && monthIndex(before.P.asAt) !== monthIndex(after.P.asAt)) {
    throw engineError('entered_missing', 'plans from different months need `entered`');
  }
  const A = after.input;
  const E = Object.assign({ superBalance: true, salary: true, age: true }, entered);
  const pick = (keys) => (x) => { const y = Object.assign({}, x); for (const k of keys) { if (k in A) y[k] = A[k]; else delete y[k]; } return y; };
  const hold = pinTarget;
  const stepsFns = {
    time: (x, P) => {
      const Pn = Object.assign({}, P, { asAt: after.P.asAt });
      const at = P.asAt;
      return [bringUpToDate(hold(x, P), { age: at, superBalance: at, salary: at, outside: at, home: at, help: at, amounts: at, partner: at }, Pn), Pn];
    },
    balance: (x, P) => [E.superBalance ? pick(['superBalance'])(x) : x, P],
    salary: (x, P) => [E.salary ? pick(['salary', 'partnerSalary', 'netPay', 'variablePay'])(hold(x, P)) : x, P],
    age: (x, P) => [E.age ? pick(['age'])(x) : x, P],
    weekly: (x, P) => [pick(['weeklyTarget', 'laterWeeklyTarget', 'lumpSums', 'costsOnTop'])(x), P],
    spending: (x, P) => [pick(MOVE_KEYS.spending)(x), P],
    partner: (x, P) => { const y = pick(['partner'])(x); if (hasPartner(A)) y.household = A.household; return [y, P]; },
    income: (x, P) => [pick(MOVE_KEYS.income)(x), P],
    costs: (x, P) => [pick(MOVE_KEYS.costs)(x), P],
    savings: (x, P) => [pick(MOVE_KEYS.savings)(x), P],
    details: (x, P) => [pick(['household', 'employerSuper', 'ownContribAnnual', 'extraConcessionalAnnual', 'afterTaxContribAnnual', 'help', 'home', 'outside'])(x), P],
    assumptions: () => [Object.assign({}, A), after.P]
  };
  const rf = previous && A.help && A.help.repaidFrom, bh = before.input.help;
  const seen = rf && bh && !(bh.balance > 0) && !bh.repaidFrom && monthsBetween(rf, before.P.asAt) >= 0
    ? Object.assign({}, before.input, { help: Object.assign({}, bh, { repaidFrom: rf }) }) : before.input;
  let x = seen, P = before.P, cur = absoluteMonth(x, P);
  const steps = [];
  let from = cur, pending = null;
  if (previous) {
    from = previous.monthIndex == null ? null : previous.monthIndex;
    const cause = changeCause(previous.engineVersion);
    if (from != null && cur == null) pending = { causes: [cause], start: from };
    else steps.push({ cause, causes: [cause], months: cur == null || from == null ? null : cur - from, crossed: crossing(from, cur) });
  }
  const withPartner = !!(before.input.partner || A.partner);
  for (const cause of MOVE_ORDER) {
    if (cause === 'partner' && !withPartner) continue;
    if (MOVE_KEYS[cause] && !MOVE_KEYS[cause].some(k => answerGiven(k, before.input[k]) || answerGiven(k, A[k]))) continue;
    [x, P] = stepsFns[cause](x, P);
    const next = absoluteMonth(x, P);
    if (pending) {
      pending.causes.push(cause);
      if (next != null) { steps.push({ cause: pending.causes[0], causes: pending.causes, months: next - pending.start, crossed: null }); pending = null; }
    } else if (cur != null && next == null) {
      pending = { causes: [cause], start: cur };
    } else {
      steps.push({ cause, causes: [cause], months: cur == null || next == null ? null : next - cur, crossed: crossing(cur, next) });
    }
    cur = next;
  }
  if (pending) steps.push({ cause: pending.causes[0], causes: pending.causes, months: null, crossed: 'into' });
  const nowM = monthIndex(after.P.asAt);
  return { from, to: cur, total: from == null || cur == null ? null : cur - from, steps,
    reached: cur != null && cur === nowM, passedBefore: from != null && from < nowM,
    ...(previous ? { changeNotes: changeNotes(previous.engineVersion, seen, before.P) } : {}) };
}
function crossing(a, b) { return a != null && b == null ? 'into' : a == null && b != null ? 'out of' : null; }
const retireeSuggested = (input, P) => input.household === 'couple' && hasPartner(input) ? P.asfa.comfortableCouple : P.asfa.comfortableSingle;
function lastsTo(input, P = DEFAULTS, { returnNominal = P.returnNominal } = {}) {
  P = inPlanDollars(P);
  const x = normalise(Object.assign({ salary: 0 }, input, { weeklyTarget: input.weeklyTarget != null ? input.weeklyTarget : retireeSuggested(input, P) }), P);
  const res = retirementPhase(x.age, x.superBalance, x.outside.value, x, P, { returnNominal, respectPreservation: true, trackShortfall: true, retireeMode: true, stopAtAge: 101,
    partnerSuper: x.partner ? x.partner.superBalance : 0 });
  return { lastsTo: res.failAge, shortBefore60: Math.round(res.shortPV) };
}
function retireeHorizonInput(input, P) {
  if (input.household !== 'couple' || !input.partner || input.partner.age == null) return input;
  const gap = input.age - input.partner.age;
  if (!(gap > 0)) return input;
  const h = input.horizonAge != null ? input.horizonAge : P.horizonAge;
  return Object.assign({}, input, { horizonAge: Math.max(h, Math.min(h + gap, 101)) });
}
function retiree(input, P = DEFAULTS, { toToday = 1 } = {}) {
  P = inPlanDollars(P);
  input = retireeHorizonInput(input, P);
  const inMonth = input.weeklyTarget != null ? input.weeklyTarget : retireeSuggested(input, P);
  const weeklyTarget = inMonth * toToday;
  const plan = Object.assign({}, input, { salary: 0, weeklyTarget: inMonth });
  const x = normalise(plan, P);
  const two = !!x.partner, gap = two ? x.age - x.partner.age : 0;
  const horizon = Math.max(x.horizonAge, x.age + 5);
  const stopAtAge = Math.max(101, horizon);
  const run = (t, returnNominal) => {
    const xx = normalise(t, P);
    return retirementPhase(xx.age, xx.superBalance, xx.outside.value, xx, P,
      { returnNominal, respectPreservation: true, trackShortfall: true, retireeMode: true, stopAtAge, partnerSuper: xx.partner ? xx.partner.superBalance : 0 });
  };
  const main = run(plan, P.returnNominal);
  const lowerApplies = P.returnLowNominal < P.returnNominal;
  const low = lowerApplies ? run(plan, P.returnLowNominal) : null;
  const short = Math.round(main.shortPV * toToday), shortShown = round1000(short);
  const weeklyToHorizon = searchWeekly(t => {
    const r = run(Object.assign({}, plan, { weeklyTarget: t / toToday, laterWeeklyTarget: null }), P.returnNominal);
    return r.failAge >= horizon - EPS && Math.round(r.shortBefore60) === 0;
  });
  const couple = x.household === 'couple';
  const fp = main.firstPension;
  const firstPensionAge = two ? Math.min(P.agePensionAge, P.agePensionAge + gap) : P.agePensionAge;
  const pensionNone = fp ? null : !x.pensionEligible ? 'switchedOff' : couple && !two ? 'coupleNoDetails'
    : main.failAge < firstPensionAge - EPS ? 'runsOutFirst' : 'aboveLimits';
  const h = x.home, loanMonths = h.status === 'mortgage' && h.loanBalance > 0 ? mortgagePayoffMonths(h.loanBalance, h.repaymentMonthly, h.rate) : 0;
  const homeWeekly = h.status === 'rent' ? Math.max(0, h.rentWeekly || 0) * toToday : loanMonths > 0 ? h.repaymentMonthly * 12 / 52 : 0;
  return {
    weeklyTarget, weeklyTargetShown: round10(weeklyTarget),
    homeWeekly, headlineWeekly: weeklyTarget + homeWeekly,
    homeUntilAge: h.status === 'mortgage' && homeWeekly > 0 && loanMonths !== Infinity ? x.age + loanMonths / 12 : null,
    lastsTo: main.failAge, pastHundred: main.failAge >= 101 - EPS, shortBefore60: short,
    shortBefore60Shown: shortShown, shortBefore60UnderStep: short > 0 && shortShown === 0,
    lowerApplies, lower: low ? Object.assign({ lastsTo: low.failAge, shortBefore60: Math.round(low.shortPV * toToday) },
      x.home.status === 'mortgage' && x.home.loanBalance > 0 ? { homeLoan: { paidOffAge: low.payoffAge, keptRepaying: low.keptRepaying } } : {}) : null,
    horizon, lastsToHorizon: main.failAge >= horizon - EPS,
    weeklyToHorizon, weeklyToHorizonCapped: weeklyToHorizon === MAX_WEEKLY_SEARCH_CAP,
    beforePreservation: x.age < P.preservationAge - EPS, preservationAge: P.preservationAge, agePensionAge: P.agePensionAge,
    pension: pensionShown(fp, x, P),
    pensionNone, ...(two ? { partnerLastsTo: main.failAge - gap, partnerSuperFrom: partnerSuperFrom(x.partner, P) } : {}),
    outsideShortAge: main.outsideShortAge,
    homeLoan: x.home.status === 'mortgage' && x.home.loanBalance > 0 ? { paidOffAge: main.payoffAge, paidOff: Math.round(main.lumpUsed * toToday),
      paidOffShown: round1000(main.lumpUsed * toToday), keptRepaying: main.keptRepaying } : null,
    giftsCounted: (plan.lumpSums || []).some(l => l.gift) ? main.gifts.map(g => ({ age: g.age, counted: Math.round(g.counted * toToday),
      countedShown: round1000(g.counted * toToday), untilAge: g.untilAge })) : null
  };
}
function pensionShown(fp, x, P) {
  if (!fp) return null;
  const two = !!x.partner, couple = x.household === 'couple';
  const paid = two ? (fp.you ? 1 : 0) + (fp.partner ? 1 : 0) : 1;
  const maxAnnual = two ? P.pension.couple.maxFnCombined * 13 * paid : couple ? P.pension.couple.maxFnCombined * 13 : P.pension.single.maxFn * 26;
  const annual = pensionAtPublishedAnnual(fp.test, P);
  return Object.assign({ age: fp.age, fortnight: Math.max(10, round10(annual / 26)), full: fp.annual >= maxAnnual - 0.01 },
    two ? { for: fp.you && fp.partner ? 'both' : fp.you ? 'you' : 'partner' } : {});
}
function pensionAtPublishedAnnual(t, P) {
  const k = P.ratesFactor || 1;
  const annual = t.two
    ? agePensionCoupleHousehold(t.assets * k, t.elig, { homeowner: t.homeowner, income: t.income * k, nonDeemed: t.nonDeemed * k }, P)
    : agePensionAnnual(t.assets * k, { couple: t.couple, homeowner: t.homeowner, income: t.income * k, nonDeemed: t.nonDeemed * k }, P);
  return annual / k;
}
function retireePensions(input, P = DEFAULTS) {
  P = inPlanDollars(P);
  input = retireeHorizonInput(input, P);
  const inMonth = input.weeklyTarget != null ? input.weeklyTarget : retireeSuggested(input, P);
  const x = normalise(Object.assign({}, input, { salary: 0, weeklyTarget: inMonth }), P);
  const stopAtAge = Math.max(101, Math.max(x.horizonAge, x.age + 5));
  return retirementPhase(x.age, x.superBalance, x.outside.value, x, P, { returnNominal: P.returnNominal, respectPreservation: true,
    trackShortfall: true, retireeMode: true, stopAtAge, partnerSuper: x.partner ? x.partner.superBalance : 0, pensionTrace: true }).pensions;
}
function retireeAmount(input, P = DEFAULTS, { toToday = 1 } = {}) {
  P = inPlanDollars(P);
  const base = Object.assign({}, retireeHorizonInput(input, P), { salary: 0, laterWeeklyTarget: null, costsOnTop: false });
  const x0 = normalise(Object.assign({}, base, { weeklyTarget: 0 }), P);
  const horizon = Math.max(x0.horizonAge, x0.age + 5);
  const solve = (returnNominal) => searchWeekly(f => {
    const xx = normalise(Object.assign({}, base, { weeklyTarget: f / 2 / toToday }), P);
    const r = retirementPhase(xx.age, xx.superBalance, xx.outside.value, xx, P,
      { returnNominal, respectPreservation: true, trackShortfall: true, retireeMode: true, stopAtAge: horizon,
        partnerSuper: xx.partner ? xx.partner.superBalance : 0 });
    return r.failAge >= horizon - EPS;
  });
  const fortnight = solve(P.returnNominal);
  const lowerFortnight = P.returnLowNominal < P.returnNominal ? solve(P.returnLowNominal) : null;
  return { fortnight, weeklyTarget: fortnight / 2, capped: fortnight === MAX_WEEKLY_SEARCH_CAP, horizon,
    lower: lowerFortnight == null ? null : { fortnight: lowerFortnight, weeklyTarget: lowerFortnight / 2 } };
}
function retireeAt(input, asAt = {}, P = DEFAULTS) {
  const M = asAt.superBalance || P.asAt;
  const hasDates = Object.keys(asAt).some(k => asAt[k]);
  const hasAmounts = input.weeklyTarget != null || input.laterWeeklyTarget != null || (input.home && input.home.rentWeekly) ||
    (input.lumpSums && input.lumpSums.length && !asAt.lumpSums);
  if (hasDates && hasAmounts && !asAt.amounts) throw engineError('amounts_date_missing', 'typed amounts need asAt.amounts');
  const d = (ym) => ym ? monthsBetween(ym, M) : 0;
  const wf = (k) => Math.pow(1 + P.wageDeflator, k / 12);
  const out = Object.assign({}, input, { age: input.age + d(asAt.age) / 12, salary: 0 });
  const fa = wf(d(asAt.amounts)), fl = wf(d(asAt.lumpSums || asAt.amounts));
  if (input.weeklyTarget != null) out.weeklyTarget = input.weeklyTarget * fa;
  if (input.laterWeeklyTarget != null) out.laterWeeklyTarget = input.laterWeeklyTarget * fa;
  if (input.lumpSums) out.lumpSums = input.lumpSums.map(l => Object.assign({}, l, { amount: l.amount * fl }));
  if (input.home && input.home.rentWeekly) out.home = Object.assign({}, input.home, { rentWeekly: input.home.rentWeekly * fa });
  if (input.partner) {
    const dp = d(asAt.partner);
    out.partner = Object.assign({}, input.partner, { age: input.partner.age + dp / 12 },
      input.partner.salary ? { salary: input.partner.salary * wf(dp) } : {});
  }
  const dh = d(asAt.home || asAt.superBalance);
  if (dh && input.home && input.home.status === 'mortgage' && input.home.loanBalance) {
    const h = input.home, r = loanRate(h, P) / 12;
    const bal = r ? h.loanBalance * Math.pow(1 + r, dh) - h.repaymentMonthly * (Math.pow(1 + r, dh) - 1) / r : h.loanBalance - h.repaymentMonthly * dh;
    out.home = Object.assign({}, out.home || h, { loanBalance: Math.max(0, bal) });
  }
  return { input: out, P: Object.assign({}, P, { asAt: M }), toToday: wf(monthsBetween(M, P.asAt)) };
}
const PATH_UNAVAILABLE = Object.freeze(['definedBenefit', 'beyond75', 'payDoesNotAddUp', 'notTraceable']);
const pathUnavailable = (reason) => ({ unavailable: { reason } });
function fitShown(parts, total, period, pinned = -1) {
  const T = perPeriodShown(total, period) + 0, out = parts.map(p => perPeriodShown(p, period) + 0);
  const diff = T - out.reduce((s, v) => s + v, 0);
  if (diff !== 0) {
    let j = -1;
    for (let i = 0; i < parts.length; i++) if (i !== pinned && (j < 0 || Math.abs(parts[i]) > Math.abs(parts[j]))) j = i;
    if (j < 0 || (pinned >= 0 && !(Math.abs(parts[j]) > 0))) j = pinned;
    out[j] += diff;
  }
  return { total: T, parts: out };
}
const wholeDollars = (v) => Math.round(Math.max(0, v));
function planPath(input, P = DEFAULTS, { retired = false, toToday = 1, definedBenefit = false } = {}) {
  P = inPlanDollars(P);
  if (definedBenefit) return pathUnavailable('definedBenefit');
  return retired ? retiredPath(input, P, toToday) : workingPath(input, P);
}
function workingPath(input, P) {
  const plan = pinTarget(input, P);
  const ready = someday(plan, P);
  if (ready === null) return pathUnavailable('beyond75');
  const x = normalise(plan, P), months = ready.months, R = x.age + months / 12, period = displayPeriod(input);
  const w = workingSetup(x, P, P.returnNominal), st = startState(x);
  const xc = w.cash ? x : Object.assign({}, x, { spendingWeekly: 0 }), wc = w.cash ? w : workingSetup(xc, P, P.returnNominal);
  const rows = [];
  for (let k = 0; k < months; k++) {
    const t = {}, at = { b: st.b, pb: st.pb, o: st.o };
    workingMonth(st, k, x, P, w, t);
    const row = workingRow(x, xc, P, w, wc, k, t, at, period);
    if (row === null) return pathUnavailable('payDoesNotAddUp');
    rows.push(row);
  }
  const head = retirementPhase(R, st.b, st.o, x, P, { returnNominal: P.returnNominal, partnerSuper: st.pb });
  const xr = head.keptRepaying ? Object.assign({}, x, { home: Object.assign({}, x.home, { payOffAtStop: false }) }) : x;
  const horizon = Math.max(x.horizonAge, R + 5), tr = { until: horizon, months: [], oneOffs: [], end: null };
  const run = retirementRun(R, st.b, st.o, xr, P, { returnNominal: P.returnNominal, respectPreservation: true, trackShortfall: true,
    partnerSuper: st.pb, trace: tr });
  if (!run.ok) return pathUnavailable('notTraceable');
  return pathResult('working', x, P, { months, R, horizon, period, w, rows, tr, run, f: 1, simpleSplit: !w.cash, lastsTo: null });
}
function retiredPath(input, P, toToday) {
  input = retireeHorizonInput(input, P);
  const inMonth = input.weeklyTarget != null ? input.weeklyTarget : retireeSuggested(input, P);
  const x = normalise(Object.assign({}, input, { salary: 0, weeklyTarget: inMonth }), P);
  const horizon = Math.max(x.horizonAge, x.age + 5), tr = { until: horizon, months: [], oneOffs: [], end: null };
  const run = retirementRun(x.age, x.superBalance, x.outside.value, x, P, { returnNominal: P.returnNominal, respectPreservation: true,
    trackShortfall: true, retireeMode: true, stopAtAge: Math.max(101, horizon), partnerSuper: x.partner ? x.partner.superBalance : 0, trace: tr });
  if (run.payoffAge != null) return pathUnavailable('notTraceable');
  return pathResult('retired', x, P, { months: 0, R: x.age, horizon, period: displayPeriod(input, { retired: true }), w: null,
    rows: [], tr, run, f: toToday, simpleSplit: false, lastsTo: run.failAge });
}
function workingRow(x, xc, P, w, wc, k, t, at, period) {
  const idx = monthIndex(P.asAt) + k, defl = Math.pow(1 + P.wageDeflator, k / 12);
  const cf = cashflowWeekly(xc, P, wc, k, idx, t.payShare, t.stopped);
  const other = otherWeekly(xc, wc, idx) + (x.taxRefundAnnual || 0) / 52;
  const gross = (((x.salary || 0) + w.variableAnnual) * t.payShare + (x.partner ? (x.partner.salary || 0) + variableAnnual(x.partner) : 0)
    + otherTaxableBeforeAnnual(x, propertyHeldAt(x, idx), sideActiveAt(x, idx))) / 52;
  const help = x.help && k < wc.helpM ? helpRepaymentAnnual(x.salary, P) / 52 * t.payShare : 0;
  const superBefore = t.sacrificed / 52;
  const superAfter = ((x.afterTaxContribAnnual || 0) * t.payShare + (x.partner ? x.partner.afterTaxContribAnnual || 0 : 0)) / 52;
  const tax = gross - cf.inW - help - superBefore;
  if (tax < -0.5) return null;
  const costs = x.stoppingCosts.map(c => costActiveAt(c, idx) ? Math.max(0, c.weekly || 0) : 0);
  const deposit = (x.deposit ? x.deposit.monthlyAdd || 0 : 0) * t.payShare * 12 / 52;
  const net = x.outside.monthlyAdd * t.payShare * 12 / 52 + t.stopped.aside + t.counted * 12 / 52;
  const unpaid = t.unpaid * 12 / 52, draw = Math.max(0, Math.max(0, -net) - unpaid), intoSavings = Math.max(0, net);
  const rest = cf.inW + draw + unpaid - cf.homeW - cf.propW - costs.reduce((s, v) => s + v, 0) - intoSavings - deposit - superAfter;
  const shortfall = Math.max(0, -rest) + unpaid;
  const sp = fitShown([Math.max(0, tax), help, superBefore + superAfter, cf.homeW, cf.propW, ...costs, intoSavings, deposit, Math.max(0, rest)],
    gross + draw + shortfall, period);
  const n = costs.length, src = fitShown([cf.inW - other, draw, other], cf.inW + draw, period);
  return { month: ymOf(idx), age: x.age + k / 12, working: true,
    super: wholeDollars(at.b), partnerSuper: x.partner ? wholeDollars(at.pb) : null, savings: wholeDollars(at.o),
    property: wholeDollars(propertyAssetsAt(x, idx, P, defl)),
    homeLoan: x.home.status === 'mortgage' && k < w.loanMonths
      ? wholeDollars(mortgageBalanceAfter(x.home.loanBalance, x.home.repaymentMonthly, x.home.rate, k) / defl) : 0,
    livedOn: src.total, from: { pay: src.parts[0], savings: src.parts[1], super: 0, partnerSuper: 0, agePension: 0, rentAssistance: 0, other: src.parts[2] },
    short: 0, onTop: 0, oneOff: 0, oneOffShort: 0,
    split: { total: sp.total, tax: sp.parts[0], help: sp.parts[1], intoSuper: sp.parts[2], home: sp.parts[3], propertyLoan: sp.parts[4],
      costs: sp.parts.slice(5, 5 + n), intoSavings: sp.parts[5 + n], deposit: sp.parts[6 + n], everythingElse: sp.parts[7 + n],
      shortfall: perPeriodShown(shortfall, period) + 0 } };
}
function retiredRow(rec, x, start, period, f) {
  const W = 12 / 52, need = Math.max(0, rec.spendW - (rec.pension + rec.ra + rec.pay + rec.other) * W);
  const drawn = (rec.fromSavings + rec.fromSuper + rec.fromPartnerSuper) * W, funded = Math.min(need, drawn);
  const lived = rec.spendW - (need - funded);
  let rem = lived;
  const take = (v) => { const t = Math.max(0, Math.min(rem, v * W)); rem -= t; return t; };
  const pensionRun = take(rec.pension), ra = take(rec.ra), pay = take(rec.pay), other = take(rec.other);
  const savings = take(rec.fromSavings), sup = take(rec.fromSuper), partnerSuper = take(rec.fromPartnerSuper);
  const q = f === 1 || !(rec.spendW > 0) ? f : ((rec.spendW - rec.fixedW) * f + rec.fixedW) / rec.spendW;
  const rest = lived - pensionRun, shownPension = pensionRun < rec.pension * W - 1e-9 ? pensionRun : rec.pensionShown * W;
  const total = rest > 1e-9 ? lived * q : shownPension;
  const agePension = Math.min(total, shownPension);
  const g = rest > 1e-9 ? (total - agePension) / rest : 0;
  const src = fitShown([pay * g, savings * g, sup * g, partnerSuper * g, agePension, ra * g, other * g], total, period, 4);
  const oneOffShort = Math.max(0, rec.lump - (drawn - funded) / W);
  const short = need - funded > 1e-9 ? Math.max(0, perPeriodShown(rec.spendW * q, period) - src.total) : 0;
  return { waiting: rec.waiting, row: { month: ymOf(start + rec.m), age: rec.age, working: false,
    super: wholeDollars(rec.super * f), partnerSuper: x.partner ? wholeDollars(rec.partnerSuper * f) : null, savings: wholeDollars(rec.savings * f),
    property: wholeDollars(rec.property * f), homeLoan: wholeDollars(rec.homeLoan),
    livedOn: src.total, from: { pay: src.parts[0], savings: src.parts[1], super: src.parts[2], partnerSuper: src.parts[3],
      agePension: src.parts[4], rentAssistance: src.parts[5], other: src.parts[6] },
    short, onTop: perPeriodShown(rec.costsW * f + rec.propW, period) + 0, oneOff: wholeDollars(rec.lump * f), oneOffShort: wholeDollars(oneOffShort * f),
    split: null } };
}
function pathResult(kind, x, P, c) {
  const start = monthIndex(P.asAt), stopIdx = start + c.months, endK = c.months + Math.round((c.horizon - c.R) * 12);
  const rows = c.rows.slice(), waiting = [];
  for (const rec of c.tr.months) {
    const r = retiredRow(rec, x, stopIdx, c.period, c.f);
    rows.push(r.row);
    if (r.waiting && (r.row.short > 0 || r.row.oneOffShort > 0)) waiting.push(rec.m);
  }
  const kOfAge = (age, from = x.age) => Math.ceil((age - from) * 12 - 1e-6);
  const deflAt = (k) => k <= c.months ? Math.pow(1 + P.wageDeflator, k / 12)
    : Math.pow(1 + P.wageDeflator, c.months / 12) * Math.pow(1 + P.cpi, (k - c.months) / 12);
  const shown = (weekly) => perPeriodShown(weekly * c.f, c.period);
  const ms = [];
  const add = (k, what, figures = {}) => { if (k >= 0 && k <= endK) ms.push(Object.assign({ k, kind: what, month: ymOf(start + k), age: x.age + k / 12 }, figures)); };
  const inside = (k) => k > 0 && k < endK;
  x.stoppingCosts.forEach((cost, index) => {
    if (cost.endYear == null || !(cost.weekly > 0)) return;
    const k = (cost.endYear + 1) * 12 - start;
    if (inside(k) && (k <= c.months || x.costsOnTop)) add(k, 'costStops', { index, amount: shown(cost.weekly) });
  });
  if (kind === 'working' && x.help && x.help.balance > 0 && c.w.helpM > 0 && c.w.helpM <= c.months) {
    add(c.w.helpM, 'helpRepaid', { amount: shown(helpRepaymentAnnual(x.salary, P) / 52), redirect: !!x.help.redirectToSuper });
  }
  if (x.home.status === 'mortgage' && x.home.loanBalance > 0) {
    const n = mortgagePayoffMonths(x.home.loanBalance, x.home.repaymentMonthly, x.home.rate);
    const repayment = (k) => shown(x.home.repaymentMonthly * 12 / 52 / deflAt(k));
    if (c.run.payoffAge != null && !(n <= c.months)) {
      const k = c.months + Math.round((c.run.payoffAge - c.R) * 12);
      add(k, 'homeLoanPaidOff', { amount: repayment(k), paidOff: round1000(c.run.lumpUsed * c.f) });
    } else if (n !== Infinity && inside(n)) add(n, 'homeLoanPaidOff', { amount: repayment(n), paidOff: 0 });
  }
  if (inside(kOfAge(P.preservationAge))) add(kOfAge(P.preservationAge), 'superOpens');
  if (x.partner) {
    const k = kOfAge(kind === 'retired' ? partnerSuperFrom(x.partner, P) : P.preservationAge, x.partner.age);
    if (inside(k)) add(k, 'partnerSuperOpens');
  }
  if (kind === 'working') { const r0 = c.tr.months[0];
    add(c.months, 'someday', { amount: perPeriodShown(r0.spendW - r0.costsW - r0.propW - r0.weekly + x.weeklyTarget, c.period) }); }
  if (c.run.outsideShortAge != null) add(c.months + Math.round((c.run.outsideShortAge - c.R) * 12), 'savingsUsedUp');
  for (const l of c.tr.oneOffs) {
    if (l.amount > 0 && c.months + l.m < endK) add(c.months + l.m, 'oneOff', { index: l.index, amount: Math.round(l.amount * c.f), gift: l.gift });
  }
  if (x.property && x.property.saleYear != null) {
    const k = x.property.saleYear * 12 - start;
    if (k >= 0 && k < endK) add(k, 'propertySold', { amount: round1000(saleProceedsAt(x, start + k, P, deflAt(k)) * c.f) });
  }
  const fp = pensionShown(c.run.firstPension, x, P);
  if (fp && fp.age < c.horizon - EPS) {
    const amount = c.period === 'fortnight' ? fp.fortnight : Math.max(10, perPeriodShown(pensionAtPublishedAnnual(c.run.firstPension.test, P) / 52, c.period));
    add(c.months + Math.round((fp.age - c.R) * 12), 'agePension', Object.assign({ amount, full: fp.full }, fp.for ? { for: fp.for } : {}));
  }
  if (x.laterWeeklyTarget != null) {
    const k = kOfAge(P.laterYearsAge);
    if (k > c.months && k < endK) add(k, 'spendingLess', { amount: shown(x.weeklyTarget), toAmount: shown(x.laterWeeklyTarget) });
  }
  const ranOut = kind === 'retired' && c.run.failAge < c.horizon - EPS ? Math.round((c.run.failAge - c.R) * 12) : null;
  if (ranOut != null) add(ranOut, 'moneyRunsOut');
  add(endK, 'planEnds');
  const order = ['costStops', 'helpRepaid', 'homeLoanPaidOff', 'propertySold', 'superOpens', 'partnerSuperOpens', 'someday', 'oneOff',
    'savingsUsedUp', 'agePension', 'spendingLess', 'moneyRunsOut', 'planEnds'];
  ms.sort((p, q) => p.k - q.k || order.indexOf(p.kind) - order.indexOf(q.kind) || (p.index || 0) - (q.index || 0));
  const e = c.tr.end, last = waiting.length - 1;
  return { kind, period: c.period, simpleSplit: c.simpleSplit, startMonth: ymOf(start), stopMonth: kind === 'working' ? ymOf(stopIdx) : null,
    endMonth: ymOf(start + endK), horizonAge: c.horizon, lastsTo: c.lastsTo, rows,
    end: { month: ymOf(start + endK), age: x.age + endK / 12, super: wholeDollars(e.super * c.f), partnerSuper: x.partner ? wholeDollars(e.partnerSuper * c.f) : null,
      savings: wholeDollars(e.savings * c.f) },
    milestones: ms.map(({ k, ...m }) => m),
    gap: waiting.length ? { start: ymOf(stopIdx + waiting[0]), end: ymOf(stopIdx + waiting[last] + 1), months: waiting[last] - waiting[0] + 1 } : null,
    runsOut: ranOut != null ? ymOf(start + ranOut) : null };
}
function somedayCouple(input, P = DEFAULTS, { returnNominal = P.returnNominal } = {}) {
  const { you, partner, weeklyTarget, homeowner = true } = input;
  const r = someday({ age: you.age, superBalance: you.superBalance, salary: you.salary, household: 'couple', weeklyTarget,
    horizonAge: P.horizonAge + Math.max(0, you.age - partner.age),
    home: { status: homeowner ? 'own' : 'rent' }, partner: { age: partner.age, superBalance: partner.superBalance, salary: partner.salary } },
    P, { returnNominal });
  return r ? { months: r.months, youAge: r.age, partnerAge: r.partnerAge, date: r.date } : null;
}
module.exports = {
  ENGINE_VERSION, DEFAULTS, real, realW, round10, round1000, incomeTax, takeHomeWeekly, helpRepaymentAnnual, suggestedTarget,
  agePensionAnnual, agePensionCoupleCombinedAnnual, agePensionCoupleHousehold, rentAssistanceAnnual,
  helpPayoffMonths, mortgagePayoffMonths, mortgageBalanceAfter,
  someday, bridgeNeeded, maxWeeklyAtPreservation, MAX_WEEKLY_SEARCH_CAP, MAX_WEEKLY_AMOUNT, SHORT_HEADLINE_MONTHS, reveal, lastsTo, somedayCouple, monthLabel, asAtOf,
  incomeOptions, weeklyContext, monthIndex, monthsBetween, bringUpToDate, dateMoves, MOVE_ORDER,
  inPlanDollars, carriedMonths, reconcileAge, changeCause, ENGINE_CHANGES, rebase, REBASE_GROUPS,
  weeklyAtStopAge, takeHomeCostWeekly, whatIfDate, whatIfSacrifice, salarySacrificeRoom, retiree, retireeAt,
  ENGINE_CHANGE_NOTES, changeNotes, PAY_PERIOD_WEEKS, displayPeriod, perPeriod, perPeriodShown, weeklyFromPeriod, maxPerPeriod,
  ageFromBirth, birthFromAge, withAgeFromBirth, netPayWeekly, takeHomeWeeklyHousehold, takeHomeWeeklyHouseholdExact, takeHomeEstimateHousehold, homeLoanAt, loanRate,
  pinTarget,
  retireeAmount,
  retireePensions,
  division293Annual, surchargeAnnual, paysDivision293, division293Ahead,
  variableNetWeekly, payslipAddBackWeekly, defaultTarget, marginalRate, MOVE_KEYS, MONEY_NOW_AMOUNTS, moneyNow,
  planPath, PATH_UNAVAILABLE
};
})(module, module.exports); return module.exports; })();
