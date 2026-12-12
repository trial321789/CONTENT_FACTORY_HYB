import * as THREE from 'three';

// =====================================================
// THE MAGIC POP-UP BOOK
// A leather-bound storybook that glows, opens and
// releases a small pop-up diorama with golden particles.
// Driven by a state object so the story timeline can
// choreograph it.
// =====================================================

const canvasTexture = (width, height, draw) => {

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    draw(canvas.getContext('2d'), width, height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
};

export function createMagicBook() {

    const group = new THREE.Group();
    group.name = 'The Magic Book';

    const state = {
        glow: 0,
        open: 0,
        magic: 0
    };

    const leather = new THREE.MeshStandardMaterial({
        color: 0x4a1d28,
        roughness: 0.6
    });

    const gold = new THREE.MeshStandardMaterial({
        color: 0xc9a04a,
        roughness: 0.35,
        metalness: 0.6
    });

    const parchment = new THREE.MeshStandardMaterial({
        color: 0xe9dcc0,
        roughness: 0.95
    });

    // ---------- covers and pages ----------

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.68), leather);
    base.position.y = 0.025;
    group.add(base);

    const pageBlock = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.07, 0.6), parchment);
    pageBlock.position.set(0.02, 0.08, 0);
    group.add(pageBlock);

    // Painted page surface.
    const pageTexture = canvasTexture(512, 384, (ctx, w, h) => {

        const paper = ctx.createLinearGradient(0, 0, 0, h);
        paper.addColorStop(0, '#efe2c4');
        paper.addColorStop(1, '#dcc9a2');
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(150, 110, 60, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(14, 14, w - 28, h - 28);

        ctx.fillStyle = 'rgba(40, 60, 90, 0.55)';
        ctx.beginPath();
        ctx.arc(w * 0.72, h * 0.3, 32, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(60, 80, 60, 0.45)';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.8);
        ctx.quadraticCurveTo(w * 0.3, h * 0.62, w * 0.55, h * 0.82);
        ctx.quadraticCurveTo(w * 0.8, h * 0.94, w, h * 0.78);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(120, 84, 40, 0.5)';
        ctx.font = 'italic 22px Georgia';
        ctx.textAlign = 'center';
        ctx.fillText('the little star', w / 2, h * 0.55);

        for (let i = 0; i < 120; i++) {
            ctx.fillStyle = `rgba(70, 46, 20, ${Math.random() * 0.05})`;
            ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
        }
    });

    const pageSurface = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 0.54),
        new THREE.MeshStandardMaterial({ map: pageTexture, roughness: 0.95 })
    );
    pageSurface.rotation.x = -Math.PI / 2;
    pageSurface.position.y = 0.116;
    group.add(pageSurface);

    // Top cover, hinged at the back edge.
    const coverHinge = new THREE.Group();
    coverHinge.position.set(0, 0.12, -0.32);
    group.add(coverHinge);

    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.045, 0.68), leather);
    cover.position.set(0, 0, 0.34);
    coverHinge.add(cover);

    const coverTrim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.02, 0.58), gold);
    coverTrim.position.set(0, 0.025, 0.34);
    coverHinge.add(coverTrim);

    const coverGems = [-1, 1].map(side => {

        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), gold);
        gem.position.set(side * 0.28, 0.04, 0.3);
        gem.rotation.y = 0.6;
        coverHinge.add(gem);

        return gem;
    });

    // ---------- pop-up diorama inside ----------

    const popup = new THREE.Group();
    popup.position.set(0.0, 0.12, -0.16);
    group.add(popup);

    const popupLayers = [];

    const addLayer = (texture, x, z, width, height, baseTilt) => {

        const pivot = new THREE.Group();
        pivot.position.set(x, 0, z);
        pivot.rotation.x = -Math.PI / 2;
        popup.add(pivot);

        const mesh = new THREE.Mesh(
            new THREE.PlaneGeometry(width, height),
            new THREE.MeshBasicMaterial({
                map: texture,
                transparent: true,
                alphaTest: 0.02,
                side: THREE.DoubleSide
            })
        );
        mesh.position.y = height / 2;
        pivot.add(mesh);

        popupLayers.push({ pivot, baseTilt });

        return pivot;
    };

    const moonCutout = canvasTexture(256, 256, (ctx, w, h) => {

        const glow = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
        glow.addColorStop(0, 'rgba(255, 244, 205, 0.95)');
        glow.addColorStop(0.3, 'rgba(255, 234, 175, 0.5)');
        glow.addColorStop(1, 'rgba(255, 230, 160, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = '#efe2c0';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#fff1c4';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.18, 0, Math.PI * 2);
        ctx.fill();
    });

    const hillCutout = canvasTexture(512, 256, (ctx, w, h) => {

        const draw = points => {
            ctx.beginPath();
            ctx.moveTo(points[0][0], h);
            points.forEach(([x, y]) => ctx.lineTo(x, y));
            ctx.lineTo(points[points.length - 1][0], h);
            ctx.closePath();
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#efe2c0';
            ctx.lineWidth = 10;
            ctx.stroke();
            ctx.fillStyle = '#2f6152';
            ctx.fill();
        };

        draw([[0, h * 0.55], [w * 0.25, h * 0.3], [w * 0.5, h * 0.62], [w * 0.75, h * 0.36], [w, h * 0.6]]);
    });

    addLayer(moonCutout, 0.0, -0.12, 0.5, 0.5, -0.06);
    addLayer(hillCutout, 0.0, 0.02, 0.62, 0.3, -0.1);

    // ---------- golden particles ----------

    const particleTexture = canvasTexture(64, 64, (ctx, w, h) => {

        const glow = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
        glow.addColorStop(0, 'rgba(255, 248, 200, 1)');
        glow.addColorStop(0.35, 'rgba(255, 220, 120, 0.6)');
        glow.addColorStop(1, 'rgba(255, 200, 80, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
    });

    const particles = [];

    for (let i = 0; i < 26; i++) {

        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: particleTexture,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            opacity: 0
        }));

        const scale = 0.05 + (i % 4) * 0.02;
        sprite.scale.set(scale, scale, 1);

        group.add(sprite);

        particles.push({
            sprite,
            offset: i / 26,
            speed: 0.25 + (i % 5) * 0.06,
            radius: 0.05 + (i % 6) * 0.045,
            phase: i * 1.7
        });
    }

    // ---------- glow light ----------

    const light = new THREE.PointLight(0xffce7a, 0, 5, 2);
    light.position.set(0.1, 0.6, 0);
    group.add(light);

    // ---------- per-frame update ----------

    const update = time => {

        coverHinge.rotation.x = -state.open * 1.95;

        popupLayers.forEach(({ pivot, baseTilt }, index) => {
            pivot.rotation.x = -Math.PI / 2 + state.open * (Math.PI / 2 + baseTilt);
            pivot.scale.setScalar(0.001 + state.open);
            pivot.rotation.y = Math.sin(time * 0.8 + index) * 0.03;
        });

        coverGems.forEach((gem, index) => {
            gem.rotation.y = time * 0.8 + index;
        });

        particles.forEach(({ sprite, offset, speed, radius, phase }) => {

            const cycle = (time * speed + offset) % 1;

            sprite.position.set(
                Math.sin(time * 1.4 + phase) * radius,
                0.15 + cycle * 1.1,
                Math.cos(time * 1.1 + phase) * radius * 0.7
            );

            sprite.material.opacity =
                state.magic * Math.sin(cycle * Math.PI) * 0.9;

            const scale = sprite.scale.x;
            sprite.scale.setScalar(scale);

        });

        light.intensity = state.glow * 5 + state.magic * 6;
    };

    return { group, state, update };
}

