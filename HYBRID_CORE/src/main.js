
import './style.css';

import * as THREE from 'three';
import { Application, Graphics } from 'pixi.js';
import { gsap } from 'gsap';

// =====================================================
// 1. PRODUCTION CONFIGURATION
// =====================================================

const CONFIG = {
    width: 720,
    height: 1280,
    fps: 30,
    duration: 30
};

const $ = id => document.getElementById(id);

const FACTORY = {
    three: null,
    pixi: null,
    timeline: null,
    objects: [],
    selected: null,
    nextId: 1,
    recording: false,
    recorder: null,
    chunks: [],
    composite: null,
    context: null,
    initialized: false
};

// =====================================================
// 2. PORTRAIT PREVIEW FRAME
// =====================================================

function createPreviewFrame() {

    const preview = $('preview');

    const frame = document.createElement('div');

    frame.id = 'render-frame';

    Object.assign(frame.style, {
        position: 'absolute',
        height: '100%',
        width: 'auto',
        aspectRatio: '9 / 16',
        maxWidth: '100%',
        left: '50%',
        top: '0',
        transform: 'translateX(-50%)',
        overflow: 'hidden',
        background: '#080e19'
    });

    preview.appendChild(frame);

    [
        'three-layer',
        'pixi-layer',
        'preview-title'
    ].forEach(id => {
        frame.appendChild($(id));
    });

    requestAnimationFrame(updatePreviewFrame);

    return frame;
}

function updatePreviewFrame() {

    const preview = $('preview');
    const frame = $('render-frame');

    if (!preview || !frame) return;

    const bounds = preview.getBoundingClientRect();

    if (!bounds.width || !bounds.height) return;

    const outputRatio = CONFIG.width / CONFIG.height;
    const previewRatio = bounds.width / bounds.height;

    frame.style.aspectRatio = `${CONFIG.width} / ${CONFIG.height}`;
    frame.style.left = '50%';
    frame.style.top = '50%';
    frame.style.transform = 'translate(-50%, -50%)';

    if (outputRatio > previewRatio) {
        frame.style.width = '100%';
        frame.style.height = 'auto';
    } else {
        frame.style.width = 'auto';
        frame.style.height = '100%';
    }
}

// =====================================================
// 3. THREE.JS ENGINE
// =====================================================

async function createThreeEngine() {

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
        45,
        CONFIG.width / CONFIG.height,
        0.1,
        100
    );

    camera.position.set(0, 1, 9);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: 'low-power'
    });

    renderer.setPixelRatio(1);

    renderer.setSize(
        CONFIG.width,
        CONFIG.height,
        false
    );

    renderer.setClearColor(0x000000, 0);

    $('three-layer').appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(
        0xffffff,
        1
    );

    scene.add(ambient);

    return {
        scene,
        camera,
        renderer,

        render() {
            renderer.render(scene, camera);
        },

        resize(width, height) {
            camera.aspect = width / height;
            camera.updateProjectionMatrix();

            renderer.setSize(width, height, false);
        }
    };
}

// =====================================================
// 4. OBJECT REGISTRY
// =====================================================

function registerObject(name, type, object) {

    const item = {
        id: FACTORY.nextId++,
        name,
        type,
        object
    };

    object.userData.factoryId = item.id;
    object.userData.factoryName = name;
    object.userData.factoryType = type;

    FACTORY.three.scene.add(object);

    FACTORY.objects.push(item);

    selectObject(item.id);

    refreshObjects();

    return item;
}

function selectObject(id) {

    const item = FACTORY.objects.find(
        object => object.id === id
    );

    if (!item) return;

    FACTORY.selected = item;

    $('selected-name').textContent = item.name;

    $('scale-control').value = item.object.scale.x;

    $('scale-value').textContent =
        item.object.scale.x.toFixed(2);

    const isStack = item.object.userData.isStack;

    $('spacing-control').disabled = !isStack;

    if (isStack) {

        const spacing = item.object.userData.spacing || 0.04;

        $('spacing-control').value = spacing;

        $('spacing-value').textContent =
            spacing.toFixed(3);
    }

    refreshObjects();
}

