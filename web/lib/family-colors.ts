/** Family and calendar colour tokens live in app/globals.css as CSS variables. */
const MAP: Record<string, string> = {
  brassicaceae: 'brassicaceae',
  kreuzblütler: 'brassicaceae',
  cucurbitaceae: 'cucurbitaceae',
  kürbisgewächse: 'cucurbitaceae',
  solanaceae: 'solanaceae',
  nachtschattengewächse: 'solanaceae',
  fabaceae: 'fabaceae',
  leguminosae: 'fabaceae',
  hülsenfrüchtler: 'fabaceae',
  asteraceae: 'asteraceae',
  korbblütler: 'asteraceae',
  apiaceae: 'apiaceae',
  doldenblütler: 'apiaceae',
  lamiaceae: 'lamiaceae',
  lippenblütler: 'lamiaceae',
  amaranthaceae: 'amaranthaceae',
  chenopodiaceae: 'amaranthaceae',
  gänsefußgewächse: 'amaranthaceae',
  fuchsschwanzgewächse: 'amaranthaceae',
  amaryllidaceae: 'amaryllidaceae',
  lauchgewächse: 'amaryllidaceae',
  zwiebelgewächse: 'amaryllidaceae',
}

export function familyColor(family: string): string {
  const k = (family ?? '').trim().toLowerCase()
  const hit = MAP[k] ?? MAP[k.split(/[\s(,]/)[0]]
  return `var(--fam-${hit ?? 'other'})`
}
