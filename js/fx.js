// Every effect of the opening has a switch and a strength. The shaders read `value`; js/dev.js shows them all as a panel on this computer (?dev).
export const FX = {};
export const fx = (key, name, power = 1, most = 2) => { const f = FX[key] ||= { key, name, power, most, on: true, tier: true, uniform: { value: power }, set(v = f.power, on = f.on) { f.power = v; f.on = on; f.uniform.value = on && f.tier ? v : 0; } }; return f.uniform; };
export const tier = (keys, yes) => { for (const k of keys) { const f = FX[k]; if (f) { f.tier = yes; f.set(); } } };       // what a weaker device leaves out
