import * as THREE from 'three';

export const seeded = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};

export type CamSpec = {pos: [number, number, number]; target: [number, number, number]; fov: number};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: number[], b: number[], t: number) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] as [number, number, number];
export const mixCam = (a: CamSpec, b: CamSpec, t: number): CamSpec => ({
  pos: lerp3(a.pos, b.pos, t),
  target: lerp3(a.target, b.target, t),
  fov: lerp(a.fov, b.fov, t),
});

/** Build a camera identical to the one used inside the canvas, for projecting HTML labels. */
export const buildCamera = (spec: CamSpec, aspect: number) => {
  const cam = new THREE.PerspectiveCamera(spec.fov, aspect, 0.1, 500);
  cam.position.set(...spec.pos);
  cam.lookAt(new THREE.Vector3(...spec.target));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  return cam;
};

/** World point -> screen px (plus whether it is in front of the camera). */
export const project = (cam: THREE.Camera, p: THREE.Vector3 | [number, number, number], w: number, h: number) => {
  const v = Array.isArray(p) ? new THREE.Vector3(...p) : p.clone();
  v.project(cam);
  return {x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1};
};

export const applyCam = (camera: THREE.Camera, spec: CamSpec) => {
  const c = camera as THREE.PerspectiveCamera;
  c.position.set(...spec.pos);
  c.fov = spec.fov;
  c.lookAt(new THREE.Vector3(...spec.target));
  c.updateProjectionMatrix();
};

/** lat/lon (deg) -> point on sphere of radius r (y up, lon 0 at +z). */
export const latLon = (lat: number, lon: number, r: number) => {
  const phi = (lat * Math.PI) / 180;
  const lam = (lon * Math.PI) / 180;
  return new THREE.Vector3(r * Math.cos(phi) * Math.sin(lam), r * Math.sin(phi), r * Math.cos(phi) * Math.cos(lam));
};
