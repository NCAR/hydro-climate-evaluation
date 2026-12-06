import { PAPER_URL } from "./WashingtonLinks";

export default function WashingtonText() {
  return (
    <p>
      Performance of temperature indices at Joint Base Lewis-McChord is most
      reliable in LOCA2 downscaled data (compared to STAR-ESDM and
      NEX-GDDP-CMIP6). This is based on a comparison with station data in the
      vicinity of the base. For future temperature indices projections based
      on LOCA2 and other datasets, see{" "}
      <a
        href={PAPER_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
      paper
      </a>
      {" "}and figures below.
    </p>
  );
}
