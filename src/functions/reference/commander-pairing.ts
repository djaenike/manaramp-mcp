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

export interface PairCard {
	name: string;
	type_line: string;
	oracle_text: string | null;
	keywords?: string[] | null;
}

export type PairKind = 'partner' | 'partner_with' | 'friends_forever' | 'background' | 'doctor';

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

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

export function pairingAbilities(c: PairCard): Abilities {
	const text = c.oracle_text ?? '';
	// Partner line: "Partner", "Partner (You can...)", or "Partner—Variant". "Partner with" is its own thing.
	const partnerLine = /^Partner(?!\s+with\b)(?:\s*[—–-]\s*([^\n(]+?))?\s*(?:\(|$)/im.exec(text);
	const partnerWith = /^Partner with ([^\n(]+?)\s*(?:\(|$)/im.exec(text);
	return {
		partner: !!partnerLine,
		partnerVariant: partnerLine?.[1] ? norm(partnerLine[1]) : null,
		partnerWith: partnerWith ? norm(partnerWith[1]) : null,
		friendsForever: /^Friends forever/im.test(text),
		chooseBackground: /^Choose a Background/im.test(text),
		isBackground: /\bBackground\b/.test(c.type_line.split('—')[1] ?? '') || /—.*\bBackground\b/.test(c.type_line),
		doctorsCompanion: /^Doctor['’]s companion/im.test(text),
		isTimeLordDoctor: /Time Lord Doctor/.test(c.type_line)
	};
}

/** Can lead a Commander deck on its own: a legendary creature, or text saying it can be your commander. */
export function canBeCommander(c: PairCard): boolean {
	return (/Legendary/.test(c.type_line) && /Creature/.test(c.type_line)) || /can be your commander/i.test(c.oracle_text ?? '');
}

/** Which pairing families this card can take a second commander under (empty = it can't). */
export function pairingKinds(c: PairCard): PairKind[] {
	const a = pairingAbilities(c);
	const kinds: PairKind[] = [];
	if (a.partner) kinds.push('partner');
	if (a.partnerWith) kinds.push('partner_with');
	if (a.friendsForever) kinds.push('friends_forever');
	if (a.chooseBackground) kinds.push('background');
	if (a.doctorsCompanion || a.isTimeLordDoctor) kinds.push('doctor');
	return kinds;
}

/** Short label for the UI's "add second commander" slot. */
export function pairingLabel(kinds: PairKind[]): string {
	if (kinds.includes('background')) return 'Background';
	if (kinds.includes('doctor')) return "Doctor's companion";
	if (kinds.includes('friends_forever')) return 'Friends forever partner';
	return 'Partner';
}

/** True when `a` and `b` may legally be the two commanders (order doesn't matter). */
export function canPair(a: PairCard, b: PairCard): boolean {
	const x = pairingAbilities(a);
	const y = pairingAbilities(b);
	if (x.partner && y.partner && x.partnerVariant === y.partnerVariant) return true;
	if (x.partnerWith && y.partnerWith && x.partnerWith === norm(b.name) && y.partnerWith === norm(a.name)) return true;
	if (x.friendsForever && y.friendsForever) return true;
	if ((x.chooseBackground && y.isBackground) || (y.chooseBackground && x.isBackground)) return true;
	if ((x.doctorsCompanion && y.isTimeLordDoctor) || (y.doctorsCompanion && x.isTimeLordDoctor)) return true;
	return false;
}

/** Plain-English commander-slot problems for a deck's commander cards (empty = fine). Only call for the
 *  Commander format. An unresolved commander is reported elsewhere, so callers pass only found cards. */
export function commanderSlotIssues(cards: PairCard[]): string[] {
	if (cards.length === 0) return [];
	if (cards.length > 2) return [`A deck can have at most 2 commanders -- this one has ${cards.length} (${cards.map((c) => c.name).join(', ')}).`];
	if (cards.length === 1) {
		const c = cards[0];
		if (pairingAbilities(c).isBackground) return [`${c.name} is a Background -- it only works alongside a commander with "Choose a Background".`];
		if (!canBeCommander(c)) return [`${c.name} can't be a commander (it isn't a legendary creature and doesn't say it can be your commander).`];
		return [];
	}
	const [a, b] = cards;
	const issues: string[] = [];
	for (const c of [a, b]) {
		if (!pairingAbilities(c).isBackground && !canBeCommander(c)) issues.push(`${c.name} can't be a commander (it isn't a legendary creature and doesn't say it can be your commander).`);
	}
	if (!canPair(a, b)) {
		issues.push(`${a.name} and ${b.name} can't be commanders together -- two commanders need matching Partner, "Partner with" each other, Friends forever, Choose a Background + a Background, or Doctor's companion + a Doctor.`);
	}
	return issues;
}
