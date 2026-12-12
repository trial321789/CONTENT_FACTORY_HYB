
import './style.css';

import * as THREE from 'three';
import { Application, Graphics } from 'pixi.js';
import { gsap } from 'gsap';

import { createTheLittleStar } from './stories/theLittleStar.js';
import { Muxer, ArrayBufferTarget } from 'webm-muxer';

// =====================================================
// 1. PRODUCTION CONFIGURATION
// =====================================================

const CONFIG = {
    width: 720,
    height: 1280,
    fps: 30,
    duration: 60,
    segment: 12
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
    frameHooks: [],
    storyHUD: null,
    initialized: false
};

if (import.meta.env.DEV) {
    window.HYBRID_FACTORY = FACTORY;
}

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

function registerObject(name, type, object) {    const item = {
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

function registerFrameHook(hook) {

    FACTORY.frameHooks.push(hook);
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

    const time = FACTORY.timeline.time();

    // Per-frame story updates run from timeline time, so playback,
    // scrubbing and the frame-accurate export all show the same pose.
    FACTORY.frameHooks.forEach(hook => hook(time));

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

    // Typography overlay (legacy mode: stories with their own HUD
    // draw all of their typography themselves).

    if (!FACTORY.storyHUD) {

        context.save();

        context.textAlign = 'center';

        context.fillStyle = '#ffffff';

        context.shadowColor = '#000000';
        context.shadowBlur = 15;

        context.font = 'bold 46px Georgia';

        context.fillText(
            $('title-text').textContent,
            width / 2,
            150
        );

        context.shadowBlur = 0;

        context.fillStyle = '#e7c9a0';

        context.font = 'italic 16px Georgia';

        context.fillText(
            $('subtitle-text').textContent,
            width / 2,
            185
        );

        context.restore();
    }

    // Story typography, captions and grading.

    if (FACTORY.storyHUD) {
        FACTORY.storyHUD(context, width, height, time);
    } else {
        drawPopUpBookHUD(context, width, height, time);
    }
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

// =====================================================
// 12b. FRAME-EXACT WEBCODECS EXPORT
// Renders every frame offline with exact timestamps and
// muxes the result into WebM. Falls back to the
// MediaRecorder capture when WebCodecs is unavailable.
// =====================================================

function downloadBlob(blob, filename) {

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = filename;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function setExportBusy(busy) {

    FACTORY.recording = busy;

    $('export-video').disabled = busy;
    $('stop-export').disabled = !busy;
}

async function startExport() {

    if (FACTORY.recording) return;

    updateOutputSettings();

    if (typeof VideoEncoder !== 'undefined') {

        try {
            const handled = await startWebCodecsExport();
            if (handled) return;
        } catch (error) {
            console.error('WebCodecs export failed, falling back:', error);
        }
    }

    startMediaRecorderExport();
}

async function startWebCodecsExport() {

    const width = CONFIG.width;
    const height = CONFIG.height;
    const totalFrames = Math.round(CONFIG.duration * CONFIG.fps);
    const bitrate = 2500000;

    const candidates = [
        { codec: 'vp09.00.10.08', webm: 'V_VP9' },
        { codec: 'vp8', webm: 'V_VP8' }
    ];

    let chosen = null;

    for (const candidate of candidates) {

        try {
            const support = await VideoEncoder.isConfigSupported({
                codec: candidate.codec,
                width,
                height,
                bitrate,
                framerate: CONFIG.fps
            });

            if (support.supported) {
                chosen = candidate;
                break;
            }
        } catch (error) {
            // Try the next codec.
        }
    }

    if (!chosen) return false;

    resetTimeline();

    FACTORY.cancelExport = false;

    setExportBusy(true);

    const frameDuration = Math.round(1000000 / CONFIG.fps);

    // The film is encoded as independently playable parts so each
    // download stays under the environment's ~5 MiB cap and every
    // part can be dropped into a video editor in order.
    const segmentFrames = CONFIG.segment > 0
        ? Math.min(totalFrames, Math.max(1, Math.round(CONFIG.segment * CONFIG.fps)))
        : totalFrames;

    const segmentCount = Math.ceil(totalFrames / segmentFrames);

    let frame = 0;
    let segment = 0;
    let encoderError = null;

    while (frame < totalFrames && !FACTORY.cancelExport && !encoderError) {

        const segmentStart = frame;
        const segmentEnd = Math.min(totalFrames, frame + segmentFrames);

        $('export-status').textContent = segmentCount > 1
            ? `ENCODING PART ${segment + 1} / ${segmentCount} — ${segmentStart / CONFIG.fps}s TO ${segmentEnd / CONFIG.fps}s`
            : `ENCODING ${totalFrames} FRAMES @ ${CONFIG.fps} FPS`;

        const muxer = new Muxer({
            target: new ArrayBufferTarget(),
            video: {
                codec: chosen.webm,
                width,
                height,
                frameRate: CONFIG.fps
            }
        });

        const encoder = new VideoEncoder({
            output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
            error: error => { encoderError = error; }
        });

        encoder.configure({
            codec: chosen.codec,
            width,
            height,
            bitrate,
            framerate: CONFIG.fps
        });

        for (; frame < segmentEnd; frame++) {

            if (FACTORY.cancelExport || encoderError) break;

            // Step the master timeline one exact frame and render it.
            FACTORY.timeline.time(frame / CONFIG.fps);
            renderComposition();

            const videoFrame = new VideoFrame(FACTORY.composite, {
                timestamp: (frame - segmentStart) * frameDuration,
                duration: frameDuration
            });

            encoder.encode(videoFrame, {
                keyFrame: (frame - segmentStart) % (CONFIG.fps * 2) === 0
            });

            videoFrame.close();

            // Keep the encoder queue short so memory stays flat.
            while (encoder.encodeQueueSize > 6) {
                await new Promise(resolve => setTimeout(resolve, 2));
            }

            if (frame % 10 === 9) {

                $('export-status').textContent =
                    `ENCODING FRAME ${frame + 1} / ${totalFrames} — DO NOT CLOSE THE BROWSER`;

                await new Promise(resolve => setTimeout(resolve, 0));
            }
        }

        await encoder.flush();
        encoder.close();

        if (encoderError || FACTORY.cancelExport) break;

        muxer.finalize();

        const blob = new Blob([muxer.target.buffer], { type: 'video/webm' });

        const from = Math.round(segmentStart / CONFIG.fps);
        const to = Math.round(segmentEnd / CONFIG.fps);

        const range =
            `${String(from).padStart(2, '0')}s-${String(to).padStart(2, '0')}s`;

        const name = segmentCount > 1
            ? `hybrid-factory-${width}x${height}-${range}-part${String(segment + 1).padStart(2, '0')}.webm`
            : `hybrid-factory-${width}x${height}-${Date.now()}.webm`;

        // Kept for diagnostics and for the segmented-export workflow.
        window.__lastExport = {
            name,
            bytes: blob.size,
            from,
            to
        };

        await saveExportBlob(blob, name);

        segment++;
    }

    if (encoderError) {

        $('export-status').textContent =
            'EXPORT FAILED: ' + encoderError.message;

    } else if (FACTORY.cancelExport) {

        $('export-status').textContent = 'EXPORT CANCELLED';

    } else {

        $('export-status').textContent = segmentCount > 1
            ? `VIDEO EXPORTED IN ${segmentCount} PARTS — EACH PART STARTS AT 0:00`
            : `VIDEO EXPORT COMPLETED — ${width} × ${height} @ ${CONFIG.fps} FPS`;
    }

    setExportBusy(false);

    return true;
}

async function saveExportBlob(blob, name) {

    // The hosting environment caps captured downloads at about
    // 5 MiB, so an oversized blob is emitted as ordered byte parts
    // that scripts/join-parts.mjs recombines losslessly.
    const maxPart = 4 * 1024 * 1024;

    if (blob.size <= maxPart) {

        downloadBlob(blob, name);

        await new Promise(resolve => setTimeout(resolve, 400));

        return;
    }

    const parts = Math.ceil(blob.size / maxPart);

    for (let index = 0; index < parts; index++) {

        if (FACTORY.cancelExport) return;

        downloadBlob(
            blob.slice(
                index * maxPart,
                Math.min(blob.size, (index + 1) * maxPart)
            ),
            `${name}.byte-part${String(index + 1).padStart(2, '0')}`
        );

        $('export-status').textContent =
            `SAVING ${name} PART ${index + 1} / ${parts}…`;

        await new Promise(resolve => setTimeout(resolve, 500));
    }
}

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
        Math.max(1, Number($('video-duration').value) || 60)
    );

    const segmentInput = $('video-segment');

    if (segmentInput) {
        CONFIG.segment = Math.min(
            CONFIG.duration,
            Math.max(0, Number(segmentInput.value) || 0)
        );
    }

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

function startMediaRecorderExport() {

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

    // Prefer a manual-frame stream so the export is frame-accurate:
    // exactly duration x fps frames, independent of GPU speed.
    const probeStream = canvas.captureStream(0);
    const probeTrack = probeStream.getVideoTracks()[0];

    const deterministic = probeTrack && typeof probeTrack.requestFrame === 'function';

    let stream;

    if (deterministic) {
        stream = probeStream;
    } else {
        probeStream.getTracks().forEach(track => track.stop());
        stream = canvas.captureStream(CONFIG.fps);
    }

    const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 6000000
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

    recorder.start(1000);

    if (deterministic) {

        const totalFrames = Math.round(CONFIG.duration * CONFIG.fps);
        const frameInterval = 1000 / CONFIG.fps;

        let frame = 0;

        $('export-status').textContent =
            `RENDERING ${totalFrames} FRAMES — DO NOT CLOSE THE BROWSER`;

        FACTORY.exportTimer = setInterval(() => {

            if (!FACTORY.recording) return;

            if (frame >= totalFrames) {
                stopExport();
                return;
            }

            // Step the master timeline one exact frame, render and push it.
            FACTORY.timeline.time(frame / CONFIG.fps);
            renderComposition();
            probeTrack.requestFrame();

            frame++;

            $('export-status').textContent =
                `RENDERING FRAME ${frame} / ${totalFrames} — DO NOT CLOSE THE BROWSER`;

        }, frameInterval);

    } else {

        $('export-status').textContent =
            'RECORDING... DO NOT CLOSE THE BROWSER';

        playTimeline();

        FACTORY.exportTimer = setTimeout(() => {
            stopExport();
        }, CONFIG.duration * 1000);
    }
}

function stopExport() {

    if (!FACTORY.recording) return;

    FACTORY.cancelExport = true;

    if (!FACTORY.recorder) {
        $('export-status').textContent = 'CANCELLING EXPORT...';
        return;
    }

    clearTimeout(FACTORY.exportTimer);
    clearInterval(FACTORY.exportTimer);

    pauseTimeline();

    FACTORY.recorder.stop();

    setExportBusy(false);

    $('export-status').textContent = 'FINALIZING VIDEO...';
}

// =====================================================
// 13. UI CONNECTIONS
// =====================================================

function connectUI() {

    $('add-sphere').onclick = addSphere;

    $('add-stack').onclick = addDemoStack;

    // PNG importing is optional. The procedural story does not use it.
    // Guard legacy controls because the upload UI may be hidden or absent.
    const uploadButton = $('upload-slices');
    const sliceInput = $('slice-input');

    if (uploadButton && sliceInput) {
        uploadButton.onclick = () => sliceInput.click();

        sliceInput.onchange = async event => {
            await loadSpriteStack(event.target.files);
            event.target.value = '';
        };
    }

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

    ['video-width', 'video-height', 'video-fps', 'video-duration', 'video-segment']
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
// 15. PROCEDURAL STORY GENERATOR — THE LITTLE STAR
// All characters, props and scenery are generated from Three.js geometry.
// No PNGs, external models, textures or downloads are required.
// =====================================================

// =====================================================
// CINEMATIC STORY: THE LAST MESSAGE
// All scene assets are created from Three.js geometry and CanvasTexture.
// No PNG, model, texture download or manual asset upload is required.
// =====================================================
function createCinematicStory() {
    const scene = FACTORY.three.scene;
    const camera = FACTORY.three.camera;
    camera.position.set(0, 0.1, 9.4);
    camera.lookAt(0, 0, 0);
    scene.background = new THREE.Color(0x07101f);
    scene.fog = new THREE.FogExp2(0x07101f, 0.032);

    const root = new THREE.Group();
    root.name = 'THE LAST MESSAGE — cinematic scene';

    const material = (color, emissive = 0x000000, intensity = 0, roughness = 0.75, metalness = 0) =>
        new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: intensity, roughness, metalness });

    const cube = (parent, name, color, p, s, options = {}) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color, ...options }));
        mesh.name = name;
        mesh.position.set(...p);
        mesh.scale.set(...s);
        parent.add(mesh);
        return mesh;
    };

    const ball = (parent, name, color, p, s, options = {}) => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshStandardMaterial({ color, ...options }));
        mesh.name = name;
        mesh.position.set(...p);
        mesh.scale.set(...s);
        parent.add(mesh);
        return mesh;
    };

    const tube = (parent, name, color, p, rTop, rBottom, h) => {
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, 12), material(color));
        mesh.name = name;
        mesh.position.set(...p);
        parent.add(mesh);
        return mesh;
    };

    scene.add(new THREE.HemisphereLight(0x8ba9d8, 0x10121c, 1.25));
    const moon = new THREE.DirectionalLight(0x8bbcff, 1.8);
    moon.position.set(-3, 7, 5);
    scene.add(moon);
    const amber = new THREE.PointLight(0xff8138, 65, 10);
    amber.position.set(-2.8, 1.2, 2);
    root.add(amber);
    const blue = new THREE.PointLight(0x087dff, 55, 10);
    blue.position.set(2.7, 1, 2);
    root.add(blue);

    // Wet street and pavement.
    cube(root, 'Wet asphalt', 0x101b2a, [0, -3.2, -1], [8.5, 0.18, 5.5],
        { roughness: 0.2, metalness: 0.5 });
    cube(root, 'Left pavement', 0x263244, [-2.1, -3.04, -0.5], [1, 0.22, 4.5]);
    cube(root, 'Right pavement', 0x263244, [2.1, -3.04, -0.5], [1, 0.22, 4.5]);

    for (let i = 0; i < 11; i++) {
        cube(root, 'Neon road reflection', i % 2 ? 0x0875bb : 0xa34b2b,
            [-1.7 + i * 0.29, -3.095, 0.4 - (i % 4) * 0.42],
            [0.07 + (i % 3) * 0.06, 0.012, 0.75 + (i % 3) * 0.35],
            { emissive: i % 2 ? 0x0055aa : 0x63200c, emissiveIntensity: 0.65, roughness: 0.22 });
    }

    // Narrow city canyon with window lights.
    for (const side of [-1, 1]) {
        for (let b = 0; b < 3; b++) {
            const x = side * (2.5 + b * 0.48);
            const h = 4.3 + (b % 2) * 1.1;
            cube(root, 'City building', [0x111b2d, 0x1b2639, 0x121d31][b],
                [x, -0.15 + h * 0.42, -2.1 - b * 0.42], [1.05, h, 0.8]);
            for (let row = 0; row < 5; row++) {
                for (let col = 0; col < 2; col++) {
                    const lit = (row * 3 + col * 5 + b + (side > 0 ? 1 : 0)) % 4 === 0;
                    cube(root, 'Glowing building window', lit ? 0xffa35b : 0x153653,
                        [x - 0.24 + col * 0.48, -1.25 + row * 0.78, -1.68 - b * 0.42],
                        [0.17, 0.31, 0.035],
                        { emissive: lit ? 0xff642c : 0x052c55, emissiveIntensity: lit ? 1.15 : 0.25 });
                }
            }
        }
    }

    // Hotel sign painted on a canvas in code.
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 220; signCanvas.height = 500;
    const signCtx = signCanvas.getContext('2d');
    signCtx.fillStyle = '#250c24'; signCtx.fillRect(0, 0, 220, 500);
    signCtx.shadowColor = '#ff174e'; signCtx.shadowBlur = 30;
    signCtx.fillStyle = '#ff315d'; signCtx.font = 'bold 74px Arial'; signCtx.textAlign = 'center';
    ['H','O','T','E','L'].forEach((letter, i) => signCtx.fillText(letter, 110, 90 + i * 82));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.5),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signCanvas) }));
    sign.position.set(2.45, 1.15, -0.95); root.add(sign);

    // Main character: stylized young adult in a dark hoodie.
    const person = new THREE.Group();
    const hoodie = material(0x18283b);
    const skin = material(0xc88768);
    const hair = material(0x11131c);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.47, 0.9, 5, 10), hoodie);
    torso.position.set(0, -0.72, 0); torso.scale.set(0.92, 1, 0.62); person.add(torso);
    tube(person, 'Neck', 0xb9785c, [0.08, 0.04, 0.03], 0.15, 0.16, 0.26);
    ball(person, 'Face', 0xc88768, [0.08, 0.52, 0.04], [0.42, 0.55, 0.34]);
    ball(person, 'Hair cap', 0x11131c, [0.04, 0.88, -0.01], [0.47, 0.31, 0.4]);
    for (let i = 0; i < 7; i++) {
        const lock = ball(person, 'Hair strand', 0x171923, [-0.28 + i * 0.1, 1.0 + (i % 3) * 0.05, 0.17], [0.18, 0.2, 0.2]);
        lock.rotation.z = -0.25 + i * 0.07;
    }
    for (const side of [-1, 1]) {
        ball(person, 'Ear', 0xb9785c, [0.08 + side * 0.42, 0.5, 0.03], [0.1, 0.15, 0.1]);
        ball(person, 'Eye', 0x10131a, [0.08 + side * 0.15, 0.57, 0.345], [0.045, 0.06, 0.025]);
        cube(person, 'Eyebrow', 0x211a1b, [0.08 + side * 0.15, 0.68, 0.35], [0.14, 0.035, 0.04]);
        const leg = tube(person, 'Trouser leg', 0x101a29, [side * 0.23, -1.62, 0], 0.18, 0.22, 0.9);
        leg.rotation.z = side * -0.04;
        cube(person, 'Shoe', 0x080d16, [side * 0.23, -2.1, 0.12], [0.35, 0.16, 0.52]);
    }
    ball(person, 'Nose', 0xb9785c, [0.08, 0.43, 0.37], [0.07, 0.08, 0.07]);

    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.12, 8, 18, Math.PI), material(0x0c1726));
    hood.position.set(0.05, 0.45, -0.16); hood.rotation.z = Math.PI; person.add(hood);

    const armL = tube(person, 'Left hoodie sleeve', 0x1a2b40, [-0.5, -0.68, 0.02], 0.16, 0.2, 0.88);
    armL.rotation.z = -0.38;
    const armR = tube(person, 'Right hoodie sleeve', 0x1a2b40, [0.5, -0.65, 0.16], 0.16, 0.2, 0.84);
    armR.rotation.z = 0.55;
    ball(person, 'Hand', 0xc88768, [0.63, -0.28, 0.4], [0.17, 0.14, 0.14]);

    const phone = new THREE.Group();
    cube(phone, 'Phone body', 0x080c14, [0, 0, 0], [0.42, 0.72, 0.075],
        { metalness: 0.7, roughness: 0.2 });
    cube(phone, 'Blue phone screen', 0x0b4e82, [0, 0.015, 0.043], [0.36, 0.63, 0.012],
        { emissive: 0x087dff, emissiveIntensity: 1.8 });
    phone.position.set(0.72, -0.18, 0.52); phone.rotation.z = -0.18; person.add(phone);
    const phoneGlow = new THREE.PointLight(0x168dff, 3, 2.5);
    phoneGlow.position.set(0.72, -0.15, 0.9); person.add(phoneGlow);

    person.position.set(-0.78, -0.75, 1.15);
    person.scale.setScalar(0.78); person.rotation.y = -0.12; root.add(person);

    // Distant anonymous hooded watcher.
    const watcher = new THREE.Group();
    tube(watcher, 'Watcher coat', 0x080e18, [0, -0.55, 0], 0.26, 0.38, 1.2);
    ball(watcher, 'Watcher hood', 0x050a12, [0, 0.28, 0], [0.28, 0.34, 0.25]);
    ball(watcher, 'Shadowed face', 0x02050a, [0, 0.25, 0.19], [0.18, 0.23, 0.08]);
    for (const side of [-1, 1]) tube(watcher, 'Watcher leg', 0x060b13, [side * 0.13, -1.3, 0], 0.1, 0.12, 0.55);
    watcher.position.set(1.18, -1.45, -0.35); watcher.scale.setScalar(0.68); root.add(watcher);

    // Procedural rain streaks.
    const rain = new THREE.Group();
    const rainGeo = new THREE.BoxGeometry(0.012, 0.22, 0.008);
    const rainMat = new THREE.MeshBasicMaterial({ color: 0x8abfff, transparent: true, opacity: 0.48 });
    for (let i = 0; i < 58; i++) {
        const drop = new THREE.Mesh(rainGeo, rainMat);
        drop.position.set(-2.05 + ((i * 29) % 410) / 100, -2.55 + ((i * 47) % 650) / 100, -0.1 + (i % 5) * 0.18);
        drop.rotation.z = -0.16; rain.add(drop);
    }
    root.add(rain);

    const car = new THREE.Group();
    cube(car, 'Car body', 0x111722, [0, 0, 0], [1.15, 0.34, 0.55], { metalness: 0.55, roughness: 0.28 });
    cube(car, 'Car roof', 0x1c2a3d, [0, 0.22, -0.02], [0.62, 0.25, 0.48]);
    for (const side of [-1, 1]) {
        const lamp = cube(car, 'Headlight', 0xffe0a0, [side * 0.43, 0.02, 0.29], [0.2, 0.09, 0.035],
            { emissive: 0xffb84c, emissiveIntensity: 3 });
        const light = new THREE.PointLight(0xffc16a, 5, 3);
        light.position.copy(lamp.position); car.add(light);
    }
    car.position.set(2.65, -2.28, -1.2); car.scale.setScalar(0.72); root.add(car);

    const item = registerObject('THE LAST MESSAGE — cinematic story', 'PROCEDURAL STORY', root);
    const startZ = camera.position.z;

    FACTORY.timeline.to(camera.position, { z: startZ - 0.55, duration: 5, ease: 'power2.out' }, 0);
    FACTORY.timeline.to(person.rotation, { y: 0.08, duration: 2.5, ease: 'power1.inOut' }, 4);
    FACTORY.timeline.to(watcher.position, { x: 0.78, duration: 5, ease: 'power1.inOut' }, 12);
    FACTORY.timeline.to(phone.rotation, { z: -0.28, duration: 0.18, repeat: 7, yoyo: true, ease: 'sine.inOut' }, 20);
    FACTORY.timeline.to(phoneGlow, { intensity: 6, duration: 0.25, repeat: 7, yoyo: true, ease: 'sine.inOut' }, 20);
    FACTORY.timeline.to(camera.position, { z: startZ - 0.95, duration: 4, ease: 'power2.inOut' }, 24);

    $('title-text').textContent = 'THE LAST MESSAGE';
    $('subtitle-text').textContent = 'A 30-SECOND CINEMATIC MYSTERY';
    setStatus('CINEMATIC STORY GENERATED — NO EXTERNAL ASSETS');
    return item;
}

