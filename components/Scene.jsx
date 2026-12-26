"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { UltraHDRLoader } from "three/examples/jsm/loaders/UltraHDRLoader.js";
import {
  ACESFilmicToneMapping,
  EquirectangularReflectionMapping,
  FloatType,
  MathUtils,
  Mesh,
  MeshStandardNodeMaterial,
  Plane,
  PlaneGeometry,
  Raycaster,
  RenderPipeline,
  Vector3,
  WebGPURenderer,
} from "three/webgpu";
import { clamp, mrt, normalView, output, pass, screenUV, uniform } from "three/tsl";
import { ao } from "three/examples/jsm/tsl/display/GTAONode.js";
import { dof } from "three/examples/jsm/tsl/display/DepthOfFieldNode.js";
import { fxaa } from "three/examples/jsm/tsl/display/FXAANode.js";
import Blocks, { GRID_SIZE } from "./Blocks";

// camera starts at an angle where the light grazes the blocks
const CAM_ANGLE = (-Math.PI * 2) / 3;
const CAM_DIST = 100;
const FIT_OFFSET = new Vector3(Math.cos(CAM_ANGLE), 0, Math.sin(CAM_ANGLE)).multiplyScalar(10);
const CAM_POSITION = new Vector3(Math.cos(CAM_ANGLE) * CAM_DIST, 55, Math.sin(CAM_ANGLE) * CAM_DIST).add(FIT_OFFSET);

function Environment() {
  const scene = useThree((s) => s.scene);
  const texture = useLoader(UltraHDRLoader, "/assets/ultrahdr/rustig_koppie_puresky_2k.jpg", (loader) => loader.setDataType(FloatType));

  const ground = useMemo(() => {
    const geometry = new PlaneGeometry(GRID_SIZE, GRID_SIZE);
    geometry.rotateX(-Math.PI * 0.5);
    return new Mesh(geometry, new MeshStandardNodeMaterial({ color: 0x333333 }));
  }, []);

  useEffect(() => {
    texture.mapping = EquirectangularReflectionMapping;
    scene.background = texture;
    scene.environment = texture;
  }, [scene, texture]);

  return <primitive object={ground} />;
}

// scene (colour + normals) → ambient occlusion → depth of field with a fake autofocus → vignette → FXAA
function Post({ onReady }) {
  const { gl, scene, camera } = useThree();

  const { pipeline, focus, focalLength } = useMemo(() => {
    const focus = uniform(32);
    const focalLength = uniform(20);

    const scenePass = pass(scene, camera);
    scenePass.setMRT(mrt({ output, normal: normalView }));
    const color = scenePass.getTextureNode("output");
    const normal = scenePass.getTextureNode("normal");
    const depth = scenePass.getTextureNode("depth");

    const aoPass = ao(depth, normal, camera);
    aoPass.distanceExponent.value = 1;
    aoPass.distanceFallOff.value = 0.1;
    aoPass.radius.value = 1;
    aoPass.scale.value = 1.5;
    aoPass.thickness.value = 1;

    const withAO = aoPass.getTextureNode().r.mul(color);
    const dofPass = dof(withAO, scenePass.getViewZNode(), focus, focalLength, 1);
    const vignette = clamp(screenUV.sub(0.5).length().mul(1.2), 0, 1).oneMinus().pow(0.5);

    const pipeline = new RenderPipeline(gl);
    pipeline.outputNode = fxaa(dofPass.mul(vignette));
    return { pipeline, focus, focalLength };
  }, [gl, scene, camera]);

  useEffect(() => () => pipeline.dispose(), [pipeline]);

  const af = useRef({ dist: 50, vel: 0, dir: new Vector3(), plane: new Plane(new Vector3(0, 1, 0), 0), raycaster: new Raycaster(), ready: false });

  // priority 1 takes over rendering from R3F
  useFrame((_, dt) => {
    const a = af.current;
    camera.getWorldDirection(a.dir);
    a.plane.constant = camera.position.y * 0.1;
    a.raycaster.set(camera.position, a.dir.normalize());
    a.raycaster.ray.intersectPlane(a.plane, a.dir);
    const target = a.dir.sub(camera.position).length();

    if (!a.ready) {
      // start already in focus
      a.dist = target;
      focus.value = target * 0.85;
      focalLength.value = target * 0.4;
    } else if (dt > 0) {
      a.vel = MathUtils.lerp(a.vel, (target - a.dist) / dt, 0.05);
      a.dist += a.vel * dt;
    }
    focus.value = MathUtils.lerp(focus.value, a.dist * 0.85, 0.05);
    focalLength.value = MathUtils.lerp(focalLength.value, a.dist * 0.4, 0.025);

    pipeline.render();

    if (!a.ready) {
      a.ready = true;
      onReady?.();
    }
  }, 1);

  return null;
}

async function createRenderer(props) {
  const renderer = new WebGPURenderer({ ...props, antialias: true });
  await renderer.init();
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  return renderer;
}

export default function Scene({ theme, onReady }) {
  return (
    <Canvas
      className="scene"
      dpr={1}
      gl={createRenderer}
      camera={{ fov: 20, near: 0.1, far: 500, position: CAM_POSITION.toArray() }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.9;
      }}
    >
      <Suspense fallback={null}>
        <Environment />
        <Blocks theme={theme} />
        <Post onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
