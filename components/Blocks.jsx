"use client";

// Based on "BatchedMesh & Post Processing" by Christophe Choffel (MIT)
// https://github.com/ULuIQ12/codrops-batchedmesh

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { SimplexNoise } from "three/examples/jsm/math/SimplexNoise.js";
import { BatchedMesh, Color, MathUtils, MeshPhysicalNodeMaterial, Object3D, Plane, Raycaster, Vector2, Vector3 } from "three/webgpu";
import { LETTERS, WHITE_CELL, cellUV, createFlagAtlas } from "@/lib/flags";
import { createGrid } from "@/lib/grid";

export const GRID_SIZE = 148;

const LIGHT_COLORS = [0xffffff, 0xe4e7ec, 0xc5cad3, 0x9aa1ad, 0x00246f].map((c) => new Color(c));
const DARK_COLORS = [0x101010, 0x181818, 0x202020, 0x282828, 0x30abf0].map((c) => new Color(c));
const LIGHT_BASE = new Color(0x999999);
const DARK_BASE = new Color(0x000000);
const FLAG_TINT = new Color(0xffffff);

const TRANSITION_DURATION = 5;
const WAVES_AMPLITUDE = 8;

// paints every vertex with the plain white atlas cell, or projects the flag onto the top face
function withAtlasUV(geometry, flagIndex = -1) {
  const g = geometry.clone();
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const uv = g.attributes.uv;
  const [wu, wv] = cellUV(WHITE_CELL, 0.5, 0.5);
  for (let i = 0; i < pos.count; i++) {
    if (flagIndex >= 0 && nor.getY(i) > 0.5) {
      const [u, v] = cellUV(flagIndex, 0.5 - pos.getX(i), 0.5 - pos.getZ(i));
      uv.setXY(i, u, v);
    } else {
      uv.setXY(i, wu, wv);
    }
  }
  return g;
}

// Inigo Quilez remapping functions https://iquilezles.org/articles/functions/
function gain(x, k) {
  const a = 0.5 * Math.pow(2.0 * (x < 0.5 ? x : 1.0 - x), k);
  return x < 0.5 ? a : 1.0 - a;
}
function cubicPulse(c, w, x) {
  let x2 = Math.abs(x - c);
  if (x2 > w) return 0.0;
  x2 /= w;
  return 1.0 - x2 * x2 * (3.0 - 2.0 * x2);
}

