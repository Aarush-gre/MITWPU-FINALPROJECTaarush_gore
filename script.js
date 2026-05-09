import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

console.log("Three.js initialized");

// --- 1. CORE SETUP ---
const canvasContainer = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050510);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.z = 120; // Exact required camera position

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
canvasContainer.appendChild(renderer.domElement);

// Post-Processing (Bloom)
const renderScene = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
bloomPass.threshold = 0;
bloomPass.strength = 1.5;
bloomPass.radius = 0.5;

const composer = new EffectComposer(renderer);
composer.addPass(renderScene);
composer.addPass(bloomPass);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// --- 2. PARTICLE ENGINE ---
const PARTICLE_COUNT = 15000; // Required count
console.log(`Particle count: ${PARTICLE_COUNT}`);

const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(PARTICLE_COUNT * 3);
const targets = new Float32Array(PARTICLE_COUNT * 3);
const colors = new Float32Array(PARTICLE_COUNT * 3);
const targetColors = new Float32Array(PARTICLE_COUNT * 3);
const velocities = new Float32Array(PARTICLE_COUNT * 3);

// Initialize arrays
for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    // Start with a simple sphere so they are immediately visible
    const r = 50 * Math.cbrt(Math.random());
    const theta = Math.random() * 2 * Math.PI;
    const phi = Math.acos(2 * Math.random() - 1);
    
    positions[i3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i3+1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i3+2] = r * Math.cos(phi);
    
    targets[i3] = positions[i3];
    targets[i3+1] = positions[i3+1];
    targets[i3+2] = positions[i3+2];

    colors[i3] = 1.0;
    colors[i3+1] = 1.0;
    colors[i3+2] = 1.0;
    
    targetColors[i3] = 1.0;
    targetColors[i3+1] = 1.0;
    targetColors[i3+2] = 1.0;

    velocities[i3] = velocities[i3+1] = velocities[i3+2] = 0;
}

geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