function refreshObjects() {

    const list = $('object-list');

    list.innerHTML = '';

    FACTORY.objects.forEach(item => {

        const element = document.createElement('div');

        element.className =
            'object-item' +
            (FACTORY.selected?.id === item.id ? ' active' : '');

        element.textContent =
            item.name + '  [' + item.type + ']';

        element.addEventListener('click', () => {
            selectObject(item.id);
        });

        list.appendChild(element);
    });

    $('project-info').innerHTML =
        `Objects: ${FACTORY.objects.length}<br>` +
        `Renderer: Three.js<br>` +
        `Effects: PixiJS<br>` +
        `Timeline: GSAP<br>` +
        `Output: ${CONFIG.width} × ${CONFIG.height}`;
}

// =====================================================
// 5. 3D OBJECT GENERATOR
// =====================================================

function addSphere() {

    const geometry = new THREE.IcosahedronGeometry(
        0.75,
        2
    );

    const material = new THREE.MeshStandardMaterial({
        color: 0x43a9ff,
        roughness: 0.45,
        metalness: 0.1
    });

    const sphere = new THREE.Mesh(
        geometry,
        material
    );

    sphere.position.x = -0.8;

    const item = registerObject(
        '3D Object ' + FACTORY.nextId,
        'THREE',
        sphere
    );

    FACTORY.timeline.to(
        sphere.rotation,
        {
            y: Math.PI * 2,
            x: Math.PI * 0.5,
            duration: CONFIG.duration,
            ease: 'none'
        },
        0
    );

    return item;
}

// =====================================================
// 6. SPRITE STACKING ENGINE
// =====================================================

function createDemoStack() {

    const group = new THREE.Group();

    const count = 32;

    for (let i = 0; i < count; i++) {

        const progress = i / (count - 1);

        const radius =
            0.2 + Math.sin(progress * Math.PI) * 0.65;

        const geometry = new THREE.CircleGeometry(
            radius,
            32
        );

        const material = new THREE.MeshBasicMaterial({
            color: new THREE.Color().setHSL(
                0.48 + progress * 0.12,
                0.8,
                0.4 + progress * 0.2
            ),
            side: THREE.DoubleSide
        });

        const slice = new THREE.Mesh(
            geometry,
            material
        );

        slice.position.z = i * 0.04;

        group.add(slice);
    }

    group.position.x = 0.8;

    group.userData.isStack = true;
    group.userData.demoStack = true;
    group.userData.spacing = 0.04;

    return group;
}

function addDemoStack() {

    const stack = createDemoStack();

    const item = registerObject(
        'Demo Stack ' + FACTORY.nextId,
        'STACK',
        stack
    );

    FACTORY.timeline.to(
        stack.rotation,
        {
            y: Math.PI * 2,
            duration: CONFIG.duration,
            ease: 'none'
        },
        0
    );

    return item;
}

// =====================================================
// 7. REAL PNG SLICE IMPORTER
// =====================================================

