import * as THREE from 'three';

// 1. SETUP DASAR + LANGIT BIRU GRADASI
const canvas = document.querySelector('#webgl');
const scene = new THREE.Scene();

// 🎨 Buat langit gradasi (ringan, pakai canvas texture)
const skyCanvas = document.createElement('canvas');
skyCanvas.width = 32; skyCanvas.height = 128;
const ctx = skyCanvas.getContext('2d');
const gradient = ctx.createLinearGradient(0, 0, 0, 128);
gradient.addColorStop(0, '#4A90E2'); // 🔵 Biru langit atas
gradient.addColorStop(1, '#E0F2FE'); // ⚪ Biru muda/putih di cakrawala
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 32, 128);
scene.background = new THREE.CanvasTexture(skyCanvas);

// 🌫️ Fog disesuaikan dengan warna cakrawala agar objek jauh menyatu halus
scene.fog = new THREE.Fog(0xE0F2FE, 15, 50);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 80);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;

// 2. PENCAHAYAAN (Disesuaikan dengan langit biru & tanah)
// 💡 HemisphereLight: cahaya langit (atas biru) + pantulan tanah (bawah coklat)
const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x9C7B56, 0.5);
scene.add(hemiLight);

// 🌞 DirectionalLight: simulasi matahari + bayangan (tetap pakai settinganmu)
const dirLight = new THREE.DirectionalLight(0xFFF8E7, 1.0);
dirLight.position.set(8, 16, 8);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 50;
dirLight.shadow.camera.left = -25;
dirLight.shadow.camera.right = 25;
dirLight.shadow.camera.top = 25;
dirLight.shadow.camera.bottom = -25;
dirLight.shadow.camera.updateProjectionMatrix();
scene.add(dirLight);

// ❌ Hapus ambient light lama (sudah digantikan oleh HemisphereLight)
// const ambient = new THREE.AmbientLight(0xffffff, 0.4);
// scene.add(ambient);

// 3. LANTAI (Warna Tanah)
const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshLambertMaterial({ 
        color: 0x7BB665, // warna
        emissive: 0x000000,
        emissiveIntensity: 0
    })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// 4. PATH
const pathColor = 0x2a3645;
const yOffset = 0.015;
const hub = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32), new THREE.MeshLambertMaterial({ color: pathColor }));
hub.rotation.x = -Math.PI / 2; hub.position.y = yOffset; hub.receiveShadow = true;
scene.add(hub);

const targets = [new THREE.Vector3(0, 0, -12), new THREE.Vector3(-14, 0, 2), new THREE.Vector3(14, 0, 2)];
targets.forEach(target => {
    const dir = new THREE.Vector3().subVectors(target, new THREE.Vector3(0,0,0)).normalize();
    const length = new THREE.Vector3().subVectors(target, new THREE.Vector3(0,0,0)).length();
    const path = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, length), new THREE.MeshLambertMaterial({ color: pathColor }));
    path.position.copy(target).multiplyScalar(0.5); path.position.y = yOffset;
    path.lookAt(target); path.receiveShadow = true; scene.add(path);
});


const treeAnimations = []; // 👈 Menyimpan referensi daun pohon untuk dianimasikan
// 🌲 4B. LINGKUNGAN (POHON & BATU LOW-POLY)
function createTree(x, z, scale = 1) { 
    const group = new THREE.Group();
    
    // Batang
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25 * scale, 0.35 * scale, 1.2 * scale, 6),
        new THREE.MeshLambertMaterial({ color: 0x5c4033 })
    );
    trunk.position.y = 0.6 * scale;
    trunk.castShadow = true;
    group.add(trunk);

    // Daun Bawah
    const leaves1 = new THREE.Mesh(
        new THREE.ConeGeometry(1.1 * scale, 2 * scale, 7),
        new THREE.MeshLambertMaterial({ color: 0x2d6a4f })
    );
    leaves1.position.y = 2.2 * scale;
    leaves1.castShadow = true;
    group.add(leaves1);

    // Daun Atas
    const leaves2 = new THREE.Mesh(
        new THREE.ConeGeometry(0.8 * scale, 1.5 * scale, 7),
        new THREE.MeshLambertMaterial({ color: 0x40916c })
    );
    leaves2.position.y = 3.2 * scale;
    leaves2.castShadow = true;
    group.add(leaves2);

    group.position.set(x, 0, z);
    scene.add(group);

    // Simpan animasi (tetap sama)
    treeAnimations.push({
        l1: leaves1, l2: leaves2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 0.4
    });

    return group;
}

