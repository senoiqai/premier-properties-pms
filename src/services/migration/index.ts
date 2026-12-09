import { buildCanonicalPortfolioStore } from "./canonical-migration-adapter";

/**
 * Immutable singleton canonical portfolio store & migration manifest
 * built non-destructively from the untouched legacy mock fixtures.
 */
export const CANONICAL_PORTFOLIO_STORE = buildCanonicalPortfolioStore();
export const MIGRATION_MANIFEST = CANONICAL_PORTFOLIO_STORE.manifest;

export { buildCanonicalPortfolioStore } from "./canonical-migration-adapter";
export {
  deriveBuildingMetrics,
  derivePropertyMetrics,
  getBuildingGroupById,
  getManifestCountsByDataset,
  getManifestCountsByProvenance,
  getPropertiesByBuildingGroup,
  getScopedRecordsForBuilding,
  getScopedRecordsForProperty,
  getSiblingProperties,
  getUnresolvedManifestEntries,
  resolveCanonicalTarget,
  resolveLegacyRouteTarget,
  resolveLegacySource,
  type BuildingScopedRecordBuckets,
  type PropertyScopedRecordBuckets,
  type ScopeFilterOptions,
} from "./canonical-selectors";
