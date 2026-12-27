// Building the globe: ESRI imagery on a Cesium viewer with every stock widget
// stripped, set up for a game rather than a GIS console. Nothing here moves
// the camera after the opening view -- that is camera.js.

import * as Cesium from 'cesium'

// ESRI's public World Imagery service: Google-Earth-style satellite basemap
// with a full tile pyramid, so zooming pulls in progressively finer LoD.
const IMAGERY_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'

// Raw satellite imagery renders hot against a dark UI; knock it back a little.
// 1.0 is the untouched basemap.
const IMAGERY_BRIGHTNESS = 0.82

// The opening view only: a neutral whole-globe framing to start a game from.
const HOME_LON = 0
const HOME_LAT = 20
export const HOME_HEIGHT = 22_000_000

// A bit past whole-earth view.
const MAX_ZOOM_DISTANCE = 40_000_000

// Past this distance from the earth's center Cesium works the ground haze out
// per pixel rather than per vertex, up to 64 light samples for each one, and
// its default puts every round's opening height on the slow side. Twice the
// farthest zoom is a distance the camera never reaches.
const HAZE_PER_PIXEL_DISTANCE = MAX_ZOOM_DISTANCE * 2

// Samples per pixel for smoothing edges. The mouse value is Cesium's default;
// a phone or tablet GPU gets half the work.
const MOUSE_MSAA_SAMPLES = 4
const TOUCH_MSAA_SAMPLES = 2

export function createViewer(container, touch) {
  const imagery = Cesium.ImageryLayer.fromProviderAsync(
    Cesium.ArcGisMapServerImageryProvider.fromUrl(IMAGERY_URL, {
      enablePickFeatures: false,
    }),
  )
  imagery.brightness = IMAGERY_BRIGHTNESS

  const viewer = new Cesium.Viewer(container, {
    baseLayer: imagery,
    // Sorting overlapping transparency exactly takes extra full-screen buffers,
    // and the only things here to overlap are a few pins and lines.
    orderIndependentTranslucency: false,
    // Strip the stock widgets — this is a game view, not a GIS console.
    animation: false,
    baseLayerPicker: false,
    fullscreenButton: false,
    geocoder: false,
    homeButton: false,
    infoBox: false,
    navigationHelpButton: false,
    sceneModePicker: false,
    selectionIndicator: false,
    timeline: false,
    vrButton: false,
  })

  const {scene, camera} = viewer

  applyAntialiasing(viewer, touch)

  scene.backgroundColor = Cesium.Color.BLACK
  scene.globe.enableLighting = false
  scene.globe.showGroundAtmosphere = true
  scene.globe.nightFadeOutDistance = HAZE_PER_PIXEL_DISTANCE
  scene.highDynamicRange = false
  // Nothing is ever below the surface, so let the globe swallow the terrain
  // depth test and keep the horizon clean.
  scene.globe.depthTestAgainstTerrain = true

  const controller = scene.screenSpaceCameraController
  controller.maximumZoomDistance = MAX_ZOOM_DISTANCE
  controller.enableTilt = true
  controller.enableLook = false
  // A pinch is a zoom and nothing else. Cesium also reads a two-finger gesture
  // as a tilt, and the twist in it as a turn of the heading, which is how a
  // phone ends up with north pointing anywhere -- and no way of getting it
  // back, since the drag that puts it right on a desktop is the same gesture.
  // Fingers on a pinch are never quite parallel, so it happened on every
  // zoom. The mouse keeps its tilt inputs; this only takes the pinch out.
  controller.tiltEventTypes = controller.tiltEventTypes.filter(
    (type) => type !== Cesium.CameraEventType.PINCH,
  )

  camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(HOME_LON, HOME_LAT, HOME_HEIGHT),
  })

  return viewer
}

export function applyAntialiasing(viewer, touch) {
  viewer.scene.msaaSamples = touch ? TOUCH_MSAA_SAMPLES : MOUSE_MSAA_SAMPLES
}