async function loadSpriteStack(files) {

    const pngFiles = Array.from(files)
        .filter(file => file.type === 'image/png')
        .sort((a, b) =>
            a.name.localeCompare(
                b.name,
                undefined,
                { numeric: true }
            )
        );

    if (!pngFiles.length) {
        setStatus('NO PNG FILES SELECTED');
        return;
    }

    setStatus('LOADING SPRITE SLICES...');

    const loader = new THREE.TextureLoader();

    const group = new THREE.Group();

    group.userData.isStack = true;
    group.userData.demoStack = false;
    group.userData.spacing = 0.04;
    group.userData.urls = [];

    try {

        const textures = await Promise.all(
            pngFiles.map(file => {

                const url = URL.createObjectURL(file);

                group.userData.urls.push(url);

                return loader.loadAsync(url);
            })
        );

        const maxWidth = Math.max(
            ...textures.map(t => t.image.width)
        );

        const maxHeight = Math.max(
            ...textures.map(t => t.image.height)
        );

        const targetSize = 2.2;

        textures.forEach((texture, index) => {

            texture.colorSpace = THREE.SRGBColorSpace;

            const width =
                texture.image.width / maxWidth * targetSize;

            const height =
                texture.image.height / maxHeight * targetSize;

            const geometry = new THREE.PlaneGeometry(
                width,
                height
            );

            const material = new THREE.MeshBasicMaterial({
                map: texture,
                transparent: true,
                alphaTest: 0.01,
                side: THREE.DoubleSide,
                depthWrite: false
            });

            const slice = new THREE.Mesh(
                geometry,
                material
            );

            slice.position.z =
                (index - (textures.length - 1) / 2) * 0.04;

            group.add(slice);
        });

        group.position.x = 0.8;

        const item = registerObject(
            `PNG Stack ${textures.length} Layers`,
            'PNG STACK',
            group
        );

        FACTORY.timeline.to(
            group.rotation,
            {
                y: Math.PI * 2,
                duration: CONFIG.duration,
                ease: 'none'
            },
            0
        );

        setStatus(
            `LOADED ${textures.length} SPRITE SLICES`
        );

    } catch (error) {

        console.error(error);

        group.traverse(child => {

            if (child.isMesh) {

                child.geometry.dispose();
                child.material.map?.dispose();
                child.material.dispose();
            }
        });

        group.userData.urls.forEach(
            url => URL.revokeObjectURL(url)
        );

        setStatus('SPRITE LOADING ERROR');
    }
}

// =====================================================
// 8. OBJECT PROPERTIES
// =====================================================

function updateScale(value) {

    if (!FACTORY.selected) return;

    FACTORY.selected.object.scale.setScalar(value);

    $('scale-value').textContent = value.toFixed(2);
}

function updateSpacing(value) {

    const item = FACTORY.selected;

    if (!item || !item.object.userData.isStack) return;

    const group = item.object;

    group.userData.spacing = value;

    group.children.forEach((slice, index) => {

        if (group.userData.demoStack) {

            slice.position.z = index * value;

        } else {

            slice.position.z =
                (index - (group.children.length - 1) / 2) * value;
        }
    });

    $('spacing-value').textContent = value.toFixed(3);
}

function deleteSelected() {

    const item = FACTORY.selected;

    if (!item) return;

    FACTORY.three.scene.remove(item.object);

    FACTORY.timeline.getChildren().forEach(tween => {

        if (tween.targets().includes(item.object.rotation)) {
            FACTORY.timeline.remove(tween);
        }
    });

    item.object.traverse(child => {

        if (!child.isMesh) return;

        child.geometry.dispose();

        if (Array.isArray(child.material)) {

            child.material.forEach(material => {
                material.map?.dispose();
                material.dispose();
            });

        } else {

            child.material.map?.dispose();
            child.material.dispose();
        }
    });

    item.object.userData.urls?.forEach(
        url => URL.revokeObjectURL(url)
    );

    FACTORY.objects = FACTORY.objects.filter(
        object => object.id !== item.id
    );

    FACTORY.selected = null;

    $('selected-name').textContent = 'No selection';

    $('spacing-control').disabled = true;

    refreshObjects();
}

// =====================================================
// 9. PIXI.JS PARTICLE ENGINE
// =====================================================

