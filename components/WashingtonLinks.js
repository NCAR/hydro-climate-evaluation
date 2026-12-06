// The paper these pages go with: Taylor et al. (2026), J. Appl. Meteor.
// Climatol.
export const PAPER_URL = "https://doi.org/10.1175/JAMC-D-25-0146.1";

// Interactive versions of figures from the paper. linkName is the paper's
// figure number. The page URLs (fig2, fig3, ...) don't follow it; they are
// kept as they are so existing links still work. The ids are also used by
// the site tour (components/estcp-tour.js).
export const figureLinks = [
  {
    id: "obs-maps",
    href: "https://hydro.rap.ucar.edu/hydro-climate-eval/estcp-data/fig2",
    linkName: "Fig. 3",
    description: "Daily minimum temperature maps",
  },
  {
    id: "downscaled-maps",
    href: "https://hydro.rap.ucar.edu/hydro-climate-eval/estcp-data/fig3",
    linkName: "Fig. 4",
    description: "Ensemble mean daily minimum temperature maps",
  },
  {
    id: "frost-boxplots",
    href: "https://hydro.rap.ucar.edu/hydro-climate-eval/estcp-data/fig4",
    linkName: "Fig. 5",
    description: "Annual frost days boxplots",
  },
  {
    id: "frost-timeseries",
    href: "https://hydro.rap.ucar.edu/hydro-climate-eval/estcp-data/fig6",
    linkName: "Fig. 7a",
    description: "Annual Frost Days at TCM, OLM, SEA stations",
  },
];

export default function WashingtonLinks() {
  return (
      <div style={{ padding: "8px 0", color: "#111" }}>
      <ul style={{ margin: 0, paddingLeft: 20 }}>
      {figureLinks.map((link) => (
          <li key={link.href} data-tour={`fig-${link.id}`} style={{ marginBottom: 8 }}>
          <a
        href={link.href}
        target="_blank"
        rel="noreferrer"
        style={{ color: "#0645ad", fontWeight: 600, marginRight: 6 }}
          >
          {link.linkName}
        </a>
          : {link.description}
        </li>
      ))}
    </ul>
      </div>
  );
}
