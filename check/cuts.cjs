/** Runs in the page: how many dots lie along a line where one clump of leaves cuts straight through another. Anirudh saw that close by.
 * Where a leaf lies over another, one of the two ends there. Where neither ends, they cut. Each card is drawn in a colour of its own,
 * with a mark wherever a leaf goes on to every side. `plain`: as it would be if leaves did not each lie whole. */
exports.cuts = async (id, plain = false) => {
  const WIDE = 600; // dots, whatever the size of the page, so that a leaf is many dots across
  const { stage, choose } = catalogue;
  const { renderer } = stage;
  choose(id);
  stage.step(0.1);
  stage.draw();
  await stage.made.ready?.();
  stage.step(1);
  stage.dt = 0; // no wind
  stage.dist *= 0.45;
  stage.high = 0.12;
  const marked = new Map();
  const mark = (m) => {
    if (!marked.has(m)) {
      const own = m.clone();
      own.customProgramCacheKey = () => `cuts-${plain}`;
      own.onBeforeCompile = (s, r) => {
        m.onBeforeCompile(s, r);
        const put = (side, from, to) => {
          if (!s[side].includes(from)) throw new Error(`no longer there: ${from}`);
          s[side] = s[side].replace(from, to);
        };
        put('vertexShader', 'varying vec3 vWhole;', 'varying vec3 vWhole; flat varying float vCard;');
        put('vertexShader', 'gl_Position=projectionMatrix*mvPosition;',
          'gl_Position=projectionMatrix*mvPosition; vCard=fract(dot(wAt.xyz,vec3(91.7,57.3,33.1)));');
        put('fragmentShader', 'varying vec3 vWhole;', 'varying vec3 vWhole; flat varying float vCard;');
        if (plain) put('fragmentShader', '*vWhole.x;', '*0.;');
        s.fragmentShader = s.fragmentShader.replace(/\}\s*$/, `
          float on=1.; vec2 a1=dFdx(vLeaf)*2., b1=dFdy(vLeaf)*2.;
          for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ vec2 to=vLeaf+a1*float(i)+b1*float(j); vec4 near=texture2D(tMiddle,to);
            if(texture2D(tLeaf,to).a<.9||near.a<.99||distance(near.rg,mid.rg)>.005) on=0.; }
          gl_FragColor=vec4(vCard,on,.6,1.); }`);
      };
      marked.set(m, own);
    }
    return marked.get(m);
  };
  renderer.setSize(WIDE, WIDE, false);
  stage.cam.aspect = 1;
  stage.cam.updateProjectionMatrix();
  const back = [];
  stage.scene.traverse((o) => {
    if (o.isMesh && o.material.customProgramCacheKey?.() === 'leaf-close') {
      back.push([o, o.material]);
      o.material = mark(o.material);
    }
  });
  const gl = renderer.getContext();
  stage.painter.render = (scene, cam) => { // straight to the screen, without mist or pencil lines
    renderer.setRenderTarget(null);
    renderer.render(scene, cam);
  };
  let many = 0;
  let leafy = 0;
  for (let k = 0; k < 6; k++) {
    stage.turn += 1;
    stage.draw();
    const all = new Uint8Array(WIDE * WIDE * 4);
    gl.readPixels(0, 0, WIDE, WIDE, gl.RGBA, gl.UNSIGNED_BYTE, all);
    const inside = (i) => all[i * 4 + 1] === 255 && Math.abs(all[i * 4 + 2] - 153) < 2;
    for (let i = 0; i < WIDE * (WIDE - 1); i++) {
      if (i % WIDE === WIDE - 1 || !inside(i)) continue;
      leafy++;
      for (const j of [i + 1, i + WIDE]) if (inside(j) && Math.abs(all[i * 4] - all[j * 4]) > 1) many++;
    }
  }
  for (const [o, m] of back) o.material = m;
  delete stage.painter.render;
  stage.resize();
  return { many, leafy, drawn: back.length };
};
