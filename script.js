import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

const file = document.getElementById("file");
const audio = document.getElementById("audio");

const canvas = document.querySelector('canvas.webgl')

const scene = new THREE.Scene()
scene.background = new THREE.Color(0x050505)

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
camera.position.z = 40
scene.add(camera)

const controls = new OrbitControls(
    camera,
    canvas
)

controls.enableDamping = true

const renderer = new THREE.WebGLRenderer({canvas, antialias: true})
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

let audioCtx;
let analyzer;
let data;

file.onchange = () => {
    if (!file.files.length) return;
    audio.src = URL.createObjectURL(file.files[0]);
};

const bars = [];
const barC = 256;
const geo = new THREE.ConeGeometry( 0.5, 2, 4 );

for (let i = 0; i < barC; i++) {
    const material = new THREE.MeshBasicMaterial({color: new THREE.Color().setHSL(i / barC, 0.8, 0.5)});
    const bar = new THREE.Mesh(geo, material)
    bar.position.x = (i - barC / 2) * 0.3;
    bar.position.y = 0;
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

        analyzer.fftSize = 32768;
        analyzer.smoothingTimeConstant = 0.2;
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