// REQUIRED MATERIAL
const material = new THREE.PointsMaterial({
    size: 1.0, // Between 0.5 and 2
    transparent: true,
    opacity: 0.9,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

// REQUIRED ADDITION
const particles = new THREE.Points(geometry, material);
scene.add(particles);

// --- 3. MODES & MATH ---
let currentMode = 1;
const LERP_FACTOR = 0.05;

function setMode(mode) {
    currentMode = mode;
    console.log(`Current mode: ${mode}`);
    
    document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-mode="${mode}"]`)?.classList.add('active');

    const audioMode = document.getElementById('sfx-mode');
    if (audioMode) { audioMode.currentTime = 0; audioMode.play().catch(()=>{}); }

    const tgt = targets;
    const tc = targetColors;
    
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        let x, y, z, r, g, b;

        switch(mode) {
            case 1: // Moon (Sphere with craters)
                const radius1 = 40;
                const theta1 = Math.random() * 2 * Math.PI;
                const phi1 = Math.acos(2 * Math.random() - 1);
                const noise1 = Math.sin(theta1*8) * Math.cos(phi1*8) * 3;
                x = (radius1 + noise1) * Math.sin(phi1) * Math.cos(theta1);
                y = (radius1 + noise1) * Math.sin(phi1) * Math.sin(theta1);
                z = (radius1 + noise1) * Math.cos(phi1);
                r = 0.6; g = 0.7; b = 0.8;
                break;
            case 2: // Stars
                x = (Math.random() - 0.5) * 400;
                y = (Math.random() - 0.5) * 400;
                z = (Math.random() - 0.5) * 400;
                r = 1.0; g = 1.0; b = 1.0;
                break;
            case 3: // Fireworks
                const r3 = 50 * (0.8 + Math.random()*0.2);
                const t3 = Math.random() * 2 * Math.PI;
                const p3 = Math.acos(2 * Math.random() - 1);
                // Set current position to center for explosion effect
                positions[i3] = 0; positions[i3+1] = -20; positions[i3+2] = 0;
                x = r3 * Math.sin(p3) * Math.cos(t3);
                y = r3 * Math.sin(p3) * Math.sin(t3);
                z = r3 * Math.cos(p3);
                r = 1.0; g = Math.random(); b = 0.0;
                break;
            case 4: // Galaxy
                const maxRadius = 80;
                const rad4 = Math.random() * maxRadius;
                const branchAngle = (i % 3) / 3 * Math.PI * 2;
                const spin = rad4 * 0.1;
                const offset = Math.pow(Math.random(), 2) * (maxRadius - rad4) * 0.2;
                const randA = Math.random() * Math.PI * 2;
                x = Math.cos(branchAngle + spin) * rad4 + Math.cos(randA)*offset;
                z = Math.sin(branchAngle + spin) * rad4 + Math.sin(randA)*offset;
                y = (Math.random() - 0.5) * 10;
                r = 0.4; g = 0.0; b = 1.0;
                if (rad4 < 20) { r = 1.0; g = 0.8; b = 0.2; } // Core
                break;
            case 5: // Nebula
                const clX = Math.sin(i % 5) * 30;
                const clY = Math.cos((i % 5)*2) * 30;
                const clZ = Math.sin((i % 5)*3) * 30;
                const nr = Math.random() * 20;
                const nt = Math.random() * Math.PI * 2;
                const np = Math.acos(2 * Math.random() - 1);
                x = clX + nr * Math.sin(np) * Math.cos(nt);
                y = clY + nr * Math.sin(np) * Math.sin(nt);
                z = clZ + nr * Math.cos(np);
                const isPink = Math.random() > 0.5;
                r = isPink ? 1.0 : 0.0;
                g = isPink ? 0.0 : 1.0;
                b = 1.0;
                break;
            case 6: // Black Hole
                const bhRad = 10 + Math.random() * 60;
                const bhAng = Math.random() * Math.PI * 2;
                if (Math.random() > 0.15) { // Disk
                    x = Math.cos(bhAng) * bhRad;
                    z = Math.sin(bhAng) * bhRad;
                    y = (Math.random() - 0.5) * (1 / bhRad) * 40;
                } else { // Jets
                    x = (Math.random() - 0.5) * 4;
                    z = (Math.random() - 0.5) * 4;
                    y = (Math.random() - 0.5) * 150;
                }
                const d = Math.sqrt(x*x + y*y + z*z);
                const intensity = Math.max(0, 1 - (d / 80));
                r = 1.0 * intensity; g = 0.3 * intensity; b = 0.0;
                break;
            case 7: // Abstract Wave
                const cols = Math.sqrt(PARTICLE_COUNT);
                const u = (i % cols) / cols;
                const v = Math.floor(i / cols) / cols;
                x = (u - 0.5) * 120;
                z = (v - 0.5) * 120;
                y = Math.sin(u * Math.PI * 10) * 10 + Math.cos(v * Math.PI * 10) * 10;
                r = 0.0; g = 1.0; b = 0.8;
                break;
        }

        tgt[i3] = x; tgt[i3+1] = y; tgt[i3+2] = z;
        tc[i3] = r; tc[i3+1] = g; tc[i3+2] = b;
    }
}

// --- 4. INTERACTIONS ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2(-999, -999);
const mousePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const worldMouse = new THREE.Vector3();
let isMouseDown = false;

window.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    raycaster.ray.intersectPlane(mousePlane, worldMouse);
});

window.addEventListener('mousedown', (e) => {
    if(e.target.closest('#ui-panel')) return;
    isMouseDown = true;
    const audioBurst = document.getElementById('sfx-burst');
    if (audioBurst) { audioBurst.currentTime = 0; audioBurst.play().catch(()=>{}); }
    
    // Explosion burst impulse
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const dx = positions[i3] - worldMouse.x;
        const dy = positions[i3+1] - worldMouse.y;
        const dz = positions[i3+2] - worldMouse.z;
        const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
        if (dist < 30) {
            const force = (30 - dist) * 1.5;
            velocities[i3] += (dx/dist) * force;
            velocities[i3+1] += (dy/dist) * force;
            velocities[i3+2] += (dz/dist) * force;
        }
    }
});
window.addEventListener('mouseup', () => isMouseDown = false);

window.addEventListener('wheel', (e) => {
    bloomPass.strength += e.deltaY * -0.005;
    bloomPass.strength = Math.max(0, Math.min(bloomPass.strength, 3));
    document.getElementById('intensity-slider').value = bloomPass.strength;
});
document.getElementById('intensity-slider').addEventListener('input', (e) => {
    bloomPass.strength = parseFloat(e.target.value);
});

// UI Buttons
document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setMode(parseInt(btn.dataset.mode)));
});
document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
});
document.getElementById('btn-reset').addEventListener('click', () => {
    setMode(currentMode);
    camera.position.set(0, 0, 120);
    controls.target.set(0,0,0);
});

let audioPlaying = false;
document.getElementById('btn-audio').addEventListener('click', (e) => {
    const bgm = document.getElementById('bgm');
    if (!bgm) return;
    audioPlaying = !audioPlaying;
    if (audioPlaying) { bgm.play(); e.target.classList.add('active'); }
    else { bgm.pause(); e.target.classList.remove('active'); }
});

window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '7') setMode(parseInt(e.key));
    else if (e.key === ' ') document.getElementById('btn-reset').click();
    else if (e.key.toLowerCase() === 'f') document.getElementById('btn-fullscreen').click();
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
});

// --- 5. ANIMATION LOOP ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate); // REQUIRED
    
    const dt = clock.getDelta();
    controls.update();

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        
        // Apply velocity physics
        positions[i3] += velocities[i3];
        positions[i3+1] += velocities[i3+1];
        positions[i3+2] += velocities[i3+2];
        velocities[i3] *= 0.9;
        velocities[i3+1] *= 0.9;
        velocities[i3+2] *= 0.9;

        // Custom Mode Animations
        if (currentMode === 4) { // Galaxy spin
            const x = targets[i3]; const z = targets[i3+2];
            const rad = Math.sqrt(x*x + z*z);
            const ang = Math.atan2(z, x) + dt * (10 / (rad + 1));
            targets[i3] = Math.cos(ang) * rad; targets[i3+2] = Math.sin(ang) * rad;
        } else if (currentMode === 6) { // Black hole
            const x = targets[i3]; const z = targets[i3+2];
            const rad = Math.sqrt(x*x + z*z);
            if (rad > 5) {
                const ang = Math.atan2(z, x) + dt * 2 * (15 / (rad + 1));
                targets[i3] = Math.cos(ang) * rad; targets[i3+2] = Math.sin(ang) * rad;
            }
        }

        // Mouse attraction/swirl
        if (mouse.x !== -999 && !isMouseDown) {
            const dx = positions[i3] - worldMouse.x;
            const dy = positions[i3+1] - worldMouse.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < 15) {
                velocities[i3] += (dy / dist) * 0.1; // Swirl
                velocities[i3+1] -= (dx / dist) * 0.1;
                velocities[i3+2] += (Math.random()-0.5) * 0.1;
            }
        }

        // Lerp to targets
        positions[i3] += (targets[i3] - positions[i3]) * LERP_FACTOR;
        positions[i3+1] += (targets[i3+1] - positions[i3+1]) * LERP_FACTOR;
        positions[i3+2] += (targets[i3+2] - positions[i3+2]) * LERP_FACTOR;

        colors[i3] += (targetColors[i3] - colors[i3]) * LERP_FACTOR;
        colors[i3+1] += (targetColors[i3+1] - colors[i3+1]) * LERP_FACTOR;
        colors[i3+2] += (targetColors[i3+2] - colors[i3+2]) * LERP_FACTOR;
    }

    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;

    // Render using composer for bloom
    composer.render(); 
}

// Start
setMode(1);
animate(); // REQUIRED execution

window.onload = () => {
    document.getElementById('loading-screen').style.opacity = 0;
    setTimeout(() => { document.getElementById('loading-screen').remove(); }, 500);
};
