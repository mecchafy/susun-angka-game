// ==========================================================================
// 1. DEKLARASI VARIABEL UTAMA
// ==========================================================================
let currentLevel = 1;
const maxLevel = 10;
let numbers = [];      // Array penyimpan posisi angka saat ini
let solvedOrder = [];  // Array kunci jawaban (urutan yang benar)

// Mengambil elemen-elemen dari HTML
const grid = document.getElementById('grid');
const levelIndicator = document.getElementById('level-indicator');
const winOverlay = document.getElementById('win-overlay');
const bubbleText = document.getElementById('bubble-text');
const soundClick = document.getElementById('sound-click');
const soundWin = document.getElementById('sound-win');

// ==========================================================================
// 2. SISTEM LEVEL & GENERATOR ANGKA
// ==========================================================================
// Fungsi ini mengatur tantangan angka di tiap level (total 9 angka per level)
function getLevelConfig(level) {
    let arr = [];
    switch(level) {
        case 1: for(let i=1; i<=9; i++) arr.push(i); break;           // 1 - 9
        case 2: for(let i=11; i<=19; i++) arr.push(i); break;         // Belasan
        case 3: for(let i=20; i<=28; i++) arr.push(i); break;         // Puluhan kepala 2
        case 4: for(let i=50; i<=58; i++) arr.push(i); break;         // Puluhan kepala 5
        case 5: for(let i=1; i<=9; i++) arr.push(i*2); break;         // Angka Genap (2, 4, 6... 18)
        case 6: for(let i=100; i<=108; i++) arr.push(i); break;       // Ratusan
        case 7: for(let i=315; i<=323; i++) arr.push(i); break;       // Ratusan Acak
        case 8: for(let i=1; i<=9; i++) arr.push(i*5); break;         // Kelipatan 5 (5, 10, 15...)
        case 9: for(let i=990; i<=998; i++) arr.push(i); break;       // Ratusan mepet Ribuan
        case 10: for(let i=1000; i<=1008; i++) arr.push(i); break;    // Final Boss: Ribuan
        default: for(let i=1; i<=9; i++) arr.push(i);
    }
    return arr;
}

// Inisialisasi Level Saat Ini
function initLevel() {
    levelIndicator.innerText = `Level ${currentLevel}`;
    bubbleText.innerText = "Ayo urutkan angkanya dari yang terkecil yaaa!";
    
    // Ambil kunci jawaban
    solvedOrder = getLevelConfig(currentLevel);
    
    // Acak angka, pastikan hasil acakan tidak langsung tersusun benar secara tidak sengaja
    do {
        numbers = [...solvedOrder].sort(() => Math.random() - 0.5);
    } while (isSorted());

    renderGrid();
}

// Mengecek apakah array 'numbers' sudah sama persis dengan 'solvedOrder'
function isSorted() {
    for (let i = 0; i < numbers.length; i++) {
        if (numbers[i] !== solvedOrder[i]) return false;
    }
    return true;
}

// ==========================================================================
// 3. RENDER KARTU KE LAYAR
// ==========================================================================
function renderGrid() {
    grid.innerHTML = '';
    numbers.forEach((num, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerText = num;
        card.dataset.index = index; // Simpan index array di dalam atribut HTML
        
        // Mendaftarkan event listener untuk interaksi sentuh / mouse
        card.addEventListener('pointerdown', onPointerDown);
        
        grid.appendChild(card);
    });
}

// ==========================================================================
// 4. LOGIKA DRAG & DROP CUSTOM (Pointer Events untuk HP/APK)
// ==========================================================================
let draggedElement = null;
let startX, startY;
let currentX, currentY;

function onPointerDown(e) {
    draggedElement = e.target.closest('.card');
    if (!draggedElement) return;

    // Menangkap pergerakan pointer agar tidak lepas meski digeser cepat
    draggedElement.setPointerCapture(e.pointerId);
    draggedElement.classList.add('dragging');

    // Mencatat posisi awal jari/mouse
    startX = e.clientX;
    startY = e.clientY;

    draggedElement.addEventListener('pointermove', onPointerMove);
    draggedElement.addEventListener('pointerup', onPointerUp);
}

function onPointerMove(e) {
    if (!draggedElement) return;
    
    // Menghitung seberapa jauh jari bergeser dari titik awal
    currentX = e.clientX - startX;
    currentY = e.clientY - startY;
    
    // Pindahkan kartu mengikuti jari menggunakan CSS Transform
    draggedElement.style.transform = `translate(${currentX}px, ${currentY}px) scale(1.15)`;
}

