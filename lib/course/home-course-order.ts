// Main page course icons (PC grid and mobile grid), roughly most purchased first (user directive
// 2026-12-07; an estimate, not counted from payment records). The first eight keep the mobile grid's
// earlier priority. Courses missing from the list follow in catalog order.
export const homeCourseOrder = [
  "dui", "sexual-offense-prevention", "digital-sexual-crime-prevention", "violence-prevention", "fraud-prevention",
  "prostitution-prevention", "voice-phishing-prevention", "gambling-relapse-prevention", "drug-rehab-prevention",
  "unlicensed-driving-prevention", "hangover-driving-prevention", "digital-crime", "reckless-retaliatory-driving-prevention",
  "property-crime-prevention", "domestic-violence-prevention", "defamation-insult-prevention", "obstruction-public-duty-prevention",
  "school-violence-prevention", "gambling-venue-prevention", "corporate-crime-prevention", "legal-compliance-awareness",
];

export function homeCourseRank(id: string) {
  const rank = homeCourseOrder.indexOf(id);
  return rank === -1 ? homeCourseOrder.length : rank;
}
