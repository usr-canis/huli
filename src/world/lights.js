// The sun and the moon in the sky, as a map layer below all others: houses and hills stand in front of them.
const R = Math.PI / 180;
export class Lights {
  constructor() { this.id = 'lights'; this.type = 'custom'; this.renderingMode = '2d'; this.sun = this.moon = null; }
  onAdd(map, gl) {
    this.map = map; const p = this.p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;uniform vec2 c,r;varying vec2 v;void main(){v=a;gl_Position=vec4(c+a*r,0.,1.);}'],
      // Phase: the lit part of a ball, `s` the light's direction seen from here.
      [gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform vec4 k;uniform vec3 s;uniform float g;void main(){vec2 q=v*g;float d=length(q),e=1.-smoothstep(.94,1.,d);float z=sqrt(max(0.,1.-d*d));float l=g>3.?1.:smoothstep(-.05,.12,dot(vec3(q,z),s));float h=g>3.?pow(max(0.,1.-d/g),3.)*.5:pow(max(0.,1.-d/g),3.)*.12;float a=max(e*l,h)*k.a;gl_FragColor=vec4(k.rgb*a,a);}']]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p); this.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.at = Object.fromEntries(['c', 'r', 'k', 's', 'g'].map(n => [n, gl.getUniformLocation(p, n)]));
  }
  /** Where a direction in the sky is on the screen, -1 to 1; null when behind. */
  place({ az, height }) {
    const m = this.map, { clientWidth: w, clientHeight: h } = m.getCanvas(), f = h / 2 / Math.tan(m.getVerticalFieldOfView() / 2 * R), d = (az - m.getBearing()) * R, a = height * R, down = (90 - m.getPitch()) * R;
    const x = Math.cos(a) * Math.sin(d), y = Math.cos(a) * Math.cos(d), z = Math.sin(a), deep = y * Math.cos(down) - z * Math.sin(down), up = y * Math.sin(down) + z * Math.cos(down);
    if (deep < 0.1) return null;
    const pad = m.getPadding();
    return [x / deep * f / (w / 2) + (pad.left - pad.right) / w, up / deep * f / (h / 2) - (pad.top - pad.bottom) / h, w, h];
  }
  render(gl) {
    gl.useProgram(this.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); const a = gl.getAttribLocation(this.p, 'a');
    gl.bindVertexArray?.(null); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const draw = (l, size, glow, k, s) => {
      if (!l || l.height < -2) return; const p = this.place(l); if (!p) return;
      gl.uniform2f(this.at.c, p[0], p[1]); gl.uniform2f(this.at.r, size * glow / p[2] * 2, size * glow / p[3] * 2); gl.uniform4f(this.at.k, ...k); gl.uniform3f(this.at.s, ...s); gl.uniform1f(this.at.g, glow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    // Both are drawn some four times their true size, as a painter would.
    const { sun, moon } = this;
    if (sun) draw(sun, 17, 6, sun.height < 8 ? [1, 0.72, 0.42, 1] : [1, 0.95, 0.8, 1], [0, 0, 1]);
    if (moon) { const t = moon.age * 2 * Math.PI, side = moon.age < 0.5 ? 1 : -1, x = Math.abs(Math.sin(t)) * side * (moon.south ? -1 : 1); draw(moon, 15, 2.2, [0.95, 0.95, 0.88, moon.day ? 0.45 : 1], [x, 0, -Math.cos(t)]); }
  }
}