function getCinematicCaption(time) {
    if (time < 4) return '11:47 PM. A message arrives from an unknown number.';
    if (time < 9) return '“DON’T GO HOME TONIGHT.” He thinks it is a prank.';
    if (time < 14) return 'A second message appears: “I CAN SEE YOU.”';
    if (time < 19) return 'He turns around. A figure stands beneath the streetlight.';
    if (time < 24) return 'His phone begins to ring. The caller ID is impossible.';
    return 'THE CALLER IS… HIMSELF.';
}

function drawCinematicHUD(context, width, height, time) {
    context.save();
    context.fillStyle = 'rgba(3, 17, 37, 0.86)';
    context.strokeStyle = 'rgba(49, 165, 255, 0.95)';
    context.lineWidth = 3;
    context.beginPath();
    context.roundRect(width * 0.39, 245, width * 0.55, 150, 20);
    context.fill(); context.stroke();

    context.textAlign = 'left';
    context.fillStyle = '#8ccfff';
    context.font = 'bold 19px Arial';
    context.fillText(time < 24 ? 'UNKNOWN NUMBER' : 'INCOMING CALL', width * 0.43, 281);
    context.fillStyle = '#ffffff';
    context.font = 'bold 24px Arial';
    const message = time < 4 ? 'NEW MESSAGE' : time < 9 ? 'DON’T GO HOME' :
        time < 14 ? 'I CAN SEE YOU' : time < 19 ? 'LOOK BEHIND YOU' :
        time < 24 ? 'INCOMING CALL' : 'CALLER: YOUR NUMBER';
    context.fillText(message, width * 0.43, 327);
    context.fillStyle = '#9ac7ed';
    context.font = '16px Arial';
    context.fillText('11:47 PM', width * 0.43, 364);

    context.fillStyle = 'rgba(2, 8, 18, 0.82)';
    context.fillRect(28, height - 180, width - 56, 108);
    context.fillStyle = '#f1f5fa';
    context.font = 'bold 21px Arial';
    context.textAlign = 'center';
    const caption = getCinematicCaption(time);
    const words = caption.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (context.measureText(candidate).width > width - 90 && line) {
            lines.push(line); line = word;
        } else line = candidate;
    }
    if (line) lines.push(line);
    lines.slice(0, 3).forEach((value, i) =>
        context.fillText(value, width / 2, height - 139 + i * 27));
    context.restore();
}

