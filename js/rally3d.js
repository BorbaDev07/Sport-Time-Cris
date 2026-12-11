import * as THREE from "three";

const STAGE_ID = "rallyStage";
const CYCLE_SECONDS = 2.6;

/**
 * Interpolação suave entre 0 e 1 para evitar movimentos mecânicos/duros.
 */
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Gera textura procedural para a face da raquete com furos de beach tennis
 * e identidade visual distinta para esquerda (Athena) e direita (Macaw).
 */
function createRacketFaceTexture({ primaryColor, accentColor, holeColor, label }) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#141418";
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, primaryColor);
  grad.addColorStop(0.55, "#1b1b21");
  grad.addColorStop(1, accentColor);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  ctx.globalAlpha = 1;

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = holeColor;
  const rows = [
    { y: 120, xs: [215, 256, 297] },
    { y: 165, xs: [175, 220, 292, 337] },
    { y: 210, xs: [155, 205, 256, 307, 357] },
    { y: 256, xs: [150, 202, 310, 362] },
    { y: 302, xs: [155, 205, 256, 307, 357] },
    { y: 347, xs: [175, 220, 292, 337] },
    { y: 392, xs: [215, 256, 297] }
  ];

  for (const row of rows) {
    for (const x of row.xs) {
      ctx.beginPath();
      ctx.arc(x, row.y, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 258);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Gera textura da bolinha de beach tennis com costuras/faixas características.
 */
function createBallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffd400";
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 75);
  ctx.bezierCurveTo(170, 25, 340, 125, 512, 75);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 181);
  ctx.bezierCurveTo(170, 231, 340, 131, 512, 181);
  ctx.stroke();

  ctx.strokeStyle = "rgba(17, 17, 20, 0.25)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 82);
  ctx.bezierCurveTo(170, 32, 340, 132, 512, 82);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Monta uma raquete 3D com pivô (0,0,0) na base do cabo.
 */
function createRacketMesh({ primaryColor, accentColor, label }) {
  const pivot = new THREE.Group();

  const faceTex = createRacketFaceTexture({
    primaryColor,
    accentColor,
    holeColor: "#09090b",
    label
  });

  const gripGeo = new THREE.CylinderGeometry(0.11, 0.125, 1.05, 24);
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x1d1d22,
    roughness: 0.7,
    metalness: 0.1
  });
  const grip = new THREE.Mesh(gripGeo, gripMat);
  grip.position.set(0, 0.525, 0);
  pivot.add(grip);

  const collarGeo = new THREE.CylinderGeometry(0.13, 0.12, 0.1, 24);
  const collarMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.35,
    metalness: 0.3
  });
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.position.set(0, 1.06, 0);
  pivot.add(collar);

  const headGeo = new THREE.CylinderGeometry(0.82, 0.82, 0.11, 40);
  headGeo.rotateX(Math.PI / 2);
  headGeo.scale(0.92, 1.18, 1.0);

  const edgeMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.4,
    metalness: 0.25
  });

  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.45,
    metalness: 0.15
  });

  const head = new THREE.Mesh(headGeo, [edgeMat, faceMat, faceMat]);
  head.position.set(0, 1.96, 0);
  pivot.add(head);

  return pivot;
}

