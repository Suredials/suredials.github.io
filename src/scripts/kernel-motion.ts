function renderer(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
  if (!gl) return;
  const program = gl.createProgram()!;
  function compile(type: number, code: string) {
    const shader = gl!.createShader(type)!;
    gl!.shaderSource(shader, code);
    gl!.compileShader(shader);
    gl!.attachShader(program, shader);
    gl!.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER, `
    attribute vec2 point;
    varying vec2 uv;
    void main(){
      uv = vec2(.5,.5) + point * vec2(.5,-.55);
      gl_Position = vec4(point,0.,1.);
    }`);
  compile(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D sprite;

    uniform float motion;
    void main(){
      vec2 p = uv;
      float back = 1. - smoothstep(.04,.34,abs(p.x-.34));
      p.y += motion * back * (1. - smoothstep(.08,.49,p.y));
      gl_FragColor = p.y < 0. || p.y > 1. ? vec4(0.) : texture2D(sprite,p);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  const motion = gl.getUniformLocation(program,'motion');
  return (value: number) => {
    const width = Math.round(Math.min(image.naturalWidth, image.clientWidth * Math.max(2,devicePixelRatio)));
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round(width * 1.1 * image.naturalHeight / image.naturalWidth);
      gl.viewport(0,0,width,canvas.height);
    }
    gl.uniform1f(motion,value);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function syncTails() {
  for (const animation of document.getAnimations()) {
    if (animation instanceof CSSAnimation && animation.animationName === 'kernel-sway') animation.startTime = 0;
  }
}
syncTails();
reduced.addEventListener('change',syncTails);
const visibility = new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle('visible',entry.isIntersecting);
});
document.querySelectorAll('.vista:not(.sleep)').forEach(scene => visibility.observe(scene));
document.querySelectorAll<HTMLCanvasElement>('.figure canvas[data-pose]').forEach(canvas => {
  const scene = canvas.closest('.vista')!;
  const image = canvas.parentElement!.querySelector('img')!;
  let draw: ReturnType<typeof renderer>;
  let frame = 0;
  function tick(time: number) {
    const phase = time * 2 * Math.PI / 4200;
    const breath = .006 * (1 - Math.cos(phase + .15 * (1 - Math.cos(phase))));
    draw!(breath);
    canvas.classList.add('ready');
    frame = requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    canvas.classList.remove('ready');
    if (reduced.matches || !scene.classList.contains('visible') || !image.naturalWidth) return;
    draw ??= renderer(canvas,image);
    if (draw) frame = requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    canvas.classList.remove('ready');
    draw = undefined;
  });
  canvas.addEventListener('webglcontextrestored', update);
  image.addEventListener('load', update);
  reduced.addEventListener('change', update);
  new IntersectionObserver(([entry]) => {
    scene.classList.toggle('visible',entry.isIntersecting);
    update();
  }).observe(scene);
});
