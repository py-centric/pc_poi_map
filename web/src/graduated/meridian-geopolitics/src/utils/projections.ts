import {
  geoOrthographic,
  geoNaturalEarth1,
  geoEqualEarth,
  geoMercator,
  geoEquirectangular,
  geoAzimuthalEqualArea,
  geoDistance,
  type GeoProjection,
} from 'd3-geo';

export type MapProjectionId =
  | 'globe'
  | 'natural-earth'
  | 'equal-earth'
  | 'mercator'
  | 'equirectangular'
  | 'polar';

export interface ProjectionMetadata {
  id: MapProjectionId;
  label: string;
  shortLabel: string;
  classification: string;
  description: string;
  isSphericalDrag: boolean;
}

export const MAP_PROJECTIONS: ProjectionMetadata[] = [
  {
    id: 'globe',
    label: '3D Globe',
    shortLabel: '3D Globe',
    classification: 'Orthographic Hemisphere',
    description: 'True spherical perspective with zero horizon distortion; drag to rotate any hemisphere.',
    isSphericalDrag: true,
  },
  {
    id: 'natural-earth',
    label: 'Natural Earth',
    shortLabel: 'Natural Earth',
    classification: 'Compromise Pseudocylindrical',
    description: 'Balanced modern atlas projection minimizing both shape and area distortion.',
    isSphericalDrag: false,
  },
  {
    id: 'equal-earth',
    label: 'Equal Earth',
    shortLabel: 'Equal Earth',
    classification: 'Equal-Area Pseudocylindrical',
    description: 'Preserves true relative landmass areas--showing Africa, South America, and Asia at accurate scale.',
    isSphericalDrag: false,
  },
  {
    id: 'mercator',
    label: 'Mercator',
    shortLabel: 'Mercator',
    classification: 'Conformal Cylindrical',
    description: 'Preserves local angles and maritime bearings; enlarges high-latitude landmasses.',
    isSphericalDrag: false,
  },
  {
    id: 'equirectangular',
    label: 'Equirectangular',
    shortLabel: 'Equirectangular',
    classification: 'Plate Carrée Grid',
    description: 'Maps meridians and parallels to uniform orthogonal grid squares.',
    isSphericalDrag: false,
  },
  {
    id: 'polar',
    label: 'Polar Arctic',
    shortLabel: 'Polar Arctic',
    classification: 'North Polar Azimuthal',
    description: 'Centered on the North Pole to reveal Arctic passages, GIUK Gap, and circumpolar proximity.',
    isSphericalDrag: true,
  },
];

export const SVG_MAP_WIDTH = 900;
export const SVG_MAP_HEIGHT = 510;

export interface GlobeRotation {
  lon: number; // lambda
  lat: number; // phi
}

export function clampLatitude(lat: number): number {
  return Math.max(-80, Math.min(80, lat));
}

export function wrapLongitude(lon: number): number {
  let wrapped = ((lon + 180) % 360 + 360) % 360 - 180;
  if (Object.is(wrapped, -0)) wrapped = 0;
  return wrapped;
}

export function getProjectionMeta(id: MapProjectionId): ProjectionMetadata {
  return MAP_PROJECTIONS.find((p) => p.id === id) ?? MAP_PROJECTIONS[1];
}

export function createMapProjection(
  projectionId: MapProjectionId,
  rotation: GlobeRotation = { lon: -15, lat: -18 },
  width: number = SVG_MAP_WIDTH,
  height: number = SVG_MAP_HEIGHT
): GeoProjection {
  const padX = 16;
  const padY = 16;

  switch (projectionId) {
    case 'globe': {
      const radius = Math.min(width - padX * 2, height - padY * 2) / 2;
      return geoOrthographic()
        .translate([width / 2, height / 2 + 2])
        .scale(radius)
        .clipAngle(90)
        .precision(0.4)
        .rotate([rotation.lon, rotation.lat, 0]);
    }

    case 'equal-earth': {
      return geoEqualEarth()
        .fitExtent(
          [
            [padX, padY + 2],
            [width - padX, height - padY],
          ],
          { type: 'Sphere' }
        )
        .precision(0.4);
    }

    case 'mercator': {
      // Fit inhabited latitudes [-62°, 80°] cleanly inside viewport and clip polar extremes
      const usableWidth = width - padX * 2;
      const scale = usableWidth / (2 * Math.PI);
      return geoMercator()
        .translate([width / 2, height * 0.57])
        .scale(scale)
        .clipExtent([
          [padX, padY],
          [width - padX, height - padY],
        ])
        .precision(0.4);
    }

    case 'equirectangular': {
      return geoEquirectangular()
        .fitExtent(
          [
            [padX, padY + 2],
            [width - padX, height - padY],
          ],
          { type: 'Sphere' }
        )
        .precision(0.4);
    }

    case 'polar': {
      const radius = Math.min(width - padX * 2, height - padY * 2) / 2;
      return geoAzimuthalEqualArea()
        .translate([width / 2, height / 2 + 2])
        .scale(radius * 0.51)
        .clipAngle(150)
        .precision(0.4)
        .rotate([rotation.lon, -90, 0]);
    }

    case 'natural-earth':
    default: {
      return geoNaturalEarth1()
        .fitExtent(
          [
            [padX, padY + 2],
            [width - padX, height - padY],
          ],
          { type: 'Sphere' }
        )
        .precision(0.4);
    }
  }
}

/**
 * Checks whether a geographic [lon, lat] point is within the visible clip horizon
 * of the active projection (crucial for 3D Orthographic Globe & Polar clipAngle).
 */
export function isPointVisibleOnProjection(
  lonLat: [number, number],
  projectionId: MapProjectionId,
  rotation: GlobeRotation
): boolean {
  if (projectionId === 'globe') {
    const center: [number, number] = [-rotation.lon, -rotation.lat];
    const angularDist = geoDistance(lonLat, center);
    // Slightly inside pi/2 (88.5 deg) so edge markers don't protrude outside rim
    return angularDist <= (Math.PI / 2) * 0.985;
  }

  if (projectionId === 'polar') {
    const northPole: [number, number] = [0, 90];
    const angularDist = geoDistance(lonLat, northPole);
    // clipAngle is 150 degrees -> 150 * pi / 180
    return angularDist <= (148 * Math.PI) / 180;
  }

  if (projectionId === 'mercator') {
    // Clipped vertically to inhabited latitudes roughly [-68, 84]
    return lonLat[1] >= -68 && lonLat[1] <= 84;
  }

  return true;
}

export function computeRotationForCoordinate(
  lonLat: [number, number] | null,
  projectionId: MapProjectionId
): GlobeRotation {
  if (!lonLat) {
    return projectionId === 'polar'
      ? { lon: 0, lat: -90 }
      : { lon: -15, lat: -18 };
  }
  if (projectionId === 'polar') {
    return {
      lon: wrapLongitude(-lonLat[0]),
      lat: -90,
    };
  }
  return {
    lon: wrapLongitude(-lonLat[0]),
    lat: clampLatitude(-lonLat[1]),
  };
}
