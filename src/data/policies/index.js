import { CATEGORY_A_POLICIES } from './categoryA';
import { CATEGORY_B_POLICIES } from './categoryB';
import { CATEGORY_C_POLICIES } from './categoryC';
import { REGULATORY_MATRIX, OPERATIONAL_INFORMATION_GAPS } from './regulatoryMatrix';

export const ALL_POLICIES = [
  ...CATEGORY_A_POLICIES,
  ...CATEGORY_B_POLICIES,
  ...CATEGORY_C_POLICIES,
];

export {
  CATEGORY_A_POLICIES,
  CATEGORY_B_POLICIES,
  CATEGORY_C_POLICIES,
  REGULATORY_MATRIX,
  OPERATIONAL_INFORMATION_GAPS,
};

export function findPolicyByIdOrSlug(key) {
  if (!key) return null;
  const clean = key.toLowerCase().replace(/^\//, '');
  return (
    ALL_POLICIES.find(
      (p) =>
        p.slug === clean ||
        p.id.toLowerCase() === clean ||
        (p.aliasPath && p.aliasPath.toLowerCase().replace(/^\//, '') === clean)
    ) || null
  );
}