function createRock(x, z, scale = 1) {
    const geo = new THREE.DodecahedronGeometry(0.7 * scale, 0); // Detail 0 = sangat low-poly
    const mat = new THREE.MeshLambertMaterial({ color: 0x6b705c });
    const rock = new THREE.Mesh(geo, mat);
    rock.position.set(x, 0.25 * scale, z);
    rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    rock.castShadow = true; // Hemat performa
    rock.receiveShadow = true;
    return rock;
}

//  Koordinat penempatan (sengaja dijauhkan dari path & station)
const envPositions = [
    // --- POHON LAMA ---
    { x: -22, z: -10, type: 'tree' }, 
    { x: 18, z: -12, type: 'tree' },
    { x: -15, z: 12, type: 'tree' }, 
    { x: 22, z: 10, type: 'tree' },
    { x: -10, z: -20, type: 'tree' }, 
    { x: 12, z: 18, type: 'tree' },

    // --- 🌲 TAMBAHAN BARU (BIAR LEBIH RAMAI) ---
    // Pojok Kiri Belakang (Hutan Lebat)
    { x: -25, z: -25, type: 'tree' },
    { x: -28, z: -15, type: 'tree' },
    
    // Pojok Kanan Belakang
    { x: 25, z: -20, type: 'tree' },
    { x: 20, z: -25, type: 'tree' },
    
    // Samping Kiri (Dekat station Proyek)
    { x: -25, z: 0, type: 'tree' },
    { x: -18, z: -5, type: 'tree' },
    
    // Samping Kanan (Dekat station Kontak)
    { x: 25, z: 0, type: 'tree' },
    { x: 22, z: 5, type: 'tree' },

    // Tengah Bawah (Area Kosong)
    { x: -8, z: 20, type: 'tree' },
    { x: 0, z: 25, type: 'tree' },

 // --- 🪨 TAMBAHAN BATU (BARU) ---
    // Pinggiran kiri belakang
    { x: -20, z: -18, type: 'rock', scale: 1.3 },
    { x: -16, z: -25, type: 'rock', scale: 1.1 },
    
    // Pinggiran kanan belakang
    { x: 22, z: -20, type: 'rock', scale: 1.5 },
    { x: 18, z: -24, type: 'rock', scale: 1.2 },

    // Area kiri (dekat station Proyek)
    { x: -25, z: 8, type: 'rock', scale: 1.4 },
    { x: -18, z: -2, type: 'rock', scale: 1.0 },

    // Area kanan (dekat station Kontak)
    { x: 24, z: 6, type: 'rock', scale: 1.1 },
    { x: 20, z: 10, type: 'rock', scale: 0.6 },

    // Tengah bawah (area kosong)
    { x: 8, z: 20, type: 'rock', scale: 0.8 },
    { x: 2, z: 25, type: 'rock', scale: 1.5 },
    
    // Penyebaran acak tengah
    { x: 12, z: -8, type: 'rock', scale: 1.1 },
    { x: -4, z: 10, type: 'rock', scale: 0.7 }
];

// Render ke scene
envPositions.forEach(p => {
    // Tambahkan || 1 supaya kalau tidak ada scale, defaultnya 1
    const obj = p.type === 'tree' 
        ? createTree(p.x, p.z, p.scale || 2) 
        : createRock(p.x, p.z, p.scale || 1);
    scene.add(obj);
});

// 5. KARAKTER
const player = {
    mesh: null, speed: 0.12, direction: new THREE.Vector3(), targetRotation: 0,
    init() {
        this.mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1.6, 1), new THREE.MeshLambertMaterial({ color: 0x6366f1 }));
        this.mesh.position.set(0, 0.8, 0); this.mesh.castShadow = true; scene.add(this.mesh);
    },
    update(keys, isModalOpen) {
        if (isModalOpen) return; // ⛔ PAUSE GERAKAN SAAT MODAL TERBUKA
        this.direction.set(0,0,0);
        if(keys.w) this.direction.z -= 1; if(keys.s) this.direction.z += 1;
        if(keys.a) this.direction.x -= 1; if(keys.d) this.direction.x += 1;
        this.direction.normalize();
        if(this.direction.length() > 0) {
            this.mesh.position.x += this.direction.x * this.speed;
            this.mesh.position.z += this.direction.z * this.speed;
            this.targetRotation = Math.atan2(this.direction.x, this.direction.z);
        }
        let diff = this.targetRotation - this.mesh.rotation.y;
        while(diff > Math.PI) diff -= Math.PI*2; while(diff < -Math.PI) diff += Math.PI*2;
        this.mesh.rotation.y += diff * 0.15;
        this.mesh.position.y = 0.8;
    }
};

