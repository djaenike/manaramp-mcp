const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");
function pairingAbilities(c) {
  const text = c.oracle_text ?? "";
  const partnerLine = /^Partner(?!\s+with\b)(?:\s*[—–-]\s*([^\n(]+?))?\s*(?:\(|$)/im.exec(text);
  const partnerWith = /^Partner with ([^\n(]+?)\s*(?:\(|$)/im.exec(text);
  return {
    partner: !!partnerLine,
    partnerVariant: partnerLine?.[1] ? norm(partnerLine[1]) : null,
    partnerWith: partnerWith ? norm(partnerWith[1]) : null,
    friendsForever: /^Friends forever/im.test(text),
    chooseBackground: /^Choose a Background/im.test(text),
    isBackground: /\bBackground\b/.test(c.type_line.split("\u2014")[1] ?? "") || /—.*\bBackground\b/.test(c.type_line),
    doctorsCompanion: /^Doctor['’]s companion/im.test(text),
    isTimeLordDoctor: /Time Lord Doctor/.test(c.type_line)
  };
}
function canBeCommander(c) {
  return /Legendary/.test(c.type_line) && /Creature/.test(c.type_line) || /can be your commander/i.test(c.oracle_text ?? "");
}
function pairingKinds(c) {
  const a = pairingAbilities(c);
  const kinds = [];
  if (a.partner) kinds.push("partner");
  if (a.partnerWith) kinds.push("partner_with");
  if (a.friendsForever) kinds.push("friends_forever");
  if (a.chooseBackground) kinds.push("background");
  if (a.doctorsCompanion || a.isTimeLordDoctor) kinds.push("doctor");
  return kinds;
}
function pairingLabel(kinds) {
  if (kinds.includes("background")) return "Background";
  if (kinds.includes("doctor")) return "Doctor's companion";
  if (kinds.includes("friends_forever")) return "Friends forever partner";
  return "Partner";
}
function canPair(a, b) {
  const x = pairingAbilities(a);
  const y = pairingAbilities(b);
  if (x.partner && y.partner && x.partnerVariant === y.partnerVariant) return true;
  if (x.partnerWith && y.partnerWith && x.partnerWith === norm(b.name) && y.partnerWith === norm(a.name)) return true;
  if (x.friendsForever && y.friendsForever) return true;
  if (x.chooseBackground && y.isBackground || y.chooseBackground && x.isBackground) return true;
  if (x.doctorsCompanion && y.isTimeLordDoctor || y.doctorsCompanion && x.isTimeLordDoctor) return true;
  return false;
}
function commanderSlotIssues(cards) {
  if (cards.length === 0) return [];
  if (cards.length > 2) return [`A deck can have at most 2 commanders -- this one has ${cards.length} (${cards.map((c) => c.name).join(", ")}).`];
  if (cards.length === 1) {
    const c = cards[0];
    if (pairingAbilities(c).isBackground) return [`${c.name} is a Background -- it only works alongside a commander with "Choose a Background".`];
    if (!canBeCommander(c)) return [`${c.name} can't be a commander (it isn't a legendary creature and doesn't say it can be your commander).`];
    return [];
  }
  const [a, b] = cards;
  const issues = [];
  for (const c of [a, b]) {
    if (!pairingAbilities(c).isBackground && !canBeCommander(c)) issues.push(`${c.name} can't be a commander (it isn't a legendary creature and doesn't say it can be your commander).`);
  }
  if (!canPair(a, b)) {
    issues.push(`${a.name} and ${b.name} can't be commanders together -- two commanders need matching Partner, "Partner with" each other, Friends forever, Choose a Background + a Background, or Doctor's companion + a Doctor.`);
  }
  return issues;
}
export {
  canBeCommander,
  canPair,
  commanderSlotIssues,
  pairingAbilities,
  pairingKinds,
  pairingLabel
};