// =====================================================
// SMALL STAR PROP
// Extruded star with a soft additive halo.
// =====================================================

export function createStarProp(options = {}) {

    const {
        outerRadius = 0.42,
        innerRadius = 0.18,
        color = 0xffd65c,
        outlineColor = 0x4a2c08
    } = options;

    const shape = new THREE.Shape();

    for (let i = 0; i < 10; i++) {

        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }

    shape.closePath();

    const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.03,
        bevelThickness: 0.03
    });

    geometry.center();

    const material = new THREE.MeshStandardMaterial({
        color,
        emissive: 0xffb52e,
        emissiveIntensity: 0.4,
        roughness: 0.3,
        metalness: 0.1
    });

    const group = new THREE.Group();

    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);

    const shell = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ color: outlineColor, side: THREE.BackSide })
    );
    shell.scale.setScalar(1.06);
    mesh.add(shell);

    const haloTexture = canvasTexture(256, 256, (ctx, w, h) => {

        const glow = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);

        glow.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
        glow.addColorStop(0.35, 'rgba(255, 220, 130, 0.4)');
        glow.addColorStop(1, 'rgba(255, 205, 100, 0)');

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
    });

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: haloTexture,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.8
    }));

    halo.scale.set(1.6, 1.6, 1);
    group.add(halo);

    const raysTexture = canvasTexture(256, 256, (ctx, w, h) => {

        ctx.translate(w / 2, h / 2);

        for (let i = 0; i < 4; i++) {

            ctx.rotate(Math.PI / 2);

            const ray = ctx.createLinearGradient(0, 0, w * 0.46, 0);

            ray.addColorStop(0, 'rgba(255, 244, 200, 0.85)');
            ray.addColorStop(1, 'rgba(255, 220, 130, 0)');

            ctx.strokeStyle = ray;
            ctx.lineWidth = i % 2 ? 3 : 6;
            ctx.lineCap = 'round';

            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(w * 0.46, 0);
            ctx.stroke();
        }
    });

    const rays = new THREE.Sprite(new THREE.SpriteMaterial({
        map: raysTexture,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.6
    }));

    rays.scale.set(1.8, 1.8, 1);
    group.add(rays);

    const light = new THREE.PointLight(0xffd45a, 1.5, 7, 2);
    group.add(light);

    return { group, mesh, halo, rays, light, material };
}
