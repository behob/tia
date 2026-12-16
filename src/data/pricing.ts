import type { PricingPlan } from './types';

export const pricingPlans = [
  {
    name: 'Basic Plan',
    price: '$99.0',
    desc: 'Ask how the Basic plan fits your room layout and finish choices.',
  },
  {
    name: 'Premium Plan',
    price: '$199.0',
    desc: 'Ask how the Premium plan fits your project scope and timeline.',
  },
] as const satisfies readonly PricingPlan[];

export const pricingFeatures = [
  'Individuals & small projects',
  'Access to design features',
  'Limited library of decorative items',
  'Email support',
  'Monthly updates',
] as const satisfies readonly string[];
