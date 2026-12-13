// Station filters shown in the side panel and applied to the WFS layer
// as an SQL-like `definitionExpression` (evaluated by ArcGIS on the loaded features).

export interface StationFilters {
  /** Minimum max_power_kw; null = any power (including stations without power data). */
  minPowerKw: number | null;
  /** Connector family; null = any connector. */
  connector: ConnectorKind | null;
}

export type ConnectorKind = 'ccs' | 'type2' | 'chademo';

export const NO_FILTERS: StationFilters = { minPowerKw: null, connector: null };

export const POWER_OPTIONS: { label: string; value: number | null }[] = [
  { label: 'Any power', value: null },
  { label: '22 kW and above', value: 22 },
  { label: '50 kW and above (fast)', value: 50 },
  { label: '150 kW and above (ultra-fast)', value: 150 },
];

// `connectors` is a JSON string, e.g. [{"type": "CCS (Type 2)", ...}], so we match on its text.
// Open Charge Map names: "CCS (Type 2)", "Type 2 (Socket Only)", "Type 2 (Tethered Connector)", "CHAdeMO".
export const CONNECTOR_OPTIONS: { label: string; value: ConnectorKind | null; like: string }[] = [
  { label: 'Any connector', value: null, like: '' },
  { label: 'CCS2 (DC fast)', value: 'ccs', like: '%CCS%' },
  { label: 'Type 2 (AC)', value: 'type2', like: '%Type 2 (%' },
  { label: 'CHAdeMO (DC fast)', value: 'chademo', like: '%CHAdeMO%' },
];

/** Builds the layer's definitionExpression; empty string = show everything. */
export function toWhereClause(filters: StationFilters): string {
  const clauses: string[] = [];
  if (filters.minPowerKw !== null) clauses.push(`max_power_kw >= ${Number(filters.minPowerKw)}`);
  const connector = CONNECTOR_OPTIONS.find((o) => o.value === filters.connector);
  if (connector?.like) clauses.push(`connectors LIKE '${connector.like}'`);
  return clauses.join(' AND ');
}

export function hasFilters(filters: StationFilters): boolean {
  return filters.minPowerKw !== null || filters.connector !== null;
}
