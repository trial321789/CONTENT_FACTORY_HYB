import * as THREE from 'three';

import { createForest } from '../systems/forest.js';
import { createFox } from '../systems/foxRig.js';
import { createMagicBook, createStarProp } from '../systems/bookProp.js';
import { createCameraDirector } from '../systems/cameraDirector.js';
import { createSubtitleRenderer } from '../systems/subtitleSystem.js';

// =====================================================
// THE LITTLE STAR
// A 60-second pop-up storybook film in six scenes.
//
//   0 –  7  Magical intro: night sky, title
//   7 – 17  The fox walks through the moonlit forest
//  17 – 27  Discovery of the golden book
//  27 – 38  The magical transformation
//  38 – 50  The little star descends
//  50 – 60  Happy ending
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

export function createTheLittleStar({ scene, camera, timeline, register, onFrame }) {

    const root = new THREE.Group();
    root.name = 'THE LITTLE STAR — film set';

    // ---------- lighting ----------

    scene.add(new THREE.HemisphereLight(0x9db8e8, 0x1a1410, 2.1));

    const moonlight = new THREE.DirectionalLight(0xa9c3ff, 2.8);
    moonlight.position.set(-4, 6, -3);
    scene.add(moonlight);

    const warmRim = new THREE.PointLight(0xffb066, 30, 18, 2);
    warmRim.position.set(3.4, 2.6, 3.2);
    root.add(warmRim);

    // ---------- environment ----------

    const forest = createForest(scene);
    root.add(forest.group);

    // ---------- characters and props ----------

    const fox = createFox();

    const foxStartTravel = 2.0;

    fox.group.position.copy(
        forest.pathCurve.getPointAt(foxStartTravel / forest.pathLength)
    );
    fox.state.travel = foxStartTravel;
    fox.group.rotation.y = -1.9;
    root.add(fox.group);

    const book = createMagicBook();
    book.group.position.set(0.9, 0, -0.6);
    book.group.rotation.y = -0.55;
    root.add(book.group);

    const star = createStarProp({ outerRadius: 0.5, innerRadius: 0.21 });
    star.group.position.set(0.4, 4.6, -3.0);
    star.group.scale.setScalar(0.001);
    root.add(star.group);

    const skyStar = createStarProp({ outerRadius: 0.3, innerRadius: 0.13 });
    skyStar.group.position.set(-1.3, 3.6, -8.0);
    skyStar.group.scale.setScalar(0.26);
    root.add(skyStar.group);

    // ---------- soft contact shadows ----------

    const shadowTexture = canvasTexture(256, 256, (ctx, w, h) => {

        const glow = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);

        glow.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
        glow.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
    });

    const shadowMaterial = new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        depthWrite: false
    });

    const foxShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), shadowMaterial);
    foxShadow.rotation.x = -Math.PI / 2;
    foxShadow.position.y = 0.012;
    root.add(foxShadow);

    const bookShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), shadowMaterial.clone());
    bookShadow.rotation.x = -Math.PI / 2;
    bookShadow.position.set(book.group.position.x, 0.01, book.group.position.z);
    root.add(bookShadow);

    // ---------- camera direction ----------

    const director = createCameraDirector(camera, timeline, onFrame);

    camera.position.set(0, 3.6, 10.2);
    director.target.set(0, 2.6, -3.0);

    director.shot(0, 7, {
        to: [0, 2.9, 8.9],
        targetTo: [0, 1.9, -1.8],
        ease: 'power1.inOut'
    });

    director.shot(7, 8, {
        to: [-0.7, 2.1, 6.2],
        targetTo: [-0.6, 0.75, 1.2],
        ease: 'sine.inOut'
    });

    director.shot(15, 4, {
        to: [-0.6, 1.5, 4.6],
        targetTo: [0.3, 0.6, 0.2],
        ease: 'sine.inOut'
    });

    director.shot(19, 5, {
        to: [1.5, 1.1, 3.3],
        targetTo: [0.8, 0.5, -0.5],
        ease: 'power1.inOut'
    });

    director.shot(24, 4, {
        to: [1.9, 1.5, 3.0],
        targetTo: [0.85, 0.45, -0.55],
        ease: 'sine.inOut'
    });

    director.shot(28, 10, {
        to: [2.6, 2.0, 1.4],
        targetTo: [0.8, 0.7, -0.4],
        ease: 'sine.inOut'
    });

    director.shot(38, 5, {
        to: [1.0, 1.5, 3.6],
        targetTo: [0.5, 2.2, -1.0],
        ease: 'sine.inOut'
    });

    director.shot(43, 5, {
        to: [0.9, 1.2, 3.4],
        targetTo: [0.4, 1.0, -0.1],
        ease: 'sine.inOut'
    });

    director.shot(50, 10, {
        to: [0.3, 2.6, 6.2],
        targetTo: [0.4, 0.9, -0.3],
        ease: 'sine.inOut'
    });

    // ---------- scene 08: the fox walks along the path ----------

    const followPath = () => {

        const t = Math.min(1, fox.state.travel / forest.pathLength);

        const point = forest.pathCurve.getPointAt(t);
        const tangent = forest.pathCurve.getTangentAt(t);

        fox.group.position.set(point.x, 0, point.z);
        fox.group.rotation.y = Math.atan2(-tangent.z, tangent.x);
    };

    timeline.to(fox.state, { walk: 1, duration: 0.5 }, 7.2);

    timeline.to(fox.state, {
        travel: 5.0,
        duration: 6.6,
        ease: 'none',
        onUpdate: followPath
    }, 7.4);

    timeline.to(fox.state, { walk: 0, duration: 0.6 }, 13.9);

    timeline.to(fox.state, {
        lookYaw: 0.55,
        lookPitch: -0.05,
        duration: 1.0,
        ease: 'sine.inOut'
    }, 15.0);

    // ---------- scene 03: discovery ----------

    timeline.to(fox.group.rotation, {
        y: 0.95, duration: 0.9, ease: 'sine.inOut'
    }, 17.2);

    timeline.to(fox.state, { walk: 0.8, duration: 0.4 }, 17.6);

    timeline.to(fox.group.position, {
        x: 0.42, z: 0.1, duration: 2.8, ease: 'sine.inOut'
    }, 17.8);

    timeline.to(fox.state, { walk: 0, duration: 0.5 }, 20.2);

    timeline.to(fox.state, {
        lookPitch: -0.42, duration: 0.8, ease: 'sine.inOut'
    }, 21.2);

    timeline.to(fox.state, { lookPitch: 0, duration: 0.6 }, 22.4);

    timeline.to(book.state, { glow: 1, duration: 2.2, ease: 'sine.inOut' }, 23.0);

    timeline.to(fox.state, {
        surprised: 1, duration: 0.35, ease: 'back.out(2)'
    }, 25.0);

    timeline.to(fox.state, { surprised: 0, duration: 0.8 }, 26.6);

    // ---------- scene 04: the transformation ----------

    timeline.to(book.state, { open: 1, duration: 2.2, ease: 'power2.inOut' }, 27.6);

    timeline.to(book.state, { magic: 1, duration: 2.4, ease: 'sine.out' }, 28.4);

    timeline.to(forest.state, { magic: 1, duration: 5, ease: 'sine.inOut' }, 28.8);

    timeline.to(forest.state, { gather: 1, duration: 6, ease: 'sine.inOut' }, 28.8);

    timeline.to(fox.state, { surprised: 1, duration: 0.4 }, 28.2);

    timeline.to(fox.state, { surprised: 0, duration: 0.8 }, 30.0);

    timeline.to(fox.state, { happy: 1, duration: 1.2, ease: 'sine.out' }, 31.0);

    timeline.to(fox.group.position, {
        y: 0.16, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut'
    }, 31.4);

    // ---------- scene 05: the star descends ----------

    timeline.to(star.group.scale, {
        x: 0.85, y: 0.85, z: 0.85, duration: 1.2, ease: 'back.out(2)'
    }, 38.2);

    timeline.to(fox.state, {
        lookPitch: 0.95, duration: 1.2, ease: 'sine.out'
    }, 39.4);

    timeline.to(fox.state, { surprised: 0.8, duration: 0.6 }, 39.4);

    timeline.to(star.group.position, {
        x: 0.3, y: 2.0, z: -0.3, duration: 6.5, ease: 'power1.inOut'
    }, 40.0);

    timeline.to(star.light, { intensity: 5, duration: 6.5, ease: 'power1.in' }, 40.0);

    timeline.to(star.material, { emissiveIntensity: 1.8, duration: 6.5 }, 40.0);

    timeline.to(star.halo.scale, {
        x: 2.6, y: 2.6, duration: 6.5, ease: 'sine.inOut'
    }, 40.0);

    timeline.to(fox.state, { surprised: 0, duration: 0.8 }, 44.0);

    timeline.to(forest.state.gatherTarget, {
        x: 0.3, y: 2.2, z: -0.2, duration: 4, ease: 'sine.inOut'
    }, 40.0);

    // ---------- scene 06: happy ending ----------

    timeline.to(fox.state, { sit: 1, duration: 1.6, ease: 'sine.inOut' }, 50.0);

    timeline.to(fox.state, { happy: 1, duration: 2 }, 51.0);

    timeline.to(fox.state, { lookPitch: 0.35, duration: 1.5 }, 51.5);

    timeline.to(star.group.position, {
        y: 1.75, z: -0.1, duration: 2.6, ease: 'sine.inOut'
    }, 50.4);

    // ---------- per-frame updates ----------

    onFrame(time => {

        fox.update(time);
        forest.update(time);
        book.update(time);

        // Sky star twinkle.
        const twinkle = 0.26 * (1 + Math.sin(time * 2.6) * 0.12);
        skyStar.group.scale.setScalar(twinkle);
        skyStar.halo.material.opacity = 0.55 + Math.sin(time * 2.6) * 0.2;

        // The big star spins slowly.
        star.mesh.rotation.y = time * 0.5;

        // Contact shadow follows the fox.
        foxShadow.position.x = fox.group.position.x;
        foxShadow.position.z = fox.group.position.z;

        const foxLift = fox.group.position.y;
        foxShadow.scale.setScalar(1 - Math.min(0.4, foxLift));
        foxShadow.material.opacity = 1 - Math.min(0.6, foxLift);
    });

    // ---------- subtitles ----------

    const cues = [
        { at: 1.0, until: 5.8, style: 'title', text: 'THE LITTLE STAR', fade: 0.8 },
        { at: 2.4, until: 6.4, style: 'kicker', text: 'A magical night-time adventure', fade: 0.8 },
        { at: 8.0, until: 12.4, style: 'caption', text: 'In a moonlit forest, a little fox follows the fireflies.' },
        { at: 13.2, until: 16.8, style: 'caption', text: 'Something glimmers beneath the old tree…' },
        { at: 17.6, until: 22.2, style: 'caption', text: 'Half-hidden in the grass lies a tiny golden book.' },
        { at: 22.8, until: 26.8, style: 'caption', text: 'The moment the fox touches it, the pages begin to glow.' },
        { at: 28.0, until: 32.2, style: 'caption', text: 'Golden light spills out of the pages…' },
        { at: 32.6, until: 37.6, style: 'caption', text: '…and the whole forest wakes up to watch.' },
        { at: 39.2, until: 44.0, style: 'caption', text: 'High above, a little star wakes up…' },
        { at: 44.6, until: 49.6, style: 'caption', text: '…and slowly drifts down to the fox.' },
        { at: 53.2, until: 58.2, style: 'quote', text: 'Every little light can make a big difference.' }
    ];

    const renderSubtitles = createSubtitleRenderer(cues);

    const hud = (context, width, height, time) => {

        renderSubtitles(context, width, height, time);

        // Gentle fade to black at the very end.
        if (time > 58.4) {

            context.save();
            context.fillStyle = `rgba(3, 5, 10, ${Math.min(1, (time - 58.4) / 1.4)})`;
            context.fillRect(0, 0, width, height);
            context.restore();
        }
    };

    register('THE LITTLE STAR — film set', 'FILM STORY', root);

    return {
        root,
        hud,
        title: 'THE LITTLE STAR',
        subtitle: 'A MAGICAL NIGHT-TIME ADVENTURE'
    };
}
