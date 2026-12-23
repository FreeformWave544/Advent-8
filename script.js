import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { randFloat } from 'three/src/math/MathUtils.js';

const file = document.getElementById("file");
const audio = document.getElementById("audio");
const video = document.getElementById("url")
const canvas = document.querySelector('canvas.webgl')

const scene = new THREE.Scene()
scene.background = new THREE.Color('#000000')

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 5000)
camera.position.z = 40
camera.position.set(0, -20, 10);
scene.add(camera)

const controls = new OrbitControls(
    camera,
    canvas
)

controls.smoothingTimeConstant
controls.target.set(0, 0, 0);
controls.enableDamping = true
controls.zoomSpeed = 3.0

const renderer = new THREE.WebGLRenderer({canvas, antialias: true})
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

let audioCtx;
let analyzer;
let data;

let audioSource;
let videoSource;
let isDrawing = false;

file.onchange = async () => {
    if (!file.files.length) return;

    const selected = file.files[0];
    const url = URL.createObjectURL(selected);

    console.log("Selected:", selected.name, selected.type);

    audio.pause();
    video.pause();
    video.hidden = true
    if (selected.type.startsWith("video/")) {
        audio.pause();
        video.removeAttribute("hidden")
        video.src = url;
        video.load();

        if (!audioCtx) {
            audioCtx = new AudioContext();

            analyzer = audioCtx.createAnalyser();
            analyzer.fftSize = 1024;
            analyzer.smoothingTimeConstant = 0.8;

            data = new Uint8Array(analyzer.frequencyBinCount);

            analyzer.connect(audioCtx.destination);
        }

        if (!videoSource) {
            videoSource = audioCtx.createMediaElementSource(video);
            videoSource.connect(analyzer);
        }

        await audioCtx.resume();

        try {
            await video.play();
        } catch (err) {
            console.error("Video playback failed:", err);
        }

        if (!isDrawing) {
            isDrawing = true;
            draw();
        }

        return;
    } else if (selected.type.startsWith("audio/")) {
        audio.src = url;
        audio.load();

        try {
            await audio.play();
        } catch (err) {
            console.error("Audio playback failed:", err);
        }
    }
};

const bars = [];
const barC = 128;
const geo = new THREE.ConeGeometry( 0.1, 2, 5 );

for (let i = 0; i < barC; i++) {
    const material = new THREE.MeshBasicMaterial({color: new THREE.Color().setHSL(i / barC, 0.8, 0.5)});
    const bar = new THREE.Mesh(geo, material)
    bar.position.x = (i - barC / 2) * 0.3;
    bar.position.y = 0;
    bar.rotateX(-90)
    scene.add(bar);
    bars.push(bar);
};

audio.onplay = async () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 1024;
        analyzer.smoothingTimeConstant = 0.8;
        data = new Uint8Array(analyzer.frequencyBinCount);

        draw()
    }

        if (audioCtx.state === "suspended") audioCtx.resume();
};

function draw() {
    requestAnimationFrame(draw)
    
    analyzer.getByteFrequencyData(data);

    for (let i = 0; i < barC; i++){
        const value = data[i] / 255
        const height = Math.max(value * 15, 0.1)
        bars[i].scale.y = height
        bars[i].position.y = height / 2
    }
    renderer.render(scene, camera)
}

window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

document.getElementById("reset").addEventListener("click", reset);
function reset() {
    camera.position.set(0, 0, 40);
    controls.target.set(0, 0, 0);
    controls.reset();
    controls.update();

}

const objectsDistance = 40
const particlesCount = 2000
const positions = new Float32Array(particlesCount * 3)

for (let i = 0; i < particlesCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 100
    positions[i * 3 + 1] = objectsDistance * 0.5 - Math.random() * objectsDistance
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10
}

const particlesGeometry = new THREE.BufferGeometry()
particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

const particlesMaterial = new THREE.PointsMaterial({
    color: '#ffffff',
    sizeAttenuation: true,
    size: 0.1
})

const particles = new THREE.Points(particlesGeometry, particlesMaterial)
scene.add(particles)



const background = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshBasicMaterial({ visible: false })
);

background.position.z = -5;
scene.add(background);


const mouse = new THREE.Vector2();
const raycaster = new THREE.Raycaster();

const particlePlane = new THREE.Plane(
    new THREE.Vector3(0, 0, 1),
    0
);

const cursor = new THREE.Vector3();

window.addEventListener("mousemove", onMouseMove);

function onMouseMove(event) {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);

    raycaster.ray.intersectPlane(particlePlane, cursor);

    const positions = particlesGeometry.attributes.position;

    for (let i = 0; i < particlesCount; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);

        const dx = x - cursor.x;
        const dy = y - cursor.y;

        const dist = Math.sqrt(dx * dx + dy * dy);

        const radius = 5.0;

        if (dist < radius && dist > 0.001) {
            const force = (1 - dist / radius) * 0.08;

            positions.setXYZ(
                i,
                x + (dx / dist) * force,
                y + (dy / dist) * force,
                positions.getZ(i)
            );
        }
    }

    positions.needsUpdate = true;
}