export default function Blocks({ theme }) {
  const gltf = useLoader(GLTFLoader, "/assets/models/blocks.glb");

  const { mesh, blocks, atlas, geoms } = useMemo(() => {
    const find = (name) => {
      const object = gltf.scene.getObjectByName(name);
      if (!object?.geometry) throw new Error(`Missing model geometry: ${name}`);
      return object.geometry;
    };
    const squareTop = find("Square_Top");

    // 0 = plain cap, 1..26 = flag caps, 27 = base
    const geoms = [withAtlasUV(squareTop), ...LETTERS.map((_, i) => withAtlasUV(squareTop, i)), withAtlasUV(find("Square_Base"))];
    const BASE = geoms.length - 1;

    const blocks = createGrid(GRID_SIZE, LETTERS.length, LIGHT_COLORS.length);

    const atlas = createFlagAtlas();
    const material = new MeshPhysicalNodeMaterial({ roughness: 0.1, metalness: 0, map: atlas });
    material.envMapIntensity = 0.25;

    const maxVertices = geoms.reduce((n, g) => n + g.attributes.position.count, 0);
    const maxIndices = geoms.reduce((n, g) => n + g.index.count, 0);
    const mesh = new BatchedMesh(blocks.length * 2, maxVertices, maxIndices, material);
    mesh.sortObjects = false;
    mesh.position.set(-GRID_SIZE * 0.5, 0, -GRID_SIZE * 0.5);

    const geomIds = geoms.map((g) => mesh.addGeometry(g));

    // one base and one cap per block: base at i * 2, cap at i * 2 + 1
    blocks.forEach((block) => {
      const baseId = mesh.addInstance(geomIds[BASE]);
      const topId = mesh.addInstance(geomIds[block.flag + 1]);
      mesh.setColorAt(baseId, LIGHT_BASE);
      mesh.setColorAt(topId, block.flag >= 0 ? FLAG_TINT : LIGHT_COLORS[block.colorIndex]);
    });

    return { mesh, blocks, atlas, geoms };
  }, [gltf]);

  const disposeTimer = useRef(null);
  useEffect(() => {
    if (disposeTimer.current) {
      clearTimeout(disposeTimer.current);
      disposeTimer.current = null;
    }

    return () => {
      disposeTimer.current = setTimeout(() => {
        geoms.forEach((geometry) => geometry.dispose());
        mesh.material.dispose();
        mesh.dispose();
        atlas.dispose();
      }, 0);
    };
  }, [atlas, geoms, mesh]);

  const state = useRef({
    transitionStart: -10,
    baseTarget: LIGHT_BASE.clone(),
    topTargets: LIGHT_COLORS,
  });

  const tmp = useMemo(
    () => ({
      dummy: new Object3D(),
      color: new Color(),
      size: new Vector2(),
      center: new Vector2(),
      pointer: new Vector3(),
      camDir: new Vector3(),
      camPos: new Vector3(),
      ground: new Plane(new Vector3(0, 1, 0), 0),
      rayPlane: new Plane(new Vector3(0, 1, 0), 0),
      raycaster: new Raycaster(),
      noise: new SimplexNoise(),
    }),
    [],
  );

  const elapsedRef = useRef(0);
  const firstTheme = useRef(true);
  useEffect(() => {
    if (firstTheme.current) {
      firstTheme.current = false;
      return;
    }
    const s = state.current;
    s.transitionStart = elapsedRef.current;
    // remember current colours so the ripple can blend from them
    const c = new Color();
    s.from = new Float32Array(blocks.length * 6);
    for (let i = 0; i < blocks.length * 2; i++) mesh.getColorAt(i, c).toArray(s.from, i * 3);
    s.baseTarget.copy(theme === "dark" ? DARK_BASE : LIGHT_BASE);
    s.topTargets = theme === "dark" ? DARK_COLORS : LIGHT_COLORS;
  }, [theme, blocks, mesh]);

  useFrame(({ camera, pointer }, dt) => {
    const { dummy, color, size, center, camDir, camPos, ground, rayPlane, raycaster, noise } = tmp;
    const s = state.current;
    elapsedRef.current += dt;
    const elapsed = elapsedRef.current;

    // pointer on the ground plane, refreshed every frame so orbiting also moves it
    raycaster.setFromCamera(pointer, camera);
    raycaster.ray.intersectPlane(ground, tmp.pointer);

    const transitionTime = MathUtils.clamp((elapsed - s.transitionStart) / TRANSITION_DURATION, 0, 1);
    const echoTime = MathUtils.clamp((elapsed - s.transitionStart - 0.3) / TRANSITION_DURATION, 0, 1);
    const inTransition = transitionTime < 1;

    // ripple starts where the camera looks
    if (inTransition) {
      camera.getWorldDirection(camDir);
      rayPlane.constant = camera.position.y * 0.1;
      camPos.copy(camera.position);
      camPos.y -= 10;
      raycaster.set(camPos, camDir.normalize());
      raycaster.ray.intersectPlane(rayPlane, camDir);
    }

    const front = Math.pow(gain(transitionTime, 1.1), 0.9);
    const echoFront = gain(echoTime, 1.3);

    let from0 = 0;

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      const baseI = i * 2;
      const topI = baseI + 1;

      block.box.getSize(size);
      block.box.getCenter(center);

      const dx = center.x - tmp.pointer.x + mesh.position.x;
      const dz = center.y - tmp.pointer.z + mesh.position.z;
      const cFactor = MathUtils.clamp(1 - Math.sqrt(dx * dx + dz * dz) * 0.1, 0, 1);

      // two octaves of simplex noise, 0..1
      const nx = block.box.min.x * 0.1 * 0.05;
      const ny = (block.box.min.y + elapsed * 5) * 0.05;
      const n = (noise.noise(nx, ny) + 0.5 * noise.noise(nx * 2, ny * 2)) / 1.5;
      let targetHeight = (n * 0.5 + 0.5) * WAVES_AMPLITUDE + 1 + cFactor * 5;

      if (inTransition) {
        const ox = center.x - camDir.x - GRID_SIZE * 0.5;
        const oz = center.y - camDir.z - GRID_SIZE * 0.5;
        from0 = MathUtils.clamp((Math.sqrt(ox * ox + oz * oz) / GRID_SIZE) * 0.5, 0, 1);
        targetHeight += cubicPulse(front, 0.05, from0) * 10 + cubicPulse(echoFront, 0.025, from0) * 5;
      }

      // rises slower than it falls
      block.height = MathUtils.lerp(block.height, targetHeight, targetHeight >= block.height ? 0.1 : 0.3);

      dummy.rotation.y = block.rotation;
      dummy.position.set(center.x, 0, center.y);
      dummy.scale.set(size.x, block.height, size.y);
      dummy.updateMatrix();
      mesh.setMatrixAt(baseI, dummy.matrix);

      dummy.position.y += block.height;
      dummy.scale.set(size.x, 1, size.y);
      dummy.updateMatrix();
      mesh.setMatrixAt(topI, dummy.matrix);

      if (inTransition) {
        // bases change once the first ripple has passed, caps after the echo; flags keep their colours
        color.fromArray(s.from, baseI * 3).lerp(s.baseTarget, MathUtils.smoothstep(front, from0 - 0.05, from0 + 0.05));
        mesh.setColorAt(baseI, color);
        if (block.flag < 0) {
          color.fromArray(s.from, topI * 3).lerp(s.topTargets[block.colorIndex], MathUtils.smoothstep(echoFront, from0 - 0.025, from0 + 0.025));
          mesh.setColorAt(topI, color);
        }
      }
    }
  });

  return <primitive object={mesh} />;
}
