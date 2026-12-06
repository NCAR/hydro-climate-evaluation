import { settings } from '../initialConditions/estcp';
import { useState } from 'react';
import { useRef, useEffect } from 'react';
import { Box, useThemeUI } from 'theme-ui';
import { Dimmer, Column, Row } from '@carbonplan/components';
import { Map, Raster, Fill, Line, RegionPicker, useControls } from '../maps';
import Meta from '../components/meta';
import { useThemedColormap } from '../colormaps/src';
import RegionPlot from '../components/region-plot';
import ParameterControls from '../components/parameter-controls-estcp';
// import ParameterControls from '../components/parameter-controls-estcp';
import {options, linedata, linedata_stub} from '../components/plot-line';
import { Line as LineCJS } from 'react-chartjs-2';
import Charts from '../components/charts';
import ErrorBoundary from '../components/ErrorBoundary';
import MarkSites from '../components/MarkSites';
import EstcpTour, { TourMapRegistrar } from '../components/estcp-tour';
// import MetricControls from '../components/metric-controls'
// import { NetCDFReader } from "netcdfjs";

// option to use external zarr files only
const TESTING = false;
// location of the map and pbf shape files
const bucket = settings.bucket;
const agreementFragmentShader = `
  if (climate < 0.5 || climate == fillValue) {
    discard;
  }
  vec4 c = texture2D(colormap, vec2(1.0, 1.0));
  gl_FragColor = vec4(c.x, c.y, c.z, opacity);
  gl_FragColor.rgb *= gl_FragColor.a;
`;
// const bucket = 'https://hydro.rap.ucar.edu/hydro-climate-eval/data/';
// original hosting site
// const bucket = 'https://carbonplan-maps.s3.us-west-2.amazonaws.com/';
// local data address for testing
// const bucket = 'http://127.0.0.1:4000/data/';

const Index = () => {
  const { theme } = useThemeUI();
  const [sideBySide, setSideBySide] = useState(false);

  // Shared state for both map instances
  const [center, setCenter] = useState({ lat: settings.lat, lng: settings.lon })
  const [zoom, setZoom] = useState(settings.zoom)
  const lastUpdateSource = useRef(null)
  const onZoomChange = (newCenter, newZoom, sourceId) => {
  if (sourceId === lastUpdateSource.current) return
    lastUpdateSource.current = sourceId
    setCenter(newCenter)
    setZoom(newZoom)
  }

  // Guided tour (Tour button). Kept here, and drawn once outside the map
  // instances, so it stays open when Side By Side remounts the maps.
  const [tourStep, setTourStep] = useState(null)
  const tourMapRef = useRef(null)
  const tourArgs = { startTour: () => setTourStep(0), mapRef: tourMapRef }
  const tour = (
    <EstcpTour step={tourStep} setStep={setTourStep} mapRef={tourMapRef} />
  )

  if (sideBySide){
    return(
      <>
      <div key={sideBySide} style={{ display: 'flex', width: '100%', height: '100vh' }}>
        <Box sx={{ flex: 1, backgroundColor: '#f0f0f0', position: 'relative' }}>
          <ClimateMapInstance
            zoomArgs={{center, setCenter, zoom, setZoom, onZoomChange, mapId: 'left' }}
            sideBySideArgs={{ sideBySide, setSideBySide }}
            tourArgs={tourArgs}
          />
        </Box>
        <Box sx={{ flex: 1, backgroundColor: '#e0e0e0', position: 'relative' }}>
          <ClimateMapInstance
            zoomArgs={{center, setCenter, zoom, setZoom, onZoomChange, mapId: 'right' }}
            sideBySideArgs={{ sideBySide, setSideBySide }}
            tourArgs={tourArgs}
          />
        </Box>
      </div>
      {tour}
      </>
    );
  } else {
      return(
        <>
        <div key={sideBySide} style={{ display: 'flex', width: '100%', height: '100vh' }}>
          <Box sx={{ flex: 1, backgroundColor: '#f0f0f0', position: 'relative' }}>
          <ClimateMapInstance
            zoomArgs={{center, setCenter, zoom, setZoom, onZoomChange }}
            sideBySideArgs={{ sideBySide, setSideBySide }}
            tourArgs={tourArgs}
          />
          </Box>
        </div>
        {tour}
        </>
    );
  }
};


