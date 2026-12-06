// Step-by-step tour of the ESTCP page, opened by the Tour button (bottom
// left). It shows how to use the site to follow Taylor et al. (2026), "How
// Observation-Based Data Influence Uncertainty in Local Climate Projections"
// (docs/grahamsPape.pdf).
//
// Each step can ring parts of the page and offer one action. Targets are
// found with data-* attributes, because most of the controls are remounted
// on every render of the parameter controls:
//   data-tour="controls" | "compute-choice" | "map-value" | "side-by-side"
//                          (components/parameter-controls-estcp.js)
//   data-marker="jblm" and popup class "site-popup-jblm"
//                          (components/ButtonMarker.station.js)
//   data-tour="fig-<id>"   (components/WashingtonLinks.js)
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Box, Flex } from 'theme-ui'
import { keyframes } from '@emotion/react'
import { Button } from '@carbonplan/components'
import { Left, Right, X } from '@carbonplan/icons'
import { useMapbox } from '../maps'
import { PAPER_URL, figureLinks } from './WashingtonLinks'

// Joint Base Lewis–McChord, in the middle of the paper's five stations
const STUDY_AREA = { center: [-122.564, 47.106], zoom: 7 }
const MARKER = '[data-marker="jblm"]'
const POPUP = '.site-popup-jblm .mapboxgl-popup-content'
const CONTROLS = '[data-tour="controls"]'
const COMPUTE_CHOICE = '[data-tour="compute-choice"]'
const MAP_VALUE = '[data-tour="map-value"]'

const CARD_WIDTH = 380
const MARGIN = 20 // keep the card this far inside the window, like the panels
const GAP = 14 // space between the card and what it is next to
const RING_PAD = 5 // space between a ring and the element it circles

// Rough size of the JBLM popup (it hangs below the marker) and the right
// edge of the control panel, for placing the marker after zooming in
const POPUP_SIZE = { width: 500, height: 560 }
const PANEL_RIGHT = 235

// The arrow keys step through the tour, except in places that use them
// already: form controls, and the maps (they pan). Map markers are fine.
const USES_ARROWS =
  'input, select, textarea, [contenteditable="true"], [role="slider"], ' +
  '[role="listbox"], [role="menu"], [role="tablist"], [role="radiogroup"]'
const MAP_CANVAS = '.mapboxgl-canvas-container, .maplibregl-canvas-container'
const MAP_MARKER = '.mapboxgl-marker'

const pulse = keyframes({
  '0%, 100%': { opacity: 1 },
  '50%': { opacity: 0.45 },
})

const figureHref = (id) => figureLinks.find((link) => link.id === id)?.href

