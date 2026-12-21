export const effects = {
  pattern:{targets:['background'], params:{shadow:[0,40,1,20,'px'], color:'#607b43'}},
  lift:{targets:['card','button'], params:{duration:[0,1200,10,240,'ms'], distance:[0,24,1,8,'px']}},
  image:{targets:['card','picture'], params:{duration:[0,1400,10,450,'ms'], saturation:[0,1,.01,.5,'']}},
  turn:{targets:['card'], params:{duration:[0,1600,10,800,'ms']}}
};
export function normalize(raw) {
  const clean = {size:raw?.size === 'mobile' ? 'mobile' : 'desktop', effects:{}};
  for (const [id, config] of Object.entries(effects)) {
    const effect = raw?.effects?.[id];
    const settings = {
      enabled:typeof effect?.enabled === 'boolean' ? effect.enabled : true,
      target:config.targets.includes(effect?.target) ? effect.target : config.targets[0]
    };
    for (const [key, rule] of Object.entries(config.params)) {
      const value = effect?.[key];
      if (typeof rule === 'string') {
        settings[key] = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : rule;
      } else {
        const [min,max,,fallback] = rule;
        settings[key] = Number.isFinite(value) ? Math.max(min,Math.min(max,value)) : fallback;
      }
    }
    clean.effects[id] = settings;
  }
  return clean;
}

const format = 'intentkit-composer';
export const maxPlanBytes = 64 * 1024;

export function decodePreset(raw) {
  if (raw?.format !== format || raw.version !== 1 ||
      typeof raw.name !== 'string' || !raw.name.trim() || raw.name.trim().length > 60 ||
      !['desktop','mobile'].includes(raw.plan?.size)) throw new Error('Invalid preset');

  const plan = normalize(raw.plan);
  for (const [id, settings] of Object.entries(plan.effects)) {
    const source = raw.plan.effects?.[id];
    if (Object.entries(settings).some(([key, value]) => source?.[key] !== value)) {
      throw new Error('Invalid effect settings');
    }
  }
  return {name:raw.name.trim(), plan};
}

export function encodePreset(name, plan) {
  const file = {format, version:1, name, plan:normalize(plan)};
  decodePreset(file);
  return file;
}