// =====================================================
// POP-UP BOOK STORY: THE LITTLE STAR
// Hybrid visuals: painted 2D pages, 2.5D paper cut-outs and
// 3D pop-up characters. Every asset is generated in code with
// Three.js geometry and CanvasTexture.
// =====================================================

function createPopUpBookStory() {

    const scene = FACTORY.three.scene;
    const camera = FACTORY.three.camera;

    camera.position.set(0, 4.0, 9.8);
    camera.lookAt(0, 0.35, 0);

    scene.background = new THREE.Color(0x0a0d16);
    scene.fog = new THREE.FogExp2(0x0a0d16, 0.014);

    const root = new THREE.Group();
    root.name = 'THE LITTLE STAR — pop-up book scene';

    const timeline = FACTORY.timeline;

    // ---------- shared helpers ----------

    const canvasTexture = (width, height, draw) => {

        const canvas = document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;

        draw(canvas.getContext('2d'), width, height);

        const texture = new THREE.CanvasTexture(canvas);

        texture.colorSpace = THREE.SRGBColorSpace;

        return texture;
    };

    const flatMaterial = (color, options = {}) =>
        new THREE.MeshStandardMaterial({
            color,
            roughness: 0.82,
            metalness: 0,
            ...options
        });

    const outline = (mesh, scale = 1.05, color = 0x231610) => {

        const shell = new THREE.Mesh(
            mesh.geometry,
            new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })
        );

        shell.scale.setScalar(scale);

        mesh.add(shell);

        return mesh;
    };

    // ---------- lighting ----------

    scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a241a, 1.6));

    const moonlight = new THREE.DirectionalLight(0xa8c2ff, 2.6);
    moonlight.position.set(-4, 7, -3);
    scene.add(moonlight);

    const warmRim = new THREE.PointLight(0xffb066, 42, 16, 2);
    warmRim.position.set(2.8, 2.4, 3.6);
    root.add(warmRim);

    // ---------- wooden table ----------

    const woodTexture = canvasTexture(1024, 1024, (ctx, w, h) => {

        ctx.fillStyle = '#241610';
        ctx.fillRect(0, 0, w, h);

        for (let i = 0; i < 260; i++) {

            const y = Math.random() * h;

            ctx.strokeStyle =
                `rgba(${64 + Math.random() * 44}, ${34 + Math.random() * 18}, ${18 + Math.random() * 10}, ${0.12 + Math.random() * 0.22})`;

            ctx.lineWidth = 1 + Math.random() * 5;

            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(
                w * 0.32, y + (Math.random() - 0.5) * 30,
                w * 0.68, y + (Math.random() - 0.5) * 30,
                w, y + (Math.random() - 0.5) * 12
            );
            ctx.stroke();
        }
    });

    woodTexture.wrapS = THREE.RepeatWrapping;
    woodTexture.wrapT = THREE.RepeatWrapping;
    woodTexture.repeat.set(3, 3);

    const table = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 24),
        new THREE.MeshStandardMaterial({ map: woodTexture, color: 0x8a6450, roughness: 0.9 })
    );

    table.rotation.x = -Math.PI / 2;
    table.position.y = -1.12;
    root.add(table);

    // ---------- candle prop ----------

    const candle = new THREE.Group();

    const brass = flatMaterial(0x8a6a2e, { metalness: 0.7, roughness: 0.35 });

    const candleHolder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.24, 0.1, 16),
        brass
    );
    candleHolder.position.y = 0.05;
    candle.add(candleHolder);

    const candleStick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.85, 14),
        flatMaterial(0xf0e3c8, { roughness: 0.95 })
    );
    candleStick.position.y = 0.52;
    candle.add(candleStick);

    const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.22, 10),
        new THREE.MeshBasicMaterial({ color: 0xffd27a })
    );
    flame.position.y = 1.06;
    candle.add(flame);

    const candleLight = new THREE.PointLight(0xffa85c, 40, 14, 2);
    candleLight.position.y = 1.15;
    candle.add(candleLight);

    candle.position.set(2.0, -1.1, -2.0);
    root.add(candle);

    timeline.to(flame.scale, {
        x: 0.85, y: 1.25, duration: 0.32, yoyo: true, repeat: -1, ease: 'sine.inOut'
    }, 0);

    timeline.to(candleLight, {
        intensity: 34, duration: 0.5, yoyo: true, repeat: -1, ease: 'sine.inOut'
    }, 0);

    // ---------- the book ----------

    const book = new THREE.Group();
    book.position.set(0, -0.62, 0.1);
    book.rotation.x = 0.3;
    book.rotation.y = -0.04;
    root.add(book);

    const leather = flatMaterial(0x3c1722, { roughness: 0.62 });
    const pageCream = flatMaterial(0xe9dcc0, { roughness: 0.95 });

    const backCover = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.06, 3.18), leather);
    backCover.position.y = -0.09;
    book.add(backCover);

    const pageBlock = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.1, 3.02), pageCream);
    book.add(pageBlock);

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 3.02), leather);
    book.add(spine);

    // ---------- 2D layer: painted page illustration ----------

    const spreadTexture = canvasTexture(2048, 1024, (ctx, w, h) => {

        // Night sky.
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#122544');
        sky.addColorStop(0.42, '#24436b');
        sky.addColorStop(0.64, '#4a6478');
        sky.addColorStop(0.82, '#6d6a5e');
        sky.addColorStop(1, '#7d6a52');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Star field.
        for (let i = 0; i < 170; i++) {
            const x = Math.random() * w;
            const y = Math.random() * h * 0.55;
            const radius = Math.random() * 2.2 + 0.6;
            ctx.fillStyle = `rgba(255, 241, 205, ${0.2 + Math.random() * 0.6})`;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }

        // Soft moon glow over the fold.
        const glow = ctx.createRadialGradient(w / 2, h * 0.22, 10, w / 2, h * 0.22, 300);
        glow.addColorStop(0, 'rgba(255, 240, 195, 0.55)');
        glow.addColorStop(0.5, 'rgba(255, 236, 180, 0.16)');
        glow.addColorStop(1, 'rgba(255, 236, 180, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        // Distant hills.
        ctx.fillStyle = '#22384a';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.7);
        ctx.quadraticCurveTo(w * 0.16, h * 0.58, w * 0.34, h * 0.68);
        ctx.quadraticCurveTo(w * 0.52, h * 0.76, w * 0.7, h * 0.66);
        ctx.quadraticCurveTo(w * 0.86, h * 0.58, w, h * 0.7);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Meadow.
        const meadow = ctx.createLinearGradient(0, h * 0.68, 0, h);
        meadow.addColorStop(0, '#2d4c42');
        meadow.addColorStop(1, '#14251d');
        ctx.fillStyle = meadow;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.8);
        ctx.quadraticCurveTo(w * 0.24, h * 0.72, w * 0.5, h * 0.79);
        ctx.quadraticCurveTo(w * 0.76, h * 0.86, w, h * 0.76);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Winding path.
        ctx.fillStyle = 'rgba(213, 186, 138, 0.35)';
        ctx.beginPath();
        ctx.moveTo(w * 0.44, h);
        ctx.bezierCurveTo(w * 0.46, h * 0.92, w * 0.52, h * 0.88, w * 0.5, h * 0.8);
        ctx.bezierCurveTo(w * 0.49, h * 0.77, w * 0.505, h * 0.75, w * 0.515, h * 0.73);
        ctx.lineTo(w * 0.55, h * 0.74);
        ctx.bezierCurveTo(w * 0.535, h * 0.78, w * 0.55, h * 0.82, w * 0.535, h * 0.88);
        ctx.bezierCurveTo(w * 0.52, h * 0.94, w * 0.54, h * 0.97, w * 0.56, h);
        ctx.closePath();
        ctx.fill();

        // Little flowers.
        for (let i = 0; i < 90; i++) {
            const x = Math.random() * w;
            const y = h * 0.78 + Math.random() * h * 0.2;
            ctx.fillStyle = i % 5 === 0
                ? 'rgba(255, 226, 160, 0.5)'
                : 'rgba(120, 170, 130, 0.45)';
            ctx.beginPath();
            ctx.arc(x, y, 1.6 + Math.random() * 1.8, 0, Math.PI * 2);
            ctx.fill();
        }

        // Spine shadow.
        const fold = ctx.createLinearGradient(w / 2 - 46, 0, w / 2 + 46, 0);
        fold.addColorStop(0, 'rgba(10, 6, 2, 0)');
        fold.addColorStop(0.5, 'rgba(10, 6, 2, 0.32)');
        fold.addColorStop(1, 'rgba(10, 6, 2, 0)');
        ctx.fillStyle = fold;
        ctx.fillRect(w / 2 - 46, 0, 92, h);

        // Aged paper grain.
        for (let i = 0; i < 900; i++) {
            ctx.fillStyle = `rgba(40, 26, 12, ${Math.random() * 0.05})`;
            ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }

        // Vignette.
        const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h);
        vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vignette.addColorStop(1, 'rgba(16, 9, 4, 0.55)');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, w, h);

        // Ornament frame.
        ctx.strokeStyle = 'rgba(226, 190, 120, 0.7)';
        ctx.lineWidth = 3;
        ctx.strokeRect(26, 26, w - 52, h - 52);
        ctx.lineWidth = 1;
        ctx.strokeRect(40, 40, w - 80, h - 80);
    });

    const pageGeometry = new THREE.PlaneGeometry(2.0, 2.9);

    [-1, 1].forEach(side => {

        const texture = spreadTexture.clone();
        texture.needsUpdate = true;
        texture.offset.set(side < 0 ? 0 : 0.5, 0);
        texture.repeat.set(0.5, 1);

        const material = new THREE.MeshStandardMaterial({
            map: texture,
            emissive: 0xffffff,
            emissiveMap: texture,
            emissiveIntensity: 0.35,
            roughness: 0.95,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide
        });

        const page = new THREE.Mesh(pageGeometry, material);
        page.rotation.x = -Math.PI / 2;
        page.position.set(side * 1.0, 0.055, 0);
        book.add(page);

        timeline.to(material, {
            opacity: 1, duration: 1.6, ease: 'sine.out'
        }, 1.4);
    });

    // ---------- pop-up mechanics ----------

    const popPivot = (x, z, base = 0.07) => {

        const pivot = new THREE.Group();
        pivot.position.set(x, base, z);
        pivot.rotation.x = -Math.PI / 2;
        book.add(pivot);

        return pivot;
    };

    const popUp = (pivot, at, duration = 1.0, resting = 0) => {

        pivot.scale.setScalar(0.001);

        timeline.to(pivot.rotation, {
            x: resting,
            duration,
            ease: 'back.out(1.6)'
        }, at);

        timeline.to(pivot.scale, {
            x: 1, y: 1, z: 1,
            duration: duration * 0.8,
            ease: 'back.out(2)'
        }, at);
    };

    // ---------- 2.5D layer: paper cut-outs ----------

    const moonTexture = canvasTexture(512, 512, (ctx, w, h) => {

        const glow = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);

        glow.addColorStop(0, 'rgba(255, 243, 205, 0.95)');
        glow.addColorStop(0.28, 'rgba(255, 236, 180, 0.5)');
        glow.addColorStop(1, 'rgba(255, 230, 160, 0)');

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#fff1c4';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.17, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(214, 196, 150, 0.45)';
        [[-26, -18, 16], [22, 24, 11], [8, -34, 8], [-14, 36, 12]].forEach(([dx, dy, r]) => {
            ctx.beginPath();
            ctx.arc(w / 2 + dx, h / 2 + dy, r, 0, Math.PI * 2);
            ctx.fill();
        });
    });

    const pineTexture = canvasTexture(1024, 512, (ctx, w, h) => {

        for (let i = 0; i < 9; i++) {

            const x = 70 + i * 112 + (i % 3) * 14;
            const size = 120 + (i % 4) * 34;
            const baseY = h - 10;

            for (let tier = 0; tier < 3; tier++) {

                const t = tier / 3;
                const half = size * (0.4 - t * 0.09);
                const top = baseY - size * (0.55 + t * 0.32);

                ctx.beginPath();
                ctx.moveTo(x, top - size * 0.16);
                ctx.lineTo(x - half, top + size * 0.3);
                ctx.lineTo(x + half, top + size * 0.3);
                ctx.closePath();

                ctx.lineJoin = 'round';
                ctx.strokeStyle = '#e9dcc0';
                ctx.lineWidth = 12;
                ctx.stroke();

                ctx.fillStyle = '#2d6354';
                ctx.fill();
            }
        }
    });

    const hillTexture = canvasTexture(1024, 512, (ctx, w, h) => {

        const drawHill = (points, color) => {

            ctx.beginPath();
            ctx.moveTo(points[0][0], h);

            points.forEach(([x, y]) => ctx.lineTo(x, y));

            ctx.lineTo(points[points.length - 1][0], h);
            ctx.closePath();

            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#e9dcc0';
            ctx.lineWidth = 14;
            ctx.stroke();

            ctx.fillStyle = color;
            ctx.fill();
        };

        drawHill(
            [[0, h * 0.55], [w * 0.22, h * 0.35], [w * 0.45, h * 0.6], [w * 0.7, h * 0.32], [w, h * 0.58]],
            '#345f60'
        );

        drawHill(
            [[0, h * 0.8], [w * 0.3, h * 0.62], [w * 0.62, h * 0.85], [w, h * 0.66]],
            '#477a5f'
        );
    });

    const grassTexture = canvasTexture(1024, 256, (ctx, w, h) => {

        ctx.lineJoin = 'round';

        for (let i = 0; i < 26; i++) {

            const x = 12 + i * 40;
            const height = h * (0.45 + (i % 5) * 0.12);

            ctx.beginPath();
            ctx.moveTo(x - 16, h);
            ctx.quadraticCurveTo(x - 6, h - height * 0.6, x + (i % 2 ? 8 : -8), h - height);
            ctx.quadraticCurveTo(x + 6, h - height * 0.55, x + 16, h);
            ctx.closePath();

            ctx.strokeStyle = '#e9dcc0';
            ctx.lineWidth = 10;
            ctx.stroke();

            ctx.fillStyle = i % 3 === 0 ? '#4f8362' : '#3f6f55';
            ctx.fill();
        }
    });

    const layerMoon = popPivot(0.35, -1.2, 0.09);
    const moonPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 1.7),
        new THREE.MeshBasicMaterial({
            map: moonTexture,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide
        })
    );
    moonPlane.position.y = 0.85;
    layerMoon.add(moonPlane);
    popUp(layerMoon, 2.6, 1.2, -0.08);

    const layerPines = popPivot(-1.2, -0.9);
    const pinePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 0.8),
        new THREE.MeshBasicMaterial({
            map: pineTexture,
            transparent: true,
            alphaTest: 0.02,
            side: THREE.DoubleSide
        })
    );
    pinePlane.position.y = 0.4;
    layerPines.add(pinePlane);
    popUp(layerPines, 3.4, 1.1, -0.12);

    const layerHills = popPivot(1.1, -0.8);
    const hillPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 0.62),
        new THREE.MeshBasicMaterial({
            map: hillTexture,
            transparent: true,
            alphaTest: 0.02,
            side: THREE.DoubleSide
        })
    );
    hillPlane.position.y = 0.31;
    layerHills.add(hillPlane);
    popUp(layerHills, 4.1, 1.1, -0.12);

    const layerGrass = popPivot(0, 1.05);
    const grassPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 0.42),
        new THREE.MeshBasicMaterial({
            map: grassTexture,
            transparent: true,
            alphaTest: 0.02,
            side: THREE.DoubleSide
        })
    );
    grassPlane.position.y = 0.21;
    layerGrass.add(grassPlane);
    popUp(layerGrass, 4.8, 1.0, -0.05);

    // ---------- 3D layer: pop-up fox ----------

    const foxPivot = popPivot(0.8, 0.35);

    const fox = new THREE.Group();
    fox.scale.setScalar(1.12);
    fox.rotation.y = -0.18;

    const foxOrange = flatMaterial(0xe07f38);
    const foxCream = flatMaterial(0xffe3c0);
    const foxDark = flatMaterial(0x2a1a14);

    const foxBody = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), foxOrange);
    foxBody.position.set(0, 0.52, 0);
    foxBody.scale.set(0.46, 0.42, 0.36);
    outline(foxBody);
    fox.add(foxBody);

    const foxChest = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), foxCream);
    foxChest.position.set(0.06, 0.42, 0.2);
    foxChest.scale.set(0.24, 0.3, 0.16);
    fox.add(foxChest);

    const foxHead = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), foxOrange);
    foxHead.position.set(0.1, 1.02, 0.02);
    foxHead.scale.set(0.34, 0.32, 0.3);
    outline(foxHead);
    fox.add(foxHead);

    const foxMuzzle = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), foxCream);
    foxMuzzle.position.set(0.3, 0.92, 0.2);
    foxMuzzle.scale.set(0.19, 0.12, 0.13);
    fox.add(foxMuzzle);

    const foxNose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), foxDark);
    foxNose.position.set(0.46, 0.95, 0.29);
    fox.add(foxNose);

    [-1, 1].forEach(side => {

        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 4), foxOrange);
        ear.position.set(0.1 + side * 0.18, 1.36, -0.02);
        ear.rotation.z = side * -0.16;
        outline(ear, 1.1);
        fox.add(ear);
    });

    [-1, 1].forEach(side => {

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), foxDark);
        eye.position.set(0.2 + side * 0.11, 1.06, 0.26);
        fox.add(eye);

        const sparkle = new THREE.Mesh(
            new THREE.SphereGeometry(0.014, 8, 6),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        sparkle.position.set(0.21 + side * 0.11, 1.075, 0.295);
        fox.add(sparkle);
    });

    const tail = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), foxOrange);
    tail.position.set(-0.42, 0.5, -0.12);
    tail.scale.set(0.34, 0.18, 0.2);
    tail.rotation.z = 0.5;
    outline(tail);
    fox.add(tail);

    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), foxCream);
    tailTip.position.set(-0.66, 0.66, -0.1);
    tailTip.scale.set(0.13, 0.1, 0.1);
    fox.add(tailTip);

    [-0.18, 0.18].forEach(x => {

        const paw = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), foxCream);
        paw.position.set(x, 0.12, 0.14);
        paw.scale.set(0.11, 0.09, 0.12);
        fox.add(paw);
    });

    foxPivot.add(fox);
    popUp(foxPivot, 7.6, 0.9);

    timeline.to(fox.position, {
        y: 0.12, duration: 0.26, yoyo: true, repeat: 3, ease: 'sine.inOut'
    }, 9.2);

    timeline.to(fox.rotation, {
        z: 0.06, duration: 1.1, yoyo: true, repeat: 1, ease: 'sine.inOut'
    }, 10.4);

    // ---------- 3D layer: pop-up firefly ----------

    const fireflyPivot = popPivot(-0.85, 0.15);

    const firefly = new THREE.Group();
    firefly.scale.setScalar(1.5);

    const fireflyGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffe98a })
    );
    firefly.add(fireflyGlow);

    const fireflyBody = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 10, 8),
        flatMaterial(0x3c4a50)
    );
    fireflyBody.position.set(0, 0.1, 0);
    firefly.add(fireflyBody);

    const wingMaterial = new THREE.MeshBasicMaterial({
        color: 0xd8f3ff,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
    });

    const wings = [-1, 1].map(side => {

        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), wingMaterial);
        wing.position.set(side * 0.1, 0.12, -0.01);
        wing.scale.set(1.3, 0.5, 0.12);
        wing.rotation.z = side * 0.5;
        firefly.add(wing);

        return wing;
    });

    const fireflyLight = new THREE.PointLight(0xffe07a, 2.5, 4, 2);
    firefly.add(fireflyLight);

    fireflyPivot.add(firefly);
    popUp(fireflyPivot, 11.6, 0.9);

    wings.forEach(wing => {

        timeline.to(wing.rotation, {
            z: wing.rotation.z + (wing.rotation.z > 0 ? 0.7 : -0.7),
            duration: 0.14,
            yoyo: true,
            repeat: 36,
            ease: 'sine.inOut'
        }, 12);
    });

    timeline.to(fireflyLight, {
        intensity: 4.5, duration: 0.45, yoyo: true, repeat: 20, ease: 'sine.inOut'
    }, 12);

    timeline.to(firefly.position, {
        x: -0.25, y: 0.55, z: 0.35, duration: 2.6, ease: 'sine.inOut'
    }, 12.8);

    timeline.to(firefly.position, {
        x: 0.2, y: 0.95, z: 0.45, duration: 2.6, ease: 'sine.inOut'
    }, 15.4);

    timeline.to(firefly.position, {
        x: -0.05, y: 1.6, z: 0.3, duration: 4.2, ease: 'sine.inOut'
    }, 18);

    timeline.to(firefly.position, {
        x: -0.45, y: 2.1, z: 0.2, duration: 5, ease: 'sine.inOut'
    }, 22.2);

    // ---------- 3D layer: pop-up star ----------

    const starShape = new THREE.Shape();

    for (let i = 0; i < 10; i++) {

        const radius = i % 2 === 0 ? 0.55 : 0.24;
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        if (i === 0) starShape.moveTo(x, y);
        else starShape.lineTo(x, y);
    }

    starShape.closePath();

    const starGeometry = new THREE.ExtrudeGeometry(starShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.035,
        bevelThickness: 0.035
    });
    starGeometry.center();

    const starMaterial = new THREE.MeshStandardMaterial({
        color: 0xffd65c,
        emissive: 0xffb52e,
        emissiveIntensity: 0.25,
        roughness: 0.3,
        metalness: 0.1
    });

    const starPivot = popPivot(-0.2, -0.35);

    const starHolder = new THREE.Group();
    starHolder.position.y = 0.55;
    starPivot.add(starHolder);

    const starMesh = new THREE.Mesh(starGeometry, starMaterial);
    starMesh.scale.setScalar(1.15);
    outline(starMesh, 1.06, 0x4a2c08);
    starHolder.add(starMesh);

    const starGlowTexture = canvasTexture(256, 256, (ctx, w, h) => {

        const glow = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);

        glow.addColorStop(0, 'rgba(255, 236, 170, 0.9)');
        glow.addColorStop(0.4, 'rgba(255, 220, 130, 0.35)');
        glow.addColorStop(1, 'rgba(255, 210, 110, 0)');

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
    });

    const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: starGlowTexture,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0
    }));
    starGlow.scale.set(1.2, 1.2, 1);
    starHolder.add(starGlow);

    timeline.to(starGlow.material, { opacity: 0.9, duration: 3 }, 18);

    timeline.to(starGlow.scale, {
        x: 2.3, y: 2.3, duration: 3.2, ease: 'sine.out'
    }, 18);

    const starLight = new THREE.PointLight(0xffd45a, 0.5, 8, 2);
    starLight.position.set(0, 0, 0.5);
    starHolder.add(starLight);

    popUp(starPivot, 15.4, 1.0);

    timeline.to(starHolder.position, {
        y: 2.25, duration: 3.6, ease: 'power2.out'
    }, 18);

    timeline.to(starMaterial, {
        emissiveIntensity: 1.7, duration: 3.2, ease: 'sine.inOut'
    }, 18);

    timeline.to(starLight, {
        intensity: 5, duration: 3.2, ease: 'sine.inOut'
    }, 18);

    timeline.to(starMesh.rotation, {
        y: Math.PI * 2, duration: 14, ease: 'none'
    }, 16.4);

    // ---------- final sparkle burst ----------

    const sparkles = new THREE.Group();
    sparkles.position.set(0, 0.1, -0.45);
    book.add(sparkles);

    for (let i = 0; i < 15; i++) {

        const material = new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? 0xfff3c4 : 0xffd98a,
            transparent: true,
            opacity: 0
        });

        const spark = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.035 + (i % 3) * 0.02),
            material
        );

        const angle = (i / 15) * Math.PI * 2;
        const radius = 0.45 + (i % 5) * 0.16;

        spark.position.set(
            Math.cos(angle) * radius,
            0.3 + (i % 4) * 0.2,
            Math.sin(angle) * radius * 0.55
        );

        sparkles.add(spark);

        const at = 18.6 + i * 0.16;

        timeline.to(material, { opacity: 0.95, duration: 1.0, ease: 'sine.out' }, at);

        timeline.to(spark.position, {
            y: spark.position.y + 1.0, duration: 3.4, ease: 'sine.out'
        }, at);

        timeline.to(spark.scale, {
            x: 1.7, y: 1.7, z: 1.7, duration: 1.4, yoyo: true, repeat: 1, ease: 'sine.inOut'
        }, at);

        timeline.to(material, { opacity: 0, duration: 2.0, ease: 'sine.in' }, at + 3.0);
    }

    const pageGlow = new THREE.PointLight(0xffdf9e, 0, 7, 2);
    pageGlow.position.set(0, 0.8, 0.3);
    book.add(pageGlow);

    timeline.to(pageGlow, {
        intensity: 18, duration: 4, ease: 'sine.inOut'
    }, 18.5);

    // ---------- camera & book motion ----------

    timeline.to(camera.position, {
        y: 3.2, z: 8.9, duration: 6, ease: 'power2.out'
    }, 0);

    timeline.to(camera.position, {
        y: 2.95, z: 8.2, duration: 12, ease: 'sine.inOut'
    }, 10);

    timeline.to(camera.position, {
        y: 3.3, z: 9.0, duration: 6, ease: 'sine.inOut'
    }, 24);

    timeline.to(book.rotation, {
        x: 0.27, duration: 1.4, yoyo: true, repeat: 1, ease: 'sine.inOut'
    }, 1.2);

    timeline.to(book.rotation, {
        y: 0.03, duration: 7, ease: 'sine.inOut'
    }, 23);

    $('title-text').textContent = 'THE LITTLE STAR';
    $('subtitle-text').textContent = 'A POP-UP TALE IN 2D · 2.5D · 3D';

    setStatus('POP-UP BOOK STORY GENERATED');

    return registerObject('THE LITTLE STAR — pop-up book', 'POP-UP STORY', root);
}