// 5B. FUNSI TEKS MENGAMBANG
function createFloatingText(text, colorHex) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const size = 512;
    canvas.width = size;
    canvas.height = size / 2;

    ctx.clearRect(0, 0, size, size / 2);
    ctx.font = 'bold 84px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colorHex;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 15;
    ctx.fillText(text, size / 2, size / 4);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    texture.premultipliedAlpha = false;
    
    const material = new THREE.SpriteMaterial({ 
        map: texture, 
        transparent: true, 
        depthWrite: false 
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(4.5, 2.2, 1);
    return sprite;
}
player.init();

// 6. STATIONS (Dengan Teks Mengambang)
const stationsData = [
    { pos: new THREE.Vector3(0, 0, -12), color: 0x10b981, hexColor: '#10b981', label: 'ABOUT ME', key: "about" },
    { pos: new THREE.Vector3(-14, 0, 2), color: 0xf59e0b, hexColor: '#f59e0b', label: 'PROJECT', key: "projects" },
    { pos: new THREE.Vector3(14, 0, 2), color: 0xef4444, hexColor: '#ef4444', label: 'CONTACT', key: "contact" }
];

const stationMeshes = [];
stationsData.forEach(s => {
    // Base tiang
    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 0.2, 16), 
        new THREE.MeshLambertMaterial({ color: s.color })
    );
    base.position.copy(s.pos); 
    base.position.y = 0.1; 
    base.receiveShadow = true; 
    base.castShadow = true; 
    scene.add(base);
    
    // 📝 TEKS MENGAMBANG (ganti torus)
    const textSprite = createFloatingText(s.label, s.hexColor);
    textSprite.position.set(s.pos.x, 2.3, s.pos.z);
    scene.add(textSprite);

    stationMeshes.push({ base, textSprite, key: s.key, baseY: 2.3 });
});

// 7. KONTEN MODAL (EDIT DI SINI!)
const modalContent = {
    about: {
        title: "👤 About Me",
        body: `<img src="https://www.image2url.com/r2/default/images/1778834569357-81fff512-a3d5-4371-ac5b-6d489a2c8098.png" loading="lazy">
               <p>HI! my name is <strong>Roja Rizqullah</strong>, An back-end and game developer who is passionate about creating interactive web experiences and mind-blowing games.</p>
               <p>📍 Living in Kalimantan, Indonesia<br>
                  🎓 is still a student and attends SMKN 2 Banjarmasin<br>
                  🛠️ proficient in HTML, Java, and C++</p>
               <p>I believe that good code is code that not only works, but also <em>Fun</em> to use.</p>`
    },
    projects: {
        title: "📂 My Project",
        body: `<p>1. <strong>3D Portfolio Explorer</strong></p>
               <img src="https://www.image2url.com/r2/default/images/1778837519716-96fc712a-b101-41e8-a79d-b1d8d4162b51.png" alt="Proyek 1" loading="lazy">
               <p>An interactive portfolio website built with WebGL and Three.js. Users control a character to explore the content.</p>
               
               <p>2. <strong>Wammbi (Prototive)</strong></p>
               <img src="https://www.image2url.com/r2/default/images/1778837404656-71f46725-7a93-4046-8c3a-f073da8c97f5.jpg" alt="Proyek 2" loading="lazy">
               <p>A game about a living mushroom that wants to discover the meaning of life. But a mystery awaits.<br>
               This game was not continued because it was created out of a curiosity about coding</p>`
    },
contact: {
    title: "📩 Contact Me",
    body: `<p>Interested in collaborating or want to discuss your project? I can help, and I'm always open to it!</p>
           
           <p>📧  Email: 
              <a href="https://mail.google.com/mail/u/0/#inbox?compose=CllgCJqVPGJjrpjlnhnGZRSKBhPmCqpsbczPzSQPJQDkckdfwrqhFQWzBkDMPVrBXvxMNjVjHBB" target="_blank" class="external-link">
                 ajoorr99@gmail.com
              </a>
           </p>
           
           <p>🐙 GitHub: 
              <a href="https://github.com/Ajorrr" target="_blank" class="external-link">
                 Ajorrr
              </a>
           </p>
           
           <p>📞 Whatsapp: 
              <a href="https://wa.me/+6285828405311" target="_blank" class="external-link">
                 +62 858-2840-5311
              </a>
           </p>
           <p><em>We usually respond within 24 hours. Let's create something awesome together! 🚀</em></p>`
}
               
};

