import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CityNode, GLOBAL_CITIES } from '../data/locations';
import {
  DimensionArc,
  DimensionFeature,
  GlobalEvent,
  GlobeMode,
  HistoricalEmpireEra,
  InfrastructureNetwork,
  LandmarkPin,
  LayerId,
  LiveAircraft,
  LiveSatellite,
  LunarSite,
  NightLightsDataset,
  SelectedLocation,
  StoryArc,
} from '../types/atlas';
import {
  buildAdmin1BordersGeometry,
  buildCountryBordersGeometry,
  buildSingleCountryBorderGeometry,
  CountryFeature,
  findCountryAtLatLon,
  getAdmin1States,
  getWorldCountries,
  latLonToVector3,
  matchAdmin1State,
  matchWorldCountry,
  vector3ToLatLon,
} from './geo';
import {
  createAtmosphereMaterial,
  createEarthCanvasTexture,
  createHistoricalEarthTexture,
  createMoonCanvasTexture,
  createMoonPhaseMaterial,
  createNightEarthTexture,
  createOrbitalSatellite,
  getNightEarthWmsUrl,
} from './shaders';

function angularDistDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180;
  const p1 = lat1 * r;
  const p2 = lat2 * r;
  const dp = (lat2 - lat1) * r;
  const dl = (lon2 - lon1) * r;
  const a =
    Math.sin(dp / 2) * Math.sin(dp / 2) +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  return (2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)))) / r;
}

