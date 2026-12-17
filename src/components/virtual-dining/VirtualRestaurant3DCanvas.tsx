import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  Compass,
  Glasses,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import {
  clampPlayerPosition,
  computeSeatWorldTransform,
  findSeatById,
  getZoneCameraWaypoint,
} from '../../services/virtualDining/virtualDiningRules';
import type {
  DiningZoneId,
  LightingPreset,
  VirtualVenueLayout,
} from '../../services/virtualDining/virtualDiningTypes';
import {
  applySeatVisualState,
  buildFurnitureAndSeats,
  buildLuxuryRestaurantArchitecture,
  createProceduralTextures,
  getLightingRigConfig,
  type SeatMeshBundle,
} from './furnitureFactory';
import { MobileTouchJoystick } from './MobileTouchJoystick';

export type VirtualCameraMode = 'first_person' | 'orbit' | 'seat_preview';

export interface VirtualRestaurant3DCanvasProps {
  layout: VirtualVenueLayout;
  selectedSeatIds: string[];
  heldSeatIds?: string[];
  hoveredSeatId: string | null;
  activePreviewSeatId: string | null;
  activeZoneId?: DiningZoneId | null;
  zoneFocusNonce?: number;
  resetViewNonce?: number;
  showTouchJoystick?: boolean;
  cameraMode: VirtualCameraMode;
  onCameraModeChange: (mode: VirtualCameraMode) => void;
  onHoverSeat: (seatId: string | null) => void;
  onSelectSeat: (seatId: string) => void;
  onLightingPresetChange?: (preset: LightingPreset) => void;
  onFallbackTo2D?: () => void;
  onVrSessionChange?: (active: boolean) => void;
  vrComfortMode?: {
    locomotion: 'teleport' | 'smooth';
    seatedMode: boolean;
    comfortVignette: boolean;
    reducedMotion: boolean;
    speedMultiplier: number;
  };
  heightClassName?: string;
}

