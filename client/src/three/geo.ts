import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import admin1StatesRaw from '../data/admin1States.json';
import { resolveIso2 } from '../data/locations';

export interface CountryFeature {
  id: string;
  name: string;
  iso2: string;
  rings: number[][][]; // array of polygon exterior/interior rings [lon, lat][]
  bbox: [number, number, number, number]; // minLon, maxLon, minLat, maxLat
  centroid: { lat: number; lon: number };
}

export interface Admin1Feature {
  name: string;
  country: 'India' | 'United States';
  centroid?: { lat: number; lon: number };
  rings: number[][][];
}

let cachedCountries: CountryFeature[] | null = null;
const cachedAdmin1 = admin1StatesRaw as Admin1Feature[];

export function getAdmin1States(country?: 'India' | 'United States'): Admin1Feature[] {
  if (!country) return cachedAdmin1;
  return cachedAdmin1.filter((s) => s.country === country);
}

const ADMIN1_ALIASES: Record<string, string> = {
  'andaman and nicobar islands': 'andaman and nicobar',
  pondicherry: 'puducherry',
  orissa: 'odisha',
  uttaranchal: 'uttarakhand',
  'nct delhi': 'delhi',
  'new delhi': 'delhi',
  'national capital territory of delhi': 'delhi',
  'jammu & kashmir': 'jammu and kashmir',
  'j&k': 'jammu and kashmir',
  'daman and diu': 'dadra and nagar haveli and daman and diu',
  'dadra and nagar haveli': 'dadra and nagar haveli and daman and diu',
};

export function matchAdmin1State(queryName: string): Admin1Feature | undefined {
  const q = queryName.trim().toLowerCase();
  const mapped = ADMIN1_ALIASES[q] ?? q;
  return cachedAdmin1.find((s) => {
    const sn = s.name.toLowerCase();
    return sn === q || sn === mapped;
  });
}

export function buildAdmin1BordersGeometry(states: Admin1Feature[], radius = 1.0055): THREE.BufferGeometry {
  const positions: number[] = [];
  for (const st of states) {
    for (const ring of st.rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [lon1, lat1] = ring[i];
        const [lon2, lat2] = ring[i + 1];
        if (Math.abs(lon1 - lon2) > 90) continue;
        const p1 = latLonToVector3(lat1, lon1, radius);
        const p2 = latLonToVector3(lat2, lon2, radius);
        positions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

export function latLonToVector3(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

export function vector3ToLatLon(vec: THREE.Vector3): { lat: number; lon: number } {
  const r = vec.length() || 1;
  const clampedY = Math.max(-1, Math.min(1, vec.y / r));
  const lat = 90 - Math.acos(clampedY) * (180 / Math.PI);
  let theta = Math.atan2(vec.z, -vec.x);
  if (theta < 0) theta += Math.PI * 2;
  const lon = theta * (180 / Math.PI) - 180;
  return { lat, lon };
}

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    // Skip antimeridian wrap segments
    if (Math.abs(xi - xj) > 180) continue;

    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function getWorldCountries(): CountryFeature[] {
  if (cachedCountries) return cachedCountries;

  const topo = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const geo = feature(topo, topo.objects.countries);

  const parsed: CountryFeature[] = [];
  for (const f of geo.features) {
    const name = f.properties?.name || 'Unknown Territory';
    if (!f.geometry) continue;

    const rings: number[][][] = [];
    if (f.geometry.type === 'Polygon') {
      if (f.geometry.coordinates[0]) rings.push(f.geometry.coordinates[0]);
    } else if (f.geometry.type === 'MultiPolygon') {
      for (const poly of f.geometry.coordinates) {
        if (poly[0]) rings.push(poly[0]);
      }
    }
    if (rings.length === 0) continue;

    // Pick largest ring for centroid so island nations center properly
    let bestRing = rings[0];
    for (const r of rings) {
      if (r.length > bestRing.length) bestRing = r;
    }

    let minLon = 180;
    let maxLon = -180;
    let minLat = 90;
    let maxLat = -90;
    for (const ring of rings) {
      for (const [lon, lat] of ring) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }

    let sumLon = 0;
    let sumLat = 0;
    for (const [lon, lat] of bestRing) {
      sumLon += lon;
      sumLat += lat;
    }

    parsed.push({
      id: String(f.id ?? name),
      name,
      iso2: resolveIso2(name),
      rings,
      bbox: [minLon, maxLon, minLat, maxLat],
      centroid: {
        lon: sumLon / bestRing.length,
        lat: sumLat / bestRing.length,
      },
    });
  }

  cachedCountries = parsed;
  return parsed;
}

export function findCountryAtLatLon(lat: number, lon: number): CountryFeature | null {
  const countries = getWorldCountries();
  for (const c of countries) {
    const [minLon, maxLon, minLat, maxLat] = c.bbox;
    if (lat < minLat || lat > maxLat || lon < minLon || lon > maxLon) continue;
    for (const ring of c.rings) {
      if (pointInRing(lon, lat, ring)) {
        return c;
      }
    }
  }
  return null;
}

export function buildCountryBordersGeometry(countries: CountryFeature[], radius = 1.003): THREE.BufferGeometry {
  const positions: number[] = [];
  for (const c of countries) {
    for (const ring of c.rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [lon1, lat1] = ring[i];
        const [lon2, lat2] = ring[i + 1];
        if (Math.abs(lon1 - lon2) > 90) continue;
        const p1 = latLonToVector3(lat1, lon1, radius);
        const p2 = latLonToVector3(lat2, lon2, radius);
        positions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

export function buildSingleCountryBorderGeometry(country: CountryFeature, radius = 1.006): THREE.BufferGeometry {
  return buildCountryBordersGeometry([country], radius);
}

const COUNTRY_NAME_ALIASES: Record<string, string> = {
  'united states': 'united states of america',
  usa: 'united states of america',
  'democratic republic of the congo': 'dem. rep. congo',
  drc: 'dem. rep. congo',
  'republic of the congo': 'congo',
  'central african republic': 'central african rep.',
  'equatorial guinea': 'eq. guinea',
  'dominican republic': 'dominican rep.',
  'south sudan': 's. sudan',
  'north macedonia': 'macedonia',
  'bosnia and herzegovina': 'bosnia and herz.',
  'solomon islands': 'solomon is.',
  turkiye: 'turkey',
  'türkiye': 'turkey',
  'ivory coast': "côte d'ivoire",
  "cote d'ivoire": "côte d'ivoire",
  eswatini: 'eswatini',
  swaziland: 'eswatini',
  czechia: 'czechia',
  'czech republic': 'czechia',
  burma: 'myanmar',
};

export function hashCountryToken(name: string): string {
  const s = name.trim().toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function matchWorldCountry(countries: CountryFeature[], queryName: string): CountryFeature | undefined {
  const q = queryName.trim().toLowerCase();
  if (q.startsWith('#hash:')) {
    const targetHash = q.slice(6);
    return countries.find((c) => hashCountryToken(c.name) === targetHash);
  }
  const mapped = COUNTRY_NAME_ALIASES[q] ?? q;
  return countries.find(
    (c) =>
      c.name.toLowerCase() === q ||
      c.name.toLowerCase() === mapped ||
      c.iso2.toLowerCase() === q
  );
}
