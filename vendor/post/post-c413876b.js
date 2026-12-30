/* postprocessing 6.37.8 (c) Raoul van Rueschen, Zlib licence, see LICENSE.md. ALTERED: only the parts this page uses, by tools/shake.py */
import { BackSide, BasicDepthPacking, BasicDepthPacking as BasicDepthPacking15, BasicDepthPacking as BasicDepthPacking19, BasicDepthPacking as BasicDepthPacking2, BufferAttribute, BufferGeometry, Camera, Color, Color as Color4, DepthStencilFormat, DepthTexture, DoubleSide, EventDispatcher as EventDispatcher2, EventDispatcher as EventDispatcher3, FrontSide, LinearFilter, LinearFilter as LinearFilter2, LinearSRGBColorSpace, LinearSRGBColorSpace as LinearSRGBColorSpace2, Material, Material as Material2, Mesh, NoBlending, NoBlending as NoBlending20, NoColorSpace, NoColorSpace as NoColorSpace2, PerspectiveCamera as PerspectiveCamera6, REVISION as REVISION4, REVISION as REVISION5, SRGBColorSpace, SRGBColorSpace as SRGBColorSpace14, SRGBColorSpace as SRGBColorSpace2, Scene, ShaderMaterial, ShaderMaterial as ShaderMaterial2, ShaderMaterial as ShaderMaterial21, Texture, Texture as Texture2, Uniform, Uniform as Uniform2, Uniform as Uniform50, UnsignedByteType, UnsignedByteType as UnsignedByteType15, UnsignedByteType as UnsignedByteType2, UnsignedInt248Type, UnsignedIntType, Vector2, Vector2 as Vector227, Vector3, WebGLRenderTarget, WebGLRenderTarget as WebGLRenderTarget2, WebGLRenderTarget as WebGLRenderTarget3, WebGLRenderTarget as WebGLRenderTarget4 } from "three";
var MILLISECONDS_TO_SECONDS = 1 / 1e3;
var SECONDS_TO_MILLISECONDS = 1e3;
var Timer = class {
constructor() {
this.startTime = performance.now();
this.previousTime = 0;
this.currentTime = 0;
this._delta = 0;
this._elapsed = 0;
this._fixedDelta = 1e3 / 60;
this.timescale = 1;
this.useFixedDelta = false;
this._autoReset = false;
}
get autoReset() {
return this._autoReset;
}
set autoReset(value) {
if (typeof document !== "undefined" && document.hidden !== void 0) {
if (value) {
document.addEventListener("visibilitychange", this);
} else {
document.removeEventListener("visibilitychange", this);
}
this._autoReset = value;
}
}
get delta() {
return this._delta * MILLISECONDS_TO_SECONDS;
}
get fixedDelta() {
return this._fixedDelta * MILLISECONDS_TO_SECONDS;
}
set fixedDelta(value) {
this._fixedDelta = value * SECONDS_TO_MILLISECONDS;
}
get elapsed() {
return this._elapsed * MILLISECONDS_TO_SECONDS;
}
update(timestamp) {
if (this.useFixedDelta) {
this._delta = this.fixedDelta;
} else {
this.previousTime = this.currentTime;
this.currentTime = (timestamp !== void 0 ? timestamp : performance.now()) - this.startTime;
this._delta = this.currentTime - this.previousTime;
}
this._delta *= this.timescale;
this._elapsed += this._delta;
}
reset() {
this._delta = 0;
this._elapsed = 0;
this.currentTime = performance.now() - this.startTime;
}
getDelta() {
return this.delta;
}
getElapsed() {
return this.elapsed;
}
handleEvent(e) {
if (!document.hidden) {
this.currentTime = performance.now() - this.startTime;
}
}
dispose() {
this.autoReset = false;
}
};
var fullscreenGeometry =  (() => {
const vertices = new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
const uvs = new Float32Array([0, 0, 2, 0, 0, 2]);
const geometry = new BufferGeometry();
geometry.setAttribute("position", new BufferAttribute(vertices, 3));
geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
return geometry;
})();
var Pass = class _Pass {
static get fullscreenGeometry() {
return fullscreenGeometry;
}
constructor(name = "Pass", scene = new Scene(), camera = new Camera()) {
this.name = name;
this.renderer = null;
this.scene = scene;
this.camera = camera;
this.screen = null;
this.rtt = true;
this.needsSwap = true;
this.needsDepthTexture = false;
this.enabled = true;
}
get renderToScreen() {
return !this.rtt;
}
set renderToScreen(value) {
if (this.rtt === value) {
const material = this.fullscreenMaterial;
if (material !== null) {
material.needsUpdate = true;
}
this.rtt = !value;
}
}
set mainScene(value) {
}
set mainCamera(value) {
}
setRenderer(renderer) {
this.renderer = renderer;
}
isEnabled() {
return this.enabled;
}
setEnabled(value) {
this.enabled = value;
}
get fullscreenMaterial() {
return this.screen !== null ? this.screen.material : null;
}
set fullscreenMaterial(value) {
let screen = this.screen;
if (screen !== null) {
screen.material = value;
} else {
screen = new Mesh(_Pass.fullscreenGeometry, value);
screen.frustumCulled = false;
if (this.scene === null) {
this.scene = new Scene();
}
this.scene.add(screen);
this.screen = screen;
}
}
getFullscreenMaterial() {
return this.fullscreenMaterial;
}
setFullscreenMaterial(value) {
this.fullscreenMaterial = value;
}
getDepthTexture() {
return null;
}
setDepthTexture(depthTexture, depthPacking = BasicDepthPacking) {
}
render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest) {
throw new Error("Render method not implemented!");
}
setSize(width, height) {
}
initialize(renderer, alpha, frameBufferType) {
}
dispose() {
for (const key of Object.keys(this)) {
const property = this[key];
const isDisposable = property instanceof WebGLRenderTarget || property instanceof Material || property instanceof Texture || property instanceof _Pass;
if (isDisposable) {
this[key].dispose();
}
}
if (this.fullscreenMaterial !== null) {
this.fullscreenMaterial.dispose();
}
}
};
var ClearMaskPass = class extends Pass {
constructor() {
super("ClearMaskPass", null, null);
this.needsSwap = false;
}
render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest) {
const stencil = renderer.state.buffers.stencil;
stencil.setLocked(false);
stencil.setTest(false);
}
};
var copy_default = `#include <common>
#include <dithering_pars_fragment>
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
uniform float opacity;varying vec2 vUv;void main(){vec4 texel=texture2D(inputBuffer,vUv);gl_FragColor=opacity*texel;
#include <colorspace_fragment>
#include <dithering_fragment>
}`;
var common_default = `varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,1.0,1.0);}`;
var CopyMaterial = class extends ShaderMaterial {
constructor() {
super({
name: "CopyMaterial",
uniforms: {
inputBuffer: new Uniform(null),
opacity: new Uniform(1)
},
blending: NoBlending,
toneMapped: false,
depthWrite: false,
depthTest: false,
fragmentShader: copy_default,
vertexShader: common_default
});
}
set inputBuffer(value) {
this.uniforms.inputBuffer.value = value;
}
setInputBuffer(value) {
this.uniforms.inputBuffer.value = value;
}
getOpacity(value) {
return this.uniforms.opacity.value;
}
setOpacity(value) {
this.uniforms.opacity.value = value;
}
};
var CopyPass = class extends Pass {
constructor(renderTarget, autoResize = true) {
super("CopyPass");
this.fullscreenMaterial = new CopyMaterial();
this.needsSwap = false;
this.renderTarget = renderTarget;
if (renderTarget === void 0) {
this.renderTarget = new WebGLRenderTarget2(1, 1, {
minFilter: LinearFilter,
magFilter: LinearFilter,
stencilBuffer: false,
depthBuffer: false
});
this.renderTarget.texture.name = "CopyPass.Target";
}
this.autoResize = autoResize;
}
get resize() {
return this.autoResize;
}
set resize(value) {
this.autoResize = value;
}
get texture() {
return this.renderTarget.texture;
}
getTexture() {
return this.renderTarget.texture;
}
setAutoResizeEnabled(value) {
this.autoResize = value;
}
render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest) {
this.fullscreenMaterial.inputBuffer = inputBuffer.texture;
renderer.setRenderTarget(this.renderToScreen ? null : this.renderTarget);
renderer.render(this.scene, this.camera);
}
setSize(width, height) {
if (this.autoResize) {
this.renderTarget.setSize(width, height);
}
}
initialize(renderer, alpha, frameBufferType) {
if (frameBufferType !== void 0) {
this.renderTarget.texture.type = frameBufferType;
if (frameBufferType !== UnsignedByteType) {
this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH = "1";
} else if (renderer !== null && renderer.outputColorSpace === SRGBColorSpace) {
this.renderTarget.texture.colorSpace = SRGBColorSpace;
}
}
}
};
var color =  new Color();
var ClearPass = class extends Pass {
constructor(color2 = true, depth = true, stencil = false) {
super("ClearPass", null, null);
this.needsSwap = false;
this.color = color2;
this.depth = depth;
this.stencil = stencil;
this.overrideClearColor = null;
this.overrideClearAlpha = -1;
}
setClearFlags(color2, depth, stencil) {
this.color = color2;
this.depth = depth;
this.stencil = stencil;
}
getOverrideClearColor() {
return this.overrideClearColor;
}
setOverrideClearColor(value) {
this.overrideClearColor = value;
}
getOverrideClearAlpha() {
return this.overrideClearAlpha;
}
setOverrideClearAlpha(value) {
this.overrideClearAlpha = value;
}
render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest) {
const overrideClearColor = this.overrideClearColor;
const overrideClearAlpha = this.overrideClearAlpha;
const clearAlpha = renderer.getClearAlpha();
const hasOverrideClearColor = overrideClearColor !== null;
const hasOverrideClearAlpha = overrideClearAlpha >= 0;
if (hasOverrideClearColor) {
renderer.getClearColor(color);
renderer.setClearColor(overrideClearColor, hasOverrideClearAlpha ? overrideClearAlpha : clearAlpha);
} else if (hasOverrideClearAlpha) {
renderer.setClearAlpha(overrideClearAlpha);
}
renderer.setRenderTarget(this.renderToScreen ? null : inputBuffer);
renderer.clear(this.color, this.depth, this.stencil);
if (hasOverrideClearColor) {
renderer.setClearColor(color, clearAlpha);
} else if (hasOverrideClearAlpha) {
renderer.setClearAlpha(clearAlpha);
}
}
};
var MaskPass = class extends Pass {
constructor(scene, camera) {
super("MaskPass", scene, camera);
this.needsSwap = false;
this.clearPass = new ClearPass(false, false, true);
this.inverse = false;
}
set mainScene(value) {
this.scene = value;
}
set mainCamera(value) {
this.camera = value;
}
get inverted() {
return this.inverse;
}
set inverted(value) {
this.inverse = value;
}
get clear() {
return this.clearPass.enabled;
}
set clear(value) {
this.clearPass.enabled = value;
}
getClearPass() {
return this.clearPass;
}
isInverted() {
return this.inverted;
}
setInverted(value) {
this.inverted = value;
}
render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest) {
const context = renderer.getContext();
const buffers = renderer.state.buffers;
const scene = this.scene;
const camera = this.camera;
const clearPass = this.clearPass;
const writeValue = this.inverted ? 0 : 1;
const clearValue = 1 - writeValue;
buffers.color.setMask(false);
buffers.depth.setMask(false);
buffers.color.setLocked(true);
buffers.depth.setLocked(true);
buffers.stencil.setTest(true);
buffers.stencil.setOp(context.REPLACE, context.REPLACE, context.REPLACE);
buffers.stencil.setFunc(context.ALWAYS, writeValue, 4294967295);
buffers.stencil.setClear(clearValue);
buffers.stencil.setLocked(true);
if (this.clearPass.enabled) {
if (this.renderToScreen) {
clearPass.render(renderer, null);
} else {
clearPass.render(renderer, inputBuffer);
clearPass.render(renderer, outputBuffer);
}
}
if (this.renderToScreen) {
renderer.setRenderTarget(null);
renderer.render(scene, camera);
} else {
renderer.setRenderTarget(inputBuffer);
renderer.render(scene, camera);
renderer.setRenderTarget(outputBuffer);
renderer.render(scene, camera);
}
buffers.color.setLocked(false);
buffers.depth.setLocked(false);
buffers.stencil.setLocked(false);
buffers.stencil.setFunc(context.EQUAL, 1, 4294967295);
buffers.stencil.setOp(context.KEEP, context.KEEP, context.KEEP);
buffers.stencil.setLocked(true);
}
};
var EffectComposer = class {
constructor(renderer = null, {
depthBuffer = true,
stencilBuffer = false,
multisampling = 0,
frameBufferType
} = {}) {
this.renderer = null;
this.inputBuffer = this.createBuffer(depthBuffer, stencilBuffer, frameBufferType, multisampling);
this.outputBuffer = this.inputBuffer.clone();
this.copyPass = new CopyPass();
this.depthTexture = null;
this.passes = [];
this.timer = new Timer();
this.autoRenderToScreen = true;
this.setRenderer(renderer);
}
get multisampling() {
return this.inputBuffer.samples || 0;
}
set multisampling(value) {
const buffer = this.inputBuffer;
const multisampling = this.multisampling;
if (multisampling > 0 && value > 0) {
this.inputBuffer.samples = value;
this.outputBuffer.samples = value;
this.inputBuffer.dispose();
this.outputBuffer.dispose();
} else if (multisampling !== value) {
this.inputBuffer.dispose();
this.outputBuffer.dispose();
this.inputBuffer = this.createBuffer(
buffer.depthBuffer,
buffer.stencilBuffer,
buffer.texture.type,
value
);
this.inputBuffer.depthTexture = this.depthTexture;
this.outputBuffer = this.inputBuffer.clone();
}
}
getTimer() {
return this.timer;
}
getRenderer() {
return this.renderer;
}
setRenderer(renderer) {
this.renderer = renderer;
if (renderer !== null) {
const size = renderer.getSize(new Vector2());
const alpha = renderer.getContext().getContextAttributes().alpha;
const frameBufferType = this.inputBuffer.texture.type;
if (frameBufferType === UnsignedByteType2 && renderer.outputColorSpace === SRGBColorSpace2) {
this.inputBuffer.texture.colorSpace = SRGBColorSpace2;
this.outputBuffer.texture.colorSpace = SRGBColorSpace2;
this.inputBuffer.dispose();
this.outputBuffer.dispose();
}
renderer.autoClear = false;
this.setSize(size.width, size.height);
for (const pass of this.passes) {
pass.initialize(renderer, alpha, frameBufferType);
}
}
}
replaceRenderer(renderer, updateDOM = true) {
const oldRenderer = this.renderer;
const parent = oldRenderer.domElement.parentNode;
this.setRenderer(renderer);
if (updateDOM && parent !== null) {
parent.removeChild(oldRenderer.domElement);
parent.appendChild(renderer.domElement);
}
return oldRenderer;
}
createDepthTexture() {
const depthTexture = this.depthTexture = new DepthTexture();
this.inputBuffer.depthTexture = depthTexture;
this.inputBuffer.dispose();
if (this.inputBuffer.stencilBuffer) {
depthTexture.format = DepthStencilFormat;
depthTexture.type = UnsignedInt248Type;
} else {
depthTexture.type = UnsignedIntType;
}
return depthTexture;
}
deleteDepthTexture() {
if (this.depthTexture !== null) {
this.depthTexture.dispose();
this.depthTexture = null;
this.inputBuffer.depthTexture = null;
this.inputBuffer.dispose();
for (const pass of this.passes) {
pass.setDepthTexture(null);
}
}
}
createBuffer(depthBuffer, stencilBuffer, type, multisampling) {
const renderer = this.renderer;
const size = renderer === null ? new Vector2() : renderer.getDrawingBufferSize(new Vector2());
const options = {
minFilter: LinearFilter2,
magFilter: LinearFilter2,
stencilBuffer,
depthBuffer,
type
};
const renderTarget = new WebGLRenderTarget3(size.width, size.height, options);
if (multisampling > 0) {
renderTarget.ignoreDepthForMultisampleCopy = false;
renderTarget.samples = multisampling;
}
if (type === UnsignedByteType2 && renderer !== null && renderer.outputColorSpace === SRGBColorSpace2) {
renderTarget.texture.colorSpace = SRGBColorSpace2;
}
renderTarget.texture.name = "EffectComposer.Buffer";
renderTarget.texture.generateMipmaps = false;
return renderTarget;
}
setMainScene(scene) {
for (const pass of this.passes) {
pass.mainScene = scene;
}
}
setMainCamera(camera) {
for (const pass of this.passes) {
pass.mainCamera = camera;
}
}
addPass(pass, index) {
const passes = this.passes;
const renderer = this.renderer;
const drawingBufferSize = renderer.getDrawingBufferSize(new Vector2());
const alpha = renderer.getContext().getContextAttributes().alpha;
const frameBufferType = this.inputBuffer.texture.type;
pass.setRenderer(renderer);
pass.setSize(drawingBufferSize.width, drawingBufferSize.height);
pass.initialize(renderer, alpha, frameBufferType);
if (this.autoRenderToScreen) {
if (passes.length > 0) {
passes[passes.length - 1].renderToScreen = false;
}
if (pass.renderToScreen) {
this.autoRenderToScreen = false;
}
}
if (index !== void 0) {
passes.splice(index, 0, pass);
} else {
passes.push(pass);
}
if (this.autoRenderToScreen) {
passes[passes.length - 1].renderToScreen = true;
}
if (pass.needsDepthTexture || this.depthTexture !== null) {
if (this.depthTexture === null) {
const depthTexture = this.createDepthTexture();
for (pass of passes) {
pass.setDepthTexture(depthTexture);
}
} else {
pass.setDepthTexture(this.depthTexture);
}
}
}
removePass(pass) {
const passes = this.passes;
const index = passes.indexOf(pass);
const exists = index !== -1;
const removed = exists && passes.splice(index, 1).length > 0;
if (removed) {
if (this.depthTexture !== null) {
const reducer = (a, b) => a || b.needsDepthTexture;
const depthTextureRequired = passes.reduce(reducer, false);
if (!depthTextureRequired) {
if (pass.getDepthTexture() === this.depthTexture) {
pass.setDepthTexture(null);
}
this.deleteDepthTexture();
}
}
if (this.autoRenderToScreen) {
if (index === passes.length) {
pass.renderToScreen = false;
if (passes.length > 0) {
passes[passes.length - 1].renderToScreen = true;
}
}
}
}
}
removeAllPasses() {
const passes = this.passes;
this.deleteDepthTexture();
if (passes.length > 0) {
if (this.autoRenderToScreen) {
passes[passes.length - 1].renderToScreen = false;
}
this.passes = [];
}
}
render(deltaTime) {
const renderer = this.renderer;
const copyPass = this.copyPass;
let inputBuffer = this.inputBuffer;
let outputBuffer = this.outputBuffer;
let stencilTest = false;
let context, stencil, buffer;
if (deltaTime === void 0) {
this.timer.update();
deltaTime = this.timer.getDelta();
}
for (const pass of this.passes) {
if (pass.enabled) {
pass.render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest);
if (pass.needsSwap) {
if (stencilTest) {
copyPass.renderToScreen = pass.renderToScreen;
context = renderer.getContext();
stencil = renderer.state.buffers.stencil;
stencil.setFunc(context.NOTEQUAL, 1, 4294967295);
copyPass.render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest);
stencil.setFunc(context.EQUAL, 1, 4294967295);
}
buffer = inputBuffer;
inputBuffer = outputBuffer;
outputBuffer = buffer;
}
if (pass instanceof MaskPass) {
stencilTest = true;
} else if (pass instanceof ClearMaskPass) {
stencilTest = false;
}
}
}
}
setSize(width, height, updateStyle) {
const renderer = this.renderer;
const currentSize = renderer.getSize(new Vector2());
if (width === void 0 || height === void 0) {
width = currentSize.width;
height = currentSize.height;
}
if (currentSize.width !== width || currentSize.height !== height) {
renderer.setSize(width, height, updateStyle);
}
const drawingBufferSize = renderer.getDrawingBufferSize(new Vector2());
this.inputBuffer.setSize(drawingBufferSize.width, drawingBufferSize.height);
this.outputBuffer.setSize(drawingBufferSize.width, drawingBufferSize.height);
for (const pass of this.passes) {
pass.setSize(drawingBufferSize.width, drawingBufferSize.height);
}
}
reset() {
this.dispose();
this.autoRenderToScreen = true;
}
dispose() {
for (const pass of this.passes) {
pass.dispose();
}
this.passes = [];
if (this.inputBuffer !== null) {
this.inputBuffer.dispose();
}
if (this.outputBuffer !== null) {
this.outputBuffer.dispose();
}
this.deleteDepthTexture();
this.copyPass.dispose();
this.timer.dispose();
Pass.fullscreenGeometry.dispose();
}
};
var EffectAttribute = {
NONE: 0,
DEPTH: 1,
CONVOLUTION: 2
};
var EffectShaderSection = {
FRAGMENT_HEAD: "FRAGMENT_HEAD",
FRAGMENT_MAIN_UV: "FRAGMENT_MAIN_UV",
FRAGMENT_MAIN_IMAGE: "FRAGMENT_MAIN_IMAGE",
VERTEX_HEAD: "VERTEX_HEAD",
VERTEX_MAIN_SUPPORT: "VERTEX_MAIN_SUPPORT"
};
var EffectShaderData = class {
constructor() {
this.shaderParts =  new Map([
[EffectShaderSection.FRAGMENT_HEAD, null],
[EffectShaderSection.FRAGMENT_MAIN_UV, null],
[EffectShaderSection.FRAGMENT_MAIN_IMAGE, null],
[EffectShaderSection.VERTEX_HEAD, null],
[EffectShaderSection.VERTEX_MAIN_SUPPORT, null]
]);
this.defines =  new Map();
this.uniforms =  new Map();
this.blendModes =  new Map();
this.extensions =  new Set();
this.attributes = EffectAttribute.NONE;
this.varyings =  new Set();
this.uvTransformation = false;
this.readDepth = false;
this.colorSpace = LinearSRGBColorSpace;
}
};
var workaroundEnabled = false;
var OverrideMaterialManager = class {
constructor(material = null) {
this.originalMaterials =  new Map();
this.material = null;
this.materials = null;
this.materialsBackSide = null;
this.materialsDoubleSide = null;
this.materialsFlatShaded = null;
this.materialsFlatShadedBackSide = null;
this.materialsFlatShadedDoubleSide = null;
this.setMaterial(material);
this.meshCount = 0;
this.replaceMaterial = (node) => {
if (node.isMesh) {
let materials;
if (node.material.flatShading) {
switch (node.material.side) {
case DoubleSide:
materials = this.materialsFlatShadedDoubleSide;
break;
case BackSide:
materials = this.materialsFlatShadedBackSide;
break;
default:
materials = this.materialsFlatShaded;
break;
}
} else {
switch (node.material.side) {
case DoubleSide:
materials = this.materialsDoubleSide;
break;
case BackSide:
materials = this.materialsBackSide;
break;
default:
materials = this.materials;
break;
}
}
this.originalMaterials.set(node, node.material);
if (node.isSkinnedMesh) {
node.material = materials[2];
} else if (node.isInstancedMesh) {
node.material = materials[1];
} else {
node.material = materials[0];
}
++this.meshCount;
}
};
}
cloneMaterial(material) {
if (!(material instanceof ShaderMaterial2)) {
return material.clone();
}
const uniforms = material.uniforms;
const textureUniforms =  new Map();
for (const key in uniforms) {
const value = uniforms[key].value;
if (value.isRenderTargetTexture) {
uniforms[key].value = null;
textureUniforms.set(key, value);
}
}
const clone = material.clone();
for (const entry of textureUniforms) {
uniforms[entry[0]].value = entry[1];
clone.uniforms[entry[0]].value = entry[1];
}
return clone;
}
setMaterial(material) {
this.disposeMaterials();
this.material = material;
if (material !== null) {
const materials = this.materials = [
this.cloneMaterial(material),
this.cloneMaterial(material),
this.cloneMaterial(material)
];
for (const m2 of materials) {
m2.uniforms = Object.assign({}, material.uniforms);
m2.side = FrontSide;
}
materials[2].skinning = true;
this.materialsBackSide = materials.map((m2) => {
const c2 = this.cloneMaterial(m2);
c2.uniforms = Object.assign({}, material.uniforms);
c2.side = BackSide;
return c2;
});
this.materialsDoubleSide = materials.map((m2) => {
const c2 = this.cloneMaterial(m2);
c2.uniforms = Object.assign({}, material.uniforms);
c2.side = DoubleSide;
return c2;
});
this.materialsFlatShaded = materials.map((m2) => {
const c2 = this.cloneMaterial(m2);
c2.uniforms = Object.assign({}, material.uniforms);
c2.flatShading = true;
return c2;
});
this.materialsFlatShadedBackSide = materials.map((m2) => {
const c2 = this.cloneMaterial(m2);
c2.uniforms = Object.assign({}, material.uniforms);
c2.flatShading = true;
c2.side = BackSide;
return c2;
});
this.materialsFlatShadedDoubleSide = materials.map((m2) => {
const c2 = this.cloneMaterial(m2);
c2.uniforms = Object.assign({}, material.uniforms);
c2.flatShading = true;
c2.side = DoubleSide;
return c2;
});
}
}
render(renderer, scene, camera) {
const shadowMapEnabled = renderer.shadowMap.enabled;
renderer.shadowMap.enabled = false;
if (workaroundEnabled) {
const originalMaterials = this.originalMaterials;
this.meshCount = 0;
scene.traverse(this.replaceMaterial);
renderer.render(scene, camera);
for (const entry of originalMaterials) {
entry[0].material = entry[1];
}
if (this.meshCount !== originalMaterials.size) {
originalMaterials.clear();
}
} else {
const overrideMaterial = scene.overrideMaterial;
scene.overrideMaterial = this.material;
renderer.render(scene, camera);
scene.overrideMaterial = overrideMaterial;
}
renderer.shadowMap.enabled = shadowMapEnabled;
}
disposeMaterials() {
if (this.material !== null) {
const materials = this.materials.concat(this.materialsBackSide).concat(this.materialsDoubleSide).concat(this.materialsFlatShaded).concat(this.materialsFlatShadedBackSide).concat(this.materialsFlatShadedDoubleSide);
for (const m2 of materials) {
m2.dispose();
}
}
}
dispose() {
this.originalMaterials.clear();
this.disposeMaterials();
}
static get workaroundEnabled() {
return workaroundEnabled;
}
static set workaroundEnabled(value) {
workaroundEnabled = value;
}
};
var BlendFunction = {
SKIP: 9,
SET: 30,
ADD: 0,
ALPHA: 1,
AVERAGE: 2,
COLOR: 3,
COLOR_BURN: 4,
COLOR_DODGE: 5,
DARKEN: 6,
DIFFERENCE: 7,
DIVIDE: 8,
DST: 9,
EXCLUSION: 10,
HARD_LIGHT: 11,
HARD_MIX: 12,
HUE: 13,
INVERT: 14,
INVERT_RGB: 15,
LIGHTEN: 16,
LINEAR_BURN: 17,
LINEAR_DODGE: 18,
LINEAR_LIGHT: 19,
LUMINOSITY: 20,
MULTIPLY: 21,
NEGATION: 22,
NORMAL: 23,
OVERLAY: 24,
PIN_LIGHT: 25,
REFLECT: 26,
SATURATION: 27,
SCREEN: 28,
SOFT_LIGHT: 29,
SRC: 30,
SUBTRACT: 31,
VIVID_LIGHT: 32
};
var add_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(x.rgb+y.rgb,y.a),opacity);}`;
var alpha_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,y,y.a*opacity);}`;
var average_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4((x.rgb+y.rgb)*0.5,y.a),opacity);}`;
var color_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 xHSL=RGBToHSL(x.rgb);vec3 yHSL=RGBToHSL(y.rgb);vec3 z=HSLToRGB(vec3(yHSL.xy,xHSL.z));return mix(x,vec4(z,y.a),opacity);}`;
var color_burn_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 a=x.rgb,b=y.rgb;vec3 z=mix(step(0.0,b)*(1.0-min(vec3(1.0),(1.0-a)/b)),vec3(1.0),step(1.0,a));return mix(x,vec4(z,y.a),opacity);}`;
var color_dodge_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 a=x.rgb,b=y.rgb;vec3 z=step(0.0,a)*mix(min(vec3(1.0),a/max(1.0-b,1e-9)),vec3(1.0),step(1.0,b));return mix(x,vec4(z,y.a),opacity);}`;
var darken_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(min(x.rgb,y.rgb),y.a),opacity);}`;
var difference_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(abs(x.rgb-y.rgb),y.a),opacity);}`;
var divide_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(x.rgb/max(y.rgb,1e-12),y.a),opacity);}`;
var exclusion_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4((x.rgb+y.rgb-2.0*x.rgb*y.rgb),y.a),opacity);}`;
var hard_light_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 a=min(x.rgb,1.0);vec3 b=min(y.rgb,1.0);vec3 z=mix(2.0*a*b,1.0-2.0*(1.0-a)*(1.0-b),step(0.5,b));return mix(x,vec4(z,y.a),opacity);}`;
var hard_mix_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(step(1.0,x.rgb+y.rgb),y.a),opacity);}`;
var hue_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 xHSL=RGBToHSL(x.rgb);vec3 yHSL=RGBToHSL(y.rgb);vec3 z=HSLToRGB(vec3(yHSL.x,xHSL.yz));return mix(x,vec4(z,y.a),opacity);}`;
var invert_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(1.0-y.rgb,y.a),opacity);}`;
var invert_rgb_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(y.rgb*(1.0-x.rgb),y.a),opacity);}`;
var lighten_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(max(x.rgb,y.rgb),y.a),opacity);}`;
var linear_burn_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(clamp(y.rgb+x.rgb-1.0,0.0,1.0),y.a),opacity);}`;
var linear_dodge_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(min(x.rgb+y.rgb,1.0),y.a),opacity);}`;
var linear_light_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(clamp(2.0*y.rgb+x.rgb-1.0,0.0,1.0),y.a),opacity);}`;
var luminosity_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 xHSL=RGBToHSL(x.rgb);vec3 yHSL=RGBToHSL(y.rgb);vec3 z=HSLToRGB(vec3(xHSL.xy,yHSL.z));return mix(x,vec4(z,y.a),opacity);}`;
var multiply_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(x.rgb*y.rgb,y.a),opacity);}`;
var negation_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(1.0-abs(1.0-x.rgb-y.rgb),y.a),opacity);}`;
var normal_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,y,opacity);}`;
var overlay_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 z=mix(2.0*y.rgb*x.rgb,1.0-2.0*(1.0-y.rgb)*(1.0-x.rgb),step(0.5,x.rgb));return mix(x,vec4(z,y.a),opacity);}`;
var pin_light_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 y2=2.0*y.rgb;vec3 z=mix(mix(y2,x.rgb,step(0.5*x.rgb,y.rgb)),max(y2-1.0,vec3(0.0)),step(x.rgb,y2-1.0));return mix(x,vec4(z,y.a),opacity);}`;
var reflect_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 z=mix(min(x.rgb*x.rgb/max(1.0-y.rgb,1e-12),1.0),y.rgb,step(1.0,y.rgb));return mix(x,vec4(z,y.a),opacity);}`;
var saturation_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 xHSL=RGBToHSL(x.rgb);vec3 yHSL=RGBToHSL(y.rgb);vec3 z=HSLToRGB(vec3(xHSL.x,yHSL.y,xHSL.z));return mix(x,vec4(z,y.a),opacity);}`;
var screen_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(x.rgb+y.rgb-min(x.rgb*y.rgb,1.0),y.a),opacity);}`;
var soft_light_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 a=x.rgb;vec3 b=y.rgb;vec3 y2=2.0*b;vec3 w=step(0.5,b);vec3 c=a-(1.0-y2)*a*(1.0-a);vec3 d=mix(a+(y2-1.0)*(sqrt(a)-a),a+(y2-1.0)*a*((16.0*a-12.0)*a+3.0),w*(1.0-step(0.25,a)));vec3 z=mix(c,d,w);return mix(x,vec4(z,y.a),opacity);}`;
var src_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return y;}`;
var subtract_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){return mix(x,vec4(max(x.rgb+y.rgb-1.0,0.0),y.a),opacity);}`;
var vivid_light_default = `vec4 blend(const in vec4 x,const in vec4 y,const in float opacity){vec3 z=mix(max(1.0-min((1.0-x.rgb)/(2.0*y.rgb),1.0),0.0),min(x.rgb/(2.0*(1.0-y.rgb)),1.0),step(0.5,y.rgb));return mix(x,vec4(z,y.a),opacity);}`;
var blendFunctions =  new Map([
[BlendFunction.ADD, add_default],
[BlendFunction.ALPHA, alpha_default],
[BlendFunction.AVERAGE, average_default],
[BlendFunction.COLOR, color_default],
[BlendFunction.COLOR_BURN, color_burn_default],
[BlendFunction.COLOR_DODGE, color_dodge_default],
[BlendFunction.DARKEN, darken_default],
[BlendFunction.DIFFERENCE, difference_default],
[BlendFunction.DIVIDE, divide_default],
[BlendFunction.DST, null],
[BlendFunction.EXCLUSION, exclusion_default],
[BlendFunction.HARD_LIGHT, hard_light_default],
[BlendFunction.HARD_MIX, hard_mix_default],
[BlendFunction.HUE, hue_default],
[BlendFunction.INVERT, invert_default],
[BlendFunction.INVERT_RGB, invert_rgb_default],
[BlendFunction.LIGHTEN, lighten_default],
[BlendFunction.LINEAR_BURN, linear_burn_default],
[BlendFunction.LINEAR_DODGE, linear_dodge_default],
[BlendFunction.LINEAR_LIGHT, linear_light_default],
[BlendFunction.LUMINOSITY, luminosity_default],
[BlendFunction.MULTIPLY, multiply_default],
[BlendFunction.NEGATION, negation_default],
[BlendFunction.NORMAL, normal_default],
[BlendFunction.OVERLAY, overlay_default],
[BlendFunction.PIN_LIGHT, pin_light_default],
[BlendFunction.REFLECT, reflect_default],
[BlendFunction.SATURATION, saturation_default],
[BlendFunction.SCREEN, screen_default],
[BlendFunction.SOFT_LIGHT, soft_light_default],
[BlendFunction.SRC, src_default],
[BlendFunction.SUBTRACT, subtract_default],
[BlendFunction.VIVID_LIGHT, vivid_light_default]
]);
var BlendMode = class extends EventDispatcher2 {
constructor(blendFunction, opacity = 1) {
super();
this._blendFunction = blendFunction;
this.opacity = new Uniform2(opacity);
}
getOpacity() {
return this.opacity.value;
}
setOpacity(value) {
this.opacity.value = value;
}
get blendFunction() {
return this._blendFunction;
}
set blendFunction(value) {
this._blendFunction = value;
this.dispatchEvent({ type: "change" });
}
getBlendFunction() {
return this.blendFunction;
}
setBlendFunction(value) {
this.blendFunction = value;
}
getShaderCode() {
return blendFunctions.get(this.blendFunction);
}
};
var Effect = class extends EventDispatcher3 {
constructor(name, fragmentShader, {
attributes = EffectAttribute.NONE,
blendFunction = BlendFunction.NORMAL,
defines =  new Map(),
uniforms =  new Map(),
extensions = null,
vertexShader = null
} = {}) {
super();
this.name = name;
this.renderer = null;
this.attributes = attributes;
this.fragmentShader = fragmentShader;
this.vertexShader = vertexShader;
this.defines = defines;
this.uniforms = uniforms;
this.extensions = extensions;
this.blendMode = new BlendMode(blendFunction);
this.blendMode.addEventListener("change", (event) => this.setChanged());
this._inputColorSpace = LinearSRGBColorSpace2;
this._outputColorSpace = NoColorSpace;
}
get inputColorSpace() {
return this._inputColorSpace;
}
set inputColorSpace(value) {
this._inputColorSpace = value;
this.setChanged();
}
get outputColorSpace() {
return this._outputColorSpace;
}
set outputColorSpace(value) {
this._outputColorSpace = value;
this.setChanged();
}
set mainScene(value) {
}
set mainCamera(value) {
}
getName() {
return this.name;
}
setRenderer(renderer) {
this.renderer = renderer;
}
getDefines() {
return this.defines;
}
getUniforms() {
return this.uniforms;
}
getExtensions() {
return this.extensions;
}
getBlendMode() {
return this.blendMode;
}
getAttributes() {
return this.attributes;
}
setAttributes(attributes) {
this.attributes = attributes;
this.setChanged();
}
getFragmentShader() {
return this.fragmentShader;
}
setFragmentShader(fragmentShader) {
this.fragmentShader = fragmentShader;
this.setChanged();
}
getVertexShader() {
return this.vertexShader;
}
setVertexShader(vertexShader) {
this.vertexShader = vertexShader;
this.setChanged();
}
setChanged() {
this.dispatchEvent({ type: "change" });
}
setDepthTexture(depthTexture, depthPacking = BasicDepthPacking2) {
}
update(renderer, inputBuffer, deltaTime) {
}
setSize(width, height) {
}
initialize(renderer, alpha, frameBufferType) {
}
dispose() {
for (const key of Object.keys(this)) {
const property = this[key];
const isDisposable = property instanceof WebGLRenderTarget4 || property instanceof Material2 || property instanceof Texture2 || property instanceof Pass;
if (isDisposable) {
this[key].dispose();
}
}
}
};
function orthographicDepthToViewZ(depth, near, far) {
return depth * (near - far) - near;
}
var RenderPass = class extends Pass {
constructor(scene, camera, overrideMaterial = null) {
super("RenderPass", scene, camera);
this.needsSwap = false;
this.clearPass = new ClearPass();
this.overrideMaterialManager = overrideMaterial === null ? null : new OverrideMaterialManager(overrideMaterial);
this.ignoreBackground = false;
this.skipShadowMapUpdate = false;
this.selection = null;
}
set mainScene(value) {
this.scene = value;
}
set mainCamera(value) {
this.camera = value;
}
get renderToScreen() {
return super.renderToScreen;
}
set renderToScreen(value) {
super.renderToScreen = value;
this.clearPass.renderToScreen = value;
}
get overrideMaterial() {
const manager = this.overrideMaterialManager;
return manager !== null ? manager.material : null;
}
set overrideMaterial(value) {
const manager = this.overrideMaterialManager;
if (value !== null) {
if (manager !== null) {
manager.setMaterial(value);
} else {
this.overrideMaterialManager = new OverrideMaterialManager(value);
}
} else if (manager !== null) {
manager.dispose();
this.overrideMaterialManager = null;
}
}
getOverrideMaterial() {
return this.overrideMaterial;
}
setOverrideMaterial(value) {
this.overrideMaterial = value;
}
get clear() {
return this.clearPass.enabled;
}
set clear(value) {
this.clearPass.enabled = value;
}
getSelection() {
return this.selection;
}
setSelection(value) {
this.selection = value;
}
isBackgroundDisabled() {
return this.ignoreBackground;
}
setBackgroundDisabled(value) {
this.ignoreBackground = value;
}
isShadowMapDisabled() {
return this.skipShadowMapUpdate;
}
setShadowMapDisabled(value) {
this.skipShadowMapUpdate = value;
}
getClearPass() {
return this.clearPass;
}
render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest) {
const scene = this.scene;
const camera = this.camera;
const selection = this.selection;
const mask = camera.layers.mask;
const background = scene.background;
const shadowMapAutoUpdate = renderer.shadowMap.autoUpdate;
const renderTarget = this.renderToScreen ? null : inputBuffer;
if (selection !== null) {
camera.layers.set(selection.getLayer());
}
if (this.skipShadowMapUpdate) {
renderer.shadowMap.autoUpdate = false;
}
if (this.ignoreBackground || this.clearPass.overrideClearColor !== null) {
scene.background = null;
}
if (this.clearPass.enabled) {
this.clearPass.render(renderer, inputBuffer);
}
renderer.setRenderTarget(renderTarget);
if (this.overrideMaterialManager !== null) {
this.overrideMaterialManager.render(renderer, scene, camera);
} else {
renderer.render(scene, camera);
}
camera.layers.mask = mask;
scene.background = background;
renderer.shadowMap.autoUpdate = shadowMapAutoUpdate;
}
};
var v =  new Vector3();
var c =  new Color4();
var effect_default = `#include <common>
#include <packing>
#include <dithering_pars_fragment>
#define packFloatToRGBA(v) packDepthToRGBA(v)
#define unpackRGBAToFloat(v) unpackRGBAToDepth(v)
#ifdef FRAMEBUFFER_PRECISION_HIGH
uniform mediump sampler2D inputBuffer;
#else
uniform lowp sampler2D inputBuffer;
#endif
#if DEPTH_PACKING == 3201
uniform lowp sampler2D depthBuffer;
#elif defined(GL_FRAGMENT_PRECISION_HIGH)
uniform highp sampler2D depthBuffer;
#else
uniform mediump sampler2D depthBuffer;
#endif
uniform vec2 resolution;uniform vec2 texelSize;uniform float cameraNear;uniform float cameraFar;uniform float aspect;uniform float time;varying vec2 vUv;vec4 sRGBToLinear(const in vec4 value){return vec4(mix(pow(value.rgb*0.9478672986+vec3(0.0521327014),vec3(2.4)),value.rgb*0.0773993808,vec3(lessThanEqual(value.rgb,vec3(0.04045)))),value.a);}float readDepth(const in vec2 uv){
#if DEPTH_PACKING == 3201
return unpackRGBAToDepth(texture2D(depthBuffer,uv));
#else
return texture2D(depthBuffer,uv).r;
#endif
}float getViewZ(const in float depth){
#ifdef PERSPECTIVE_CAMERA
return perspectiveDepthToViewZ(depth,cameraNear,cameraFar);
#else
return orthographicDepthToViewZ(depth,cameraNear,cameraFar);
#endif
}vec3 RGBToHCV(const in vec3 RGB){vec4 P=mix(vec4(RGB.bg,-1.0,2.0/3.0),vec4(RGB.gb,0.0,-1.0/3.0),step(RGB.b,RGB.g));vec4 Q=mix(vec4(P.xyw,RGB.r),vec4(RGB.r,P.yzx),step(P.x,RGB.r));float C=Q.x-min(Q.w,Q.y);float H=abs((Q.w-Q.y)/(6.0*C+EPSILON)+Q.z);return vec3(H,C,Q.x);}vec3 RGBToHSL(const in vec3 RGB){vec3 HCV=RGBToHCV(RGB);float L=HCV.z-HCV.y*0.5;float S=HCV.y/(1.0-abs(L*2.0-1.0)+EPSILON);return vec3(HCV.x,S,L);}vec3 HueToRGB(const in float H){float R=abs(H*6.0-3.0)-1.0;float G=2.0-abs(H*6.0-2.0);float B=2.0-abs(H*6.0-4.0);return clamp(vec3(R,G,B),0.0,1.0);}vec3 HSLToRGB(const in vec3 HSL){vec3 RGB=HueToRGB(HSL.x);float C=(1.0-abs(2.0*HSL.z-1.0))*HSL.y;return(RGB-0.5)*C+HSL.z;}FRAGMENT_HEAD void main(){FRAGMENT_MAIN_UV vec4 color0=texture2D(inputBuffer,UV);vec4 color1=vec4(0.0);FRAGMENT_MAIN_IMAGE color0.a=clamp(color0.a,0.0,1.0);gl_FragColor=color0;
#ifdef ENCODE_OUTPUT
#include <colorspace_fragment>
#endif
#include <dithering_fragment>
}`;
var effect_default2 = `uniform vec2 resolution;uniform vec2 texelSize;uniform float cameraNear;uniform float cameraFar;uniform float aspect;uniform float time;varying vec2 vUv;VERTEX_HEAD void main(){vUv=position.xy*0.5+0.5;VERTEX_MAIN_SUPPORT gl_Position=vec4(position.xy,1.0,1.0);}`;
var EffectMaterial = class extends ShaderMaterial21 {
constructor(shaderParts, defines, uniforms, camera, dithering = false) {
super({
name: "EffectMaterial",
defines: {
THREE_REVISION: REVISION4.replace(/\D+/g, ""),
DEPTH_PACKING: "0",
ENCODE_OUTPUT: "1"
},
uniforms: {
inputBuffer: new Uniform50(null),
depthBuffer: new Uniform50(null),
resolution: new Uniform50(new Vector227()),
texelSize: new Uniform50(new Vector227()),
cameraNear: new Uniform50(0.3),
cameraFar: new Uniform50(1e3),
aspect: new Uniform50(1),
time: new Uniform50(0)
},
blending: NoBlending20,
toneMapped: false,
depthWrite: false,
depthTest: false,
dithering
});
if (shaderParts) {
this.setShaderParts(shaderParts);
}
if (defines) {
this.setDefines(defines);
}
if (uniforms) {
this.setUniforms(uniforms);
}
this.copyCameraSettings(camera);
}
set inputBuffer(value) {
this.uniforms.inputBuffer.value = value;
}
setInputBuffer(value) {
this.uniforms.inputBuffer.value = value;
}
get depthBuffer() {
return this.uniforms.depthBuffer.value;
}
set depthBuffer(value) {
this.uniforms.depthBuffer.value = value;
}
get depthPacking() {
return Number(this.defines.DEPTH_PACKING);
}
set depthPacking(value) {
this.defines.DEPTH_PACKING = value.toFixed(0);
this.needsUpdate = true;
}
setDepthBuffer(buffer, depthPacking = BasicDepthPacking15) {
this.depthBuffer = buffer;
this.depthPacking = depthPacking;
}
setShaderData(data) {
this.setShaderParts(data.shaderParts);
this.setDefines(data.defines);
this.setUniforms(data.uniforms);
this.setExtensions(data.extensions);
}
setShaderParts(shaderParts) {
this.fragmentShader = effect_default.replace(EffectShaderSection.FRAGMENT_HEAD, shaderParts.get(EffectShaderSection.FRAGMENT_HEAD) || "").replace(EffectShaderSection.FRAGMENT_MAIN_UV, shaderParts.get(EffectShaderSection.FRAGMENT_MAIN_UV) || "").replace(EffectShaderSection.FRAGMENT_MAIN_IMAGE, shaderParts.get(EffectShaderSection.FRAGMENT_MAIN_IMAGE) || "");
this.vertexShader = effect_default2.replace(EffectShaderSection.VERTEX_HEAD, shaderParts.get(EffectShaderSection.VERTEX_HEAD) || "").replace(EffectShaderSection.VERTEX_MAIN_SUPPORT, shaderParts.get(EffectShaderSection.VERTEX_MAIN_SUPPORT) || "");
this.needsUpdate = true;
return this;
}
setDefines(defines) {
for (const entry of defines.entries()) {
this.defines[entry[0]] = entry[1];
}
this.needsUpdate = true;
return this;
}
setUniforms(uniforms) {
for (const entry of uniforms.entries()) {
this.uniforms[entry[0]] = entry[1];
}
return this;
}
setExtensions(extensions) {
this.extensions = {};
for (const extension of extensions) {
this.extensions[extension] = true;
}
return this;
}
get encodeOutput() {
return this.defines.ENCODE_OUTPUT !== void 0;
}
set encodeOutput(value) {
if (this.encodeOutput !== value) {
if (value) {
this.defines.ENCODE_OUTPUT = "1";
} else {
delete this.defines.ENCODE_OUTPUT;
}
this.needsUpdate = true;
}
}
isOutputEncodingEnabled(value) {
return this.encodeOutput;
}
setOutputEncodingEnabled(value) {
this.encodeOutput = value;
}
get time() {
return this.uniforms.time.value;
}
set time(value) {
this.uniforms.time.value = value;
}
setDeltaTime(value) {
this.uniforms.time.value += value;
}
adoptCameraSettings(camera) {
this.copyCameraSettings(camera);
}
copyCameraSettings(camera) {
if (camera) {
this.uniforms.cameraNear.value = camera.near;
this.uniforms.cameraFar.value = camera.far;
if (camera instanceof PerspectiveCamera6) {
this.defines.PERSPECTIVE_CAMERA = "1";
} else {
delete this.defines.PERSPECTIVE_CAMERA;
}
this.needsUpdate = true;
}
}
setSize(width, height) {
const uniforms = this.uniforms;
uniforms.resolution.value.set(width, height);
uniforms.texelSize.value.set(1 / width, 1 / height);
uniforms.aspect.value = width / height;
}
static get Section() {
return EffectShaderSection;
}
};
var threeRevision = Number(REVISION5.replace(/\D+/g, ""));
var unpackDownscale = 255 / 256;
var unpackFactorsLegacy = new Float32Array([
unpackDownscale / 256 ** 3,
unpackDownscale / 256 ** 2,
unpackDownscale / 256,
unpackDownscale
]);
var unpackFactors = new Float32Array([
unpackDownscale,
unpackDownscale / 256,
unpackDownscale / 256 ** 2,
1 / 256 ** 3
]);
function unpackRGBAToDepth(packedDepth) {
const f = threeRevision >= 167 ? unpackFactors : unpackFactorsLegacy;
return (packedDepth[0] * f[0] + packedDepth[1] * f[1] + packedDepth[2] * f[2] + packedDepth[3] * f[3]) / 255;
}
function prefixSubstrings(prefix, substrings, strings) {
for (const substring of substrings) {
const prefixed = "$1" + prefix + substring.charAt(0).toUpperCase() + substring.slice(1);
const regExp = new RegExp("([^\\.])(\\b" + substring + "\\b)", "g");
for (const entry of strings.entries()) {
if (entry[1] !== null) {
strings.set(entry[0], entry[1].replace(regExp, prefixed));
}
}
}
}
function integrateEffect(prefix, effect, data) {
let fragmentShader = effect.getFragmentShader();
let vertexShader = effect.getVertexShader();
const mainImageExists = fragmentShader !== void 0 && /mainImage/.test(fragmentShader);
const mainUvExists = fragmentShader !== void 0 && /mainUv/.test(fragmentShader);
data.attributes |= effect.getAttributes();
if (fragmentShader === void 0) {
throw new Error(`Missing fragment shader (${effect.name})`);
} else if (mainUvExists && (data.attributes & EffectAttribute.CONVOLUTION) !== 0) {
throw new Error(`Effects that transform UVs are incompatible with convolution effects (${effect.name})`);
} else if (!mainImageExists && !mainUvExists) {
throw new Error(`Could not find mainImage or mainUv function (${effect.name})`);
} else {
const functionRegExp = /\w+\s+(\w+)\([\w\s,]*\)\s*{/g;
const shaderParts = data.shaderParts;
let fragmentHead = shaderParts.get(EffectShaderSection.FRAGMENT_HEAD) || "";
let fragmentMainUv = shaderParts.get(EffectShaderSection.FRAGMENT_MAIN_UV) || "";
let fragmentMainImage = shaderParts.get(EffectShaderSection.FRAGMENT_MAIN_IMAGE) || "";
let vertexHead = shaderParts.get(EffectShaderSection.VERTEX_HEAD) || "";
let vertexMainSupport = shaderParts.get(EffectShaderSection.VERTEX_MAIN_SUPPORT) || "";
const varyings =  new Set();
const names =  new Set();
if (mainUvExists) {
fragmentMainUv += `	${prefix}MainUv(UV);
`;
data.uvTransformation = true;
}
if (vertexShader !== null && /mainSupport/.test(vertexShader)) {
const needsUv = /mainSupport *\([\w\s]*?uv\s*?\)/.test(vertexShader);
vertexMainSupport += `	${prefix}MainSupport(`;
vertexMainSupport += needsUv ? "vUv);\n" : ");\n";
for (const m2 of vertexShader.matchAll(/(?:varying\s+\w+\s+([\S\s]*?);)/g)) {
for (const n of m2[1].split(/\s*,\s*/)) {
data.varyings.add(n);
varyings.add(n);
names.add(n);
}
}
for (const m2 of vertexShader.matchAll(functionRegExp)) {
names.add(m2[1]);
}
}
for (const m2 of fragmentShader.matchAll(functionRegExp)) {
names.add(m2[1]);
}
for (const d of effect.defines.keys()) {
names.add(d.replace(/\([\w\s,]*\)/g, ""));
}
for (const u of effect.uniforms.keys()) {
names.add(u);
}
names.delete("while");
names.delete("for");
names.delete("if");
effect.uniforms.forEach((val, key) => data.uniforms.set(prefix + key.charAt(0).toUpperCase() + key.slice(1), val));
effect.defines.forEach((val, key) => data.defines.set(prefix + key.charAt(0).toUpperCase() + key.slice(1), val));
const shaders =  new Map([["fragment", fragmentShader], ["vertex", vertexShader]]);
prefixSubstrings(prefix, names, data.defines);
prefixSubstrings(prefix, names, shaders);
fragmentShader = shaders.get("fragment");
vertexShader = shaders.get("vertex");
const blendMode = effect.blendMode;
data.blendModes.set(blendMode.blendFunction, blendMode);
if (mainImageExists) {
if (effect.inputColorSpace !== null && effect.inputColorSpace !== data.colorSpace) {
fragmentMainImage += effect.inputColorSpace === SRGBColorSpace14 ? "color0 = sRGBTransferOETF(color0);\n	" : "color0 = sRGBToLinear(color0);\n	";
}
if (effect.outputColorSpace !== NoColorSpace2) {
data.colorSpace = effect.outputColorSpace;
} else if (effect.inputColorSpace !== null) {
data.colorSpace = effect.inputColorSpace;
}
const depthParamRegExp = /MainImage *\([\w\s,]*?depth[\w\s,]*?\)/;
fragmentMainImage += `${prefix}MainImage(color0, UV, `;
if ((data.attributes & EffectAttribute.DEPTH) !== 0 && depthParamRegExp.test(fragmentShader)) {
fragmentMainImage += "depth, ";
data.readDepth = true;
}
fragmentMainImage += "color1);\n	";
const blendOpacity = prefix + "BlendOpacity";
data.uniforms.set(blendOpacity, blendMode.opacity);
fragmentMainImage += `color0 = blend${blendMode.blendFunction}(color0, color1, ${blendOpacity});
`;
fragmentHead += `uniform float ${blendOpacity};
`;
}
fragmentHead += fragmentShader + "\n";
if (vertexShader !== null) {
vertexHead += vertexShader + "\n";
}
shaderParts.set(EffectShaderSection.FRAGMENT_HEAD, fragmentHead);
shaderParts.set(EffectShaderSection.FRAGMENT_MAIN_UV, fragmentMainUv);
shaderParts.set(EffectShaderSection.FRAGMENT_MAIN_IMAGE, fragmentMainImage);
shaderParts.set(EffectShaderSection.VERTEX_HEAD, vertexHead);
shaderParts.set(EffectShaderSection.VERTEX_MAIN_SUPPORT, vertexMainSupport);
if (effect.extensions !== null) {
for (const extension of effect.extensions) {
data.extensions.add(extension);
}
}
}
}
var EffectPass = class extends Pass {
constructor(camera, ...effects) {
super("EffectPass");
this.fullscreenMaterial = new EffectMaterial(null, null, null, camera);
this.listener = (event) => this.handleEvent(event);
this.effects = [];
this.setEffects(effects);
this.skipRendering = false;
this.minTime = 1;
this.maxTime = Number.POSITIVE_INFINITY;
this.timeScale = 1;
}
set mainScene(value) {
for (const effect of this.effects) {
effect.mainScene = value;
}
}
set mainCamera(value) {
this.fullscreenMaterial.copyCameraSettings(value);
for (const effect of this.effects) {
effect.mainCamera = value;
}
}
get encodeOutput() {
return this.fullscreenMaterial.encodeOutput;
}
set encodeOutput(value) {
this.fullscreenMaterial.encodeOutput = value;
}
get dithering() {
return this.fullscreenMaterial.dithering;
}
set dithering(value) {
const material = this.fullscreenMaterial;
material.dithering = value;
material.needsUpdate = true;
}
setEffects(effects) {
for (const effect of this.effects) {
effect.removeEventListener("change", this.listener);
}
this.effects = effects.sort((a, b) => b.attributes - a.attributes);
for (const effect of this.effects) {
effect.addEventListener("change", this.listener);
}
}
updateMaterial() {
const data = new EffectShaderData();
let id = 0;
for (const effect of this.effects) {
if (effect.blendMode.blendFunction === BlendFunction.DST) {
data.attributes |= effect.getAttributes() & EffectAttribute.DEPTH;
} else if ((data.attributes & effect.getAttributes() & EffectAttribute.CONVOLUTION) !== 0) {
throw new Error(`Convolution effects cannot be merged (${effect.name})`);
} else {
integrateEffect("e" + id++, effect, data);
}
}
let fragmentHead = data.shaderParts.get(EffectShaderSection.FRAGMENT_HEAD);
let fragmentMainImage = data.shaderParts.get(EffectShaderSection.FRAGMENT_MAIN_IMAGE);
let fragmentMainUv = data.shaderParts.get(EffectShaderSection.FRAGMENT_MAIN_UV);
const blendRegExp = /\bblend\b/g;
for (const blendMode of data.blendModes.values()) {
fragmentHead += blendMode.getShaderCode().replace(blendRegExp, `blend${blendMode.blendFunction}`) + "\n";
}
if ((data.attributes & EffectAttribute.DEPTH) !== 0) {
if (data.readDepth) {
fragmentMainImage = "float depth = readDepth(UV);\n\n	" + fragmentMainImage;
}
this.needsDepthTexture = this.getDepthTexture() === null;
} else {
this.needsDepthTexture = false;
}
if (data.colorSpace === SRGBColorSpace14) {
fragmentMainImage += "color0 = sRGBToLinear(color0);\n	";
}
if (data.uvTransformation) {
fragmentMainUv = "vec2 transformedUv = vUv;\n" + fragmentMainUv;
data.defines.set("UV", "transformedUv");
} else {
data.defines.set("UV", "vUv");
}
data.shaderParts.set(EffectShaderSection.FRAGMENT_HEAD, fragmentHead);
data.shaderParts.set(EffectShaderSection.FRAGMENT_MAIN_IMAGE, fragmentMainImage);
data.shaderParts.set(EffectShaderSection.FRAGMENT_MAIN_UV, fragmentMainUv);
for (const [key, value] of data.shaderParts) {
if (value !== null) {
data.shaderParts.set(key, value.trim().replace(/^#/, "\n#"));
}
}
this.skipRendering = id === 0;
this.needsSwap = !this.skipRendering;
this.fullscreenMaterial.setShaderData(data);
}
recompile() {
this.updateMaterial();
}
getDepthTexture() {
return this.fullscreenMaterial.depthBuffer;
}
setDepthTexture(depthTexture, depthPacking = BasicDepthPacking19) {
this.fullscreenMaterial.depthBuffer = depthTexture;
this.fullscreenMaterial.depthPacking = depthPacking;
for (const effect of this.effects) {
effect.setDepthTexture(depthTexture, depthPacking);
}
}
render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest) {
for (const effect of this.effects) {
effect.update(renderer, inputBuffer, deltaTime);
}
if (!this.skipRendering || this.renderToScreen) {
const material = this.fullscreenMaterial;
material.inputBuffer = inputBuffer.texture;
material.time += deltaTime * this.timeScale;
renderer.setRenderTarget(this.renderToScreen ? null : outputBuffer);
renderer.render(this.scene, this.camera);
}
}
setSize(width, height) {
this.fullscreenMaterial.setSize(width, height);
for (const effect of this.effects) {
effect.setSize(width, height);
}
}
initialize(renderer, alpha, frameBufferType) {
this.renderer = renderer;
for (const effect of this.effects) {
effect.initialize(renderer, alpha, frameBufferType);
}
this.updateMaterial();
if (frameBufferType !== void 0 && frameBufferType !== UnsignedByteType15) {
this.fullscreenMaterial.defines.FRAMEBUFFER_PRECISION_HIGH = "1";
}
}
dispose() {
super.dispose();
for (const effect of this.effects) {
effect.removeEventListener("change", this.listener);
effect.dispose();
}
}
handleEvent(event) {
switch (event.type) {
case "change":
this.recompile();
break;
}
}
};
var P = [
new Float32Array(3),
new Float32Array(3)
];
var C = [
new Float32Array(3),
new Float32Array(3),
new Float32Array(3),
new Float32Array(3)
];
export { EffectComposer, RenderPass, EffectPass, Effect, EffectAttribute, BlendFunction, Pass };
