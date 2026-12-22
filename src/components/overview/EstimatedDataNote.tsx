interface EstimatedDataNoteProps {
  /** Names of the accounts whose figures are estimated (fixture values in this phase). */
  accountNames: string[];
}

/** Amber note below the KPI cards listing the accounts that show an estimate instead of refreshed data. */
export function EstimatedDataNote({ accountNames }: EstimatedDataNoteProps) {
  return (
    <p className="wd-estnote">
      <span className="wd-estnote__tag">Estimated data</span> Live refresh failed just now for {accountNames.length} account(s), showing
      an estimate from the saved snapshot for: {accountNames.join(", ")}.
    </p>
  );
}