// A control's label as it appears on the page
const Ui = ({ children }) => (
  <Box
    as='span'
    sx={{
      fontFamily: 'mono',
      letterSpacing: 'mono',
      textTransform: 'uppercase',
      fontSize: '0.85em',
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </Box>
)

const P = ({ children }) => (
  <Box as='p' sx={{ my: 2 }}>
    {children}
  </Box>
)

const Note = ({ children }) => (
  <Box as='p' sx={{ my: 2, color: 'secondary', fontSize: '0.9em' }}>
    {children}
  </Box>
)

const Key = ({ children }) => (
  <Box
    as='kbd'
    sx={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: '20px',
      height: '20px',
      px: '4px',
      border: '1px solid',
      borderColor: 'secondary',
      borderBottomWidth: '2px',
      borderRadius: '4px',
      fontFamily: 'mono',
      fontSize: '12px',
      lineHeight: 1,
      color: 'primary',
    }}
  >
    {children}
  </Box>
)

// Sits between Back and Next. Screen readers get aria-keyshortcuts on the
// buttons instead, and touch screens, with no arrow keys, don't show it.
const KeyHint = () => (
  <Flex
    aria-hidden='true'
    sx={{
      alignItems: 'center',
      gap: '4px',
      fontFamily: 'mono',
      letterSpacing: 'mono',
      textTransform: 'uppercase',
      fontSize: [0],
      color: 'secondary',
      '@media (hover: none) and (pointer: coarse)': { display: 'none' },
    }}
  >
    <Key>
      <Left sx={{ width: 11, height: 11 }} />
    </Key>
    <Key>
      <Right sx={{ width: 11, height: 11 }} />
    </Key>
    <Box as='span' sx={{ ml: '2px' }}>
      keys
    </Box>
  </Flex>
)

// Each step: title, body, and optionally
//   highlight: rings to draw, each a selector or a list of fallbacks
//   anchor:    what the card sits next to (first match); centered if none
//   sides:     sides of the anchor to try, in order (default: SIDES)
//   action:    { label, run(ctx), show(ctx) } button that changes the page
//   link:      { label, href } opens in a new tab
const STEPS = [
  {
    title: 'Explore the paper with this map',
    body: (
      <>
        <P>
          A short guide to using this site alongside Taylor et al. (2026),{' '}
          <i>
            How Observation-Based Data Influence Uncertainty in Local Climate
            Projections
          </i>
          .
        </P>
        <P>
          The paper's main message: high resolution is not the same as local
          accuracy. Downscaled projections inherit the biases of the
          observation data used to train them.
        </P>
      </>
    ),
    link: { label: 'Read the paper', href: PAPER_URL },
  },
  {
    title: 'The study area: Puget Sound',
    body: (
      <>
        <P>
          The paper focuses on southern Puget Sound, Washington. The water and
          the Olympic and Cascade Mountains make temperatures change sharply
          over short distances, which gridded datasets struggle to capture.
        </P>
        <P>
          The blue dot marks Joint Base Lewis–McChord, at the center of the
          study area.
        </P>
      </>
    ),
    highlight: [MARKER],
    anchor: [MARKER],
    action: {
      label: 'Zoom to Puget Sound',
      run: (ctx) => ctx.flyToStudyArea(),
    },
  },
  {
    title: "Stations and the paper's figures",
    body: (
      <>
        <P>
          Click the blue dot to open its popup. Its map shows the five airport
          weather stations the paper uses as ground truth: SEA, TIW, TCM, GRF
          and OLM (paper Fig. 1).
        </P>
        <P>
          The links below the map open interactive versions of the paper's
          figures. The next two steps say what to look for.
        </P>
      </>
    ),
    highlight: [[POPUP, MARKER]],
    anchor: [POPUP, MARKER],
    action: {
      label: 'Open the popup',
      run: (ctx) => ctx.openPopup(),
      show: (ctx) => !ctx.popupOpen,
    },
  },
  {
    title: 'Look for: gridded data vs. stations',
    body: (
      <>
        <P>
          The frost-day boxplots (paper Fig. 5) count days each year with a low
          below 0 °C.
        </P>
        <P>
          At inland TCM and GRF, all three gridded datasets count 40–60% fewer
          frost days than the stations recorded. At coastal SEA and TIW they
          count more. A finer grid did not guarantee local accuracy.
        </P>
      </>
    ),
    highlight: [['[data-tour="fig-frost-boxplots"]', MARKER]],
    anchor: [POPUP, MARKER],
    link: {
      label: 'Open the frost-day boxplots',
      href: figureHref('frost-boxplots'),
    },
  },
  {
    title: 'Look for: products copy their training data',
    body: (
      <>
        <P>
          The downscaled maps (paper Fig. 4) show three products built from
          the same 16 climate models: STAR (trained on nClimGrid), LOCA2
          (trained on Livneh) and NEX-GDDP-CMIP6, or BCSDd (trained on GMFD).
        </P>
        <P>
          Each looks like its training data: the lower row, product minus
          training data, is mostly within ±0.3 °C. Training data explain
          97–98% of the spatial differences between the products.
        </P>
      </>
    ),
    highlight: [['[data-tour="fig-downscaled-maps"]', MARKER]],
    anchor: [POPUP, MARKER],
    link: {
      label: 'Open the downscaled maps',
      href: figureHref('downscaled-maps'),
    },
  },
  // Steps 6-8 sit on the right, out of the way of the map being explored
  {
    title: 'Compare observation datasets yourself',
    body: (
      <>
        <P>
          In the panel at the top left, choose <Ui>Ave.</Ui>, then{' '}
          <Ui>Observation</Ui>. Keep <Ui>Metrics</Ui> on djf_t (Dec–Feb mean
          temperature) and switch <Ui>Dataset</Ui> between gridMET, Livneh and
          nClimGrid. Watch how the mountains change (compare paper Fig. 3).
        </P>
        <P>
          Hover over the map to read values in the Lat / Lon / Val box at the
          top right.
        </P>
        <Note>
          These maps cover 1981–2004 on a shared 1/8° (about 12 km) grid, so
          they are smoother than the paper's.
        </Note>
      </>
    ),
    highlight: [CONTROLS, MAP_VALUE],
    anchor: [MAP_VALUE],
    sides: ['below', 'left'],
    action: {
      label: 'Close the popup',
      run: (ctx) => ctx.closePopup(),
      show: (ctx) => ctx.popupOpen,
    },
  },
  {
    title: 'Map where datasets disagree',
    body: (
      <>
        <P>
          Choose <Ui>Dif.</Ui> (top left) to map Dataset A minus Dataset B.
          Make both <Ui>Observation</Ui> to see where observation datasets
          disagree. In Livneh minus nClimGrid, blue shows Livneh running
          colder over the mountains, as in paper Fig. 3. Or make A a{' '}
          <Ui>Model</Ui> to compare a downscaled product with observations.
        </P>
        <P>
          Or turn on <Ui>Side By Side</Ui> (bottom left) to see two maps next
          to each other.
        </P>
      </>
    ),
    highlight: [COMPUTE_CHOICE, '[data-tour="side-by-side"]'],
    anchor: [MAP_VALUE],
    sides: ['below', 'left'],
  },
  {
    title: 'Future change: do the methods agree?',
    body: (
      <>
        <P>
          Choose <Ui>Signal</Ui> (top left) to see projected future change
          across several downscaling methods (data from Hartke et al. 2025,
          cited in the paper). With <Ui>Agreement</Ui> on, grey shading marks
          where the methods disagree.
        </P>
        <P>
          Set <Ui>Metrics</Ui> to tasmax (summer daily high) and compare with
          paper Fig. 10b, where products built from the same climate models
          disagree most over mountains and coastlines.
        </P>
      </>
    ),
    highlight: [COMPUTE_CHOICE],
    anchor: [MAP_VALUE],
    sides: ['below', 'left'],
  },
  {
    title: 'Takeaways from the paper',
    body: (
      <>
        <P>Before relying on local climate data, the authors suggest you:</P>
        <Box as='ul' sx={{ pl: '20px', my: 2, '& li': { mb: 1 } }}>
          <li>Check for sharp local contrasts, like coastlines or mountains.</li>
          <li>Compare gridded and downscaled data with nearby weather stations.</li>
          <li>
            Use more than one observation dataset and downscaled product, and
            trust results more where they agree.
          </li>
          <li>Measure change against each product's own historical period.</li>
        </Box>
      </>
    ),
    link: { label: 'Read the paper', href: PAPER_URL },
  },
]

// Registers the map the tour can move. Render it inside <Map>; in Side By
// Side only the left map should be primary (the right one follows it).
export const TourMapRegistrar = ({ mapRef, primary = true }) => {
  const { map } = useMapbox()
  useEffect(() => {
    if (!mapRef || !primary || !map) return
    mapRef.current = map
    return () => {
      if (mapRef.current === map) mapRef.current = null
    }
  }, [map, mapRef, primary])
  return null
}

const visibleRect = (el) => {
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return null
  if (
    r.bottom <= 0 ||
    r.right <= 0 ||
    r.top >= window.innerHeight ||
    r.left >= window.innerWidth
  ) {
    return null
  }
  return {
    left: Math.round(r.left),
    top: Math.round(r.top),
    width: Math.round(r.width),
    height: Math.round(r.height),
  }
}

// Rect of the first selector that matches something on screen
const findRect = (selectors) => {
  for (const selector of [].concat(selectors)) {
    const rect = visibleRect(document.querySelector(selector))
    if (rect) return rect
  }
  return null
}

const SIDES = ['right', 'left', 'below', 'above']

// Put the card on the first side of the anchor where it fits, or centered
// when there is no anchor.
const placeCard = (anchor, width, height, sides = SIDES) => {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const clampLeft = (x) => Math.max(MARGIN, Math.min(x, vw - width - MARGIN))
  const clampTop = (y) => Math.max(MARGIN, Math.min(y, vh - height - MARGIN))
  const round = ({ left, top }) => ({
    left: Math.round(left),
    top: Math.round(top),
  })

  if (!anchor) {
    return round({
      left: clampLeft((vw - width) / 2),
      top: clampTop((vh - height) / 2),
    })
  }

  // Center on short anchors, line up with the top of tall ones
  const top = clampTop(
    anchor.height < height
      ? anchor.top + (anchor.height - height) / 2
      : anchor.top
  )
  const left = clampLeft(anchor.left + (anchor.width - width) / 2)
  const positions = {
    right: { left: anchor.left + anchor.width + GAP, top },
    left: { left: anchor.left - GAP - width, top },
    below: { left, top: anchor.top + anchor.height + GAP },
    above: { left, top: anchor.top - GAP - height },
  }
  const fits = (o) =>
    o.left >= MARGIN &&
    o.top >= MARGIN &&
    o.left + width <= vw - MARGIN &&
    o.top + height <= vh - MARGIN
  const fallback = {
    left: clampLeft((vw - width) / 2),
    top: anchor.top + anchor.height / 2 > vh / 2 ? MARGIN : vh - height - MARGIN,
  }
  return round(sides.map((side) => positions[side]).find(fits) ?? fallback)
}

const TourCard = ({ step, setStep, mapRef }) => {
  const current = STEPS[step]
  const isLast = step === STEPS.length - 1
  const cardRef = useRef(null)
  const [layout, setLayout] = useState(null)
  const titleId = useId()
  const bodyId = useId()

  const close = useCallback(() => setStep(null), [setStep])
  const next = useCallback(
    () => (isLast ? close() : setStep(step + 1)),
    [isLast, close, setStep, step]
  )
  const back = useCallback(() => {
    if (step > 0) setStep(step - 1)
  }, [setStep, step])

  // Follow the page: controls remount, the popup opens, the map moves
  useLayoutEffect(() => {
    let frame
    let previous = ''
    const update = () => {
      const card = cardRef.current
      if (card) {
        const anchor = current.anchor ? findRect(current.anchor) : null
        const nextLayout = {
          rings: (current.highlight ?? []).map(findRect).filter(Boolean),
          card: placeCard(
            anchor,
            card.offsetWidth,
            card.offsetHeight,
            current.sides
          ),
          popupOpen: Boolean(document.querySelector(POPUP)),
        }
        const key = JSON.stringify(nextLayout)
        if (key !== previous) {
          previous = key
          setLayout(nextLayout)
        }
      }
      frame = requestAnimationFrame(update)
    }
    update()
    return () => cancelAnimationFrame(frame)
  }, [current])

  useEffect(() => {
    if (cardRef.current) cardRef.current.scrollTop = 0
  }, [step])

  // Focus the card once it is placed (it can't take focus while hidden)
  const focused = useRef(false)
  useEffect(() => {
    if (layout && !focused.current) {
      focused.current = true
      cardRef.current?.focus({ preventScroll: true })
    }
  }, [layout])

  // Give focus back to the Tour button on close
  useEffect(() => {
    return () => {
      document
        .querySelector('[data-tour="tour-button"]')
        ?.focus({ preventScroll: true })
    }
  }, [])

  // Esc closes the tour; the arrow keys step through it wherever focus is,
  // unless focus is somewhere that uses them (see USES_ARROWS)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        close()
        return
      }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const target = e.target instanceof Element ? e.target : null
      if (target?.closest(USES_ARROWS)) return
      const onMarker = Boolean(target?.closest(MAP_MARKER))
      if (!onMarker && target?.closest(MAP_CANVAS)) return
      e.preventDefault()
      // markers sit inside the map, which would pan as well
      if (onMarker) e.stopPropagation()
      if (e.key === 'ArrowRight') next()
      else back()
    }
    // capture, to see a marker's keys before the map does
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [close, next, back])

  const popupOpen = layout?.popupOpen ?? false
  const clickMarker = () => document.querySelector(MARKER)?.click()

  const flyToStudyArea = (onArrive) => {
    const map = mapRef?.current
    if (!map) return
    // Leave room below the marker for its popup and, when the window is wide
    // enough, room to the popup's right for this card.
    const { clientWidth: w, clientHeight: h } = map.getContainer()
    const x = Math.min(
      w / 2,
      Math.max(
        w - (POPUP_SIZE.width / 2 + GAP + CARD_WIDTH + MARGIN),
        PANEL_RIGHT + POPUP_SIZE.width / 2
      )
    )
    const y = Math.max(
      0.15 * h,
      Math.min(0.35 * h, h - POPUP_SIZE.height - MARGIN)
    )
    const camera = { ...STUDY_AREA, offset: [x - w / 2, y - h / 2] }
    if (onArrive) map.once('moveend', onArrive)
    const reduceMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    ).matches
    if (reduceMotion) {
      map.easeTo({ ...camera, duration: 0 })
    } else {
      map.flyTo({ ...camera, duration: 2500 })
    }
  }

  const ctx = {
    popupOpen,
    flyToStudyArea: () => flyToStudyArea(),
    openPopup: () => {
      if (popupOpen) return
      const map = mapRef?.current
      if (map && map.getZoom() < STUDY_AREA.zoom - 1) {
        flyToStudyArea(clickMarker)
      } else {
        clickMarker()
      }
    },
    closePopup: () => popupOpen && clickMarker(),
  }
  const action =
    current.action && (current.action.show?.(ctx) ?? true)
      ? current.action
      : null

  return (
    <>
      {(layout?.rings ?? []).map((r, i) => (
        <Box
          key={i}
          aria-hidden='true'
          sx={{
            position: 'fixed',
            zIndex: 2999,
            pointerEvents: 'none',
            left: r.left - RING_PAD,
            top: r.top - RING_PAD,
            width: r.width + 2 * RING_PAD,
            height: r.height + 2 * RING_PAD,
            border: '2px solid',
            borderColor: 'orange',
            borderRadius: '6px',
            boxShadow: (t) =>
              `0 0 0 2px rgba(0, 0, 0, 0.6), 0 0 14px 3px ${t.colors.orange}`,
            animation: `${pulse} 1.8s ease-in-out infinite`,
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        />
      ))}

      <Box
        ref={cardRef}
        role='dialog'
        aria-modal='false'
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        sx={{
          position: 'fixed',
          zIndex: 3000,
          left: layout?.card.left ?? 0,
          top: layout?.card.top ?? 0,
          visibility: layout ? 'visible' : 'hidden',
          width: CARD_WIDTH,
          maxWidth: `calc(100vw - ${2 * MARGIN}px)`,
          maxHeight: `calc(100vh - ${2 * MARGIN}px)`,
          overflowY: 'auto',
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          color: 'primary',
          border: '1px solid',
          borderColor: 'orange',
          borderRadius: '5px',
          boxShadow: '0 4px 18px rgba(0, 0, 0, 0.45)',
          p: '16px',
          outline: 'none',
        }}
      >
        <Flex sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Box
            sx={{
              fontFamily: 'mono',
              letterSpacing: 'mono',
              textTransform: 'uppercase',
              fontSize: [1],
              color: 'orange',
            }}
          >
            Tour · {step + 1} / {STEPS.length}
          </Box>
          <Button
            size='xs'
            onClick={close}
            aria-label='Close tour'
            aria-keyshortcuts='Escape'
            title='Close tour (Esc)'
            prefix={<X />}
            sx={{ color: 'secondary' }}
          />
        </Flex>

        <Box aria-live='polite'>
          <Box
            as='h2'
            id={titleId}
            sx={{
              fontFamily: 'heading',
              fontWeight: 'heading',
              letterSpacing: 'heading',
              fontSize: [3, 3, 3, 4],
              lineHeight: 'h3',
              mt: 2,
              mb: 1,
            }}
          >
            {current.title}
          </Box>
          <Box
            id={bodyId}
            sx={{
              fontFamily: 'body',
              letterSpacing: 'body',
              fontSize: [1, 1, 1, 2],
              lineHeight: 'body',
            }}
          >
            {current.body}
          </Box>
        </Box>

        {(action || current.link) && (
          <Flex sx={{ flexDirection: 'column', gap: 2, mt: 3 }}>
            {action && (
              <Button
                size='xs'
                prefix={<Right />}
                onClick={() => action.run(ctx)}
                sx={{ color: 'orange' }}
              >
                {action.label}
              </Button>
            )}
            {current.link?.href && (
              <Button
                size='xs'
                prefix={<Right />}
                href={current.link.href}
                target='_blank'
                rel='noopener noreferrer'
                sx={{ color: 'orange' }}
              >
                {current.link.label}
                <Box
                  as='span'
                  sx={{
                    position: 'absolute',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden',
                    clip: 'rect(0 0 0 0)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {' '}
                  (opens in a new tab)
                </Box>
              </Button>
            )}
          </Flex>
        )}

        <Flex
          sx={{
            justifyContent: 'space-between',
            alignItems: 'center',
            mt: 4,
            pt: 3,
            borderTop: '1px solid',
            borderColor: 'muted',
          }}
        >
          <Button
            size='xs'
            prefix={<Left />}
            onClick={back}
            disabled={step === 0}
            aria-keyshortcuts='ArrowLeft'
            sx={{ opacity: step === 0 ? 0.3 : 1, cursor: step === 0 ? 'default' : 'pointer' }}
          >
            Back
          </Button>
          <KeyHint />
          <Button
            size='xs'
            suffix={<Right />}
            onClick={next}
            aria-keyshortcuts='ArrowRight'
          >
            {isLast ? 'Finish' : 'Next'}
          </Button>
        </Flex>
      </Box>
    </>
  )
}

// step: index of the open step, or null when the tour is closed
const EstcpTour = ({ step, setStep, mapRef }) => {
  if (step === null || step === undefined) return null
  return <TourCard step={step} setStep={setStep} mapRef={mapRef} />
}

export default EstcpTour
