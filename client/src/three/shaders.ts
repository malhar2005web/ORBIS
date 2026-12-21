import * as THREE from 'three';
import { GLOBAL_CITIES } from '../data/locations';
import { HistoricalEmpireEra, NightLightsDataset } from '../types/atlas';
import { CountryFeature } from './geo';

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function pickCountryBiomeColor(country: CountryFeature): string {
  const absLat = Math.abs(country.centroid.lat);
  const lon = country.centroid.lon;
  const seed = hashString(country.name);

  // Polar ice / high-arctic snow
  if (absLat > 67 || country.name === 'Greenland' || country.name === 'Antarctica') {
    return '#d8eeff';
  }

  // Arid / desert belt (Sahara, Arabian Peninsula, Central Asia, Outback)
  if (
    (absLat >= 15 && absLat <= 34 && lon >= -15 && lon <= 65) ||
    (country.name === 'Australia' && seed > 0.3)
  ) {
    const desertPalette = ['#d69e4e', '#c9883b', '#b8944f', '#89a853'];
    return desertPalette[Math.floor(seed * desertPalette.length)];
  }

  // Lush equatorial & tropical rainforests (Amazon, Congo, SE Asia, India)
  if (absLat < 24) {
    const tropicalPalette = ['#189c62', '#22b06f', '#38a852', '#178f70', '#58b347'];
    return tropicalPalette[Math.floor(seed * tropicalPalette.length)];
  }

  // Temperate lush greens, emerald & golden plains
  if (absLat < 52) {
    const temperatePalette = ['#2d9d63', '#3ea65b', '#5da649', '#258b7e', '#4c9e4f', '#7aa843'];
    return temperatePalette[Math.floor(seed * temperatePalette.length)];
  }

  // Boreal forest / taiga & sub-arctic teal-pine
  const borealPalette = ['#2c7d6e', '#3c8c72', '#4c9164', '#5f9ea0'];
  return borealPalette[Math.floor(seed * borealPalette.length)];
}