function getPopUpBookCaption(time) {

    if (time < 4.5) return 'In the candlelight, an old storybook opens by itself…';
    if (time < 8) return 'Paper hills and pine trees unfold, layer by layer.';
    if (time < 12.5) return 'A little fox pops out of the page, curious and brave.';
    if (time < 17) return 'A firefly drifts by, carrying a spark of warm light.';
    if (time < 23) return 'Together they lift the fallen star back into the night sky.';
    return 'And the little book glowed brighter than ever. The end.';
}

function drawPopUpBookHUD(context, width, height, time) {

    context.save();

    const center = width / 2;

    // Gold divider under the title.
    context.strokeStyle = 'rgba(226, 190, 120, 0.85)';
    context.lineWidth = 2;

    context.beginPath();
    context.moveTo(center - 150, 214);
    context.lineTo(center - 24, 214);
    context.moveTo(center + 24, 214);
    context.lineTo(center + 150, 214);
    context.stroke();

    context.fillStyle = '#e7c168';
    context.beginPath();
    context.moveTo(center, 204);
    context.lineTo(center + 10, 214);
    context.lineTo(center, 224);
    context.lineTo(center - 10, 214);
    context.closePath();
    context.fill();

    context.fillStyle = 'rgba(231, 193, 104, 0.9)';
    context.font = 'bold 15px Georgia';
    context.textAlign = 'center';
    context.fillText('A   P O P - U P   T A L E', center, 250);

    // Caption panel.
    const caption = getPopUpBookCaption(time);

    context.font = 'italic 26px Georgia';

    const maxWidth = width - 140;
    const words = caption.split(' ');
    const lines = [];
    let line = '';

    for (const word of words) {

        const candidate = line ? `${line} ${word}` : word;

        if (context.measureText(candidate).width > maxWidth && line) {
            lines.push(line);
            line = word;
        } else {
            line = candidate;
        }
    }

    if (line) lines.push(line);

    const panelHeight = 42 + lines.length * 34;
    const panelTop = height - 96 - panelHeight;

    context.fillStyle = 'rgba(14, 9, 5, 0.72)';
    context.strokeStyle = 'rgba(226, 190, 120, 0.5)';
    context.lineWidth = 1.5;

    context.beginPath();
    context.roundRect(44, panelTop, width - 88, panelHeight, 16);
    context.fill();
    context.stroke();

    context.fillStyle = '#f3e6ce';
    context.textAlign = 'center';

    lines.forEach((value, index) => {
        context.fillText(value, center, panelTop + 40 + index * 34);
    });

    context.restore();
}