function onPointerUp(e) {
    if (!draggedElement) return;

    draggedElement.classList.remove('dragging');
    draggedElement.style.transform = '';

    // MATIKAN pointer-events sementara pada kartu yang sedang dipegang
    // Ini WAJIB agar sistem bisa mendeteksi elemen kartu lain yang ada di bawahnya
    draggedElement.style.pointerEvents = 'none';
    
    // Cari elemen HTML apa yang ada tepat di koordinat jari saat dilepas
    let elementUnderPointer = document.elementFromPoint(e.clientX, e.clientY);
    
    // NYALAKAN kembali pointer-events
    draggedElement.style.pointerEvents = 'auto';

    // Cari tahu apakah elemen di bawahnya adalah kartu lain
    let dropTarget = elementUnderPointer ? elementUnderPointer.closest('.card') : null;

    // Jika dilepas di atas kartu lain (dan bukan dirinya sendiri) = LAKUKAN SWAP
    if (dropTarget && dropTarget !== draggedElement) {
        const indexA = parseInt(draggedElement.dataset.index);
        const indexB = parseInt(dropTarget.dataset.index);

        // Tukar posisi nilai di dalam array
        let temp = numbers[indexA];
        numbers[indexA] = numbers[indexB];
        numbers[indexB] = temp;

        // Mainkan SFX "Tap"
        soundClick.currentTime = 0; // Reset suara biar bisa diputar cepat beruntun
        soundClick.play().catch(e => console.log("Audio belum siap dimainkan"));

        // Munculkan efek partikel di titik kartu dilepas
        createParticles(e.clientX, e.clientY);

        // Render ulang tampilan dengan posisi kartu yang baru
        renderGrid();

        // Cek apakah dengan swap barusan pemain menang?
        if (isSorted()) {
            triggerWin();
        }
    } else {
        // Jika kartu dilepas di luar kotak / area kosong, kembalikan ke posisi semula
        renderGrid();
    }

    // Bersihkan event listener agar tidak menumpuk (memory leak)
    draggedElement.removeEventListener('pointermove', onPointerMove);
    draggedElement.removeEventListener('pointerup', onPointerUp);
    draggedElement = null;
}

// ==========================================================================
// 5. EFEK VISUAL & AUDIO
// ==========================================================================
// Fungsi menciptakan ledakan bintang/partikel kecil berwarna-warni
function createParticles(x, y) {
    // Palet warna warni ceria khas anak-anak
    const colors = ['#ffe135', '#ff7675', '#74b9ff', '#55efc4', '#a29bfe', '#fd79a8'];
    
    for (let i = 0; i < 15; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        
        // Atur posisi partikel tepat di koordinat jari
        p.style.left = (x - 6) + 'px';
        p.style.top = (y - 6) + 'px';
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        
        // Kalkulasi arah ledakan acak memutar 360 derajat menggunakan rumus Trigonometri
        const angle = Math.random() * Math.PI * 2;
        const velocity = 40 + Math.random() * 60; // Kecepatan lemparan partikel
        
        // Set variable CSS --mx dan --my yang akan dibaca oleh keyframes popOut di CSS
        p.style.setProperty('--mx', `${Math.cos(angle) * velocity}px`);
        p.style.setProperty('--my', `${Math.sin(angle) * velocity}px`);

        document.body.appendChild(p);
        
        // Hapus elemen partikel dari DOM setelah 600ms (setelah animasi CSS selesai)
        setTimeout(() => p.remove(), 600);
    }
}

// ==========================================================================
// 6. LOGIKA SELESAI LEVEL (WIN)
// ==========================================================================
function triggerWin() {
    // Mainkan SFX Apresiasi ("Yeyyy kamu berhasil!")
    soundWin.currentTime = 0;
    soundWin.play().catch(e => console.log("Audio belum siap dimainkan"));
    
    // Ubah teks di balon kata maskot
    bubbleText.innerText = "Wah, kamu hebat sekali! 👍";
    
    // Beri jeda 0.6 detik agar anak bisa melihat posisi angkanya sudah benar semua
    // sebelum ditutupi oleh Pop-up
    setTimeout(() => {
        winOverlay.classList.add('active');
    }, 600);
}

// Fungsi tombol lanjut level di Pop-up Modal
function nextLevel() {
    winOverlay.classList.remove('active');
    
    if (currentLevel < maxLevel) {
        currentLevel++;
        initLevel();
    } else {
        // Kalau sudah menamatkan Level 10
        alert("Luar Biasa! Kamu sudah menamatkan semua level game! 🎉");
        currentLevel = 1; // Ulangi dari awal (Atau bisa redirect ke menu utama)
        initLevel();
    }
}

// ==========================================================================
// 7. JALANKAN GAME SAAT PERTAMA KALI DIBUKA
// ==========================================================================
initLevel();