const ClimateMapInstance = ({ zoomArgs, sideBySideArgs, tourArgs }) => {
  const { sideBySide, setSideBySide } = sideBySideArgs
  const {center, setCenter, zoom, setZoom, onZoomChange } = zoomArgs
  const { theme } = useThemeUI();
  const [display, setDisplay] = useState(true);
  // console.log("INDEX SET DISPLAY =", setDisplay);
  const [reload, setReload] = useState(true);
  const [debug, setDebug] = useState(false);
  // const [opacity, setOpacity] = useState(1.0);
  const [metricPerformance, setMetricPerformance] =
          useState({ "Metric Performance": false });
  // const [metricRegion, setMetricRegion] = useState(1);
  const [metricRegion, setMetricRegion] = useState('desertsouthwest');
  const [time, setTime] = useState(1);
  // --- precipitation defaults
  const [band, setBand] = useState('djft');
  const [colormapName, setColormapName] = useState('BuYlRd');
  const [clim, setClim] = useState([-10, 15]);

  const colormap = useThemedColormap(colormapName);
  const grey_colormap = useThemedColormap('greys');
  const [showClimateChange, setShowClimateChange] = useState(false);
  const [showRegionPlot, setShowRegionPlot] = useState(false);
  const [regionData, setRegionData] = useState({ loading: true });
  // set variables to access datasets
  const [downscaling, setDownscaling] = useState('icar');
  const [cmip, setCmip] = useState('cmip5');
  const [model, setModel] = useState('access1_3');
  const [metric, setMetric] = useState('djf_t');
  const [rcp, setRCP] = useState('4.5');

  const [bucketRes, setBucketRes] = useState(
    {'Low': true,
     'High': false});

  const  [ensemble, setEnsemble] = useState('');
  // const [yearRange, setYearRange] = useState('1980_2010')
  const [yearRange, setYearRange] = useState('1981_2004', '2070_2100');
  // diff dataset variables for model to compare against
  const [scaleDif, setScaleDif] = useState(1.0);
  const [downscalingDif, setDownscalingDif] = useState('nasa_nex');
  const [modelDif, setModelDif] = useState('canesm2');
  const [yearRangeDif, setYearRangeDif] = useState('1981_2004');
  const [region, setRegion] = useState(null);
  const [obs, setObs] = useState('livneh');
  const [obsDif, setObsDif] = useState('livneh');

  const [showStates, setStates] = useState(true);
  const [showRivers, setRivers] = useState(false);
  const [showHuc2, setHuc2] = useState(false);

  const [fname, setFname] = useState('data.zarr');
  // paths to model dataset
  // const [mapSource, setMapSource] =
  //         useState([bucket+'map/icar/noresm1_m/1981_2004/'+fname])
  const [mapSource, setMapSource] =
          useState([bucket+'map/icar/access1_3/hist.1981_2004/'+fname]);
  const [agreementSource, setAgreementSource] =
          useState([bucket+'agreement/map/miroc5/pr/'+fname]);
  const [agreementBand, setAgreementBand] = useState('dagr');

  const [chartSource, setChartSource] =
          useState(bucket+'chart/icar/noresm1_m/'+band);
  const [mapSourceDif, setMapSourceDif] =
          useState(bucket+'obs/'+obsDif+'/hist.1981_2004/'+fname);
  const [chartSourceDif, setChartSourceDif] =
          useState(bucket+'chart/icar/cesm/'+band);

  const [computeChoice, setComputeChoice] = useState({
    'Ave.': true,
    'Dif.': false,
    ...(settings.signalToNoise ? { 'Signal': false } : {}),
    ...(settings.climateSignal ? { 'Climate Signal': false } : {}),
  });

  const [agreementToggle, setAgreementToggle] = useState(true)

  // control the height of the charts, initially hidden
  const [chartHeight, setChartHeight] = useState('0%');
  const [chartData, setChartData] = useState(Array(12).fill(0));

  const [mapVal, setMapVal] = useState(null);

  const getters = { display, reload, debug, metricPerformance, clim,
                    metricRegion, band, colormapName, colormap,
                    downscaling, model, metric,
                    yearRange, mapSource, chartSource,
                    downscalingDif, modelDif, yearRangeDif, obs, obsDif,
                    mapSourceDif, chartSourceDif, scaleDif,
                    bucket, chartHeight, computeChoice,
                    showClimateChange, showRegionPlot, bucketRes,
                    showStates, showRivers, showHuc2, sideBySide, mapVal,
                    ensemble, region, cmip, agreementToggle};
  const setters = {
    setDisplay,
    setReload,
    setDebug,
    setMetricPerformance,
    setClim,
    setMetricRegion,
    setTime,
    setBand,
    setColormapName,
    setDownscaling,
    setModel,
    setMetric,
    setYearRange,
    setMapSource,
    setAgreementSource,
    setChartSource,
    setDownscalingDif,
    setModelDif,
    setYearRangeDif,
    setObs,
    setObsDif,
    setMapSourceDif,
    setChartSourceDif,
    setScaleDif,
    setChartHeight,
    setChartData,
    setComputeChoice,
    setShowClimateChange,
    setShowRegionPlot,
    setBucketRes,
    setStates,
    setRivers,
    setHuc2,
    setSideBySide,
    setEnsemble,
    setRegion,
    setCmip,
    setAgreementToggle,
    startTour: tourArgs?.startTour,
  };

  const fillValue = 3.4028234663852886e38; // black on land, red nans

  const region_metric_geojson = {
      'desertsouthwest': 'Desert_border.geojson',
      'gulfcoast': 'South_border.geojson',
      'mountainwest': 'MtWest_border.geojson',
      'northernplains': 'NPlains_border.geojson',
      'pacificsouthwest': 'PacificNW_border.geojson',
      'greatlakes': 'GreatLakes_border.geojson',
      'midatlantic': 'MidAtlantic_border.geojson',
      'northatlantic': 'NorthAtlantic_border.geojson',
      'pacificnorthwest': 'PacificSW_border.geojson',
  }

  const differenceSource = Array.isArray(mapSourceDif)
    ? mapSourceDif[0]
    : mapSourceDif;



  return (
  <ErrorBoundary>
    <>
    <Meta
      card={bucket+'favicon.ico'}
      description={"Climate Evaluation of Downscaling and Climate Model data.\
                    Based on Carbonplan's Maps"}
      title={'Hydro-Climate Evaluation: Interactive map of downscaling and climate model data'}
    />
    <Row columns={[4]}>
    <Column start={[1]} width={[1]}>
    <Box sx={{ position: 'absolute',
               top: 0, bottom: 0, width: '100%', height:'100%',
               backgroundColor: '#bbdaa4', zIndex: 0}}>
    {/* zoom to this location when page first loads */}
    <Map zoom={zoom} center={{lon:center.lng, lat:center.lat}} debug={debug}>
     <Fill
      color={'#4a80f5'}
      source={bucket + 'basemaps/ocean'}
      variable={'ocean'}
    />
    <Line
      color={theme.rawColors.primary}
      source={bucket + 'basemaps/land'}
      variable={'land'}
    />

    {showStates && (
    <Line
      color={'black'}
      source={bucket + 'basemaps/states/ne_110m_admin_1_states_provinces_lakes.json'}
      variable={'United States of America'}
      ndp={false}
    />)}

    {showRivers && (
    <Line
      color={'black'}
      source={bucket + 'basemaps/rivers/rivers.3percent.geojson'}
      ndp={false}
    />)}

    {showHuc2 && (
    <Line
      color={'black'}
      source={bucket + 'basemaps/huc/huc2-basins-1percent.geojson'}
      blur={1.0}
      ndp={false}
      width={0.7}
      dashArray={[2, 4]}
    />)}


    {metricPerformance["Metric Performance"] &&
      <Line
        key={metricRegion}
        color={'black'}
        source={bucket+'regionmaps/'+region_metric_geojson[metricRegion]}
        blur={1.0}
        ndp={false}
        width={2.7}
      />
    }


    {/*
    <Line
      color={'black'}
      source={bucket + 'regionmaps/Desert_border.geojson'}
      blur={1.0}
      ndp={false}
      width={3.7}
    />


    <Line
      color={'black'}
      source={bucket + 'regionmaps/MtWest_border.geojson'}
      blur={0.3}
      ndp={false}
      width={2.7}
    />
    */}

    {/*
      source={bucket + 'basemaps/rivers/ne_10m_rivers_north_america.json'}
    */}

    {/*
    <Line
      color={'red'}
      source={bucket + 'basemaps/huc/huc2-basins.geojson'}
      ndp={false}
    />;
    */}

    {/*
    <Line
      color={'black'}
      source={bucket + 'basemaps/states/us-states.json'}
      variable={'state'}
      ndp={false}
    />;
    <Line
      color={'red'}
      source={bucket + 'basemaps/states/rivers.geojson'}
      ndp={false}
    />;

{/*
    {showRegionPlot && (
     <RegionPicker
       color={theme.colors.primary}
       backgroundColor={theme.colors.background}
       fontFamily={theme.fonts.mono}
       fontSize={'14px'}
       maxRadius={200}
     />)}
    */}
    {/* projection = equirectangular */}

    <Raster
      setMapVal={setMapVal}
      key={`${JSON.stringify(mapSource)}-${differenceSource}-${reload}-${sideBySide}-${JSON.stringify(computeChoice)}`}
      colormap={colormap}
      clim={clim}
      display={display}
      // opacity={opacity}
      mode={'texture'}
      sources={mapSource}
      sourceDif={computeChoice['Dif.'] ? differenceSource : mapSource[0]}
      fillValue={fillValue}
      variable={'climate'}
      selector={{ band }}
      // selector={{ month, band }}
      filterValue={computeChoice}
      setDisplay={setDisplay}
      // selector={{ month, band, source }}
      regionOptions={{ setData: setRegionData }}
      zoomArgs={zoomArgs}
    />



    { computeChoice['Signal'] &&
      <Raster
      setMapVal={setMapVal}
      key={`${JSON.stringify(agreementSource)}-${JSON.stringify(mapSource)}-${reload}-${sideBySide}`}
      colormap={grey_colormap}
      clim={[0, 1]}
      display={agreementToggle}
      opacity={0.5}
      mode={'texture'}
      sources={agreementSource}
      sourceDif={agreementSource[0]}
      fillValue={fillValue}
      variable={'climate'}
      selector={{ band: agreementBand }}
      frag={agreementFragmentShader}
      filterValue={computeChoice}
      setDisplay={setDisplay}
      regionOptions={{ setData: setRegionData }}
      zoomArgs={zoomArgs}
      />
    }


    <MarkSites />
    <TourMapRegistrar
      mapRef={tourArgs?.mapRef}
      primary={zoomArgs.mapId !== 'right'}
    />

    {/*
    <RegionPlot
      band={band}
      source={mapSource}
      regionData={regionData}
      showRegionPlot={showRegionPlot}
      setShowRegionPlot={setShowRegionPlot}
    />
    */}

    <ParameterControls
      getters={getters}
      setters={setters}
      bucket={bucket}
      fname={fname}
      settings={settings}
    />

    </Map>


    </Box>
    </Column>

    {/*
    <Column start={[1]} width={[1]}>
     <Box
      sx={{
        color: 'blue',
        backgroundColor: 'lightgray',
        bottom: 0, right: 0,
        padding: 2,
        fontSize: 16,
        position: 'fixed',
        height: chartHeight,
        width: '100%' }}>
        <LineCJS options={options} data={ linedata_stub } />
      </Box>
    </Column>
    */}

    {/*
    <Charts
      chartHeight={chartHeight}
      source={chartSource}
      downscaling={downscaling}
      model={model}
      band={band}
      month={month}
      chartData={chartData}
      setChartData={setChartData}/>
    */}


    </Row>
    </>
  </ErrorBoundary>
  ) // end return statement
};

export default Index
