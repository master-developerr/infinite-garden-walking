// What stands close to the visor, seen from the visor: gloves, chest, rope, planet and the coloured words. Six small pictures round the helmet, one or two of them renewed per frame. The desert behind them comes from js/bake.js.
import * as THREE from 'three';

export class Mirror {
  constructor(renderer, size, live) {
    this.r = renderer; this.live = live; this.face = 0; this.left = 0; const t = this.target = new THREE.WebGLCubeRenderTarget(size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    t.isXRRenderTarget = true; t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8';       // the same programs as on the page: colours as the eye sees them, so nothing is compiled twice
    this.camera = new THREE.CubeCamera(0.04, 30, t); this.camera.coordinateSystem = renderer.coordinateSystem; this.camera.updateCoordinateSystem(); this.camera.matrixAutoUpdate = false; this.at = { value: new THREE.Vector3() };
  }
  // the words of the headline as a lit board that only the visor sees. It stands where they stand, but turned towards him
  words(letters, page) {
    const { em, list } = letters, bright = list.filter((l) => l.bright), x0 = Math.min(...bright.map((l) => l.at)), x1 = Math.max(...bright.map((l) => l.at + l.wide * em)), y0 = Math.min(...bright.map((l) => l.base)) - em * 0.3, y1 = Math.max(...bright.map((l) => l.base)) + em * 0.85, w = 1024, h = Math.max(32, Math.round(w * (y1 - y0) / (x1 - x0))), k = w / (x1 - x0), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h;
    const fill = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 40; i++) fill.addColorStop(i / 40, letters.colour(i / 40)); g.fillStyle = fill; g.shadowColor = 'rgba(240, 90, 150, .8)'; g.shadowBlur = h * 0.10; g.font = `800 ${em * k}px "Red Hat Display"`; for (const l of bright) g.fillText(l.ch, (l.at - x0) * k, h - (l.base - y0) * k);
    this.board?.geometry.dispose(); this.board?.material.map.dispose(); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = this.board ||= new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide, toneMapped: false })); m.geometry = new THREE.PlaneGeometry(x1 - x0, y1 - y0); m.material.map = map; m.visible = false; m.scale.setScalar(4.4 / (x1 - x0)); m.position.set(3.1, 2.75, 2.0); m.lookAt(0, 1.75, 0); this.page = page;
  }
  draw(scene, head, hide, light, hue, count) {       // head: where the helmet is; hide: what the page shows and the visor does not
    const { r, camera, at, board } = this; at.value.set(0, 1.77, -0.13).applyMatrix4(head); camera.position.copy(at.value); camera.updateMatrix(); camera.updateMatrixWorld(true);
    const was = [r.getRenderTarget(), r.getClearAlpha(), ...hide.map((m) => m.visible)]; for (const m of hide) m.visible = false; if (board) { board.visible = hue > 0.01; board.material.opacity = hue; } light.uBlind.value = 1; r.setClearAlpha(0);
    for (let i = 0; i < count; i++) { r.setRenderTarget(this.target, this.face); r.clear(); r.render(scene, camera.children[this.face]); this.face = (this.face + 1) % 6; }
    light.uBlind.value = 0; if (board) board.visible = false; hide.forEach((m, i) => { m.visible = was[i + 2]; }); r.setClearAlpha(was[1]); r.setRenderTarget(was[0]);
  }
}