// =====================================================
// 15. INITIALIZE PRODUCTION FACTORY
function createProceduralStory() {

    const makeMaterial = (color, roughness = 0.7, emissive = 0x000000, intensity = 0) =>
        new THREE.MeshStandardMaterial({
            color,
            roughness,
            metalness: 0,
            emissive,
            emissiveIntensity: intensity
        });

    const makeBall = (parent, name, color, position, scale, materialOptions = {}) => {
        const geometry = new THREE.SphereGeometry(1, 20, 14);
        const material = new THREE.MeshStandardMaterial({
            color,
            roughness: 0.72,
            ...materialOptions
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = name;
        mesh.position.set(...position);
        mesh.scale.set(...scale);
        parent.add(mesh);
        return mesh;
    };

    // FOX CHARACTER
    const fox = new THREE.Group();
    fox.name = 'Little Fox';

    makeBall(fox, 'Fox body', 0xd96b2b, [0, 0, 0], [0.78, 0.52, 0.48]);
    makeBall(fox, 'Fox chest', 0xf4c28b, [0.22, -0.22, 0.34], [0.42, 0.34, 0.2]);
    makeBall(fox, 'Fox head', 0xe98236, [0.42, 0.48, 0.08], [0.53, 0.5, 0.43]);

    const earMaterial = makeMaterial(0xe98236);
    const innerEarMaterial = makeMaterial(0x5b2930);

    [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(
            new THREE.ConeGeometry(0.19, 0.48, 5),
            earMaterial
        );
        ear.position.set(0.42 + side * 0.29, 0.91, 0.04);
        ear.rotation.z = side * -0.18;
        fox.add(ear);

        const inner = new THREE.Mesh(
            new THREE.ConeGeometry(0.105, 0.29, 5),
            innerEarMaterial
        );
        inner.position.set(0.42 + side * 0.29, 0.91, 0.205);
        inner.rotation.z = side * -0.18;
        fox.add(inner);
    });

    makeBall(fox, 'Fox muzzle', 0xffe2bd, [0.73, 0.29, 0.43], [0.3, 0.2, 0.22]);
    makeBall(fox, 'Fox nose', 0x2a1b22, [0.94, 0.34, 0.59], [0.075, 0.06, 0.055]);

    [-1, 1].forEach((side) => {
        makeBall(fox, 'Fox eye', 0x17131a, [0.42 + side * 0.19, 0.54, 0.46], [0.045, 0.065, 0.035]);
        makeBall(fox, 'Eye sparkle', 0xffffff, [0.435 + side * 0.19, 0.565, 0.493], [0.014, 0.018, 0.012]);
    });

    const tail = makeBall(fox, 'Fox fluffy tail', 0xe98236, [-0.83, 0.18, -0.12], [0.62, 0.27, 0.3]);
    tail.rotation.z = -0.48;
    const tailTip = makeBall(fox, 'Fox tail tip', 0xffe2bd, [-1.22, 0.39, -0.08], [0.24, 0.19, 0.22]);

    [-0.35, 0.35].forEach((x) => {
        makeBall(fox, 'Fox paw', 0xf4c28b, [x, -0.48, 0.18], [0.2, 0.13, 0.22]);
    });

    fox.position.set(-2.25, -1.25, 0.1);
    fox.scale.setScalar(0.82);
    const foxItem = registerObject('Little Fox — procedural character', 'STORY CHARACTER', fox);

    // FIREFLY CHARACTER
    const firefly = new THREE.Group();
    firefly.name = 'Firefly';

    const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0xffef83
    });
    const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 18, 14),
        glowMaterial
    );
    firefly.add(glow);

    makeBall(firefly, 'Firefly head', 0x4a5b62, [0, 0.22, 0], [0.16, 0.16, 0.16]);
    makeBall(firefly, 'Firefly eye left', 0x101820, [-0.07, 0.24, 0.13], [0.025, 0.035, 0.02]);
    makeBall(firefly, 'Firefly eye right', 0x101820, [0.07, 0.24, 0.13], [0.025, 0.035, 0.02]);

    const wingMaterial = new THREE.MeshBasicMaterial({
        color: 0xb9edff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide
    });

    [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 14, 10),
            wingMaterial
        );
        wing.position.set(side * 0.2, 0.12, -0.02);
        wing.scale.set(1.2, 0.42, 0.08);
        wing.rotation.z = side * 0.35;
        firefly.add(wing);
    });

    const fireflyLight = new THREE.PointLight(0xffd96b, 2.2, 5);
    fireflyLight.position.set(0, 0, 0.3);
    firefly.add(fireflyLight);

    firefly.position.set(2.3, -0.15, 0.55);
    const fireflyItem = registerObject('Firefly — procedural character', 'STORY CHARACTER', firefly);

    // THE STAR — ShapeGeometry is generated mathematically.
    const starShape = new THREE.Shape();
    const outerRadius = 0.62;
    const innerRadius = 0.27;

    for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        if (i === 0) starShape.moveTo(x, y);
        else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const starGeometry = new THREE.ExtrudeGeometry(starShape, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.035,
        bevelThickness: 0.035
    });
    starGeometry.center();

    const starMaterial = new THREE.MeshStandardMaterial({
        color: 0xffd65c,
        emissive: 0xffb51b,
        emissiveIntensity: 0.12,
        roughness: 0.3,
        metalness: 0.08
    });

    const star = new THREE.Group();
    star.name = 'Little Star';
    const starMesh = new THREE.Mesh(starGeometry, starMaterial);
    star.add(starMesh);

    const starLight = new THREE.PointLight(0xffd45a, 0.25, 7);
    starLight.position.set(0, 0, 0.6);
    star.add(starLight);

    star.position.set(0.25, 2.15, 0.1);
    star.scale.setScalar(0.08);
    const starItem = registerObject('Little Star — procedural prop', 'STORY PROP', star);

    // PROCEDURAL NIGHT MEADOW
    const meadow = new THREE.Group();
    meadow.name = 'Night Meadow';

    const hill = makeBall(
        meadow,
        'Meadow hill',
        0x183c43,
        [0, -2.55, -0.8],
        [5.5, 0.68, 1.2]
    );

    const grassMaterial = makeMaterial(0x39745a);
    for (let i = 0; i < 13; i++) {
        const x = -3.4 + i * 0.56;
        const grass = new THREE.Mesh(
            new THREE.ConeGeometry(0.075, 0.38 + (i % 3) * 0.08, 5),
            grassMaterial
        );
        grass.position.set(x, -2.05 + (i % 2) * 0.08, -0.2);
        grass.rotation.z = (i % 2 ? 1 : -1) * 0.18;
        meadow.add(grass);
    }

    registerObject('Moonlit meadow — procedural scenery', 'STORY ENVIRONMENT', meadow);

    // SMALL STARS IN THE SKY
    const sky = new THREE.Group();
    sky.name = 'Sky sparkles';
    for (let i = 0; i < 24; i++) {
        const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.018 + (i % 3) * 0.009, 8, 6),
            new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? 0xffd978 : 0xb7d9f7 })
        );
        dot.position.set(
            -2.0 + ((i * 37) % 400) / 100,
            0.65 + ((i * 19) % 280) / 100,
            -0.35
        );
        sky.add(dot);
    }
    registerObject('Sky sparkles — procedural scenery', 'STORY ENVIRONMENT', sky);

    // STORY ANIMATION — 30 seconds, six connected beats.
    FACTORY.timeline.to(fox.position, {
        x: -0.72,
        duration: 5,
        ease: 'power2.out'
    }, 0);

    FACTORY.timeline.to(fox.rotation, {
        z: 0.055,
        duration: 1.2,
        yoyo: true,
        repeat: 1,
        ease: 'sine.inOut'
    }, 5);

    FACTORY.timeline.to(firefly.position, {
        x: 0.95,
        y: 0.35,
        duration: 5,
        ease: 'power1.inOut'
    }, 6);

    FACTORY.timeline.to(firefly.position, {
        x: 0.45,
        y: 0.05,
        duration: 3,
        ease: 'sine.inOut'
    }, 12);

    FACTORY.timeline.to(fox.position, {
        y: -1.08,
        duration: 1.5,
        yoyo: true,
        repeat: 1,
        ease: 'sine.inOut'
    }, 13);

    FACTORY.timeline.to(star.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 3.5,
        ease: 'back.out(1.7)'
    }, 17);

    FACTORY.timeline.to(starMaterial, {
        emissiveIntensity: 1.8,
        duration: 3,
        ease: 'sine.inOut'
    }, 17);

    FACTORY.timeline.to(starLight, {
        intensity: 2.8,
        duration: 3,
        ease: 'sine.inOut'
    }, 17);

    FACTORY.timeline.to(firefly.scale, {
        x: 1.25,
        y: 1.25,
        z: 1.25,
        duration: 0.8,
        yoyo: true,
        repeat: 5,
        ease: 'sine.inOut'
    }, 18);

    FACTORY.timeline.to(fox.rotation, {
        z: -0.06,
        duration: 1.2,
        yoyo: true,
        repeat: 1,
        ease: 'sine.inOut'
    }, 22);

    FACTORY.timeline.to(fox.position, {
        x: -0.95,
        duration: 3,
        ease: 'sine.inOut'
    }, 24);

    $('title-text').textContent = 'THE LITTLE STAR';
    $('subtitle-text').textContent = 'A FOX, A FIREFLY & A WISH';

    setStatus('PROCEDURAL STORY CREATED — NO EXTERNAL ASSETS');

    return {
        fox: foxItem,
        firefly: fireflyItem,
        star: starItem
    };
}

function getStoryCaption(time) {

    if (time < 5) return 'One quiet night, a little fox found a star that had lost its light.';
    if (time < 11) return 'A tiny firefly appeared, carrying a warm golden glow.';
    if (time < 17) return 'Together, they travelled through the moonlit meadow.';
    if (time < 22) return 'The firefly shared its light, and the little star began to shine.';
    if (time < 27) return 'The sky grew brighter. The fox knew the star was never alone.';
    return 'And from that night on, three little lights watched over the world.';
}

// =====================================================
// 16. INITIALIZE PRODUCTION FACTORY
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

        // Build the 60-second pop-up storybook film. All visuals are
        // generated in code: forest, fox rig, magic book and star.
        const film = createTheLittleStar({
            scene: FACTORY.three.scene,
            camera: FACTORY.three.camera,
            timeline: FACTORY.timeline,
            register: registerObject,
            onFrame: registerFrameHook
        });

        FACTORY.storyHUD = film.hud;

        $('title-text').textContent = film.title;
        $('subtitle-text').textContent = film.subtitle;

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
