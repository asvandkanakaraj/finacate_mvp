/**
 * Trusted Server-Side 56-Question Assessment Answer Key (14 Topics x 4 Questions).
 * Kept inside Supabase Edge Functions so quiz scores are graded server-side.
 */
export const ASSESSMENT_ANSWER_KEY: Record<string, Record<string, number>> = {
  't-money': { 'q-m-1': 1, 'q-m-2': 1, 'q-m-3': 1, 'q-m-4': 0 },
  't-cashflow': { 'q-cf-1': 0, 'q-cf-2': 1, 'q-cf-3': 1, 'q-cf-4': 0 },
  't-budgeting': { 'q-b-1': 1, 'q-b-2': 0, 'q-b-3': 1, 'q-b-4': 1 },
  't-saving': { 'q-sv-1': 1, 'q-sv-2': 0, 'q-sv-3': 1, 'q-sv-4': 2 },
  't-emergency': { 'q-ef-1': 1, 'q-ef-2': 3, 'q-ef-3': 1, 'q-ef-4': 0 },
  't-banking': { 'q-bk-1': 1, 'q-bk-2': 1, 'q-bk-3': 0, 'q-bk-4': 1 },
  't-interest': { 'q-in-1': 2, 'q-in-2': 2, 'q-in-3': 1, 'q-in-4': 1 },
  't-inv-basics': { 'q-ib-1': 0, 'q-ib-2': 1, 'q-ib-3': 0, 'q-ib-4': 1 },
  't-stocks': { 'q-st-1': 1, 'q-st-2': 1, 'q-st-3': 1, 'q-st-4': 1 },
  't-mutual-funds': { 'q-mf-1': 1, 'q-mf-2': 1, 'q-mf-3': 0, 'q-mf-4': 1 },
  't-sips': { 'q-sp-1': 1, 'q-sp-2': 2, 'q-sp-3': 1, 'q-sp-4': 0 },
  't-risk-div': { 'q-rd-1': 0, 'q-rd-2': 1, 'q-rd-3': 2, 'q-rd-4': 1 },
  't-trading': { 'q-tr-1': 1, 'q-tr-2': 1, 'q-tr-3': 0, 'q-tr-4': 1 },
  't-digital': { 'q-dg-1': 1, 'q-dg-2': 1, 'q-dg-3': 1, 'q-dg-4': 1 },
};