async function createPixiEngine() {

    const app = new Application();

    await app.init({

        width: CONFIG.width,
        height: CONFIG.height,

        backgroundAlpha: 0,

        antialias: false,

        resolution: 1,

        autoDensity: false
    });

    $('pixi-layer').appendChild(app.canvas);

    const particles = [];

    for (let i = 0; i < 35; i++) {

        const particle = new Graphics()
            .circle(0, 0, Math.random() * 3 + 1)
            .fill({
                color: 0x8bdcff,
                alpha: 0.7
            });

        particle.x = Math.random() * CONFIG.width;
        particle.y = Math.random() * CONFIG.height;

        app.stage.addChild(particle);

        particles.push(particle);

        const tween = gsap.to(particle, {

            x: particle.x + Math.random() * 100 - 50,

            y: particle.y - Math.random() * 180,

            alpha: 0.1,

            duration: Math.random() * 4 + 3,

            repeat: -1,

            yoyo: true,

            ease: 'sine.inOut'
        });

        // Particle animations run independently.
        // They are paused and resumed with the master timeline.
        FACTORY.particleTweens.push(tween);
    }

    return {
        app,
        particles,

        resize(width, height) {
            app.renderer.resize(width, height);
        }
    };
}

// =====================================================
// 10. MASTER TIMELINE
// =====================================================

function createTimeline() {

    FACTORY.timeline = gsap.timeline({

        paused: true,

        onUpdate: updateTimeDisplay,

        onComplete: updateTimeDisplay
    });

    FACTORY.timeline.to(
        { progress: 0 },
        {
            progress: 1,
            duration: CONFIG.duration,
            ease: 'none'
        },
        0
    );
}

function playTimeline() {

    FACTORY.timeline.play();

    FACTORY.particleTweens.forEach(
        tween => tween.resume()
    );
}

function pauseTimeline() {

    FACTORY.timeline.pause();

    FACTORY.particleTweens.forEach(
        tween => tween.pause()
    );
}

function resetTimeline() {

    FACTORY.timeline.pause();
    FACTORY.timeline.progress(0);

    FACTORY.particleTweens.forEach(
        tween => tween.pause(0)
    );

    updateTimeDisplay();
}

function formatTime(seconds) {

    const minutes = Math.floor(seconds / 60);

    const remaining = Math.floor(seconds % 60);

    return (
        String(minutes).padStart(2, '0') +
        ':' +
        String(remaining).padStart(2, '0')
    );
}

function updateTimeDisplay() {

    const current = FACTORY.timeline.time();

    $('timeline-control').value = current;

    $('time-display').textContent =
        `${formatTime(current)} / ${formatTime(CONFIG.duration)}`;
}

// =====================================================
// 11. HYBRID COMPOSITOR
// =====================================================

function createCompositor() {

    const canvas = document.createElement('canvas');

    canvas.width = CONFIG.width;
    canvas.height = CONFIG.height;

    const context = canvas.getContext('2d');

    FACTORY.composite = canvas;
    FACTORY.context = context;
}

function renderComposition() {

    if (!FACTORY.initialized) return;

    FACTORY.three.render();

    const context = FACTORY.context;

    const width = CONFIG.width;
    const height = CONFIG.height;

    context.clearRect(0, 0, width, height);

    // Background

    const gradient = context.createRadialGradient(
        width / 2,
        height / 2,
        20,
        width / 2,
        height / 2,
        height
    );

    gradient.addColorStop(0, '#243b55');
    gradient.addColorStop(1, '#080d19');

    context.fillStyle = gradient;

    context.fillRect(0, 0, width, height);

    // Three.js layer

    context.drawImage(
        FACTORY.three.renderer.domElement,
        0,
        0,
        width,
        height
    );

    // PixiJS layer

    context.drawImage(
        FACTORY.pixi.app.canvas,
        0,
        0,
        width,
        height
    );

    // Typography overlay

    context.save();

    context.textAlign = 'center';

    context.fillStyle = '#ffffff';

    context.shadowColor = '#000000';
    context.shadowBlur = 15;

    context.font = 'bold 48px Arial';

    context.fillText(
        $('title-text').textContent,
        width / 2,
        150
    );

    context.shadowBlur = 0;

    context.fillStyle = '#b9d7ff';

    context.font = '16px Arial';

    context.fillText(
        $('subtitle-text').textContent,
        width / 2,
        185
    );

    context.restore();
}

