// ZONAS · Zona 4 — A Sala da Televisão do Avô Torrinha. Poltrona enorme,
// televisão gigante a dar documentários, mesinha com jornal, sofá, chinelos e o
// saco da natação à porta. Os melhores ninhos estão atrás da poltrona e debaixo do sofá.
// Obstáculos: chinelos (abrandam) e jornais (escorregam) no chão.

import * as THREE from 'three';
import { Zone } from './zone.js';
import { AvoTorrinha } from '../guardians/avoTorrinha.js';
import { mat } from '../world/instancing.js';
import { bus } from '../core/events.js';

// Geometria da sala (coordenadas locais u, v)
const TV = { u: 2, v: -23.4 };
const CHAIR = { u: 2, v: 12 };
const BEAM = { u: 2, v0: -22.6, v1: 10.4 };   // faixa entre a TV e a poltrona

export class AvoTorrinhaZone extends Zone {
  constructor(ctx, layout) {
    super(ctx, layout);
    this.#buildDecor();
    const beam = this.#buildBeam();
    this.#buildHazards();

    const seat = layout.toWorld(CHAIR.u, CHAIR.v - 0.2);
    // A poltrona olha para a TV (-v local = +X do mundo)
    const facing = Math.PI / 2;
    const patrol = [[-16, -16], [-16, 16], [8, 20], [20, 4], [16, -16], [-4, -6]].map(([u, v]) => layout.toWorld(u, v));
    this.guardian = new AvoTorrinha(ctx, layout, seat, facing, patrol, beam);

    this.addNest(-17, 12, 1);
    this.addNest(-17, -12, 1);
    this.addNest(-6, 20, 1.1);
    this.addNest(BEAM.u, -6, 1.4);        // no meio da luz da TV: só nos intervalos!
    this.addNest(12, -18, 1.2);
    this.addNest(CHAIR.u, 17.5, 1.8);     // atrás da poltrona
    this.addNest(21.5, -9, 1.8);          // debaixo do sofá
  }

  #buildDecor() {
    // Televisão gigante encostada à parede, com ecrã que muda de cor
    this.solid(TV.u, TV.v, 9, 1.0, 0.8, '#212529');                         // móvel
    this.solid(TV.u, TV.v - 0.2, 8.4, 0.5, 4.6, '#111111', { y: 0.8, blockCamera: true });
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 4.0), new THREE.MeshBasicMaterial({ color: '#4cc9f0' }));
    this.place(this.screen, TV.u, TV.v + 0.08, 3.1).rotation.y = -Math.PI / 2;
    this.screen.castShadow = false;

    // Poltrona enorme
    this.solid(CHAIR.u, CHAIR.v, 3.4, 3.4, 1.0, '#7f4f24');
    this.solid(CHAIR.u, CHAIR.v + 1.5, 3.4, 0.7, 3.0, '#7f4f24', { collide: false });
    for (const s of [-1, 1]) this.solid(CHAIR.u + s * 1.6, CHAIR.v, 0.5, 3.4, 1.6, '#6f4518', { collide: false });
    const back = this.layout.toWorld(CHAIR.u, CHAIR.v + 1.5);
    this.ctx.colliders.addCentered(back.x, back.z, 0.8, 3.4, 3.0);

    // Mesinha com jornal e comando
    this.solid(7, 8, 1.8, 1.8, 0.8, '#a98467');
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 1.2), mat('#f8f9fa'));
    this.place(paper, 7, 8, 0.84).rotation.y = 0.3;
    const remote = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.6), mat('#343a40'));
    this.place(remote, 6.6, 7.6, 0.86);

    // Sofá (os ninhos "debaixo do sofá" ficam mesmo ao lado)
    this.solid(19, -9, 3, 8, 1.0, '#3a5a40');
    this.solid(20.8, -9, 0.8, 8, 2.2, '#344e41', { collide: false });

    // Saco da natação à porta + chinelos do avô junto à poltrona (decoração)
    const bag = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.6), mat('#0077b6'));
    this.place(bag, -22, 8, 0.4);
    const p = this.layout.toWorld(-22, 8);
    this.ctx.colliders.addCentered(p.x, p.z, 1.2, 1.2, 0.8);

    // Estante com livros de animais
    this.solid(-8, -23.5, 8, 1.2, 3.4, '#6c584c', { blockCamera: true });
  }

  #buildBeam() {
    const len = BEAM.v1 - BEAM.v0;
    const mid = (BEAM.v0 + BEAM.v1) / 2;
    const material = new THREE.MeshBasicMaterial({ color: '#4cc9f0', transparent: true, opacity: 0.32, depthWrite: false });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(len, 1), material);
    floor.rotation.x = -Math.PI / 2;
    this.place(floor, BEAM.u, mid, 0.06).castShadow = false;
    floor.receiveShadow = false;
    const wallMat = material.clone();
    wallMat.opacity = 0.12;
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(len, 3, 1), wallMat);
    this.place(curtain, BEAM.u, mid, 1.5).castShadow = false;
    const center = this.layout.toWorld(BEAM.u, mid);
    let width = 4;
    const beam = {
      setChannel: ({ color, width: w }) => {
        width = w;
        floor.scale.y = w;              // plano: altura = ao longo de u
        curtain.scale.z = w;
        material.color.set(color);
        wallMat.color.set(color);
        this.screen.material.color.set(color);
      },
      setVisible: (on) => {
        floor.visible = curtain.visible = on;
        this.screen.material.color.multiplyScalar(1);   // o ecrã fica sempre ligado
      },
      contains: (pos) => Math.abs(pos.z - center.z) < width / 2 && Math.abs(pos.x - center.x) < len / 2,
    };
    beam.setChannel({ color: '#4cc9f0', width });
    return beam;
  }

  #buildHazards() {
    const slipper = (pl) => {
      pl.addModifier(0.7, 1.2);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Tropeçaste nos chinelos do Avô! 🩴', kind: 'bad' });
    };
    const paper = (pl) => {
      pl.slip(2.4, 0.5);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Escorregaste num jornal! 📰', kind: 'bad' });
    };
    for (const [u, v] of [[-4, 12], [10, 0], [-12, -4]]) {
      this.addPatch(u, v, 1.2, 1.4, '#0f4c5c', slipper, { y: 0.07 });
    }
    for (const [u, v] of [[-10, 8], [6, -14], [14, 14]]) {
      this.addPatch(u, v, 2, 1.6, '#e9ecef', paper, { y: 0.065 });
    }
  }
}