function createRallyScene(container) {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
  camera.position.set(0, 1.05, 6.85);
  camera.lookAt(0, 0.2, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const ambientLight = new THREE.AmbientLight(0xffffff, 1.45);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xfff7d6, 2.05);
  keyLight.position.set(3.2, 5.2, 4.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffd400, 0.85);
  rimLight.position.set(-4.0, 2.2, -3.0);
  scene.add(rimLight);

  const floorY = -1.35;

  const arenaGroup = new THREE.Group();
  arenaGroup.position.set(0, floorY, 0);

  const courtGeo = new THREE.CylinderGeometry(2.15, 2.15, 0.04, 48);
  const courtMat = new THREE.MeshStandardMaterial({
    color: 0xffd400,
    roughness: 0.75,
    metalness: 0.05,
    transparent: true,
    opacity: 0.18
  });
  arenaGroup.add(new THREE.Mesh(courtGeo, courtMat));

  const ringGeo = new THREE.RingGeometry(1.78, 1.85, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xd9a500,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.35
  });
  const courtRing = new THREE.Mesh(ringGeo, ringMat);
  courtRing.rotation.x = -Math.PI / 2;
  courtRing.position.y = 0.025;
  arenaGroup.add(courtRing);

  scene.add(arenaGroup);

  const leftBasePos = new THREE.Vector3(-1.55, -0.78, 0.25);
  const leftRacket = createRacketMesh({
    primaryColor: "#ffd400",
    accentColor: "#ff9f0a",
    label: "ATHENA"
  });
  leftRacket.position.copy(leftBasePos);
  scene.add(leftRacket);

  const rightBasePos = new THREE.Vector3(1.55, -0.78, -0.15);
  const rightRacket = createRacketMesh({
    primaryColor: "#ff9f0a",
    accentColor: "#ffd400",
    label: "MACAW"
  });
  rightRacket.position.copy(rightBasePos);
  scene.add(rightRacket);

  const ballTex = createBallTexture();
  const ballGeo = new THREE.SphereGeometry(0.19, 32, 32);
  const ballMat = new THREE.MeshStandardMaterial({
    map: ballTex,
    roughness: 0.55,
    metalness: 0.05
  });
  const ball = new THREE.Mesh(ballGeo, ballMat);
  scene.add(ball);

  const shadowGeo = new THREE.CircleGeometry(0.22, 28);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x16161a,
    transparent: true,
    opacity: 0.22
  });
  const ballShadow = new THREE.Mesh(shadowGeo, shadowMat);
  ballShadow.position.y = floorY + 0.03;
  scene.add(ballShadow);

  const leftHitPt = new THREE.Vector3(-1.05, 0.4, 0.35);
  const rightHitPt = new THREE.Vector3(1.05, 0.34, 0.15);

  function applyPoseAtPhase(p) {
    const lWindup = smoothstep(0.0, 0.10, p) * (1 - smoothstep(0.10, 0.15, p));
    const lHit = smoothstep(0.10, 0.15, p) * (1 - smoothstep(0.15, 0.28, p));

    leftRacket.position.set(
      leftBasePos.x - lWindup * 0.14 + lHit * 0.22,
      leftBasePos.y - lWindup * 0.08 + lHit * 0.10,
      leftBasePos.z + lHit * 0.14
    );
    leftRacket.rotation.set(
      0.16 - lWindup * 0.12 + lHit * 0.14,
      0.32 - lWindup * 0.35 + lHit * 0.55,
      -0.46 - lWindup * 0.22 + lHit * 0.48
    );

    const rWindup = smoothstep(0.48, 0.59, p) * (1 - smoothstep(0.59, 0.65, p));
    const rHit = smoothstep(0.59, 0.65, p) * (1 - smoothstep(0.65, 0.78, p));

    rightRacket.position.set(
      rightBasePos.x + rWindup * 0.14 - rHit * 0.22,
      rightBasePos.y - rWindup * 0.08 + rHit * 0.10,
      rightBasePos.z + rHit * 0.14
    );
    rightRacket.rotation.set(
      0.16 - rWindup * 0.12 + rHit * 0.14,
      -0.32 + rWindup * 0.35 - rHit * 0.55,
      0.46 + rWindup * 0.22 - rHit * 0.48
    );

    let bx = leftHitPt.x;
    let by = leftHitPt.y;
    let bz = leftHitPt.z;

    if (p < 0.14) {
      const t = smoothstep(0.0, 0.14, p);
      bx = leftHitPt.x - (1 - t) * 0.14;
      by = leftHitPt.y + Math.sin(t * Math.PI) * 0.06;
      bz = leftHitPt.z;
    } else if (p < 0.64) {
      const t = (p - 0.14) / 0.50;
      const arc = Math.sin(t * Math.PI);
      bx = THREE.MathUtils.lerp(leftHitPt.x, rightHitPt.x, t);
      by = THREE.MathUtils.lerp(leftHitPt.y, rightHitPt.y, t) + arc * 0.82;
      bz = THREE.MathUtils.lerp(leftHitPt.z, rightHitPt.z, t) + arc * 0.28;
    } else {
      const t = (p - 0.64) / 0.36;
      const arc = Math.sin(t * Math.PI);
      bx = THREE.MathUtils.lerp(rightHitPt.x, leftHitPt.x, t);
      by = THREE.MathUtils.lerp(rightHitPt.y, leftHitPt.y, t) + arc * 0.7;
      bz = THREE.MathUtils.lerp(rightHitPt.z, leftHitPt.z, t) + arc * 0.22;
    }

    ball.position.set(bx, by, bz);
    ball.rotation.x = p * Math.PI * 6;
    ball.rotation.y = p * Math.PI * 8;

    const heightAboveFloor = Math.max(0.1, by - floorY);
    const heightFactor = Math.max(0.45, Math.min(1, 1.4 / heightAboveFloor));
    ballShadow.position.x = bx;
    ballShadow.position.z = bz;
    ballShadow.scale.setScalar(0.55 + heightFactor * 0.45);
    shadowMat.opacity = 0.12 + heightFactor * 0.14;

    arenaGroup.rotation.y = Math.sin(p * Math.PI * 2) * 0.05;
  }

  function handleResize() {
    const nextW = Math.max(container.clientWidth, 1);
    const nextH = Math.max(container.clientHeight, 1);
    camera.aspect = nextW / nextH;
    camera.updateProjectionMatrix();
    renderer.setSize(nextW, nextH, false);
  }

  window.addEventListener("resize", handleResize);

  function cleanup() {
    window.removeEventListener("resize", handleResize);
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat.map) mat.map.dispose();
          mat.dispose();
        }
      }
    });
    renderer.dispose();
  }

  const reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion) {
    applyPoseAtPhase(0.32);
    renderer.render(scene, camera);
    return cleanup;
  }

  let animationFrameId = null;
  const clock = new THREE.Clock();

  function animate() {
    animationFrameId = requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();
    const phase = (elapsed % CYCLE_SECONDS) / CYCLE_SECONDS;

    applyPoseAtPhase(phase);
    renderer.render(scene, camera);
  }

  applyPoseAtPhase(0);
  renderer.render(scene, camera);
  animate();

  return () => {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
    }
    cleanup();
  };
}

function bootRally3D() {
  const stage = document.getElementById(STAGE_ID);
  if (!stage) return;
  createRallyScene(stage);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootRally3D, { once: true });
} else {
  bootRally3D();
}