function startRenderLoop() {

    function loop() {

        requestAnimationFrame(loop);

        renderComposition();
    }

    loop();
}

// =====================================================
// 12. VIDEO EXPORT
// =====================================================

function updateOutputSettings() {

    const requestedWidth = Number($('video-width').value) || 720;
    const requestedHeight = Number($('video-height').value) || 1280;

    // Keep dimensions even for broad WebM encoder compatibility.
    CONFIG.width = Math.min(
        1920,
        Math.max(180, Math.floor(requestedWidth / 2) * 2)
    );

    CONFIG.height = Math.min(
        1920,
        Math.max(320, Math.floor(requestedHeight / 2) * 2)
    );

    CONFIG.fps = [24, 30].includes(Number($('video-fps').value))
        ? Number($('video-fps').value)
        : 30;

    CONFIG.duration = Math.min(
        120,
        Math.max(1, Number($('video-duration').value) || 30)
    );

    $('video-width').value = CONFIG.width;
    $('video-height').value = CONFIG.height;

    FACTORY.three.resize(CONFIG.width, CONFIG.height);
    FACTORY.pixi.resize(CONFIG.width, CONFIG.height);

    FACTORY.composite.width = CONFIG.width;
    FACTORY.composite.height = CONFIG.height;

    // The master timeline was initially created for 30 seconds.
    // Update its effective duration when the export duration changes.
    if (FACTORY.timeline) {
        const currentTime = FACTORY.timeline.time();
        FACTORY.timeline.duration(CONFIG.duration);
        FACTORY.timeline.time(Math.min(currentTime, CONFIG.duration));
    }

    const timelineControl = $('timeline-control');
    timelineControl.max = String(CONFIG.duration);

    updatePreviewFrame();
    refreshObjects();

    $('export-status').textContent =
        `Ready — ${CONFIG.width} × ${CONFIG.height} @ ${CONFIG.fps} FPS`;
}

function applyOutputPreset(preset) {

    const presets = {
        'portrait-preview': [720, 1280],
        'portrait-hd': [1080, 1920],
        'landscape': [1920, 1080],
        'square': [1080, 1080]
    };

    const dimensions = presets[preset];

    if (!dimensions) return;

    $('video-width').value = dimensions[0];
    $('video-height').value = dimensions[1];

    updateOutputSettings();
}

function startExport() {

    if (FACTORY.recording) return;

    if (!window.MediaRecorder) {

        $('export-status').textContent =
            'MediaRecorder is not supported by this browser';

        return;
    }

    updateOutputSettings();

    const canvas = FACTORY.composite;

    if (!canvas.captureStream) {

        $('export-status').textContent =
            'Canvas recording is not supported';

        return;
    }

    const mimeTypes = [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm'
    ];

    const mimeType = mimeTypes.find(
        type => MediaRecorder.isTypeSupported(type)
    );

    if (!mimeType) {

        $('export-status').textContent =
            'No supported WebM recording format';

        return;
    }

    FACTORY.chunks = [];

    resetTimeline();

    const stream = canvas.captureStream(CONFIG.fps);

    const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 5000000
    });

    FACTORY.recorder = recorder;

    recorder.ondataavailable = event => {

        if (event.data.size > 0) {
            FACTORY.chunks.push(event.data);
        }
    };

    recorder.onstop = () => {

        const blob = new Blob(
            FACTORY.chunks,
            { type: mimeType }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');

        link.href = url;

        link.download =
            `hybrid-factory-${CONFIG.width}x${CONFIG.height}.webm`;

        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 60000);

        stream.getTracks().forEach(track => track.stop());

        $('export-status').textContent =
            `VIDEO EXPORT COMPLETED — ${CONFIG.width} × ${CONFIG.height}`;

        $('stop-export').disabled = true;
        $('export-video').disabled = false;

        FACTORY.recording = false;
    };

    FACTORY.recording = true;

    $('export-video').disabled = true;
    $('stop-export').disabled = false;

    $('export-status').textContent =
        'RECORDING... DO NOT CLOSE THE BROWSER';

    recorder.start(1000);

    playTimeline();

    // Stop after the configured duration.

    FACTORY.exportTimer = setTimeout(() => {

        stopExport();

    }, CONFIG.duration * 1000);
}

