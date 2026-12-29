/**
 * Commander pairing rules (2026-12-29) -- which cards can lead a deck, and which pairs of cards can
 * share the command zone. PURE (no DB): takes card fields already fetched. Kept as two copies, one
 * here and one in manaramp-mcp/src/functions/reference/commander-pairing.ts (same repo-boundary rule
 * as everywhere else) -- change both together.
 *
 * Pairing families (each is its own rule, they don't mix):
 *   - Partner: both cards have plain "Partner". A variant ("Partner—Father & Son", "Partner—Survivors",
 *     "Partner—Character select") only pairs with the SAME variant.
 *   - Partner with <Name>: the two cards name each other.
 *   - Friends forever: both cards have it.
 *   - Choose a Background: one card has it, the other is a Background (Legendary Enchantment — Background).
 *   - Doctor's companion: one is a Legendary Creature with "Doctor's companion", the other a Time Lord Doctor.
 * Not modeled: the real "Companion" keyword (a sideboard card with its own deck restriction).
 */
interface PairCard {
    name: string;
    type_line: string;
    oracle_text: string | null;
    keywords?: string[] | null;
}
type PairKind = 'partner' | 'partner_with' | 'friends_forever' | 'background' | 'doctor';
interface Abilities {
    partner: boolean;
    partnerVariant: string | null;
    partnerWith: string | null;
    friendsForever: boolean;
    chooseBackground: boolean;
    isBackground: boolean;
    doctorsCompanion: boolean;
    isTimeLordDoctor: boolean;
}
declare function pairingAbilities(c: PairCard): Abilities;
/** Can lead a Commander deck on its own: a legendary creature, or text saying it can be your commander. */
declare function canBeCommander(c: PairCard): boolean;
/** Which pairing families this card can take a second commander under (empty = it can't). */
declare function pairingKinds(c: PairCard): PairKind[];
/** Short label for the UI's "add second commander" slot. */
declare function pairingLabel(kinds: PairKind[]): string;
/** True when `a` and `b` may legally be the two commanders (order doesn't matter). */
declare function canPair(a: PairCard, b: PairCard): boolean;
/** Plain-English commander-slot problems for a deck's commander cards (empty = fine). Only call for the
 *  Commander format. An unresolved commander is reported elsewhere, so callers pass only found cards. */
declare function commanderSlotIssues(cards: PairCard[]): string[];

export { type PairCard, type PairKind, canBeCommander, canPair, commanderSlotIssues, pairingAbilities, pairingKinds, pairingLabel };