export function createEarthCanvasTexture(countries: CountryFeature[]): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Rich oceanic blue-turquoise bathymetric gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#0a2e5c');
  oceanGrad.addColorStop(0.22, '#0b3c75');
  oceanGrad.addColorStop(0.5, '#0d4e92');
  oceanGrad.addColorStop(0.78, '#0b3c75');
  oceanGrad.addColorStop(1, '#092a54');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle oceanic current / deep trench variation
  for (let i = 0; i < 42; i++) {
    const cx = hashString(`ox-${i}`) * width;
    const cy = (0.15 + hashString(`oy-${i}`) * 0.7) * height;
    const rx = 120 + hashString(`or-${i}`) * 220;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(10, 186, 181, 0.16)' : 'rgba(6, 26, 62, 0.35)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - rx, cy - rx, rx * 2, rx * 2);
  }

  const toX = (lon: number) => ((lon + 180) / 360) * width;
  const toY = (lat: number) => ((90 - lat) / 180) * height;

  // Subtle lat/lon telemetry grid
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = toX(lon);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = toY(lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const traceCountryPaths = (country: CountryFeature) => {
    for (const ring of country.rings) {
      if (ring.length < 3) continue;
      ctx.beginPath();
      let prevLon = ring[0][0];
      ctx.moveTo(toX(prevLon), toY(ring[0][1]));
      for (let i = 1; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        if (Math.abs(lon - prevLon) > 120) {
          ctx.moveTo(toX(lon), toY(lat));
        } else {
          ctx.lineTo(toX(lon), toY(lat));
        }
        prevLon = lon;
      }
      ctx.closePath();
    }
  };

  // Pass 1: Shallow Tiffany-blue coastal continental shelves
  ctx.save();
  ctx.strokeStyle = 'rgba(31, 228, 215, 0.36)';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  for (const country of countries) {
    for (const ring of country.rings) {
      if (ring.length < 3) continue;
      ctx.beginPath();
      let prevLon = ring[0][0];
      ctx.moveTo(toX(prevLon), toY(ring[0][1]));
      for (let i = 1; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        if (Math.abs(lon - prevLon) > 120) {
          ctx.moveTo(toX(lon), toY(lat));
        } else {
          ctx.lineTo(toX(lon), toY(lat));
        }
        prevLon = lon;
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Pass 2: Colorful country biomes + crisp borders
  for (const country of countries) {
    const biomeColor = pickCountryBiomeColor(country);
    ctx.fillStyle = biomeColor;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 1.1;

    for (const ring of country.rings) {
      if (ring.length < 3) continue;
      ctx.beginPath();
      let prevLon = ring[0][0];
      ctx.moveTo(toX(prevLon), toY(ring[0][1]));
      for (let i = 1; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        if (Math.abs(lon - prevLon) > 120) {
          ctx.moveTo(toX(lon), toY(lat));
        } else {
          ctx.lineTo(toX(lon), toY(lat));
        }
        prevLon = lon;
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  void traceCountryPaths;

  // Pass 3: Soft atmospheric cloud swirls for vivid satellite realism
  for (let i = 0; i < 28; i++) {
    const cx = hashString(`clx-${i}`) * width;
    const cy = (0.1 + hashString(`cly-${i}`) * 0.8) * height;
    const rx = 50 + hashString(`clr-${i}`) * 130;
    const ry = 14 + hashString(`clh-${i}`) * 26;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((hashString(`cla-${i}`) - 0.5) * 0.6);
    const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    cg.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cg;
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pass 4: Vibrant city beacons
  for (const city of GLOBAL_CITIES) {
    const cx = toX(city.lon);
    const cy = toY(city.lat);
    const rad = city.hub ? 14 : 9;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    glow.addColorStop(0, 'rgba(255, 230, 120, 0.85)');
    glow.addColorStop(0.45, 'rgba(255, 125, 20, 0.32)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function getNightEarthWmsUrl(dataset: NightLightsDataset): string {
  const base =
    'https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&STYLES=&CRS=EPSG:4326&BBOX=-90,-180,90,180&WIDTH=2048&HEIGHT=1024&FORMAT=image/jpeg';
  if (dataset === '2012') return `${base}&LAYERS=VIIRS_CityLights_2012`;
  if (dataset === 'summer')
    return `${base}&LAYERS=VIIRS_SNPP_DayNightBand_At_Sensor_Radiance&TIME=2025-06-15`;
  if (dataset === 'winter')
    return `${base}&LAYERS=VIIRS_SNPP_DayNightBand_At_Sensor_Radiance&TIME=2025-12-15`;
  return `${base}&LAYERS=VIIRS_Black_Marble`;
}

export function createNightEarthTexture(
  countries: CountryFeature[],
  nasaImage?: HTMLImageElement | null
): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#03060c';
  ctx.fillRect(0, 0, width, height);

  const toX = (lon: number) => ((lon + 180) / 360) * width;
  const toY = (lat: number) => ((90 - lat) / 180) * height;

  // Dark nocturnal landmass base so unlit continents retain subtle shape
  ctx.fillStyle = '#0c131f';
  ctx.strokeStyle = 'rgba(130, 170, 210, 0.22)';
  ctx.lineWidth = 0.9;
  for (const country of countries) {
    for (const ring of country.rings) {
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

  if (nasaImage) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(nasaImage, 0, 0, width, height);
    ctx.restore();
  } else {
    // Immediate city-lights fallback while NASA GIBS Black Marble streams in
    for (const city of GLOBAL_CITIES) {
      const cx = toX(city.lon);
      const cy = toY(city.lat);
      const rad = city.hub ? 18 : 11;
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      glow.addColorStop(0, 'rgba(255, 240, 165, 0.95)');
      glow.addColorStop(0.4, 'rgba(255, 175, 65, 0.45)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Renders landmasses WITHOUT modern 2026 national borders baked in,
 * then paints historical empire/kingdom territorial fills & borders clipped cleanly to land.
 */
export function createHistoricalEarthTexture(
  countries: CountryFeature[],
  era: HistoricalEmpireEra
): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Historical maritime ocean tone (deep indigo-teal cartographic sea)
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#0a294d');
  oceanGrad.addColorStop(0.5, '#0e4478');
  oceanGrad.addColorStop(1, '#082545');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  const toX = (lon: number) => ((lon + 180) / 360) * width;
  const toY = (lat: number) => ((90 - lat) / 180) * height;

  // Cartographic latitude/longitude graticule
  ctx.strokeStyle = 'rgba(235, 214, 175, 0.1)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = toX(lon);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = toY(lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Coastal glow
  ctx.save();
  ctx.strokeStyle = 'rgba(31, 228, 215, 0.3)';
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  for (const country of countries) {
    for (const ring of country.rings) {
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
      ctx.stroke();
    }
  }
  ctx.restore();

  // Build unified landmass clip mask so modern internal borders completely vanish
  ctx.save();
  ctx.beginPath();
  for (const country of countries) {
    for (const ring of country.rings) {
      if (ring.length < 3) continue;
      let prevLon = ring[0][0];
      ctx.moveTo(toX(prevLon), toY(ring[0][1]));
      for (let i = 1; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        if (Math.abs(lon - prevLon) > 120) ctx.moveTo(toX(lon), toY(lat));
        else ctx.lineTo(toX(lon), toY(lat));
        prevLon = lon;
      }
      ctx.closePath();
    }
  }
  ctx.clip();

  // Paint physical landmass terrain (zero modern political boundaries!)
  for (const country of countries) {
    const biomeColor = pickCountryBiomeColor(country);
    ctx.fillStyle = biomeColor;
    // Slight same-color stroke seals subpixel seams between adjacent modern countries
    ctx.strokeStyle = biomeColor;
    ctx.lineWidth = 2.2;
    for (const ring of country.rings) {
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

  // Paint historical empire/kingdom territories clipped tightly onto the continents
  for (const polity of era.polities) {
    if (!polity.boundary || polity.boundary.length < 3) continue;
    ctx.beginPath();
    polity.boundary.forEach(([lat, lon], idx) => {
      const x = toX(lon);
      const y = toY(lat);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    // Rich translucent territorial wash
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = polity.color;
    ctx.fill();
    ctx.restore();

    // Bold historical territorial frontier stroke
    ctx.save();
    ctx.strokeStyle = polity.color;
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 250, 238, 0.78)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createMoonCanvasTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Lunar regolith base
  ctx.fillStyle = '#9aa0a8';
  ctx.fillRect(0, 0, width, height);

  // Dark basaltic maria (Imbrium, Serenitatis, Tranquillitatis, Procellarum)
  const maria: Array<[number, number, number, number]> = [
    [0.45, 0.32, 95, 70],
    [0.54, 0.36, 70, 55],
    [0.57, 0.46, 75, 58],
    [0.37, 0.42, 110, 95],
    [0.62, 0.56, 55, 45],
    [0.24, 0.55, 65, 55],
  ];
  for (const [fx, fy, rx, ry] of maria) {
    const cx = fx * width;
    const cy = fy * height;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    grad.addColorStop(0, 'rgba(66, 72, 82, 0.86)');
    grad.addColorStop(0.7, 'rgba(78, 84, 94, 0.55)');
    grad.addColorStop(1, 'rgba(154, 160, 168, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Impact craters & bright ejecta
  for (let i = 0; i < 160; i++) {
    const cx = hashString(`mx-${i}`) * width;
    const cy = (0.08 + hashString(`my-${i}`) * 0.84) * height;
    const r = 3 + hashString(`mr-${i}`) * 18;
    ctx.fillStyle = 'rgba(72, 77, 86, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.48)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  // Subtle selenographic grid
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.1)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += width / 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += height / 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMoonPhaseMaterial(
  moonTexture: THREE.Texture,
  initialPhase = 0.23,
  darkSideBrightness = 0.14
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: moonTexture },
      uPhaseFraction: { value: initialPhase },
      uDarkSide: { value: darkSideBrightness },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vViewNormal;
      void main() {
        vUv = uv;
        vViewNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uPhaseFraction;
      uniform float uDarkSide;
      varying vec2 vUv;
      varying vec3 vViewNormal;
      void main() {
        float angle = uPhaseFraction * 6.28318530718;
        vec3 sunDir = normalize(vec3(sin(angle), 0.08, -cos(angle)));
        float ndotl = dot(normalize(vViewNormal), sunDir);
        float lit = smoothstep(-0.04, 0.08, ndotl);
        float diffuse = mix(uDarkSide, 1.35 * max(0.25, ndotl * 0.85 + 0.35), lit);
        vec3 tex = texture2D(uMap, vUv).rgb;
        vec3 shadowTint = mix(vec3(0.68, 0.76, 0.90), vec3(1.0), lit);
        gl_FragColor = vec4(tex * diffuse * shadowTint, 1.0);
      }
    `,
  });
}

export function createAtmosphereMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#1fe4d7') },
      uIntensity: { value: 0.95 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      void main() {
        float rim = pow(0.70 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.9);
        gl_FragColor = vec4(uColor, 1.0) * rim * uIntensity;
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  });
}

// Procedural multi-part orbital telemetry satellite (img2threejs-inspired modular assembly)
export function createOrbitalSatellite(): THREE.Group {
  const group = new THREE.Group();

  const busMat = new THREE.MeshStandardMaterial({
    color: '#f5b942',
    metalness: 0.85,
    roughness: 0.22,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: '#00a8e8',
    emissive: '#083358',
    metalness: 0.65,
    roughness: 0.2,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.9,
    roughness: 0.25,
  });

  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.026, 6), busMat);
  group.add(bus);

  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.008, 12, 1, true), frameMat);
  dish.position.y = -0.017;
  dish.rotation.x = Math.PI;
  group.add(dish);

  const wingGeo = new THREE.BoxGeometry(0.055, 0.002, 0.018);
  const leftWing = new THREE.Mesh(wingGeo, solarMat);
  leftWing.position.x = -0.042;
  const rightWing = new THREE.Mesh(wingGeo, solarMat);
  rightWing.position.x = 0.042;
  group.add(leftWing, rightWing);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.0045, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#00f0ff' })
  );
  beacon.position.y = 0.017;
  group.add(beacon);

  return group;
}
