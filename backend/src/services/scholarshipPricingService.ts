import { environmentConfiguration } from '../configuration/environmentConfiguration';
import { calculateScholarshipRegistrationFeeInKobo } from '../rules/coursePricingRules';

/** The scholarship is tuition-free: approved students pay only the registration fee (22,500 naira by default). */
export function calculateScholarshipPriceInKobo(fullCoursePriceInKobo: number): number {
  return calculateScholarshipRegistrationFeeInKobo(fullCoursePriceInKobo, environmentConfiguration.scholarshipRegistrationFeeInKobo);
}
