import { ITEM_CATEGORY, ITEM_ORIGIN, ITEM_STATUS } from './constants';
import { GENERIC_SLOTS } from './data/slots';
import type { MissingItem, SlotDefinition, VerifiedCandidate } from './types';

function isSlotSatisfied(
  slot: SlotDefinition,
  confirmedItems: readonly VerifiedCandidate[],
): boolean {
  const { categories, dimensions, normalisedKeys } = slot.satisfiedBy;

  return confirmedItems.some((item) => {
    if (item.status !== ITEM_STATUS.CONFIRMED) return false;

    const categoryMatch = categories ? categories.includes(item.category) : false;
    const dimensionMatch = dimensions ? dimensions.includes(item.dimension) : false;
    const keyMatch =
      normalisedKeys && item.normalised
        ? normalisedKeys.some(
            (key) => item.normalised?.[key] !== undefined && item.normalised?.[key] !== null,
          )
        : false;

    if (categories && dimensions) {
      return categoryMatch && dimensionMatch;
    }
    return categoryMatch || dimensionMatch || keyMatch;
  });
}

export function evaluateSlots(
  verifiedItems: readonly VerifiedCandidate[],
  slots: readonly SlotDefinition[] = GENERIC_SLOTS,
): MissingItem[] {
  const confirmed = verifiedItems.filter((item) => item.status === ITEM_STATUS.CONFIRMED);
  const missing: MissingItem[] = [];

  for (const slot of slots) {
    if (!isSlotSatisfied(slot, confirmed)) {
      missing.push({
        category: ITEM_CATEGORY.SLOT,
        status: ITEM_STATUS.MISSING,
        dimension: slot.dimension,
        label: slot.label,
        slotId: slot.id,
        priority: slot.priority,
        origin: ITEM_ORIGIN.RULE,
      });
    }
  }

  return missing;
}