// 7. UI & MODAL LOGIC
const infoPanel = document.getElementById('info-panel');
const infoTitle = document.getElementById('info-title');
const infoDesc = document.getElementById('info-desc');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalCloseBtn = document.getElementById('modal-close');

let currentStation = null;
let modalOpen = false;

// ✅ Tampilkan pesan welcome saat halaman pertama kali dimuat
infoPanel.classList.add('active');

function openModal(key) {
    modalOpen = true;
    const content = modalContent[key];
    modalTitle.textContent = content.title;
    modalBody.innerHTML = content.body;
    modalOverlay.classList.remove('modal-hidden');
    modalOverlay.classList.add('modal-visible');
    // Sembunyikan hint panel saat modal terbuka agar tidak bertumpuk
    infoPanel.classList.remove('active');
}

function closeModal() {
    modalOpen = false;
    modalOverlay.classList.remove('modal-visible');
    modalOverlay.classList.add('modal-hidden');
    
    if (!welcomeAutoHideTriggered) {
        infoTitle.textContent = "Selamat Datang di Portofolio 3D Saya";
        infoDesc.textContent = isMobile ? "Gunakan joystick untuk menjelajahi" : "Gunakan WASD untuk menjelajahi";
        infoPanel.classList.add('active');
    } else {
        infoPanel.classList.remove('active');
    }
    
    updateActionButton();
}

// Event Listeners untuk keyboard & tombol close
window.addEventListener('keydown', e => {
    if ((e.code === 'Space' || e.key === 'Enter') && !modalOpen && currentStation) {
        e.preventDefault();
        openModal(currentStation.key);
    }
    if (e.key === 'Escape' && modalOpen) closeModal();
});
modalCloseBtn.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if(e.target === modalOverlay) closeModal(); });

// Deteksi kedekatan dengan station
function updateInteraction() {
    let nearest = null;
    let minDist = 3.5;
    
    stationMeshes.forEach(s => {
        const dist = player.mesh.position.distanceTo(s.base.position);
        if (dist < minDist) {
            minDist = dist;
            nearest = s;
        }
    });

    if (nearest !== currentStation) {
        currentStation = nearest;
        const panel = document.getElementById('info-panel');
        
        if (currentStation) {
            panel.classList.add('is-station');
            const content = modalContent[currentStation.key];
            infoTitle.textContent = content.title;
            infoDesc.textContent = isMobile ? "Sentuh tombol untuk detail" : "Tekan SPASI untuk detail";
            panel.classList.add('active');
        } else {
            panel.classList.remove('is-station');
            infoTitle.textContent = "Selamat Datang di Portofolio 3D Saya";
            infoDesc.textContent = isMobile ? "Gunakan joystick untuk menjelajahi" : "Gunakan WASD untuk menjelajahi";
            panel.classList.add('active');
        }
    }
    
    // Update tombol aksi untuk mobile
    updateActionButton();
}

// 9. LOOP
const clock = new THREE.Clock();
const cameraOffset = new THREE.Vector3(0, 5.5, 12);
const cameraTarget = new THREE.Vector3();
const keys = { w:false, a:false, s:false, d:false };
window.addEventListener('keydown', e => { const k=e.key.toLowerCase(); if(k in keys) keys[k]=true; });
window.addEventListener('keyup', e => { const k=e.key.toLowerCase(); if(k in keys) keys[k]=false; });

// 📱 MOBILE TOUCH CONTROLS
const mobileControls = document.getElementById('mobile-controls');
const joystickZone = document.getElementById('joystick-zone');
const joystickStick = document.getElementById('joystick-stick');
const actionBtn = document.getElementById('action-btn');

// Deteksi apakah device touch screen
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const isMobile = window.innerWidth < 1024 && isTouchDevice;

