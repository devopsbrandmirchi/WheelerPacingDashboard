import { FILTER_OPTIONS } from "@/modules/pacing/fixtures";
import type { DashboardFilters } from "@/modules/pacing/types";
import { MultiSelectFilter, type FilterOption } from "./MultiSelectFilter";

const toOptions = (values: string[]): FilterOption[] => values.map((v) => ({ value: v, label: v }));

const OPTIONS = {
  managers: toOptions(FILTER_OPTIONS.managers),
  accountCategories: toOptions(FILTER_OPTIONS.accountCategories),
  campaignCategories: toOptions(FILTER_OPTIONS.campaignCategories),
  locations: toOptions(FILTER_OPTIONS.locations),
};

interface PrimaryFiltersProps {
  filters: DashboardFilters;
  onChange: (patch: Partial<DashboardFilters>) => void;
}

/** Manager / Account / Account Category / Campaign Category / Location / Campaign. */
export function PrimaryFilters({ filters, onChange }: PrimaryFiltersProps) {
  return (
    <div className="wd-filters__row">
      <MultiSelectFilter label="Manager" options={OPTIONS.managers} selected={filters.manager} onChange={(manager) => onChange({ manager })} />
      <MultiSelectFilter
        label="Account"
        options={FILTER_OPTIONS.accounts}
        selected={filters.account}
        onChange={(account) => onChange({ account })}
        searchable
      />
      <MultiSelectFilter
        label="Account Category"
        options={OPTIONS.accountCategories}
        selected={filters.accountCategory}
        onChange={(accountCategory) => onChange({ accountCategory })}
      />
      <MultiSelectFilter
        label="Campaign Category"
        options={OPTIONS.campaignCategories}
        selected={filters.campaignCategory}
        onChange={(campaignCategory) => onChange({ campaignCategory })}
      />
      <MultiSelectFilter label="Location" options={OPTIONS.locations} selected={filters.location} onChange={(location) => onChange({ location })} />
      <MultiSelectFilter
        label="Campaign"
        options={FILTER_OPTIONS.campaigns}
        selected={filters.campaign}
        onChange={(campaign) => onChange({ campaign })}
        searchable
      />
    </div>
  );
}
