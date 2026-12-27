const CONTACT_EMAIL = 'Willsavage1015gmail.com'; // Replace with the email address that should receive project requests.

document.querySelector('#year').textContent = new Date().getFullYear();

const form = document.querySelector('#project-form');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (CONTACT_EMAIL === 'YOUR_EMAIL_ADDRESS') {
    document.querySelector('#form-status').textContent = 'Project form is ready. Set CONTACT_EMAIL in app.js to your email address to receive requests.';
    return;
  }
  const fields = new FormData(form);
  const dims = ['length', 'width', 'height'].map((key) => fields.get(key)).filter(Boolean);
  const dimensionText = dims.length ? `${fields.get('length') || 'not specified'} × ${fields.get('width') || 'not specified'} × ${fields.get('height') || 'not specified'} ${fields.get('dimensionUnit')}` : 'Not specified';
  const body = [
    `Name: ${fields.get('name')}`,
    `Customer email: ${fields.get('email')}`,
    `Service tier: ${fields.get('tier')}`,
    `Maximum dimensions (L × W × H): ${dimensionText}`,
    `Moving or mechanical parts: ${fields.has('mechanical') ? 'Yes' : 'No'}`,
    '',
    'Design request:',
    fields.get('description'),
    '',
    'Additional notes:',
    fields.get('extra') || 'None'
  ].join('\n');
  const subject = `CAD&CAM project request — ${fields.get('tier')} — ${fields.get('name')}`;
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  document.querySelector('#form-status').textContent = 'Your email app should open with the project details. Send that email to submit your request.';
});

// The viewer supports genuine customer-delivered STL and OBJ files. A delivery URL
// can point to a file stored beside the site, for example ?model=deliveries/order-123.stl.
const canvas = document.querySelector('#model-canvas');
const fileInput = document.querySelector('#model-file');
const downloadButton = document.querySelector('#download-model');
const emptyState = document.querySelector('#canvas-empty');
const nameLabel = document.querySelector('#model-name');
const viewerCaption = document.querySelector('#viewer-caption');
let activeModel = null;
let renderModel = null;
let scene, camera, renderer, controls;

const viewerModule = async () => {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  const [{ STLLoader }, { OBJLoader }, { STLExporter }, { OBJExporter }, { OrbitControls }] = await Promise.all([
    import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/STLLoader.js'),
    import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/OBJLoader.js'),
    import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/exporters/STLExporter.js'),
    import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/exporters/OBJExporter.js'),
    import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js')
  ]);
  return { THREE, STLLoader, OBJLoader, STLExporter, OBJExporter, OrbitControls };
};

const ready = viewerModule().then((lib) => {
  const { THREE } = lib;
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#f2f0e9');
  camera = new THREE.PerspectiveCamera(35, 1, 0.01, 1000000);
  camera.position.set(4, 3, 5);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a927f, 2.2));
  const keyLight = new THREE.DirectionalLight(0xfff3de, 2.8);
  keyLight.position.set(5, 9, 6);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xc6d6e1, 1.15);
  fillLight.position.set(-6, 3, -5);
  scene.add(fillLight);
  controls = new lib.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .08;
  controls.enablePan = true;
  controls.minDistance = .05;
  controls.maxDistance = 1000000;
  controls.addEventListener('start', () => document.querySelector('#canvas-hint').style.opacity = '0');
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  const animate = () => {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  };
  animate();
  return lib;
}).catch((error) => {
  viewerCaption.textContent = 'The 3D viewer could not load. Check your connection and reload the page.';
  console.error('Could not initialize CAD viewer:', error);
  throw error;
});

function fitView(object) {
  const box = new (window.__cadThree.Box3)().setFromObject(object);
  const center = box.getCenter(new (window.__cadThree.Vector3)());
  const size = box.getSize(new (window.__cadThree.Vector3)());
  object.position.sub(center);
  const radius = Math.max(size.x, size.y, size.z, .001);
  camera.position.set(radius * 1.8, radius * 1.4, radius * 2.2);
  camera.near = radius / 1000;
  camera.far = radius * 1000;
  camera.updateProjectionMatrix();
  controls.target.set(0, 0, 0);
  controls.minDistance = radius * .02;
  controls.maxDistance = radius * 100;
  controls.update();
}

async function showFile(file, name = file.name) {
  try {
    const lib = await ready;
    const { THREE, STLLoader, OBJLoader } = lib;
    const extension = name.toLowerCase().split('.').pop();
    let object;
    if (extension === 'stl') {
      const buffer = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
      const geometry = new STLLoader().parse(buffer);
      geometry.computeVertexNormals();
      object = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: '#c59a6c', metalness: .24, roughness: .48, side: THREE.DoubleSide }));
    } else if (extension === 'obj') {
      const content = typeof file === 'string' ? file : file instanceof ArrayBuffer ? new TextDecoder().decode(file) : await file.text();
      object = new OBJLoader().parse(content);
      object.traverse((child) => {
        if (child.isMesh) {
          child.material = new THREE.MeshStandardMaterial({ color: '#c59a6c', metalness: .2, roughness: .5, side: THREE.DoubleSide });
          child.geometry.computeVertexNormals();
        }
      });
    } else {
      throw new Error('Choose an STL or OBJ design file.');
    }
    if (renderModel) scene.remove(renderModel);
    activeModel = object.clone(true);
    renderModel = object;
    scene.add(renderModel);
    fitView(renderModel);
    emptyState.hidden = true;
    downloadButton.disabled = false;
    nameLabel.textContent = name;
    viewerCaption.textContent = 'Design loaded. Choose your export scale, units, and file format.';
  } catch (error) {
    viewerCaption.textContent = error.message || 'This design file could not be opened.';
    emptyState.hidden = false;
  }
}

// Keep the constructors available to the small, separate fitView helper.
ready.then(({ THREE }) => { window.__cadThree = THREE; }).catch(() => {});
fileInput.addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  if (file) showFile(file);
});

const deliveryPath = new URLSearchParams(window.location.search).get('model');
if (deliveryPath) {
  fetch(deliveryPath).then((response) => {
    if (!response.ok) throw new Error('The design file in this delivery link was not found.');
    return response.arrayBuffer();
  }).then((buffer) => showFile(buffer, deliveryPath.split('/').pop())).catch((error) => {
    viewerCaption.textContent = error.message;
  });
}

downloadButton.addEventListener('click', async () => {
  if (!activeModel) return;
  try {
    const { THREE, STLExporter, OBJExporter } = await ready;
    const output = activeModel.clone(true);
    const unitFactor = { mm: 1, cm: .1, in: 1 / 25.4 }[document.querySelector('#export-units').value];
    const scale = Number(document.querySelector('#export-scale').value) * unitFactor;
    output.scale.multiplyScalar(scale);
    output.updateMatrixWorld(true);
    const type = document.querySelector('#export-format').value;
    let data, mime, extension;
    if (type === 'obj') {
      data = new OBJExporter().parse(output);
      mime = 'text/plain';
      extension = 'obj';
    } else {
      data = new STLExporter().parse(output, { binary: true });
      mime = 'model/stl';
      extension = 'stl';
    }
    const blob = data instanceof ArrayBuffer ? new Blob([data], { type: mime }) : new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${nameLabel.textContent.replace(/\.[^.]+$/, '')}-${document.querySelector('#export-scale').value.replace('.', '-')}-${document.querySelector('#export-units').value}.${extension}`;
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    viewerCaption.textContent = `Could not export this design: ${error.message}`;
  }
});