if (isMobile) {
    mobileControls.classList.add('visible');
}

// Joystick variables
let joystickActive = false;
let joystickCenter = { x: 0, y: 0 };
let joystickVector = { x: 0, y: 0 };
const maxDistance = 35; // Maksimal jarak stick bergerak

// Touch events untuk joystick
joystickZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    joystickActive = true;
    const rect = joystickZone.getBoundingClientRect();
    joystickCenter = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
    };
    updateJoystick(e.touches[0]);
}, { passive: false });

joystickZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (joystickActive) {
        updateJoystick(e.touches[0]);
    }
}, { passive: false });

joystickZone.addEventListener('touchend', (e) => {
    e.preventDefault();
    joystickActive = false;
    joystickVector = { x: 0, y: 0 };
    joystickStick.style.transform = `translate(-50%, -50%)`;
    // Reset keys
    keys.w = false; keys.a = false; keys.s = false; keys.d = false;
});

function updateJoystick(touch) {
    const dx = touch.clientX - joystickCenter.x;
    const dy = touch.clientY - joystickCenter.y;
    const distance = Math.min(Math.sqrt(dx * dx + dy * dy), maxDistance);
    const angle = Math.atan2(dy, dx);
    
    const moveX = Math.cos(angle) * distance;
    const moveY = Math.sin(angle) * distance;
    
    joystickStick.style.transform = `translate(calc(-50% + ${moveX}px), calc(-50% + ${moveY}px))`;
    
    // Update joystick vector (-1 sampai 1)
    joystickVector.x = moveX / maxDistance;
    joystickVector.y = moveY / maxDistance;
    
    // Map ke keys WASD
    keys.w = joystickVector.y < -0.3;
    keys.s = joystickVector.y > 0.3;
    keys.a = joystickVector.x < -0.3;
    keys.d = joystickVector.x > 0.3;
}

// Tombol aksi untuk buka modal
actionBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (currentStation && !modalOpen) {
        openModal(currentStation.key);
    }
}, { passive: false });

// Update visibility tombol aksi
function updateActionButton() {
    if (isMobile) {
        if (currentStation && !modalOpen) {
            actionBtn.classList.remove('hidden');
        } else {
            actionBtn.classList.add('hidden');
        }
    }
}

let isRunning = true;
document.addEventListener('visibilitychange', () => isRunning = !document.hidden);

function animate() {
    requestAnimationFrame(animate);
    if (!isRunning) return;

    // 🛑 SKIP SEMUA PROSES 3D SAAT MODAL TERBUKA
    if (modalOpen) {
        // Kamera & player tetap stabil, tidak perlu update
        return; 
    }

    player.update(keys, false);
    updateInteraction();

    // Kamera mengikuti halus
    cameraTarget.copy(player.mesh.position).add(cameraOffset);
    camera.position.lerp(cameraTarget, 0.07);
    camera.lookAt(player.mesh.position);

     // Animasi station & teks mengambang
    stationMeshes.forEach((s, i) => {
        s.base.rotation.y += 0.006; // Tiang berputar pelan
        
        // 🌊 Animasi teks naik-turun (floating)
        const floatOffset = Math.sin(performance.now() * 0.0025 + i * 1.5) * 0.18;
        s.textSprite.position.y = s.baseY + floatOffset;
        
        // ✨ Efek pulse (transparansi berdenyut)
        const pulse = 1 + Math.sin(performance.now() * 0.004 + i) * 0.05;
        s.textSprite.material.opacity = 0.85 + (pulse - 1);
    });

        // 🌬️ Animasi angin pada pohon
    const windTime = performance.now() * 0.0015; // Kontrol kecepatan angin global
    treeAnimations.forEach(t => {
        const sway = Math.sin(windTime * t.speed + t.phase) * 0.06;
        const swayX = Math.cos(windTime * t.speed + t.phase + 0.5) * 0.015;
        
        t.l1.rotation.z = sway;          // Daun bawah goyang utama
        t.l2.rotation.z = sway * 0.75;   // Daun atas goyang sedikit lebih kaku
        t.l2.rotation.x = swayX;         // Goyangan sumbu X agar terlihat 3D
    });

    renderer.render(scene, camera);
}

setTimeout(() => {
    document.getElementById('loader').style.opacity = '0';
    setTimeout(() => document.getElementById('loader').style.display = 'none', 600);
}, 400);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
});

animate();