// Module-scoped reusable vectors & matrix to prevent GC inside render loop
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _tempMatrix = new THREE.Matrix4();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const VirtualRestaurant3DCanvas: React.FC<VirtualRestaurant3DCanvasProps> = ({
  layout,
  selectedSeatIds,
  heldSeatIds = [],
  hoveredSeatId,
  activePreviewSeatId,
  activeZoneId = null,
  zoneFocusNonce = 0,
  resetViewNonce = 0,
  showTouchJoystick = false,
  cameraMode,
  onCameraModeChange,
  onHoverSeat,
  onSelectSeat,
  onFallbackTo2D,
  onVrSessionChange,
  vrComfortMode = {
    locomotion: 'teleport',
    seatedMode: false,
    comfortVignette: true,
    reducedMotion: false,
    speedMultiplier: 1,
  },
  heightClassName = 'h-[540px] lg:h-[640px]',
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const [webglError, setWebglError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [vrSupported, setVrSupported] = useState(false);
  const [vrActive, setVrActive] = useState(false);
  const [vrStatusNote, setVrStatusNote] = useState<string | null>(null);

  // Refs keeping latest React state accessible without re-creating the WebGL context
  const selectedIdsRef = useRef<string[]>(selectedSeatIds);
  const heldIdsRef = useRef<string[]>(heldSeatIds);
  const hoveredIdRef = useRef<string | null>(hoveredSeatId);
  const cameraModeRef = useRef<VirtualCameraMode>(cameraMode);
  const layoutRef = useRef<VirtualVenueLayout>(layout);
  const vrComfortRef = useRef(vrComfortMode);
  const callbacksRef = useRef({ onHoverSeat, onSelectSeat, onCameraModeChange, onVrSessionChange });

  selectedIdsRef.current = selectedSeatIds;
  heldIdsRef.current = heldSeatIds;
  hoveredIdRef.current = hoveredSeatId;
  cameraModeRef.current = cameraMode;
  layoutRef.current = layout;
  vrComfortRef.current = vrComfortMode;
  callbacksRef.current = { onHoverSeat, onSelectSeat, onCameraModeChange, onVrSessionChange };

  // Mutable 3D engine handles
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    furnitureRoot: THREE.Group | null;
    seatBundles: SeatMeshBundle[];
    textures: ReturnType<typeof createProceduralTextures>;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    accentLight: THREE.PointLight;
    isSoftwareGl: boolean;
    yaw: number;
    pitch: number;
    playerPos: THREE.Vector3;
    transitionTargetPos: THREE.Vector3 | null;
    transitionTargetLook: THREE.Vector3 | null;
    transitionFinalYaw: number | null;
    transitionFinalPitch: number | null;
    requestRender: () => void;
    joyMove: { x: number; y: number };
    keys: Record<string, boolean>;
  } | null>(null);

  // WebXR capability probe (never shows an active Enter VR trigger on unsupported hardware)
  useEffect(() => {
    let mounted = true;
    const xr = (
      navigator as Navigator & { xr?: { isSessionSupported?: (m: string) => Promise<boolean> } }
    ).xr;
    if (!xr?.isSessionSupported) {
      setVrSupported(false);
      return;
    }
    xr.isSessionSupported('immersive-vr')
      .then((supported) => {
        if (mounted) setVrSupported(Boolean(supported));
      })
      .catch(() => {
        if (mounted) setVrSupported(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Main WebGL mount lifecycle (initialized once per mount)
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable on this device. Switch to the Architectural 2D Floor Plan.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(320, mount.clientWidth || 960);
    const height = Math.max(320, mount.clientHeight || 560);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const rig = getLightingRigConfig(layoutRef.current.lightingPreset);
    scene.background = new THREE.Color(rig.bgHex);
    scene.fog = new THREE.FogExp2(rig.fogHex, rig.fogDensity);

    // Studio environment reflections (PMREM + RoomEnvironment) on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 95);
    const startPlayerPos = new THREE.Vector3(0, 1.65, 6.2);
    camera.position.copy(startPlayerPos);
    camera.lookAt(0, 1.45, -6.0);

    // Balanced Architectural Lighting Rig (same core balance across GPU & SwiftShader)
    const hemiLight = new THREE.HemisphereLight(
      rig.hemiSkyHex,
      rig.hemiGroundHex,
      rig.hemiIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(rig.keyColorHex, rig.keyIntensity);
    keyLight.position.set(6, 11, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const accentLight = new THREE.PointLight(0xffd296, rig.accentIntensity, 24, 1.55);
    accentLight.position.set(-1.2, 3.85, -0.6);
    scene.add(accentLight);

    // Soft ceiling architectural RectAreaLight on hardware GPU only
    if (!isSoftwareGl) {
      try {
        RectAreaLightUniformsLib.init();
        const softCeilingLight = new THREE.RectAreaLight(0xffe6c4, 1.2, 7.5, 3.2);
        softCeilingLight.position.set(0, 4.95, -1.2);
        softCeilingLight.lookAt(0, 0, -1.2);
        scene.add(softCeilingLight);
      } catch {
        // gracefully skip if extension unavailable
      }
    }

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const archGroup = buildLuxuryRestaurantArchitecture(layoutRef.current, textures, isSoftwareGl);
    scene.add(archGroup);

    const built = buildFurnitureAndSeats(layoutRef.current, textures, isSoftwareGl);
    scene.add(built.group);

    // OrbitControls (enabled in 'orbit' mode, disabled during first-person walk)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 2.4;
    controls.maxDistance = 18;
    controls.target.set(0, 0.85, -1.5);
    controls.enabled = cameraModeRef.current === 'orbit';

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const engineState = {
      renderer,
      scene,
      camera,
      controls,
      furnitureRoot: built.group as THREE.Group | null,
      seatBundles: built.seatBundles,
      textures,
      hemiLight,
      keyLight,
      accentLight,
      isSoftwareGl,
      yaw: 0,
      pitch: -0.04,
      playerPos: startPlayerPos.clone(),
      transitionTargetPos: null as THREE.Vector3 | null,
      transitionTargetLook: null as THREE.Vector3 | null,
      transitionFinalYaw: null as number | null,
      transitionFinalPitch: null as number | null,
      requestRender: () => {},
      joyMove: { x: 0, y: 0 },
      keys: {} as Record<string, boolean>,
    };

    // WebXR Controller ray interaction for headset trigger seat selection
    const xrRaycaster = new THREE.Raycaster();
    const xrController = renderer.xr.getController(0);
    const laserGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -6),
    ]);
    const laserLine = new THREE.Line(
      laserGeom,
      new THREE.LineBasicMaterial({ color: 0xe5c185, transparent: true, opacity: 0.7 })
    );
    xrController.add(laserLine);
    xrController.addEventListener('select', () => {
      _tempMatrix.identity().extractRotation(xrController.matrixWorld);
      xrRaycaster.ray.origin.setFromMatrixPosition(xrController.matrixWorld);
      xrRaycaster.ray.direction.set(0, 0, -1).applyMatrix4(_tempMatrix);
      const hitMeshes = engineState.seatBundles.map((b) => b.hitMesh);
      const hits = xrRaycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const seatId = hits[0].object.userData.seatId as string | undefined;
        if (seatId) callbacksRef.current.onSelectSeat(seatId);
      }
    });
    scene.add(xrController);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function stepAndRender() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      let needsNextFrame = false;

      // 1. Handle First-Person WASD / Arrow / Mobile Touch Joystick walking
      if (cameraModeRef.current === 'first_person') {
        const k = engineState.keys;
        const moveZ =
          (k.KeyW || k.ArrowUp ? 1 : 0) -
          (k.KeyS || k.ArrowDown ? 1 : 0) -
          engineState.joyMove.y;
        const moveX =
          (k.KeyD || k.ArrowRight ? 1 : 0) -
          (k.KeyA || k.ArrowLeft ? 1 : 0) +
          engineState.joyMove.x;

        if (Math.abs(moveZ) > 0.01 || Math.abs(moveX) > 0.01) {
          engineState.transitionTargetPos = null;
          engineState.transitionTargetLook = null;
          engineState.transitionFinalYaw = null;
          engineState.transitionFinalPitch = null;
          const speed = 3.4 * (vrComfortRef.current.speedMultiplier || 1);
          _forward.set(-Math.sin(engineState.yaw), 0, -Math.cos(engineState.yaw)).normalize();
          _right.crossVectors(_forward, _upAxis).normalize();
          _moveDir
            .set(0, 0, 0)
            .addScaledVector(_forward, moveZ)
            .addScaledVector(_right, moveX);
          if (_moveDir.lengthSq() > 1) _moveDir.normalize();

          const nextX = engineState.playerPos.x + _moveDir.x * speed * dt;
          const nextZ = engineState.playerPos.z + _moveDir.z * speed * dt;
          const clamped = clampPlayerPosition(
            nextX,
            nextZ,
            layoutRef.current.roomWidth,
            layoutRef.current.roomDepth,
            layoutRef.current.furniture
          );
          engineState.playerPos.set(
            clamped.x,
            vrComfortRef.current.seatedMode ? 1.25 : 1.65,
            clamped.z
          );
          needsNextFrame = true;
        }

        if (!engineState.transitionTargetPos) {
          camera.position.copy(engineState.playerPos);
          const lookX =
            camera.position.x - Math.sin(engineState.yaw) * Math.cos(engineState.pitch);
          const lookY = camera.position.y + Math.sin(engineState.pitch);
          const lookZ =
            camera.position.z - Math.cos(engineState.yaw) * Math.cos(engineState.pitch);
          camera.lookAt(lookX, lookY, lookZ);
        }
      }

      // 2. Smooth exponential camera transition (Zone Waypoint, Orbit, or Seated Preview)
      if (engineState.transitionTargetPos && engineState.transitionTargetLook) {
        const lambda = vrComfortRef.current.reducedMotion ? 24 : 7.5;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          engineState.transitionTargetPos.x,
          lambda,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          engineState.transitionTargetPos.y,
          lambda,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          engineState.transitionTargetPos.z,
          lambda,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          engineState.transitionTargetLook.x,
          lambda,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          engineState.transitionTargetLook.y,
          lambda,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          engineState.transitionTargetLook.z,
          lambda,
          dt
        );
        camera.lookAt(controls.target);

        const distPos = camera.position.distanceTo(engineState.transitionTargetPos);
        const distLook = controls.target.distanceTo(engineState.transitionTargetLook);
        if (distPos < 0.04 && distLook < 0.04) {
          camera.position.copy(engineState.transitionTargetPos);
          controls.target.copy(engineState.transitionTargetLook);
          camera.lookAt(controls.target);
          if (engineState.transitionFinalYaw !== null && engineState.transitionFinalPitch !== null) {
            engineState.playerPos.copy(engineState.transitionTargetPos);
            engineState.yaw = engineState.transitionFinalYaw;
            engineState.pitch = engineState.transitionFinalPitch;
          }
          engineState.transitionTargetPos = null;
          engineState.transitionTargetLook = null;
          engineState.transitionFinalYaw = null;
          engineState.transitionFinalPitch = null;
        } else {
          needsNextFrame = true;
        }
      } else if (cameraModeRef.current === 'orbit') {
        controls.update();
      }

      renderer.render(scene, camera);

      const done = () => {
        if (disposed) return;
        renderBusy = false;
        if (renderDirty || needsNextFrame) {
          requestRender();
        }
      };

      if (isSoftwareGl) afterDraw(done);
      else done();
    }

    function requestRender() {
      if (disposed) return;
      if (renderer.xr.isPresenting) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      renderDirty = false;
      lastTime = performance.now();
      frameId = requestAnimationFrame(stepAndRender);
    }

    engineState.requestRender = requestRender;
    engineRef.current = engineState;

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      engineState.transitionTargetPos = null;
      engineState.transitionTargetLook = null;
    });

    // Raycaster & First-Person Look / Individual Seat Click Selection
    const raycaster = new THREE.Raycaster();
    let draggingLook = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastLookPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const getHitSeatId = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_mouseNdc, camera);
      const hitMeshes = engineState.seatBundles.map((b) => b.hitMesh);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.seatId as string) ?? null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastLookPos = { x: e.clientX, y: e.clientY };
      if (cameraModeRef.current === 'first_person') {
        draggingLook = true;
        engineState.transitionTargetPos = null;
        engineState.transitionTargetLook = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (draggingLook && cameraModeRef.current === 'first_person') {
        const dx = e.clientX - lastLookPos.x;
        const dy = e.clientY - lastLookPos.y;
        lastLookPos = { x: e.clientX, y: e.clientY };
        engineState.yaw += dx * 0.0045;
        engineState.pitch = THREE.MathUtils.clamp(
          engineState.pitch - dy * 0.0035,
          -0.62,
          0.52
        );
        requestRender();
        return;
      }

      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;
      const hitId = getHitSeatId(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hitId
        ? 'pointer'
        : cameraModeRef.current === 'first_person'
        ? 'grab'
        : 'default';
      if (hitId !== hoveredIdRef.current) {
        callbacksRef.current.onHoverSeat(hitId);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      draggingLook = false;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist < 8) {
        const hitId = getHitSeatId(e.clientX, e.clientY);
        if (hitId) {
          callbacksRef.current.onSelectSeat(hitId);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (cameraModeRef.current === 'first_person' || cameraModeRef.current === 'seat_preview') {
        e.preventDefault();
        camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.03, 36, 74);
        camera.updateProjectionMatrix();
        requestRender();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        engineState.keys[e.code] = true;
        if (cameraModeRef.current !== 'first_person') {
          callbacksRef.current.onCameraModeChange('first_person');
        }
        requestRender();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineState.keys[e.code] = false;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context paused. Use the Architectural 2D Floor Plan or reload.');
    };

    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };

    const resizeObserver = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = Math.max(300, mount.clientWidth);
      const h = Math.max(300, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(mount);

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);

      controls.dispose();
      textures.dispose();
      envTarget.dispose();
      laserGeom.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync furniture layout & lighting changes without tearing down WebGL context
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const rig = getLightingRigConfig(layout.lightingPreset);
    eng.scene.background = new THREE.Color(rig.bgHex);
    eng.scene.fog = new THREE.FogExp2(rig.fogHex, rig.fogDensity);
    eng.hemiLight.color.setHex(rig.hemiSkyHex);
    eng.hemiLight.groundColor.setHex(rig.hemiGroundHex);
    eng.hemiLight.intensity = rig.hemiIntensity;
    eng.keyLight.color.setHex(rig.keyColorHex);
    eng.keyLight.intensity = rig.keyIntensity;
    eng.accentLight.intensity = rig.accentIntensity;

    if (eng.furnitureRoot) {
      eng.scene.remove(eng.furnitureRoot);
      eng.furnitureRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
    }

    const rebuilt = buildFurnitureAndSeats(layout, eng.textures, eng.isSoftwareGl);
    eng.furnitureRoot = rebuilt.group;
    eng.seatBundles = rebuilt.seatBundles;
    eng.scene.add(rebuilt.group);

    for (const bundle of eng.seatBundles) {
      applySeatVisualState(
        bundle,
        selectedIdsRef.current.includes(bundle.seatId),
        hoveredIdRef.current === bundle.seatId,
        heldIdsRef.current.includes(bundle.seatId)
      );
    }

    eng.requestRender();
  }, [layout]);

  // Sync seat selection, hover, and held-by-other-guest conflict highlights
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    for (const bundle of eng.seatBundles) {
      applySeatVisualState(
        bundle,
        selectedSeatIds.includes(bundle.seatId),
        hoveredSeatId === bundle.seatId,
        heldSeatIds.includes(bundle.seatId)
      );
    }
    eng.requestRender();
  }, [selectedSeatIds, hoveredSeatId, heldSeatIds]);

  // Sync camera mode & Seated View transitions
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    if (cameraMode === 'orbit') {
      eng.controls.enabled = true;
      _targetPos.set(0, 9.6, 11.2);
      _targetLook.set(0, 0.7, -1.6);
      eng.transitionTargetPos = _targetPos.clone();
      eng.transitionTargetLook = _targetLook.clone();
      eng.transitionFinalYaw = null;
      eng.transitionFinalPitch = null;
    } else if (cameraMode === 'seat_preview' && activePreviewSeatId) {
      eng.controls.enabled = false;
      const found = findSeatById(layout, activePreviewSeatId);
      if (found) {
        const tf = computeSeatWorldTransform(found.furniture, found.seat);
        eng.transitionTargetPos = new THREE.Vector3(...tf.eyePosition);
        eng.transitionTargetLook = new THREE.Vector3(...tf.lookAtTarget);
        eng.transitionFinalYaw = null;
        eng.transitionFinalPitch = null;
      }
    } else {
      eng.controls.enabled = false;
      eng.playerPos.y = vrComfortMode.seatedMode ? 1.25 : 1.65;
    }

    eng.requestRender();
  }, [cameraMode, activePreviewSeatId, layout, vrComfortMode.seatedMode]);

  // Smooth Zone Camera Glide when clicking a zone in the collapsible Left Zone Selector
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !activeZoneId || zoneFocusNonce === 0) return;
    const zone = layout.zones.find((z) => z.id === activeZoneId);
    if (!zone) return;

    const waypoint = getZoneCameraWaypoint(zone, layout.roomWidth, layout.roomDepth);
    eng.controls.enabled = false;
    eng.transitionTargetPos = new THREE.Vector3(
      waypoint.position[0],
      vrComfortRef.current.seatedMode ? 1.25 : waypoint.position[1],
      waypoint.position[2]
    );
    eng.transitionTargetLook = new THREE.Vector3(...waypoint.lookAt);
    eng.transitionFinalYaw = waypoint.yaw;
    eng.transitionFinalPitch = waypoint.pitch;
    eng.requestRender();
  }, [activeZoneId, zoneFocusNonce, layout]);

  const handleRecenter = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.transitionTargetPos = null;
    eng.transitionTargetLook = null;
    eng.playerPos.set(0, vrComfortRef.current.seatedMode ? 1.25 : 1.65, 6.2);
    eng.yaw = 0;
    eng.pitch = -0.04;
    eng.camera.fov = 56;
    eng.camera.updateProjectionMatrix();
    onCameraModeChange('first_person');
    eng.requestRender();
  }, [onCameraModeChange]);

  // External Reset View trigger from bottom control dock
  useEffect(() => {
    if (resetViewNonce > 0) {
      handleRecenter();
    }
  }, [resetViewNonce, handleRecenter]);

  const handleToggleFullscreen = useCallback(async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be restricted inside preview iframe
    }
  }, []);

  const handleEnterOrExitVR = useCallback(async () => {
    const eng = engineRef.current;
    if (!eng || !vrSupported) return;

    const xr = (
      navigator as Navigator & {
        xr?: {
          requestSession: (mode: string, opts?: Record<string, unknown>) => Promise<XRSession>;
        };
      }
    ).xr;
    if (!xr) return;

    if (vrActive) {
      const currentSession = eng.renderer.xr.getSession();
      await currentSession?.end();
      eng.renderer.setAnimationLoop(null);
      setVrActive(false);
      callbacksRef.current.onVrSessionChange?.(false);
      setVrStatusNote('Exited WebXR session cleanly.');
      eng.requestRender();
      return;
    }

    try {
      const session = await xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor'],
      });
      eng.renderer.xr.enabled = true;
      await eng.renderer.xr.setSession(session);
      eng.renderer.setAnimationLoop(() => {
        eng.renderer.render(eng.scene, eng.camera);
      });
      setVrActive(true);
      callbacksRef.current.onVrSessionChange?.(true);
      setVrStatusNote('Immersive WebXR active — point controller at any chair and squeeze trigger.');
      session.addEventListener('end', () => {
        eng.renderer.setAnimationLoop(null);
        eng.renderer.xr.enabled = false;
        setVrActive(false);
        callbacksRef.current.onVrSessionChange?.(false);
        eng.requestRender();
      });
    } catch {
      setVrStatusNote('Unable to start WebXR session on this headset.');
    }
  }, [vrActive, vrSupported]);

  const handleJoystickVector = useCallback(
    (dx: number, dy: number) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.joyMove = { x: dx, y: dy };
      if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) {
        if (cameraModeRef.current !== 'first_person') {
          onCameraModeChange('first_person');
        }
        eng.requestRender();
      }
    },
    [onCameraModeChange]
  );

  const handleTurnYaw = useCallback(
    (deltaRad: number) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (cameraModeRef.current !== 'first_person') {
        onCameraModeChange('first_person');
      }
      eng.transitionTargetPos = null;
      eng.transitionTargetLook = null;
      eng.yaw += deltaRad;
      eng.requestRender();
    },
    [onCameraModeChange]
  );

  return (
    <div
      ref={wrapperRef}
      data-testid="virtual-restaurant-3d-viewport"
      className={`relative w-full ${heightClassName} rounded-3xl overflow-hidden bg-[#18120F] border border-[#6F4E37]/25 shadow-[0_24px_65px_rgba(24,18,15,0.28)] select-none`}
    >
      {/* Isolated WebGL Mount Target */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Optional VR / Movement Comfort Vignette */}
      {vrComfortMode.comfortVignette && cameraMode === 'first_person' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, transparent 70%, rgba(16, 12, 10, 0.34) 100%)',
          }}
        />
      )}

      {/* Graceful WebGL Unavailable Fallback */}
      {webglError && (
        <div
          data-testid="webgl-fallback-panel"
          className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-[#1D1612] text-[#F4F1F8] space-y-3"
        >
          <Compass className="h-9 w-9 text-[#E5C185]" />
          <p className="text-base font-extrabold">Interactive 3D Viewport Unavailable</p>
          <p className="text-xs text-[#E5E4E2]/80 max-w-md">{webglError}</p>
          {onFallbackTo2D && (
            <button
              type="button"
              onClick={onFallbackTo2D}
              className="px-4 py-2 rounded-xl bg-[#6F4E37] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5" />
              Open Architectural 2D Floor Plan
            </button>
          )}
        </div>
      )}

      {/* Minimal Top-Right Viewport Utilities (Zero Center Occlusion, No backdrop-filter) */}
      <div className="absolute top-3.5 inset-x-3.5 z-10 flex items-start justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-col items-start gap-1.5 min-w-0">
          <div className="px-3.5 py-1.5 rounded-2xl bg-[#16110F]/92 border border-[#E6E0F0]/22 shadow-[0_10px_24px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(217,190,150,0.22)] text-white text-[11px] font-bold flex items-center gap-2">
            <span className="text-[#D9BE96]">
              {cameraMode === 'seat_preview'
                ? 'Seated Sightline (1.18m)'
                : cameraMode === 'orbit'
                ? 'Architectural Orbit'
                : vrComfortMode.seatedMode
                ? 'Seated Walk (1.25m)'
                : 'First-Person Walk (1.65m)'}
            </span>
            <span className="hidden md:inline text-white/40" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline text-[#E5E4E2]/80 font-medium capitalize">
              {layout.lightingPreset.replace(/_/g, ' ')}
            </span>
          </div>
          {vrStatusNote && (
            <div className="px-3 py-1.5 rounded-xl bg-[#2A1E17]/95 border border-[#D9BE96]/35 text-[11px] text-[#F4F1F8]">
              {vrStatusNote}
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          {vrSupported && (
            <button
              type="button"
              onClick={handleEnterOrExitVR}
              data-testid="enter-webxr-vr-btn"
              className="h-9 px-3 rounded-xl bg-[#D9BE96] hover:bg-[#E5CCA6] text-[#1A1310] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Glasses className="h-3.5 w-3.5" />
              <span>{vrActive ? 'Exit VR' : 'Enter VR'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRecenter}
            title="Reset camera view"
            className="h-9 px-2.5 rounded-xl bg-[#16110F]/92 hover:bg-[#2A201B] border border-[#E6E0F0]/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#D9BE96]" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen 3D view'}
            className="h-9 w-9 rounded-xl bg-[#16110F]/92 hover:bg-[#2A201B] border border-[#E6E0F0]/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Touch Virtual Joystick (visible automatically on small screens or when toggled on) */}
      <div
        className={`absolute bottom-4 left-4 z-10 ${
          showTouchJoystick ? 'block' : 'block md:hidden'
        }`}
      >
        <MobileTouchJoystick
          onVectorChange={handleJoystickVector}
          onTurnYaw={handleTurnYaw}
        />
      </div>

      {/* Subtle bottom-right navigation hint on desktop */}
      <div className="hidden md:flex absolute bottom-3.5 right-3.5 z-10 px-3.5 py-1.5 rounded-2xl bg-[#16110F]/92 border border-[#E6E0F0]/20 text-[11px] text-[#E5E4E2]/85 pointer-events-none">
        WASD / Arrows Move · Drag to Look · Click Chair to Select
      </div>
    </div>
  );
};

export default VirtualRestaurant3DCanvas;
