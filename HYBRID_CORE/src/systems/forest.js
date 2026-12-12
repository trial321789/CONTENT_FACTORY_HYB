import * as THREE from 'three';

// =====================================================
// MOONLIT FOREST ENVIRONMENT
// Layered depth system: sky, background silhouettes,
// middle-ground forest, playable clearing, foreground
// framing. Grass is instanced, fireflies are sprites.
// =====================================================

const PATH_POINTS = [
    [-2.8, 3.4],
    [-1.9, 2.6],
    [-1.1, 1.7],
    [-0.45, 0.8],
    [0.0, -0.1],
    [0.35, -1.0],
    [0.5, -2.2],
    [0.55, -3.6]
];

const makeRandom = seed => () =>
    (seed = (seed * 16807) % 2147483647) / 2147483647;

const canvasTexture = (width, height, draw) => {

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    draw(canvas.getContext('2d'), width, height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
};

const flat = (color, options = {}) =>
    new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85,
        metalness: 0,
        ...options
    });

export function createForest(scene) {

    const group = new THREE.Group();
    group.name = 'Moonlit Forest';

    const random = makeRandom(9021);

    const pathCurve = new THREE.CatmullRomCurve3(
        PATH_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z))
    );

    const pathLength = pathCurve.getLength();

    // ---------- sky (2D backdrop) ----------

    const skyTexture = canvasTexture(720, 1280, (ctx, w, h) => {

        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#050a1c');
        sky.addColorStop(0.42, '#0d1c3c');
        sky.addColorStop(0.72, '#182c4e');
        sky.addColorStop(1, '#2b3c55');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        for (let i = 0; i < 210; i++) {
            const x = random() * w;
            const y = random() * h * 0.62;
            const r = random() * 1.8 + 0.4;
            ctx.fillStyle = `rgba(226, 238, 255, ${0.15 + random() * 0.6})`;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Moon with halo.
        const moonX = w * 0.72;
        const moonY = h * 0.2;

        const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 190);
        halo.addColorStop(0, 'rgba(255, 246, 214, 0.5)');
        halo.addColorStop(0.45, 'rgba(210, 226, 255, 0.12)');
        halo.addColorStop(1, 'rgba(200, 220, 255, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#f8f1d6';
        ctx.beginPath();
        ctx.arc(moonX, moonY, 52, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(196, 202, 196, 0.4)';
        [[-16, -8, 10], [14, 12, 7], [4, -22, 5], [-8, 20, 8]].forEach(([dx, dy, r]) => {
            ctx.beginPath();
            ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2);
            ctx.fill();
        });
    });

    scene.background = skyTexture;

    // ---------- ground with the matching path ----------

    const groundTexture = canvasTexture(1024, 1024, (ctx, w, h) => {

        ctx.fillStyle = '#16302a';
        ctx.fillRect(0, 0, w, h);

        // Soft moss patches.
        for (let i = 0; i < 240; i++) {
            const x = random() * w;
            const y = random() * h;
            const radius = 6 + random() * 34;
            ctx.fillStyle = i % 3 === 0
                ? 'rgba(52, 96, 72, 0.14)'
                : 'rgba(22, 54, 52, 0.18)';
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }

        // Path drawn from the same world curve as the fox walk.
        const toPixel = ([x, z]) => [
            (x + 15) / 30 * w,
            (z + 15) / 30 * h
        ];

        const drawPath = (width, color) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            PATH_POINTS.forEach((point, index) => {
                const [px, py] = toPixel(point);
                if (index === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.stroke();
        };

        drawPath(46, 'rgba(70, 88, 72, 0.65)');
        drawPath(34, 'rgba(116, 118, 92, 0.65)');
        drawPath(22, 'rgba(150, 138, 102, 0.6)');

        // Pebbles along the path.
        for (let i = 0; i < 90; i++) {
            const t = random();
            const point = pathCurve.getPointAt(t);
            const [px, py] = toPixel([point.x, point.z]);
            ctx.fillStyle = `rgba(160, 156, 130, ${0.08 + random() * 0.2})`;
            ctx.beginPath();
            ctx.arc(
                px + (random() - 0.5) * 30,
                py + (random() - 0.5) * 30,
                1 + random() * 3,
                0, Math.PI * 2
            );
            ctx.fill();
        }

        // Falling-off darkness at the edges.
        const vignette = ctx.createRadialGradient(w / 2, h * 0.55, h * 0.2, w / 2, h * 0.55, h * 0.85);
        vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vignette.addColorStop(1, 'rgba(2, 6, 10, 0.6)');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, w, h);
    });

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(30, 30),
        new THREE.MeshStandardMaterial({ map: groundTexture, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // ---------- background forest silhouettes (2.5D layers) ----------

    const silhouetteTexture = (layers) => canvasTexture(1024, 512, (ctx, w, h) => {

        layers.forEach((color, layerIndex) => {

            ctx.fillStyle = color;
            const base = h * (0.55 + layerIndex * 0.2);

            for (let i = 0; i < 26; i++) {

                const x = (i / 26) * w + (layerIndex * 17) % 40;
                const size = h * (0.22 + random() * 0.3) * (1 - layerIndex * 0.15);

                ctx.beginPath();
                ctx.moveTo(x, base - size);
                ctx.lineTo(x - size * 0.34, base);
                ctx.lineTo(x + size * 0.34, base);
                ctx.closePath();
                ctx.fill();
            }

            ctx.fillRect(0, base, w, h - base);
        });
    });

    [
        { z: -10.5, y: 0.6, width: 22, height: 7, layers: ['#0a1424', '#0c1a2c'] },
        { z: -7.5, y: 0.4, width: 18, height: 5.4, layers: ['#0e1e30'] }
    ].forEach(layer => {

        const plane = new THREE.Mesh(
            new THREE.PlaneGeometry(layer.width, layer.height),
            new THREE.MeshBasicMaterial({
                map: silhouetteTexture(layer.layers),
                transparent: true,
                depthWrite: false
            })
        );

        plane.position.set(0, layer.y + layer.height / 2, layer.z);
        group.add(plane);
    });

    // ---------- middle-ground trees ----------

    const trunkMaterial = flat(0x33221a);
    const canopyMaterials = [
        flat(0x265948),
        flat(0x2f6b57),
        flat(0x1f4a3f)
    ];

    const createTree = (scale, kind, canopyMaterial) => {

        const tree = new THREE.Group();

        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.07 * scale, 0.15 * scale, 1.3 * scale, 7),
            trunkMaterial
        );
        trunk.position.y = 0.65 * scale;
        tree.add(trunk);

        if (kind === 'pine') {

            for (let i = 0; i < 3; i++) {
                const cone = new THREE.Mesh(
                    new THREE.ConeGeometry((0.8 - i * 0.17) * scale, 1.05 * scale, 8),
                    canopyMaterial
                );
                cone.position.y = (1.1 + i * 0.5) * scale;
                cone.rotation.y = i * 0.6;
                tree.add(cone);
            }

        } else {

            const blob = new THREE.Mesh(
                new THREE.IcosahedronGeometry(0.75 * scale, 1),
                canopyMaterial
            );
            blob.position.y = 1.75 * scale;
            blob.scale.set(1, 0.85, 0.9);
            tree.add(blob);

            const blobSmall = new THREE.Mesh(
                new THREE.IcosahedronGeometry(0.5 * scale, 1),
                canopyMaterial
            );
            blobSmall.position.set(0.45 * scale, 1.45 * scale, 0.2 * scale);
            tree.add(blobSmall);
        }

        return tree;
    };

    const trees = [];

    const treeSpots = [
        [-4.6, -3.2, 1.5], [-3.4, -1.0, 1.1], [-5.2, 1.2, 1.3],
        [3.2, -2.6, 1.4], [4.6, 0.2, 1.2], [3.0, 2.2, 1.0],
        [-2.6, -5.6, 1.6], [2.2, -5.2, 1.5], [0.6, -7.2, 1.7],
        [-6.4, -4.8, 1.9], [6.0, -3.8, 1.7], [1.6, 4.2, 1.2]
    ];

    treeSpots.forEach(([x, z, scale], index) => {

        const tree = createTree(
            scale,
            index % 3 === 0 ? 'blob' : 'pine',
            canopyMaterials[index % canopyMaterials.length]
        );

        tree.position.set(x, 0, z);
        tree.rotation.y = random() * Math.PI * 2;
        group.add(tree);

        trees.push({ tree, phase: random() * Math.PI * 2, index });
    });

    // The old tree beside the book.
    const oldTree = createTree(1.8, 'blob', canopyMaterials[0]);
    oldTree.position.set(2.1, 0, -1.4);
    group.add(oldTree);

    // ---------- instanced grass ----------

    const grassCount = 320;

    const grassGeometry = new THREE.ConeGeometry(0.03, 0.34, 3);
    grassGeometry.translate(0, 0.17, 0);

    const grass = new THREE.InstancedMesh(
        grassGeometry,
        flat(0x3a7056),
        grassCount
    );

    const dummy = new THREE.Object3D();

    const grassBase = [];

    for (let i = 0; i < grassCount; i++) {

        const x = -7 + random() * 14;
        const z = -6 + random() * 10;
        const scale = 0.6 + random() * 1.0;

        grassBase.push({ x, z, scale, phase: random() * Math.PI * 2 });

        dummy.position.set(x, 0, z);
        dummy.rotation.y = random() * Math.PI;
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();

        grass.setMatrixAt(i, dummy.matrix);
    }

    grass.instanceMatrix.needsUpdate = true;
    group.add(grass);

    // ---------- flowers ----------

    const magicFlowerMaterial = new THREE.MeshStandardMaterial({
        color: 0xffd97a,
        emissive: 0xffb43c,
        emissiveIntensity: 0.15,
        roughness: 0.5
    });

    const flowerMaterial = new THREE.MeshStandardMaterial({
        color: 0xb98bd4,
        emissive: 0x5a2e80,
        emissiveIntensity: 0.25,
        roughness: 0.6
    });

    const flowerStem = flat(0x3a5c40);

    const flowers = [];

    for (let i = 0; i < 26; i++) {

        const magic = i % 3 === 0;

        const x = -4.5 + random() * 9;
        const z = -4 + random() * 6;

        if (Math.hypot(x - 0.6, z + 0.6) < 1.1) continue;

        const flower = new THREE.Group();

        const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.016, 0.26, 5),
            flowerStem
        );
        stem.position.y = 0.13;
        flower.add(stem);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.05, 8, 6),
            magic ? magicFlowerMaterial : flowerMaterial
        );
        head.position.y = 0.27;
        flower.add(head);

        flower.position.set(x, 0, z);
        group.add(flower);

        flowers.push({ flower, phase: random() * Math.PI * 2 });
    }

    // ---------- rocks ----------

    for (let i = 0; i < 9; i++) {

        const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.12 + random() * 0.22, 0),
            flat(0x36434c)
        );

        rock.position.set(-5 + random() * 10, 0.06, -4.5 + random() * 6);
        rock.rotation.set(random() * 3, random() * 3, random() * 3);
        rock.scale.y = 0.6;

        group.add(rock);
    }

    // ---------- fireflies ----------

    const fireflyGlowTexture = canvasTexture(128, 128, (ctx, w, h) => {

        const glow = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);

        glow.addColorStop(0, 'rgba(255, 246, 190, 1)');
        glow.addColorStop(0.3, 'rgba(255, 226, 120, 0.55)');
        glow.addColorStop(1, 'rgba(255, 210, 90, 0)');

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
    });

    const fireflies = [];

    for (let i = 0; i < 18; i++) {

        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: fireflyGlowTexture,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            opacity: 0.75
        }));

        const scale = 0.24 + random() * 0.22;
        sprite.scale.set(scale, scale, 1);

        group.add(sprite);

        fireflies.push({
            sprite,
            base: new THREE.Vector3(-2.5 + random() * 5.5, 0.5 + random() * 1.8, -3 + random() * 5),
            radius: 0.25 + random() * 0.6,
            speed: 0.25 + random() * 0.4,
            phase: random() * Math.PI * 2
        });
    }

    // State that the story can drive.
    const state = {
        gather: 0,
        gatherTarget: new THREE.Vector3(0.9, 0.7, -0.6),
        magic: 0
    };

    // ---------- per-frame animation ----------

    const update = time => {

        // Grass sway.
        for (let i = 0; i < grassCount; i++) {

            const blade = grassBase[i];
            const sway = Math.sin(time * 1.3 + blade.phase) * 0.1;

            dummy.position.set(blade.x, 0, blade.z);
            dummy.rotation.set(sway * 0.6, blade.phase, sway);
            dummy.scale.setScalar(blade.scale);
            dummy.updateMatrix();

            grass.setMatrixAt(i, dummy.matrix);
        }

        grass.instanceMatrix.needsUpdate = true;

        // Tree breathing.
        trees.forEach(({ tree, phase }) => {
            tree.rotation.z = Math.sin(time * 0.5 + phase) * 0.008;
        });

        // Flower heads nod.
        flowers.forEach(({ flower, phase }) => {
            flower.rotation.z = Math.sin(time * 1.1 + phase) * 0.06;
        });

        // Fireflies drift, and gather around the magic book.
        fireflies.forEach(({ sprite, base, radius, speed, phase }) => {

            const orbitX = Math.cos(time * speed + phase) * radius;
            const orbitZ = Math.sin(time * speed * 0.8 + phase) * radius;
            const orbitY = Math.sin(time * speed * 1.4 + phase * 2) * 0.22;

            const x = base.x + orbitX;
            const y = base.y + orbitY;
            const z = base.z + orbitZ;

            const gather = state.gather;

            sprite.position.set(
                x + (state.gatherTarget.x + orbitX * 0.5 - x) * gather,
                y + (state.gatherTarget.y + orbitY - y) * gather,
                z + (state.gatherTarget.z + orbitZ * 0.5 - z) * gather
            );

            const pulse = 0.55 + 0.45 * Math.sin(time * 2.2 + phase);

            sprite.material.opacity = (0.35 + pulse * 0.45) * (1 + state.magic * 0.4);
        });

        magicFlowerMaterial.emissiveIntensity = 0.15 + state.magic * 1.5;
    };

    return {
        group,
        update,
        state,
        pathCurve,
        pathLength,
        magicFlowerMaterial,
        fireflyGlowTexture
    };
}
