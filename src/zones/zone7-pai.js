// ZONAS · Zona 7 — O Dia do Pai: três cantos ligados entre si.
// - sala (fundo, v > 0): sofá enorme, TV e consola, comandos, auscultadores, caixas de jogos inventados;
// - escritório (fundo, v < 0): secretária com portátil (o ecrã mostra a webcam em tempo real),
//   caneca de café, cadeira giratória;
// - barbearia (entrada, v < 0): cadeira de barbeiro, espelhos, máquinas gigantes, secadores, espuma.
// Obstáculos: cabelos no chão (escorregam), secadores que empurram, cabos (tropeçar = parar 1 s),
// cadeira giratória a rodar.

import * as THREE from 'three';
import { Zone } from './zone.js';
import { Pai } from '../guardians/pai.js';
import { mat } from '../world/instancing.js';
import { makeSign } from '../world/signs.js';
import { bus } from '../core/events.js';

const GAMES = [['Dino Kart', '#e63946'], ['Pinguins do Espaço', '#3a86ff'], ['Mega Ovo 3', '#ffbe0b']];   // jogos inventados

export class PaiZone extends Zone {
  constructor(ctx, layout) {
    super(ctx, layout);
    this.#buildSala();
    this.#buildEscritorio();
    this.#buildBarbearia();
    this.#buildHazards();

    const L = layout;
    const spots = {
      game: { pos: L.toWorld(14, 15.4), facing: -Math.PI / 2 },     // sofá (fundo), a olhar para a TV (+v)
      laptop: { pos: L.toWorld(18.4, -12), facing: 0 },             // secretária, a olhar para o fundo (+u)
      haircut: { pos: L.toWorld(-11, -14), facing: Math.PI },       // barbearia, de pé
    };
    const laptopPos = L.toWorld(20.4, -12);
    const webcam = { origin: laptopPos, dir: new THREE.Vector3(0, 0, -1) };   // olha para trás do Pai (-u)
    this.guardian = new Pai(ctx, layout, spots, webcam, L.toWorld(-14, -14));
    this.#buildWebcamView(laptopPos);

    this.addNest(-18, 8, 1);
    this.addNest(-8, 20, 1.1);
    this.addNest(8, 4, 1.2);
    this.addNest(6, -20, 1.4);        // atrás do Pai no escritório (a webcam vê!)
    this.addNest(22, -21, 1.8);       // canto do escritório
    this.addNest(-19, -20, 1.6);      // barbearia
    this.addNest(20, 19.5, 1.6);       // entre o sofá e a TV
  }