function pointInLatLonPoly(lat: number, lon: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const yi = poly[i][0];
    const xi = poly[i][1];
    const yj = poly[j][0];
    const xj = poly[j][1];
    if (Math.abs(xi - xj) > 150) continue;
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function findPolityAtLatLon(
  lat: number,
  lon: number,
  era: HistoricalEmpireEra | null
): HistoricalEmpireEra['polities'][number] | null {
  if (!era || era.year === 2026) return null;
  for (const p of era.polities) {
    if (p.boundary && p.boundary.length >= 3 && pointInLatLonPoly(lat, lon, p.boundary)) {
      return p;
    }
  }
  return null;
}

const PICK_PRIORITY: Record<string, number> = {
  dimension: 0,
  landmark: 1,
  city: 2,
  event: 3,
  flight: 4,
  satellite: 5,
  polity: 6,
  lunar: 1,
  'outer-moon': 1,
};

interface GlobeCanvasProps {
  globeMode: GlobeMode;
  onChangeGlobeMode: (mode: GlobeMode) => void;
  moonPhaseFraction: number; // 0..1 (0 = New, 0.25 = First Quarter, 0.5 = Full, 0.75 = Last Quarter)
  selectedLunarSite: LunarSite | null;
  layers: Record<LayerId, boolean>;
  events: GlobalEvent[];
  storyArcs: StoryArc[];
  flights: LiveAircraft[];
  satellites: LiveSatellite[];
  infrastructure: InfrastructureNetwork | null;
  landmarks: LandmarkPin[];
  lunarSites: LunarSite[];
  activeEra: HistoricalEmpireEra | null;
  selectedLocation: SelectedLocation | null;
  focusCoords: { lat: number; lon: number; key: number } | null;
  onSelectLocation: (loc: SelectedLocation) => void;
  onSelectEvent: (ev: GlobalEvent) => void;
  onSelectLunarSite: (site: LunarSite) => void;
  onSelectLandmark: (lm: LandmarkPin) => void;
  onSelectFlight: (f: LiveAircraft) => void;
  onSelectSatellite: (sat: LiveSatellite) => void;
  onSelectPolity?: (polity: HistoricalEmpireEra['polities'][number], era: HistoricalEmpireEra) => void;
  dimensionFeatures?: DimensionFeature[];
  dimensionArcs?: DimensionArc[];
  onSelectDimensionFeature?: (feat: DimensionFeature) => void;
  nightLightsMode?: boolean;
  nightLightsDataset?: NightLightsDataset;
  arcadeHighlightCountry?: string | null;
  arcadeCountryOverlays?: Array<{ name: string; color: string; borderColor?: string }>;
  arcadeRiver?: { name: string; points: Array<[number, number]>; color?: string } | null;
  arcadeRiversOverlay?: Array<{ name: string; points: Array<[number, number]>; color?: string }>;
  arcadePin?: { lat: number; lon: number; label?: string } | null;
  arcadeFocusTarget?: { lat: number; lon: number; dist?: number; key: number } | null;
  arcadeHideHoverLabels?: boolean;
  arcadePickMode?: boolean;
  onArcadeGlobePick?: (pick: {
    lat: number;
    lon: number;
    country: string;
    iso2: string;
    nearestCity?: string;
  }) => void;
  autoRotate: boolean;
}

interface HoverTip {
  x: number;
  y: number;
  title: string;
  subtitle: string;
}

const HUB_ARCS: Array<[string, string]> = [
  ['new-york', 'london'],
  ['london', 'berlin'],
  ['london', 'dubai'],
  ['dubai', 'delhi'],
  ['delhi', 'singapore'],
  ['singapore', 'tokyo'],
  ['tokyo', 'san-francisco'],
  ['beijing', 'moscow'],
  ['delhi', 'beijing'],
  ['sao-paulo', 'new-york'],
  ['nairobi', 'london'],
  ['sydney', 'singapore'],
];

function disposeGroupChildren(group: THREE.Group | null) {
  if (!group) return;
  while (group.children.length > 0) {
    const obj = group.children.pop()!;
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  }
}

export function GlobeCanvas({
  globeMode,
  onChangeGlobeMode,
  moonPhaseFraction,
  selectedLunarSite,
  layers,
  events,
  storyArcs,
  flights,
  satellites,
  infrastructure,
  landmarks,
  lunarSites,
  activeEra,
  selectedLocation,
  focusCoords,
  onSelectLocation,
  onSelectEvent,
  onSelectLunarSite,
  onSelectLandmark,
  onSelectFlight,
  onSelectSatellite,
  onSelectPolity,
  dimensionFeatures = [],
  dimensionArcs = [],
  onSelectDimensionFeature,
  nightLightsMode = false,
  nightLightsDataset = 'modern',
  arcadeHighlightCountry,
  arcadeCountryOverlays = [],
  arcadeRiver,
  arcadeRiversOverlay = [],
  arcadePin,
  arcadeFocusTarget,
  arcadeHideHoverLabels = false,
  arcadePickMode = false,
  onArcadeGlobePick,
  autoRotate,
}: GlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverTip, setHoverTip] = useState<HoverTip | null>(null);

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const moonPhaseRef = useRef(moonPhaseFraction);
  moonPhaseRef.current = moonPhaseFraction;
  const globeMeshRef = useRef<THREE.Mesh | null>(null);
  const globeMatRef = useRef<THREE.MeshPhongMaterial | null>(null);
  const moonModeMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const outerMoonMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const earthTexRef = useRef<THREE.CanvasTexture | null>(null);
  const nightTexCacheRef = useRef<Map<string, THREE.CanvasTexture>>(new Map());
  const nightFallbackTexRef = useRef<THREE.CanvasTexture | null>(null);
  const historicalTexCacheRef = useRef<Map<number, THREE.CanvasTexture>>(new Map());
  const moonTexRef = useRef<THREE.CanvasTexture | null>(null);
  const borderLinesRef = useRef<THREE.LineSegments | null>(null);
  const atmoMeshRef = useRef<THREE.Mesh | null>(null);
  const outerMoonRef = useRef<THREE.Mesh | null>(null);
  const orbitalSatRef = useRef<THREE.Group | null>(null);

  const cityGroupRef = useRef<THREE.Group | null>(null);
  const pulseGroupRef = useRef<THREE.Group | null>(null);
  const radioGroupRef = useRef<THREE.Group | null>(null);
  const arcsGroupRef = useRef<THREE.Group | null>(null);
  const eventsGroupRef = useRef<THREE.Group | null>(null);
  const flightsGroupRef = useRef<THREE.Group | null>(null);
  const satellitesGroupRef = useRef<THREE.Group | null>(null);
  const infraGroupRef = useRef<THREE.Group | null>(null);
  const landmarksGroupRef = useRef<THREE.Group | null>(null);
  const eraGroupRef = useRef<THREE.Group | null>(null);
  const lunarGroupRef = useRef<THREE.Group | null>(null);
  const dimensionGroupRef = useRef<THREE.Group | null>(null);
  const highlightGroupRef = useRef<THREE.Group | null>(null);
  const arcadeGroupRef = useRef<THREE.Group | null>(null);
  const arcadeFillCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const arcadeFillTexRef = useRef<THREE.CanvasTexture | null>(null);
  const arcadeFillMeshRef = useRef<THREE.Mesh | null>(null);

  const arcPacketsRef = useRef<
    Array<{ mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; speed: number; offset: number }>
  >([]);
  const countriesRef = useRef<CountryFeature[]>([]);

  const globeModeRef = useRef(globeMode);
  globeModeRef.current = globeMode;
  const landmarksRef = useRef(landmarks);
  landmarksRef.current = landmarks;
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const activeEraRef = useRef(activeEra);
  activeEraRef.current = activeEra;
  const arcadeHideHoverLabelsRef = useRef(arcadeHideHoverLabels);
  arcadeHideHoverLabelsRef.current = arcadeHideHoverLabels;
  const arcadePickModeRef = useRef(arcadePickMode);
  arcadePickModeRef.current = arcadePickMode;
  const onArcadeGlobePickRef = useRef(onArcadeGlobePick);
  onArcadeGlobePickRef.current = onArcadeGlobePick;
  const onSelectPolityRef = useRef(onSelectPolity);
  onSelectPolityRef.current = onSelectPolity;
  const onChangeGlobeModeRef = useRef(onChangeGlobeMode);
  onChangeGlobeModeRef.current = onChangeGlobeMode;
  const onSelectLocationRef = useRef(onSelectLocation);
  onSelectLocationRef.current = onSelectLocation;
  const onSelectEventRef = useRef(onSelectEvent);
  onSelectEventRef.current = onSelectEvent;
  const onSelectLunarSiteRef = useRef(onSelectLunarSite);
  onSelectLunarSiteRef.current = onSelectLunarSite;
  const onSelectLandmarkRef = useRef(onSelectLandmark);
  onSelectLandmarkRef.current = onSelectLandmark;
  const onSelectFlightRef = useRef(onSelectFlight);
  onSelectFlightRef.current = onSelectFlight;
  const onSelectSatelliteRef = useRef(onSelectSatellite);
  onSelectSatelliteRef.current = onSelectSatellite;
  const onSelectDimensionFeatureRef = useRef(onSelectDimensionFeature);
  onSelectDimensionFeatureRef.current = onSelectDimensionFeature;
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const countries = getWorldCountries();
    countriesRef.current = countries;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0.3, 0.9, 2.75);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.42;
    controls.maxDistance = 4.6;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.85;
    controlsRef.current = controls;

    // Lighting
    const ambient = new THREE.AmbientLight('#dceeff', 1.65);
    const keyLight = new THREE.DirectionalLight('#fff7e6', 1.35);
    keyLight.position.set(5, 3, 4);
    const rimLight = new THREE.DirectionalLight('#1fe4d7', 0.85);
    rimLight.position.set(-4, -2, -4);
    ambientLightRef.current = ambient;
    keyLightRef.current = keyLight;
    rimLightRef.current = rimLight;
    scene.add(ambient, keyLight, rimLight);

    // Subtle warm beige-slate specks
    const starCount = 1400;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 14 + Math.random() * 20;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#9c8c74',
      size: 0.038,
      transparent: true,
      opacity: 0.32,
    });
    scene.add(new THREE.Points(starGeo, starMat));

    // Globe sphere (supports Earth & Moon texture swap)
    const earthTex = createEarthCanvasTexture(countries);
    const moonTex = createMoonCanvasTexture();
    earthTexRef.current = earthTex;
    moonTexRef.current = moonTex;

    const globeGeo = new THREE.SphereGeometry(1, 96, 64);
    const globeMat = new THREE.MeshPhongMaterial({
      map: earthTex,
      specular: new THREE.Color('#2bd9d0'),
      shininess: 22,
    });
    const moonModeMat = createMoonPhaseMaterial(moonTex, moonPhaseRef.current, 0.08);
    globeMatRef.current = globeMat;
    moonModeMatRef.current = moonModeMat;
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    globeMeshRef.current = globeMesh;
    scene.add(globeMesh);

    // Dynamic full-country fill overlay for Name-Them-All & Map Challenge / GLOBLE
    const fillCanvas = document.createElement('canvas');
    fillCanvas.width = 2048;
    fillCanvas.height = 1024;
    const fillTex = new THREE.CanvasTexture(fillCanvas);
    fillTex.colorSpace = THREE.SRGBColorSpace;
    fillTex.anisotropy = 4;
    const fillGeo = new THREE.SphereGeometry(1.0018, 96, 64);
    const fillMat = new THREE.MeshBasicMaterial({
      map: fillTex,
      transparent: true,
      depthWrite: false,
    });
    const arcadeFillMesh = new THREE.Mesh(fillGeo, fillMat);
    arcadeFillCanvasRef.current = fillCanvas;
    arcadeFillTexRef.current = fillTex;
    arcadeFillMeshRef.current = arcadeFillMesh;
    scene.add(arcadeFillMesh);

    // Crisp 3D vector borders
    const borderGeo = buildCountryBordersGeometry(countries, 1.0025);
    const borderMat = new THREE.LineBasicMaterial({
      color: '#e0f7ff',
      transparent: true,
      opacity: 0.28,
    });
    const borderLines = new THREE.LineSegments(borderGeo, borderMat);
    borderLinesRef.current = borderLines;
    scene.add(borderLines);

    // Atmospheric Fresnel rim glow
    const atmoGeo = new THREE.SphereGeometry(1.13, 64, 48);
    const atmoMat = createAtmosphereMaterial();
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    atmoMeshRef.current = atmoMesh;
    scene.add(atmoMesh);

    // Procedural orbital telemetry satellite + clickable orbiting Moon
    const satellite = createOrbitalSatellite();
    orbitalSatRef.current = satellite;
    scene.add(satellite);

    const outerMoonMat = createMoonPhaseMaterial(moonTex, moonPhaseRef.current, 0.16);
    outerMoonMatRef.current = outerMoonMat;
    const outerMoon = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 32, 24),
      outerMoonMat
    );
    outerMoon.userData = { kind: 'outer-moon' };
    outerMoonRef.current = outerMoon;
    scene.add(outerMoon);

    // Data layer groups
    const cityGroup = new THREE.Group();
    const pulseGroup = new THREE.Group();
    const radioGroup = new THREE.Group();
    const arcsGroup = new THREE.Group();
    const eventsGroup = new THREE.Group();
    const flightsGroup = new THREE.Group();
    const satellitesGroup = new THREE.Group();
    const infraGroup = new THREE.Group();
    const landmarksGroup = new THREE.Group();
    const eraGroup = new THREE.Group();
    const lunarGroup = new THREE.Group();
    const dimensionGroup = new THREE.Group();
    const highlightGroup = new THREE.Group();
    const arcadeGroup = new THREE.Group();

    scene.add(
      cityGroup,
      pulseGroup,
      radioGroup,
      arcsGroup,
      eventsGroup,
      flightsGroup,
      satellitesGroup,
      infraGroup,
      landmarksGroup,
      eraGroup,
      lunarGroup,
      dimensionGroup,
      highlightGroup,
      arcadeGroup
    );

    cityGroupRef.current = cityGroup;
    pulseGroupRef.current = pulseGroup;
    radioGroupRef.current = radioGroup;
    arcsGroupRef.current = arcsGroup;
    eventsGroupRef.current = eventsGroup;
    flightsGroupRef.current = flightsGroup;
    satellitesGroupRef.current = satellitesGroup;
    infraGroupRef.current = infraGroup;
    landmarksGroupRef.current = landmarksGroup;
    eraGroupRef.current = eraGroup;
    lunarGroupRef.current = lunarGroup;
    dimensionGroupRef.current = dimensionGroup;
    highlightGroupRef.current = highlightGroup;
    arcadeGroupRef.current = arcadeGroup;

    // Build City Pins, World Pulse Spikes & Radio Beacons
    const pinGeo = new THREE.SphereGeometry(0.0155, 14, 14);
    const ringGeo = new THREE.RingGeometry(0.015, 0.022, 24);
    const radioRingGeo = new THREE.RingGeometry(0.02, 0.026, 24);

    for (const city of GLOBAL_CITIES) {
      const pos = latLonToVector3(city.lat, city.lon, 1.013);
      const normal = pos.clone().normalize();

      const pin = new THREE.Mesh(
        pinGeo,
        new THREE.MeshBasicMaterial({ color: city.hub ? '#00f0ff' : '#a3ff12' })
      );
      pin.position.copy(pos);
      pin.userData = { kind: 'city', city };
      cityGroup.add(pin);

      const spikeHeight = 0.03 + city.pulseIntensity * 0.095;
      const spike = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0025, 0.005, spikeHeight, 8),
        new THREE.MeshBasicMaterial({
          color: city.pulseIntensity > 0.88 ? '#ff7300' : '#1fe4d7',
          transparent: true,
          opacity: 0.85,
        })
      );
      spike.position.copy(normal.clone().multiplyScalar(1.004 + spikeHeight / 2));
      spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      pulseGroup.add(spike);

      const halo = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: '#1fe4d7',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: city.hub ? 0.68 : 0.48,
        })
      );
      halo.position.copy(normal.clone().multiplyScalar(1.005));
      halo.lookAt(normal.clone().multiplyScalar(2));
      halo.userData = { phase: Math.random() * Math.PI * 2, baseScale: city.hub ? 1.0 : 0.72 };
      pulseGroup.add(halo);

      const radioRing = new THREE.Mesh(
        radioRingGeo,
        new THREE.MeshBasicMaterial({
          color: '#a3ff12',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: city.hub ? 0.78 : 0.56,
        })
      );
      radioRing.position.copy(normal.clone().multiplyScalar(1.006));
      radioRing.lookAt(normal.clone().multiplyScalar(2));
      radioRing.userData = { phase: Math.random() * Math.PI * 2, baseScale: city.hub ? 1.0 : 0.72 };
      radioGroup.add(radioRing);
    }

    // Baseline hub arcs
    const cityMap = new Map(GLOBAL_CITIES.map((c) => [c.id, c]));
    const arcPackets: Array<{ mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; speed: number; offset: number }> = [];
    arcPacketsRef.current = arcPackets;
    const packetGeo = new THREE.SphereGeometry(0.007, 8, 8);

    for (const [fromId, toId] of HUB_ARCS) {
      const a = cityMap.get(fromId);
      const b = cityMap.get(toId);
      if (!a || !b) continue;
      const start = latLonToVector3(a.lat, a.lon, 1.008);
      const end = latLonToVector3(b.lat, b.lon, 1.008);
      const dist = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(1.08 + dist * 0.22);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      arcsGroup.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
          new THREE.LineBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.34 })
        )
      );
      const packet = new THREE.Mesh(packetGeo, new THREE.MeshBasicMaterial({ color: '#ff7300' }));
      arcsGroup.add(packet);
      arcPackets.push({ mesh: packet, curve, speed: 0.14 + Math.random() * 0.1, offset: Math.random() });
    }

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let isPointerInside = false;

    const getPointerCoords = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      isPointerInside = true;
      const rect = getPointerCoords(e);
      raycaster.setFromCamera(pointer, camera);

      // Anti-cheat lock during active Arcade games: disable ALL place/country/city hover spoilers!
      if (arcadeHideHoverLabelsRef.current) {
        if (arcadePickModeRef.current && globeModeRef.current === 'earth') {
          const globeHit = raycaster.intersectObject(globeMesh, false);
          if (globeHit.length > 0) {
            renderer.domElement.style.cursor = 'crosshair';
            setHoverTip({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
              title: '🎯 Target Lock Active',
              subtitle: 'Click directly on the globe to guess',
            });
            return;
          }
        }
        renderer.domElement.style.cursor = arcadePickModeRef.current ? 'crosshair' : 'grab';
        setHoverTip(null);
        return;
      }

      const pickTargets: THREE.Object3D[] = [];
      if (globeModeRef.current === 'moon') {
        pickTargets.push(...lunarGroup.children);
      } else {
        if (outerMoon.visible) pickTargets.push(outerMoon);
        if (dimensionGroup.visible) pickTargets.push(...dimensionGroup.children);
        if (eraGroup.visible) pickTargets.push(...eraGroup.children);
        if (landmarksGroup.visible) pickTargets.push(...landmarksGroup.children);
        if (flightsGroup.visible) pickTargets.push(...flightsGroup.children);
        if (satellitesGroup.visible) pickTargets.push(...satellitesGroup.children);
        if (eventsGroup.visible) pickTargets.push(...eventsGroup.children);
        pickTargets.push(...cityGroup.children);
      }

      const camDir = camera.position.clone().normalize();
      const rawHits = raycaster.intersectObjects(pickTargets, false).filter((h) => {
        // Reject back-of-globe hits
        return h.point.clone().normalize().dot(camDir) > 0.06;
      });
      rawHits.sort((a, b) => {
        if (Math.abs(a.distance - b.distance) < 0.04) {
          const pa = PICK_PRIORITY[a.object.userData?.kind] ?? 9;
          const pb = PICK_PRIORITY[b.object.userData?.kind] ?? 9;
          if (pa !== pb) return pa - pb;
        }
        return a.distance - b.distance;
      });

      if (rawHits.length > 0 && !arcadePickModeRef.current) {
        const data = rawHits[0].object.userData;
        if (data.kind === 'dimension') {
          const feat = data.feature as DimensionFeature;
          renderer.domElement.style.cursor = 'pointer';
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: feat.title,
            subtitle: `${feat.category} · ${feat.metricValue}`,
          });
          return;
        }
        if (data.kind === 'polity') {
          renderer.domElement.style.cursor = 'pointer';
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: `👑 ${data.name}`,
            subtitle: `${data.region} · Click for historical era dossier`,
          });
          return;
        }
        renderer.domElement.style.cursor = 'pointer';
        if (data.kind === 'landmark') {
          const lm = data.landmark as LandmarkPin;
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: `${lm.group === 'history' ? '🏛' : '🧭'} ${lm.name}`,
            subtitle: `${lm.kind.toUpperCase()}${lm.year ? ` · ${lm.year}` : ''} · Click for full story`,
          });
          return;
        }
        if (data.kind === 'outer-moon') {
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: 'The Moon (Luna)',
            subtitle: 'Click to enter Lunar Exploration Mode',
          });
          return;
        }
        if (data.kind === 'lunar') {
          const site = data.site as LunarSite;
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: site.name,
            subtitle: `${site.kind.toUpperCase()}${site.year ? ` · ${site.year}` : ''}`,
          });
          return;
        }
        if (data.kind === 'flight') {
          const f = data.flight as LiveAircraft;
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: `✈ ${f.callsign} (${f.originCountry})`,
            subtitle: `${f.altitudeM}m · ${f.velocityMs} m/s · OpenSky`,
          });
          return;
        }
        if (data.kind === 'satellite') {
          const sat = data.satellite as LiveSatellite;
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: `🛰 ${sat.name}`,
            subtitle: `Alt ${sat.altitudeKm} km · ${sat.velocityKmh} km/h`,
          });
          return;
        }
        if (data.kind === 'city') {
          const c = data.city as CityNode;
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: `${c.name}, ${c.country}`,
            subtitle: `${c.lat.toFixed(2)}°, ${c.lon.toFixed(2)}° · Click for 4-Mode Intel`,
          });
          return;
        }
        if (data.kind === 'event') {
          const ev = data.event as GlobalEvent;
          setHoverTip({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            title: ev.title,
            subtitle: ev.magnitude ? `M${ev.magnitude} · Depth ${ev.depthKm} km` : ev.place,
          });
          return;
        }
      }

      if (globeModeRef.current === 'earth') {
        const globeHit = raycaster.intersectObject(globeMesh, false);
        if (globeHit.length > 0) {
          const { lat, lon } = vector3ToLatLon(globeHit[0].point);
          const camDist = camera.position.length();

          if (!arcadePickModeRef.current) {
            // Zoom-adaptive snap to nearby landmarks and cities so Pune/forts are effortlessly clickable
            const lmSnapDeg = Math.min(1.45, Math.max(0.4, (camDist - 1) * 0.78));
            const citySnapDeg = Math.min(2.15, Math.max(0.65, (camDist - 1) * 1.15));
            const eraCutoff = activeEraRef.current?.year ?? 2026;

            if (layersRef.current.history || layersRef.current.travel) {
              let bestLm: LandmarkPin | null = null;
              let bestLmDist = lmSnapDeg;
              for (const lm of landmarksRef.current) {
                const show = (lm.group === 'history' && layersRef.current.history) || (lm.group === 'travel' && layersRef.current.travel);
                if (!show) continue;
                if (eraCutoff !== 2026 && lm.eraYearMin !== undefined && lm.eraYearMin > eraCutoff) continue;
                const d = angularDistDeg(lat, lon, lm.lat, lm.lon);
                if (d < bestLmDist) {
                  bestLmDist = d;
                  bestLm = lm;
                }
              }
              if (bestLm) {
                renderer.domElement.style.cursor = 'pointer';
                setHoverTip({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                  title: `${bestLm.group === 'history' ? '🏛' : '🧭'} ${bestLm.name}`,
                  subtitle: `${bestLm.kind.toUpperCase()}${bestLm.year ? ` · ${bestLm.year}` : ''} · Click for full story`,
                });
                return;
              }
            }

            let bestCity: CityNode | null = null;
            let bestCityDist = citySnapDeg;
            for (const c of GLOBAL_CITIES) {
              const d = angularDistDeg(lat, lon, c.lat, c.lon);
              if (d < bestCityDist) {
                bestCityDist = d;
                bestCity = c;
              }
            }
            if (bestCity) {
              renderer.domElement.style.cursor = 'pointer';
              setHoverTip({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                title: `${bestCity.name}, ${bestCity.country}`,
                subtitle: `${bestCity.lat.toFixed(2)}°, ${bestCity.lon.toFixed(2)}° · Click for 4-Mode Intel`,
              });
              return;
            }

            const polity = findPolityAtLatLon(lat, lon, activeEraRef.current);
            if (polity) {
              renderer.domElement.style.cursor = 'pointer';
              setHoverTip({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                title: `👑 ${polity.name}`,
                subtitle: `${polity.dateRange ?? activeEraRef.current?.year} · ${polity.confidenceLevel ?? 'Scholarly Map'}`,
              });
              return;
            }
          }

          const country = findCountryAtLatLon(lat, lon);
          if (country) {
            renderer.domElement.style.cursor = 'pointer';
            setHoverTip({
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
              title: arcadePickModeRef.current ? '🎯 Click to lock guess' : country.name,
              subtitle: arcadePickModeRef.current
                ? `${country.name} · ${lat.toFixed(1)}°, ${lon.toFixed(1)}°`
                : `${lat.toFixed(1)}°, ${lon.toFixed(1)}° · Inspect country`,
            });
            return;
          }
          renderer.domElement.style.cursor = arcadePickModeRef.current ? 'crosshair' : 'grab';
        } else {
          renderer.domElement.style.cursor = 'default';
        }
      }
      setHoverTip(null);
    };

    const handlePointerLeave = () => {
      isPointerInside = false;
      setHoverTip(null);
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 5) return;

      getPointerCoords(e);
      raycaster.setFromCamera(pointer, camera);

      if (arcadePickModeRef.current && globeModeRef.current === 'earth') {
        const globeHit = raycaster.intersectObject(globeMesh, false);
        if (globeHit.length > 0 && onArcadeGlobePickRef.current) {
          const { lat, lon } = vector3ToLatLon(globeHit[0].point);
          const country = findCountryAtLatLon(lat, lon);
          let nearestCity: CityNode | undefined;
          let bestDist = 3.0;
          for (const c of GLOBAL_CITIES) {
            const d = angularDistDeg(lat, lon, c.lat, c.lon);
            if (d < bestDist) {
              bestDist = d;
              nearestCity = c;
            }
          }
          onArcadeGlobePickRef.current({
            lat,
            lon,
            country: country?.name ?? nearestCity?.country ?? 'Open Ocean',
            iso2: country?.iso2 ?? nearestCity?.iso2 ?? '',
            nearestCity: nearestCity?.name,
          });
        }
        return;
      }

      // Block normal place/country click inspection while an active Arcade game is running so players can't inspect country names
      if (arcadeHideHoverLabelsRef.current) return;

      const pickTargets: THREE.Object3D[] = [];
      if (globeModeRef.current === 'moon') {
        pickTargets.push(...lunarGroup.children);
      } else {
        if (outerMoon.visible) pickTargets.push(outerMoon);
        if (dimensionGroup.visible) pickTargets.push(...dimensionGroup.children);
        if (landmarksGroup.visible) pickTargets.push(...landmarksGroup.children);
        if (flightsGroup.visible) pickTargets.push(...flightsGroup.children);
        if (satellitesGroup.visible) pickTargets.push(...satellitesGroup.children);
        if (eventsGroup.visible) pickTargets.push(...eventsGroup.children);
        pickTargets.push(...cityGroup.children);
      }

      const camDir = camera.position.clone().normalize();
      const itemHits = raycaster
        .intersectObjects(pickTargets, false)
        .filter((h) => h.point.clone().normalize().dot(camDir) > 0.06);
      itemHits.sort((a, b) => {
        if (Math.abs(a.distance - b.distance) < 0.04) {
          const pa = PICK_PRIORITY[a.object.userData?.kind] ?? 9;
          const pb = PICK_PRIORITY[b.object.userData?.kind] ?? 9;
          if (pa !== pb) return pa - pb;
        }
        return a.distance - b.distance;
      });

      if (itemHits.length > 0) {
        const data = itemHits[0].object.userData;
        if (data.kind === 'dimension') {
          onSelectDimensionFeatureRef.current?.(data.feature as DimensionFeature);
          return;
        }
        if (data.kind === 'landmark') {
          onSelectLandmarkRef.current(data.landmark as LandmarkPin);
          return;
        }
        if (data.kind === 'flight') {
          onSelectFlightRef.current(data.flight as LiveAircraft);
          return;
        }
        if (data.kind === 'satellite') {
          onSelectSatelliteRef.current(data.satellite as LiveSatellite);
          return;
        }
        if (data.kind === 'outer-moon') {
          onChangeGlobeModeRef.current('moon');
          return;
        }
        if (data.kind === 'lunar') {
          onSelectLunarSiteRef.current(data.site as LunarSite);
          return;
        }
        if (data.kind === 'city') {
          onSelectLocationRef.current(data.city as CityNode);
          return;
        }
        if (data.kind === 'event') {
          onSelectEventRef.current(data.event as GlobalEvent);
          return;
        }
      }

      if (globeModeRef.current === 'earth') {
        const globeHit = raycaster.intersectObject(globeMesh, false);
        if (globeHit.length > 0) {
          const { lat, lon } = vector3ToLatLon(globeHit[0].point);
          const camDist = camera.position.length();
          const lmSnapDeg = Math.min(1.45, Math.max(0.4, (camDist - 1) * 0.78));
          const citySnapDeg = Math.min(2.15, Math.max(0.65, (camDist - 1) * 1.15));
          const eraCutoff = activeEraRef.current?.year ?? 2026;

          if (layersRef.current.history || layersRef.current.travel) {
            let bestLm: LandmarkPin | null = null;
            let bestLmDist = lmSnapDeg;
            for (const lm of landmarksRef.current) {
              const show = (lm.group === 'history' && layersRef.current.history) || (lm.group === 'travel' && layersRef.current.travel);
              if (!show) continue;
              if (eraCutoff !== 2026 && lm.eraYearMin !== undefined && lm.eraYearMin > eraCutoff) continue;
              const d = angularDistDeg(lat, lon, lm.lat, lm.lon);
              if (d < bestLmDist) {
                bestLmDist = d;
                bestLm = lm;
              }
            }
            if (bestLm) {
              onSelectLandmarkRef.current(bestLm);
              return;
            }
          }

          let bestCity: CityNode | null = null;
          let bestCityDist = citySnapDeg;
          for (const c of GLOBAL_CITIES) {
            const d = angularDistDeg(lat, lon, c.lat, c.lon);
            if (d < bestCityDist) {
              bestCityDist = d;
              bestCity = c;
            }
          }
          if (bestCity) {
            onSelectLocationRef.current(bestCity);
            return;
          }

          const polity = findPolityAtLatLon(lat, lon, activeEraRef.current);
          if (polity && activeEraRef.current && onSelectPolityRef.current) {
            onSelectPolityRef.current(polity, activeEraRef.current);
            return;
          }

          const country = findCountryAtLatLon(lat, lon);
          if (country) {
            onSelectLocationRef.current({
              id: `country-${country.id}`,
              name: country.name,
              country: country.name,
              iso2: country.iso2,
              lat: country.centroid.lat,
              lon: country.centroid.lon,
              kind: 'country',
            });
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (autoRotateRef.current && !isPointerInside) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.4;
      } else {
        controls.autoRotate = false;
      }
      controls.update();

      const satOrbitAngle = elapsed * 0.28;
      satellite.position.set(
        Math.cos(satOrbitAngle) * 1.32,
        Math.sin(satOrbitAngle * 0.7) * 0.48,
        Math.sin(satOrbitAngle) * 1.32
      );
      satellite.lookAt(0, 0, 0);

      const moonAngle = elapsed * 0.08 + 0.6;
      outerMoon.position.set(
        Math.cos(moonAngle) * 1.95,
        Math.sin(moonAngle * 0.5) * 0.35,
        Math.sin(moonAngle) * 1.95
      );
      outerMoon.rotation.y = elapsed * 0.1;

      for (const p of arcPacketsRef.current) {
        const t = (elapsed * p.speed + p.offset) % 1;
        p.mesh.position.copy(p.curve.getPointAt(t));
      }

      for (const child of pulseGroup.children) {
        if (child.userData.phase !== undefined) {
          const b = child.userData.baseScale ?? 1;
          const s = b * (1 + 0.42 * Math.sin(elapsed * 2.4 + child.userData.phase));
          child.scale.set(s, s, 1);
        }
      }
      for (const child of radioGroup.children) {
        if (child.userData.phase !== undefined) {
          const b = child.userData.baseScale ?? 1;
          const s = b * (1 + 0.52 * ((elapsed * 0.9 + child.userData.phase) % 1));
          child.scale.set(s, s, 1);
        }
      }
      for (const child of eventsGroup.children) {
        if (child.userData.isRing) {
          const s = 1 + 0.7 * ((elapsed * 0.8 + child.userData.phase) % 1);
          child.scale.set(s, s, 1);
        }
      }

      // Sync live Moon phase shader uniform on both outerMoon & Moon Mode
      if (outerMoonMatRef.current) {
        outerMoonMatRef.current.uniforms.uPhaseFraction.value = moonPhaseRef.current;
      }
      if (moonModeMatRef.current) {
        moonModeMatRef.current.uniforms.uPhaseFraction.value = moonPhaseRef.current;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      historicalTexCacheRef.current.forEach((tex) => tex.dispose());
      historicalTexCacheRef.current.clear();
      nightTexCacheRef.current.forEach((tex) => tex.dispose());
      nightTexCacheRef.current.clear();
      nightFallbackTexRef.current?.dispose();
      earthTex.dispose();
      fillTex.dispose();
      fillGeo.dispose();
      fillMat.dispose();
      moonTex.dispose();
      globeGeo.dispose();
      globeMat.dispose();
      moonModeMat.dispose();
      outerMoonMat.dispose();
      borderGeo.dispose();
      borderMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Switch between Earth Mode and Moon Exploration Mode
  useEffect(() => {
    const globeMesh = globeMeshRef.current;
    const isMoon = globeMode === 'moon';
    if (globeMesh && globeMatRef.current && moonModeMatRef.current) {
      globeMesh.material = isMoon ? moonModeMatRef.current : globeMatRef.current;
    }

    if (borderLinesRef.current) {
      const showModernBorders = !isMoon && (!activeEra || activeEra.year === 2026);
      borderLinesRef.current.visible = showModernBorders;
      const bMat = borderLinesRef.current.material as THREE.LineBasicMaterial;
      bMat.color.set(nightLightsMode ? '#6e94ba' : '#e0f7ff');
      bMat.opacity = showModernBorders ? (nightLightsMode ? 0.16 : 0.28) : 0.0;
    }

    if (atmoMatOrColorCheck()) {
      // handled cleanly via uniform below
    }
    function atmoMatOrColorCheck() {
      const aMat = atmoMeshRef.current?.material as THREE.ShaderMaterial | undefined;
      if (aMat?.uniforms?.uColor) {
        aMat.uniforms.uColor.value.set(nightLightsMode ? '#5da6ff' : '#1fe4d7');
        aMat.uniforms.uIntensity.value = nightLightsMode ? 0.65 : 0.95;
      }
      return false;
    }

    let cancelledNight = false;
    if (globeMatRef.current && earthTexRef.current && !isMoon) {
      const mat = globeMatRef.current;
      if (nightLightsMode && (!activeEra || activeEra.year === 2026)) {
        const applyNightTex = (tex: THREE.CanvasTexture) => {
          mat.map = tex;
          mat.emissiveMap = tex;
          mat.emissive = new THREE.Color('#ffdf8a');
          mat.emissiveIntensity = 1.05;
          mat.specular = new THREE.Color('#1d3557');
          mat.shininess = 10;
          mat.needsUpdate = true;
        };

        const cached = nightTexCacheRef.current.get(nightLightsDataset);
        if (cached) {
          applyNightTex(cached);
        } else {
          if (!nightFallbackTexRef.current) {
            nightFallbackTexRef.current = createNightEarthTexture(countriesRef.current, null);
          }
          applyNightTex(nightFallbackTexRef.current);

          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            if (cancelledNight) return;
            const liveTex = createNightEarthTexture(countriesRef.current, img);
            nightTexCacheRef.current.set(nightLightsDataset, liveTex);
            applyNightTex(liveTex);
          };
          img.src = getNightEarthWmsUrl(nightLightsDataset);
        }
      } else if (activeEra && activeEra.year !== 2026 && activeEra.polities.length > 0) {
        let hTex = historicalTexCacheRef.current.get(activeEra.year);
        if (!hTex) {
          hTex = createHistoricalEarthTexture(countriesRef.current, activeEra);
          historicalTexCacheRef.current.set(activeEra.year, hTex);
        }
        mat.emissiveMap = null;
        mat.emissive = new THREE.Color('#000000');
        mat.emissiveIntensity = 0;
        mat.specular = new THREE.Color('#2bd9d0');
        mat.shininess = 22;
        if (mat.map !== hTex) {
          mat.map = hTex;
          mat.needsUpdate = true;
        }
      } else {
        mat.emissiveMap = null;
        mat.emissive = new THREE.Color('#000000');
        mat.emissiveIntensity = 0;
        mat.specular = new THREE.Color('#2bd9d0');
        mat.shininess = 22;
        if (mat.map !== earthTexRef.current) {
          mat.map = earthTexRef.current;
          mat.needsUpdate = true;
        }
      }
    }
    const isPlayingArcade = !isMoon && arcadeHideHoverLabels;
    if (atmoMeshRef.current) atmoMeshRef.current.visible = !isMoon;
    if (outerMoonRef.current) outerMoonRef.current.visible = !isMoon && !isPlayingArcade;
    if (orbitalSatRef.current) orbitalSatRef.current.visible = !isMoon && !isPlayingArcade;
    if (cityGroupRef.current) cityGroupRef.current.visible = !isMoon && !isPlayingArcade;
    if (highlightGroupRef.current) highlightGroupRef.current.visible = !isMoon && !isPlayingArcade;
    if (arcadeGroupRef.current) arcadeGroupRef.current.visible = !isMoon;
    if (arcadeFillMeshRef.current) arcadeFillMeshRef.current.visible = !isMoon;
    if (lunarGroupRef.current) lunarGroupRef.current.visible = isMoon;

    if (pulseGroupRef.current) pulseGroupRef.current.visible = !isMoon && !isPlayingArcade && layers.pulse;
    if (radioGroupRef.current) radioGroupRef.current.visible = !isMoon && !isPlayingArcade && layers.radio;
    if (arcsGroupRef.current) arcsGroupRef.current.visible = !isMoon && !isPlayingArcade && layers.arcs;
    if (eventsGroupRef.current) eventsGroupRef.current.visible = !isMoon && !isPlayingArcade && layers.disasters;
    if (flightsGroupRef.current) flightsGroupRef.current.visible = !isMoon && !isPlayingArcade && layers.flights;
    if (satellitesGroupRef.current) satellitesGroupRef.current.visible = !isMoon && !isPlayingArcade && layers.satellites;
    if (infraGroupRef.current) infraGroupRef.current.visible = !isMoon && !isPlayingArcade && layers.infrastructure;
    if (landmarksGroupRef.current) landmarksGroupRef.current.visible = !isMoon && !isPlayingArcade && (layers.history || layers.travel);
    if (dimensionGroupRef.current) dimensionGroupRef.current.visible = !isMoon && !isPlayingArcade && dimensionFeatures.length > 0;
    if (eraGroupRef.current) eraGroupRef.current.visible = !isMoon && !!activeEra && activeEra.year !== 2026;
    return () => {
      cancelledNight = true;
    };
  }, [globeMode, nightLightsMode, nightLightsDataset, layers, activeEra, arcadeHideHoverLabels, dimensionFeatures.length]);

  // Populate Lunar Sites when lunarSites arrive
  useEffect(() => {
    const group = lunarGroupRef.current;
    if (!group) return;
    disposeGroupChildren(group);

    for (const site of lunarSites) {
      const pos = latLonToVector3(site.lat, site.lon, 1.012);
      const normal = pos.clone().normalize();
      const color = site.kind === 'mission' ? '#ff7300' : site.kind === 'crater' ? '#00f0ff' : '#a3ff12';

      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(site.kind === 'mission' ? 0.018 : 0.014, 12, 12),
        new THREE.MeshBasicMaterial({ color })
      );
      marker.position.copy(pos);
      marker.userData = { kind: 'lunar', site };
      group.add(marker);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.022, 0.03, 24),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      ring.position.copy(normal.clone().multiplyScalar(1.008));
      ring.lookAt(normal.clone().multiplyScalar(2));
      ring.userData = { kind: 'lunar', site };
      group.add(ring);
    }
  }, [lunarSites]);

  // Rebuild dynamic Story Arcs
  useEffect(() => {
    const group = arcsGroupRef.current;
    if (!group || storyArcs.length === 0) return;
    disposeGroupChildren(group);

    const nextPackets: Array<{ mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; speed: number; offset: number }> = [];
    const packetGeo = new THREE.SphereGeometry(0.0085, 8, 8);

    for (let i = 0; i < storyArcs.length; i++) {
      const arc = storyArcs[i];
      const start = latLonToVector3(arc.fromLat, arc.fromLon, 1.009);
      const end = latLonToVector3(arc.toLat, arc.toLon, 1.009);
      const dist = start.distanceTo(end);
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(1.09 + dist * 0.25);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(52)),
          new THREE.LineBasicMaterial({ color: i % 2 === 0 ? '#ff7300' : '#00f0ff', transparent: true, opacity: 0.65 })
        )
      );

      const packet = new THREE.Mesh(
        packetGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#a3ff12' : '#1fe4d7' })
      );
      group.add(packet);
      nextPackets.push({ mesh: packet, curve, speed: 0.16 + (i % 3) * 0.04, offset: (i * 0.19) % 1 });
    }
    arcPacketsRef.current = nextPackets;
  }, [storyArcs]);

  // Rebuild Live OpenSky Aircraft markers + heading vector trails
  useEffect(() => {
    const group = flightsGroupRef.current;
    if (!group) return;
    disposeGroupChildren(group);

    const planeGeo = new THREE.ConeGeometry(0.0085, 0.023, 4);
    for (const f of flights) {
      const pos = latLonToVector3(f.lat, f.lon, 1.028);
      const mesh = new THREE.Mesh(planeGeo.clone(), new THREE.MeshBasicMaterial({ color: '#ff7300' }));
      mesh.position.copy(pos);
      mesh.lookAt(pos.clone().multiplyScalar(2));
      mesh.rotateX(Math.PI / 2);
      mesh.rotateZ((-f.heading * Math.PI) / 180);
      mesh.userData = { kind: 'flight', flight: f };
      group.add(mesh);

      // Historical / flight vector trail behind aircraft
      const backRad = ((f.heading + 180) * Math.PI) / 180;
      const tailLat = f.lat + Math.cos(backRad) * 1.4;
      const tailLon = f.lon + Math.sin(backRad) * 1.4;
      const tailPos = latLonToVector3(tailLat, tailLon, 1.024);
      const trailGeo = new THREE.BufferGeometry().setFromPoints([tailPos, pos]);
      group.add(
        new THREE.Line(
          trailGeo,
          new THREE.LineBasicMaterial({ color: '#ff9233', transparent: true, opacity: 0.55 })
        )
      );
    }
  }, [flights]);

  // Rebuild Live Satellites (ISS + CelesTrak) + 3D Orbital Track Rings
  useEffect(() => {
    const group = satellitesGroupRef.current;
    if (!group) return;
    disposeGroupChildren(group);

    for (let i = 0; i < satellites.length; i++) {
      const sat = satellites[i];
      const altScale = 1.08 + Math.min(0.18, sat.altitudeKm / 3500);
      const pos = latLonToVector3(sat.lat, sat.lon, altScale);
      const isIss = sat.id === '25544';
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(isIss ? 0.022 : 0.013, 0),
        new THREE.MeshBasicMaterial({ color: isIss ? '#a3ff12' : '#00f0ff' })
      );
      marker.position.copy(pos);
      marker.userData = { kind: 'satellite', satellite: sat };
      group.add(marker);

      // Draw orbital path ring for ISS and top 4 satellites
      if (isIss || i < 5) {
        const orbitPts: THREE.Vector3[] = [];
        const incRad = (sat.inclinationDeg * Math.PI) / 180;
        const lonOffset = (sat.lon * Math.PI) / 180;
        for (let step = 0; step <= 64; step++) {
          const t = (step / 64) * Math.PI * 2;
          const oLat = Math.asin(Math.sin(incRad) * Math.sin(t)) * (180 / Math.PI);
          const oLon = (((Math.atan2(Math.cos(incRad) * Math.sin(t), Math.cos(t)) + lonOffset) * 180) / Math.PI + 540) % 360 - 180;
          orbitPts.push(latLonToVector3(oLat, oLon, altScale));
        }
        group.add(
          new THREE.LineLoop(
            new THREE.BufferGeometry().setFromPoints(orbitPts),
            new THREE.LineBasicMaterial({
              color: isIss ? '#a3ff12' : '#00f0ff',
              transparent: true,
              opacity: isIss ? 0.45 : 0.18,
            })
          )
        );
      }
    }
  }, [satellites]);

  // Build Submarine Cables & Maritime Shipping Lanes
  useEffect(() => {
    const group = infraGroupRef.current;
    if (!group || !infrastructure) return;
    disposeGroupChildren(group);

    for (const cable of infrastructure.cables) {
      const pts = cable.points.map(([la, lo]) => latLonToVector3(la, lo, 1.004));
      const curve = new THREE.CatmullRomCurve3(pts);
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)),
          new THREE.LineBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.72 })
        )
      );
    }

    for (const lane of infrastructure.shippingLanes) {
      const pts = lane.points.map(([la, lo]) => latLonToVector3(la, lo, 1.005));
      const curve = new THREE.CatmullRomCurve3(pts);
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)),
          new THREE.LineBasicMaterial({ color: '#a3ff12', transparent: true, opacity: 0.72 })
        )
      );
    }
  }, [infrastructure]);

  // Rebuild clickable 3D Historical Forts & UNESCO/Travel Landmarks (filtered by Historical Era!)
  useEffect(() => {
    const group = landmarksGroupRef.current;
    if (!group) return;
    disposeGroupChildren(group);

    const eraCutoff = activeEra?.year ?? 2026;
    const gemGeo = new THREE.OctahedronGeometry(0.0175, 0);
    for (const lm of landmarks) {
      const show = (lm.group === 'history' && layers.history) || (lm.group === 'travel' && layers.travel);
      if (!show) continue;
      if (eraCutoff !== 2026 && lm.eraYearMin !== undefined && lm.eraYearMin > eraCutoff) continue;

      const pos = latLonToVector3(lm.lat, lm.lon, 1.02);
      const color = lm.group === 'history' ? '#1fe4d7' : '#a3ff12';
      const mesh = new THREE.Mesh(gemGeo.clone(), new THREE.MeshBasicMaterial({ color }));
      mesh.position.copy(pos);
      mesh.userData = { kind: 'landmark', landmark: lm };
      group.add(mesh);
    }
  }, [landmarks, layers.history, layers.travel, activeEra]);

  // Render Active Dimension Layer Markers & Curved Arcs on the 3D Globe
  useEffect(() => {
    const group = dimensionGroupRef.current;
    if (!group) return;
    disposeGroupChildren(group);

    for (const feat of dimensionFeatures) {
      const pos = latLonToVector3(feat.lat, feat.lon, 1.024);
      const normal = pos.clone().normalize();
      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.02, 0),
        new THREE.MeshBasicMaterial({ color: feat.color || '#00c4e0' })
      );
      beacon.position.copy(pos);
      beacon.userData = { kind: 'dimension', feature: feat };
      group.add(beacon);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.022, 0.032, 24),
        new THREE.MeshBasicMaterial({
          color: feat.color || '#00c4e0',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      halo.position.copy(normal.clone().multiplyScalar(1.012));
      halo.lookAt(normal.clone().multiplyScalar(2));
      halo.userData = { kind: 'dimension', feature: feat };
      group.add(halo);
    }

    for (const arc of dimensionArcs) {
      const start = latLonToVector3(arc.fromLat, arc.fromLon, 1.01);
      const end = latLonToVector3(arc.toLat, arc.toLon, 1.01);
      const dist = start.distanceTo(end);
      const mid = start
        .clone()
        .add(end)
        .multiplyScalar(0.5)
        .normalize()
        .multiplyScalar(1.08 + dist * 0.24);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(56)),
          new THREE.LineBasicMaterial({
            color: arc.color || '#00f0ff',
            transparent: true,
            opacity: 0.72,
          })
        )
      );
    }
  }, [dimensionFeatures, dimensionArcs]);

  // Build True Historical Empire Territorial Borders (no circles!) + Capital Markers
  useEffect(() => {
    const group = eraGroupRef.current;
    if (!group) return;
    disposeGroupChildren(group);
    if (!activeEra || activeEra.year === 2026) return;

    for (const p of activeEra.polities) {
      if (p.boundary && p.boundary.length >= 3) {
        const boundaryPts = p.boundary.map(([la, lo]) => latLonToVector3(la, lo, 1.0055));
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(boundaryPts),
            new THREE.LineBasicMaterial({ color: p.color, transparent: true, opacity: 0.96 })
          )
        );
        const haloPts = p.boundary.map(([la, lo]) => latLonToVector3(la, lo, 1.007));
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(haloPts),
            new THREE.LineBasicMaterial({ color: '#fff7e6', transparent: true, opacity: 0.52 })
          )
        );
      }

      // Discreet capital / realm seat spire (no big flat discs/circles)
      const capPos = latLonToVector3(p.lat, p.lon, 1.015);
      const cap = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.015, 0),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      cap.position.copy(capPos);
      cap.userData = { kind: 'polity', name: p.name, region: p.region, summary: p.summary };
      group.add(cap);
    }
  }, [activeEra]);

  // Clear hover tooltip immediately if anti-cheat lock activates mid-hover
  useEffect(() => {
    if (arcadeHideHoverLabels) setHoverTip(null);
  }, [arcadeHideHoverLabels]);

  // Fly camera to Arcade focus center when selecting Continent / World / Country challenge
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls || !arcadeFocusTarget || globeMode !== 'earth') return;
    const targetNormal = latLonToVector3(arcadeFocusTarget.lat, arcadeFocusTarget.lon, 1).normalize();
    const dist = arcadeFocusTarget.dist ?? 2.3;
    const destination = targetNormal.clone().multiplyScalar(dist);
    const startPos = camera.position.clone();
    const tweenState = { t: 0 };
    gsap.killTweensOf(tweenState);
    gsap.to(tweenState, {
      t: 1,
      duration: 0.95,
      ease: 'power3.out',
      onUpdate: () => {
        const dir = startPos.clone().normalize().lerp(destination.clone().normalize(), tweenState.t).normalize();
        const curDist = THREE.MathUtils.lerp(startPos.length(), dist, tweenState.t);
        camera.position.copy(dir.multiplyScalar(curDist));
        controls.update();
      },
    });
  }, [arcadeFocusTarget, globeMode]);

  // Render Arcade Highlights: Full Country Fills + 3D Borders + Multi-Rivers + Pins
  useEffect(() => {
    const group = arcadeGroupRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const fillCanvas = arcadeFillCanvasRef.current;
    const fillTex = arcadeFillTexRef.current;
    if (!group) return;
    disposeGroupChildren(group);

    let flyTarget: { lat: number; lon: number; dist?: number } | null = null;

    // Combine single arcadeHighlightCountry + multi-country overlays (Name Them All / GLOBLE)
    const combinedCountries: Array<{ name: string; color: string; borderColor?: string }> = [
      ...arcadeCountryOverlays,
    ];
    if (arcadeHighlightCountry) {
      combinedCountries.push({
        name: arcadeHighlightCountry,
        color: 'rgba(255, 115, 0, 0.72)',
        borderColor: '#a3ff12',
      });
    }

    // Paint full polygon fills (Countries OR Admin-1 India/USA States) onto 2048x1024 dynamic canvas texture
    if (fillCanvas && fillTex) {
      const ctx = fillCanvas.getContext('2d');
      if (ctx) {
        const W = fillCanvas.width;
        const H = fillCanvas.height;
        ctx.clearRect(0, 0, W, H);
        const toX = (lon: number) => ((lon + 180) / 360) * W;
        const toY = (lat: number) => ((90 - lat) / 180) * H;

        for (const item of combinedCountries) {
          if (item.color === 'border-only-admin1') continue;
          const countryMatch = matchWorldCountry(countriesRef.current, item.name);
          const stateMatch = countryMatch ? undefined : matchAdmin1State(item.name);
          const rings = countryMatch?.rings ?? stateMatch?.rings;
          if (!rings) continue;

          ctx.fillStyle = item.color;
          ctx.strokeStyle = item.borderColor ?? '#ffffff';
          ctx.lineWidth = 2.4;
          for (const ring of rings) {
            if (ring.length < 3) continue;
            ctx.beginPath();
            let prevLon = ring[0][0];
            ctx.moveTo(toX(prevLon), toY(ring[0][1]));
            for (let i = 1; i < ring.length; i++) {
              const [lon, lat] = ring[i];
              if (Math.abs(lon - prevLon) > 120) ctx.moveTo(toX(lon), toY(lat));
              else ctx.lineTo(toX(lon), toY(lat));
              prevLon = lon;
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
        fillTex.needsUpdate = true;
      }
    }

    // Also render crisp elevated 3D vector borders for Admin-1 State sets & every colored country/state
    for (const item of combinedCountries) {
      if (item.color === 'border-only-admin1') {
        const adminTarget = item.name.toLowerCase().includes('united states') ? 'United States' : 'India';
        const states = getAdmin1States(adminTarget);
        group.add(
          new THREE.LineSegments(
            buildAdmin1BordersGeometry(states, 1.005),
            new THREE.LineBasicMaterial({ color: item.borderColor ?? '#e0f7ff', transparent: true, opacity: 0.72 })
          )
        );
        continue;
      }

      const countryMatch = matchWorldCountry(countriesRef.current, item.name);
      if (countryMatch) {
        group.add(
          new THREE.LineSegments(
            buildSingleCountryBorderGeometry(countryMatch, 1.0075),
            new THREE.LineBasicMaterial({ color: item.borderColor ?? '#ffffff', transparent: true, opacity: 0.96 })
          )
        );
        if (arcadeHighlightCountry && item.name === arcadeHighlightCountry) {
          flyTarget = { lat: countryMatch.centroid.lat, lon: countryMatch.centroid.lon, dist: 2.08 };
        }
        continue;
      }

      const stateMatch = matchAdmin1State(item.name);
      if (stateMatch) {
        group.add(
          new THREE.LineSegments(
            buildAdmin1BordersGeometry([stateMatch], 1.008),
            new THREE.LineBasicMaterial({ color: item.borderColor ?? '#ffffff', transparent: true, opacity: 0.98 })
          )
        );
      }
    }

    // Draw all active rivers (River Master + Name Them All World Rivers)
    const riversToDraw = [...arcadeRiversOverlay, ...(arcadeRiver ? [arcadeRiver] : [])];
    for (const rv of riversToDraw) {
      if (rv.points.length < 2) continue;
      const pts = rv.points.map(([la, lo]) => latLonToVector3(la, lo, 1.008));
      const curve = new THREE.CatmullRomCurve3(pts);
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(90)),
          new THREE.LineBasicMaterial({ color: rv.color ?? '#00f0ff', transparent: true, opacity: 0.98 })
        )
      );
      const startMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#a3ff12' })
      );
      startMarker.position.copy(pts[0]);
      group.add(startMarker);

      const endMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.015, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#ff7300' })
      );
      endMarker.position.copy(pts[pts.length - 1]);
      group.add(endMarker);

      if (arcadeRiver && rv.name === arcadeRiver.name && !flyTarget) {
        const mid = rv.points[Math.floor(rv.points.length / 2)];
        flyTarget = { lat: mid[0], lon: mid[1], dist: 2.0 };
      }
    }

    if (arcadePin) {
      const n = latLonToVector3(arcadePin.lat, arcadePin.lon, 1).normalize();
      const pinMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#ff7300' })
      );
      pinMesh.position.copy(n.clone().multiplyScalar(1.018));
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.025, 0.036, 28),
        new THREE.MeshBasicMaterial({ color: '#a3ff12', side: THREE.DoubleSide })
      );
      ring.position.copy(n.clone().multiplyScalar(1.011));
      ring.lookAt(n.clone().multiplyScalar(2));
      group.add(pinMesh, ring);
      if (!flyTarget) flyTarget = { lat: arcadePin.lat, lon: arcadePin.lon, dist: 1.92 };
    }

    if (flyTarget && camera && controls && globeMode === 'earth') {
      const targetNormal = latLonToVector3(flyTarget.lat, flyTarget.lon, 1).normalize();
      const dist = flyTarget.dist ?? 2.05;
      const destination = targetNormal.clone().multiplyScalar(dist);
      const startPos = camera.position.clone();
      const tweenState = { t: 0 };
      gsap.killTweensOf(tweenState);
      gsap.to(tweenState, {
        t: 1,
        duration: 0.9,
        ease: 'power3.out',
        onUpdate: () => {
          const dir = startPos.clone().normalize().lerp(destination.clone().normalize(), tweenState.t).normalize();
          const curDist = THREE.MathUtils.lerp(startPos.length(), dist, tweenState.t);
          camera.position.copy(dir.multiplyScalar(curDist));
          controls.update();
        },
      });
    }
  }, [arcadeHighlightCountry, arcadeCountryOverlays, arcadeRiver, arcadeRiversOverlay, arcadePin, globeMode]);

  // Rebuild dynamic USGS & NASA EONET disaster markers
  useEffect(() => {
    const group = eventsGroupRef.current;
    if (!group) return;
    disposeGroupChildren(group);

    for (const ev of events) {
      const pos = latLonToVector3(ev.lat, ev.lon, 1.009);
      const normal = pos.clone().normalize();
      const color =
        ev.kind === 'earthquake'
          ? (ev.magnitude ?? 0) >= 5.5
            ? '#ff4757'
            : '#ff6b6b'
          : ev.kind === 'wildfire'
            ? '#ffa502'
            : ev.kind === 'storm'
              ? '#00f0ff'
              : '#ff7f50';

      const size = ev.kind === 'earthquake' ? 0.011 + Math.max(0, (ev.magnitude ?? 3) - 2) * 0.004 : 0.014;
      const core = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 10), new THREE.MeshBasicMaterial({ color }));
      core.position.copy(pos);
      core.userData = { kind: 'event', event: ev };
      group.add(core);

      const wave = new THREE.Mesh(
        new THREE.RingGeometry(size * 1.4, size * 2.1, 24),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      wave.position.copy(normal.clone().multiplyScalar(1.007));
      wave.lookAt(normal.clone().multiplyScalar(2));
      wave.userData = { kind: 'event', event: ev, isRing: true, phase: Math.random() };
      group.add(wave);
    }
  }, [events]);

  // Smooth camera focus when stepping through Living Timeline milestones
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls || !focusCoords || globeMode !== 'earth') return;

    const targetNormal = latLonToVector3(focusCoords.lat, focusCoords.lon, 1).normalize();
    const dist = Math.max(1.78, Math.min(2.3, camera.position.length()));
    const destination = targetNormal.clone().multiplyScalar(dist);
    const startPos = camera.position.clone();
    const tweenState = { t: 0 };

    gsap.killTweensOf(tweenState);
    gsap.to(tweenState, {
      t: 1,
      duration: 0.9,
      ease: 'power3.out',
      onUpdate: () => {
        const dir = startPos.clone().normalize().lerp(destination.clone().normalize(), tweenState.t).normalize();
        const curDist = THREE.MathUtils.lerp(startPos.length(), dist, tweenState.t);
        camera.position.copy(dir.multiplyScalar(curDist));
        controls.update();
      },
    });
  }, [focusCoords, globeMode]);

  // GSAP Camera Fly-To when a Lunar Site is selected in Moon Mode
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls || globeMode !== 'moon' || !selectedLunarSite) return;

    const targetNormal = latLonToVector3(selectedLunarSite.lat, selectedLunarSite.lon, 1).normalize();
    const dist = Math.max(1.95, Math.min(2.55, camera.position.length()));
    const destination = targetNormal.clone().multiplyScalar(dist);
    const startPos = camera.position.clone();
    const tweenState = { t: 0 };

    gsap.killTweensOf(tweenState);
    gsap.to(tweenState, {
      t: 1,
      duration: 0.9,
      ease: 'power3.out',
      onUpdate: () => {
        const dir = startPos.clone().normalize().lerp(destination.clone().normalize(), tweenState.t).normalize();
        const curDist = THREE.MathUtils.lerp(startPos.length(), dist, tweenState.t);
        camera.position.copy(dir.multiplyScalar(curDist));
        controls.update();
      },
    });
  }, [selectedLunarSite, globeMode]);

  // GSAP Camera Fly-To + Selected Country Border Highlight
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const highlightGroup = highlightGroupRef.current;
    if (!camera || !controls || !highlightGroup) return;
    disposeGroupChildren(highlightGroup);

    if (!selectedLocation || globeMode !== 'earth') return;

    const matchedCountry = countriesRef.current.find(
      (c) =>
        c.name.toLowerCase() === selectedLocation.country.toLowerCase() ||
        c.iso2 === selectedLocation.iso2
    );
    if (matchedCountry) {
      highlightGroup.add(
        new THREE.LineSegments(
          buildSingleCountryBorderGeometry(matchedCountry, 1.006),
          new THREE.LineBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.95 })
        )
      );
    }

    const targetNormal = latLonToVector3(selectedLocation.lat, selectedLocation.lon, 1).normalize();
    const reticle = new THREE.Mesh(
      new THREE.RingGeometry(0.025, 0.035, 32),
      new THREE.MeshBasicMaterial({ color: '#00f0ff', side: THREE.DoubleSide })
    );
    reticle.position.copy(targetNormal.clone().multiplyScalar(1.012));
    reticle.lookAt(targetNormal.clone().multiplyScalar(2));
    highlightGroup.add(reticle);

    const dist = Math.max(1.95, Math.min(2.6, camera.position.length()));
    const destination = targetNormal.clone().multiplyScalar(dist);
    const startPos = camera.position.clone();
    const tweenState = { t: 0 };

    gsap.killTweensOf(tweenState);
    gsap.to(tweenState, {
      t: 1,
      duration: 1.05,
      ease: 'power3.out',
      onUpdate: () => {
        const dir = startPos.clone().normalize().lerp(destination.clone().normalize(), tweenState.t).normalize();
        const curDist = THREE.MathUtils.lerp(startPos.length(), dist, tweenState.t);
        camera.position.copy(dir.multiplyScalar(curDist));
        controls.update();
      },
    });
  }, [selectedLocation, globeMode]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        background:
          globeMode === 'moon'
            ? 'radial-gradient(circle at 50% 45%, #2b303a 0%, #171a21 60%, #0d0f14 100%)'
            : nightLightsMode
              ? 'radial-gradient(circle at 50% 45%, #161d2e 0%, #0b101b 60%, #04060c 100%)'
              : 'radial-gradient(circle at 50% 45%, #fbf7ee 0%, #ede3d1 56%, #dfd0b8 100%)',
      }}
    >
      {hoverTip && (
        <div
          className="glass-panel"
          style={{
            position: 'absolute',
            left: Math.min(hoverTip.x + 14, window.innerWidth - 260),
            top: Math.max(12, hoverTip.y - 42),
            padding: '7px 11px',
            borderRadius: 8,
            pointerEvents: 'none',
            zIndex: 40,
            maxWidth: 260,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>{hoverTip.title}</div>
          <div className="mono" style={{ fontSize: 10.5, color: 'var(--cyan-electric)', marginTop: 2 }}>
            {hoverTip.subtitle}
          </div>
        </div>
      )}
    </div>
  );
}