function stopExport() {

    if (!FACTORY.recording || !FACTORY.recorder) return;

    clearTimeout(FACTORY.exportTimer);

    pauseTimeline();

    FACTORY.recorder.stop();

    FACTORY.recording = false;

    $('export-status').textContent = 'FINALIZING VIDEO...';

    $('stop-export').disabled = true;
}

// =====================================================
// 13. UI CONNECTIONS
// =====================================================

function connectUI() {

    $('add-sphere').onclick = addSphere;

    $('add-stack').onclick = addDemoStack;

    $('upload-slices').onclick = () => {
        $('slice-input').click();
    };

    $('slice-input').onchange = async event => {

        await loadSpriteStack(event.target.files);

        event.target.value = '';
    };

    $('delete-object').onclick = deleteSelected;

    $('scale-control').oninput = event => {
        updateScale(Number(event.target.value));
    };

    $('spacing-control').oninput = event => {
        updateSpacing(Number(event.target.value));
    };

    $('play-button').onclick = playTimeline;

    $('pause-button').onclick = pauseTimeline;

    $('reset-button').onclick = resetTimeline;

    $('timeline-control').oninput = event => {

        pauseTimeline();

        FACTORY.timeline.time(
            Number(event.target.value)
        );

        updateTimeDisplay();
    };

    $('export-video').onclick = startExport;

    $('video-preset').onchange = () => {
        if ($('video-preset').value !== 'custom') {
            applyOutputPreset($('video-preset').value);
        }
    };

    ['video-width', 'video-height', 'video-fps', 'video-duration']
        .forEach(id => {
            $(id).onchange = () => {
                if (id === 'video-width' || id === 'video-height') {
                    $('video-preset').value = 'custom';
                }
                updateOutputSettings();
            };
        });

    $('stop-export').onclick = stopExport;

    $('new-scene').onclick = () => {

        if (FACTORY.recording) return;

        const confirmed = confirm(
            'Remove all scene objects and start a new scene?'
        );

        if (!confirmed) return;

        [...FACTORY.objects].forEach(item => {

            FACTORY.selected = item;

            deleteSelected();
        });

        resetTimeline();

        setStatus('NEW SCENE READY');
    };

    // Apply changed output settings before export.
}

// =====================================================
// 14. STATUS
// =====================================================

function setStatus(message) {

    $('engine-status').textContent = message;
}

// =====================================================
// 15. INITIALIZE PRODUCTION FACTORY
// =====================================================

async function initializeFactory() {

    try {

        FACTORY.particleTweens = [];

        createPreviewFrame();
        window.addEventListener('resize', updatePreviewFrame);

        setStatus('INITIALIZING THREE.JS...');

        FACTORY.three = await createThreeEngine();

        setStatus('INITIALIZING PIXI.JS...');

        FACTORY.pixi = await createPixiEngine();

        createTimeline();

        createCompositor();

        connectUI();

        // Initial scene

        addSphere();

        addDemoStack();

        // Pause particle movement initially

        FACTORY.particleTweens.forEach(
            tween => tween.pause()
        );

        FACTORY.initialized = true;

        startRenderLoop();

        refreshObjects();

        updateTimeDisplay();

        setStatus('PRODUCTION BASE READY');

        $('export-status').textContent =
            'Ready to export';

    } catch (error) {

        console.error('FACTORY ERROR:', error);

        setStatus('INITIALIZATION ERROR');

        $('export-status').textContent =
            error.message;
    }
}

initializeFactory();