  #buildSala() {
    // TV e consola encostadas à parede lateral (+v)
    this.solid(14, 23.3, 7, 1.2, 0.8, '#212529');
    this.solid(14, 23.8, 6.4, 0.3, 3.6, '#111111', { y: 0.8, blockCamera: true });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), new THREE.MeshBasicMaterial({ color: '#7209b7' }));
    this.place(screen, 14, 23.6, 2.6).rotation.y = Math.PI / 2;
    this.tvScreen = screen;
    this.solid(12.8, 23.2, 1.2, 0.8, 0.25, '#f8f9fa', { y: 0.8, collide: false });     // consola
    // Sofá enorme (o Pai senta-se à frente, a olhar para a TV)
    this.solid(14, 15, 7, 2.4, 0.9, '#264653');
    this.solid(14, 13.9, 7, 0.6, 2.2, '#1d3a44', { collide: false });
    const back = this.layout.toWorld(14, 13.9);
    this.ctx.colliders.addCentered(back.x, back.z, 0.6, 7, 2.2);
    // Comandos, auscultadores e caixas de jogos inventados
    for (const [u, v, c] of [[12, 17.5, '#e63946'], [16.5, 18, '#3a86ff']]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), mat(c));
      this.place(pad, u, v, 0.08);
    }
    const phones = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 14, Math.PI), mat('#111111'));
    this.place(phones, 18, 19, 0.35);
    GAMES.forEach(([name, c], i) => {
      const box = makeSign([{ text: name, size: 50, color: '#ffffff' }], { w: 0.9, h: 1.2, post: 0, width: 256, height: 340, bg: c });
      box.position.copy(this.layout.toWorld(10 + i * 1.1, 21, 0));
      box.rotation.y = Math.PI / 2;
      this.group.add(box);
    });
  }

  #buildEscritorio() {
    // Secretária com portátil (o Pai fica de costas para a entrada)
    this.solid(21, -12, 1.8, 4, 1.0, '#6f4518');
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.8), mat('#adb5bd'));
    this.place(base, 20.6, -12, 1.03);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.05), mat('#adb5bd'));
    this.place(lid, 21, -12, 1.45);
    this.laptopScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshBasicMaterial({ color: '#4cc9f0' }));
    this.place(this.laptopScreen, 20.97, -12, 1.45).rotation.y = Math.PI;
    this.laptopScreen.castShadow = false;
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.25, 10), mat('#ffffff'));
    this.place(mug, 21, -13.5, 1.13);
    // Cadeira giratória (a rodar) no meio do escritório
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 1.2), mat('#343a40'));
    seat.position.y = 0.7;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 0.15), mat('#343a40'));
    backrest.position.set(0, 1.25, -0.55);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), mat('#6c757d'));
    leg.position.y = 0.35;
    chair.add(seat, backrest, leg);
    this.spinChair = this.place(chair, 12, -18, 0);
    const cp = this.layout.toWorld(12, -18);
    this.ctx.colliders.addCentered(cp.x, cp.z, 1.3, 1.3, 1.8);
  }

  #buildBarbearia() {
    // Cadeira de barbeiro
    this.solid(-14, -14, 1.6, 1.6, 0.6, '#adb5bd');
    this.solid(-14, -14, 1.4, 1.4, 0.3, '#9d0208', { y: 0.6, collide: false });
    this.solid(-15, -14, 0.25, 1.4, 1.4, '#9d0208', { y: 0.9, collide: false });
    // Espelhos na parede (-v)
    for (const u of [-18, -12]) {
      const mirror = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.6), new THREE.MeshStandardMaterial({ color: '#caf0f8', metalness: 0.9, roughness: 0.05 }));
      this.place(mirror, u, -24.6, 2.2).rotation.y = -Math.PI / 2;
    }
    // Máquinas de cortar gigantes, tesouras e frascos de espuma
    const giant = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.6, 0.7), mat('#343a40'));
    body.position.y = 1.3;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 0.8), mat('#ced4da'));
    blade.position.y = 2.75;
    giant.add(body, blade);
    this.place(giant, -21, -6, 0);
    const gp = this.layout.toWorld(-21, -6);
    this.ctx.colliders.addCentered(gp.x, gp.z, 1, 1, 3);
    for (const [u, v, c] of [[-8, -22, '#ffffff'], [-9, -22.5, '#90e0ef'], [-10, -22, '#ffafcc']]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.9, 10), mat(c));
      this.place(can, u, v, 0.45);
    }
    // Poste de barbeiro (riscas vermelhas, brancas e azuis a rodar) em vez de placa
    const c = document.createElement('canvas');
    c.width = 64; c.height = 256;
    const cx = c.getContext('2d');
    cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 64, 256);
    cx.lineWidth = 22;
    ['#e63946', '#1d4ed8'].forEach((col, k) => {
      cx.strokeStyle = col;
      for (let y = -128 + k * 64; y < 384; y += 128) { cx.beginPath(); cx.moveTo(-10, y); cx.lineTo(74, y + 64); cx.stroke(); }
    });
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const poleBase = this.layout.toWorld(-6, -8);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.2, 20), new THREE.MeshLambertMaterial({ map: tex }));
    pole.position.copy(poleBase).setY(1.5);
    pole.onBeforeRender = () => { tex.offset.y = (performance.now() / 1500) % 1; };
    this.group.add(pole);
    for (const y of [0.32, 2.68]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 20), mat('#c0c0c0'));
      cap.position.copy(poleBase).setY(y);
      this.group.add(cap);
    }
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), mat('#c0c0c0'));
    top.position.copy(poleBase).setY(2.9);
    this.group.add(top);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.4, 8), mat('#888888'));
    foot.position.copy(poleBase).setY(0.2);
    this.group.add(foot);
    this.ctx.colliders.addCentered(poleBase.x, poleBase.z, 0.7, 0.7, 3);
  }

  #buildHazards() {
    const hair = (pl) => {
      pl.slip(3, 0.55);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Escorregaste nos cabelos! 💇', kind: 'bad' });
    };
    for (const [u, v] of [[-14, -10], [-10, -18], [-18, -16]]) this.addPatch(u, v, 2.4, 2.4, '#4a2c16', hair, { opacity: 0.85 });

    // Secadores que sopram (empurram para o lado +v)
    const blow = (pl) => {
      const wind = this.layout.toWorld(0, 1).sub(this.layout.toWorld(0, 0));   // direção +v no mundo
      pl.slide = { vx: wind.x * 7, vz: wind.z * 7, time: 0.45 };
      pl.stun = Math.max(pl.stun, 0.45);
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Fuuuu! Um secador empurrou-te! 💨', kind: 'bad' });
    };
    for (const [u, v] of [[-17, -2], [-8, -6]]) {
      this.addPatch(u, v + 2, 2, 4, '#e0fbfc', blow, { opacity: 0.35, cooldown: 1 });
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), mat('#6c757d'));
      this.place(stand, u, v, 0.8);
      const dryer = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.7, 10), mat('#ff70a6'));
      dryer.rotation.x = Math.PI / 2;
      this.place(dryer, u, v + 0.3, 1.7).rotation.set(0, 0, Math.PI / 2);
    }

    // Cabos do portátil e da consola: tropeçar = parar 1 s
    const cable = (pl) => {
      pl.stun = 1;
      this.ctx.audio.play('bad');
      bus.emit('toast', { text: 'Tropeçaste num cabo! 🔌', kind: 'bad' });
    };
    this.addPatch(16, -12, 0.3, 7, '#111111', cable);
    this.addPatch(17, 20, 5, 0.3, '#111111', cable);
    this.addPatch(-3, 8, 0.3, 9, '#111111', cable);
  }

  /** Ecrã do portátil = imagem da webcam em tempo real (2.ª câmara para textura, baixa resolução). */
  #buildWebcamView(laptopPos) {
    this.camTarget = new THREE.WebGLRenderTarget(160, 100);
    this.camTarget.texture.colorSpace = THREE.SRGBColorSpace;
    this.webcamCam = new THREE.PerspectiveCamera(50, 1.6, 0.3, 40);
    this.webcamCam.position.copy(laptopPos).setY(1.6);
    this.webcamCam.lookAt(laptopPos.x, 1.2, laptopPos.z - 10);
    this.camFrame = 0;
  }

  updateHazards(dt, t) {
    this.spinChair.rotation.y += dt * 2.2;
    this.tvScreen.material.color.setHSL((t * 0.15) % 1, 0.7, 0.5);
    const onLaptop = !this.guardian.inPursuit && this.guardian.mode === 'laptop';
    if (onLaptop) {
      if (++this.camFrame % 3 === 0) {
        const r = this.ctx.renderer;
        r.setRenderTarget(this.camTarget);
        r.render(this.ctx.scene, this.webcamCam);
        r.setRenderTarget(null);
      }
      if (this.laptopScreen.material.map !== this.camTarget.texture) {
        this.laptopScreen.material.map = this.camTarget.texture;
        this.laptopScreen.material.color.set('#ffffff');
        this.laptopScreen.material.needsUpdate = true;
      }
    } else if (this.laptopScreen.material.map) {
      this.laptopScreen.material.map = null;
      this.laptopScreen.material.color.set('#4cc9f0');
      this.laptopScreen.material.needsUpdate = true;
    }
  }
}
