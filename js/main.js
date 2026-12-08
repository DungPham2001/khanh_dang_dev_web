const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Menu ---------- */
const menuButton = $('.menu-btn');
const nav = $('.nav');
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? 'Đóng' : 'Menu';
}
menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

// Tô sáng mục menu theo phần đang xem
const links = $$('.nav a[href^="#"]');
if (links.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
      const id = target.id || 'top';
      links.forEach((link) => link.classList.toggle('is-active', link.hash === `#${id}`));
    });
  }, { rootMargin: '-45% 0px -50%' });
  $$('.hero, .section').forEach((section) => observer.observe(section));
}

/* ---------- TV chuyển kênh ---------- */
const screen = $('#screen');
if (screen) {
  const channels = [
    { icon: '🎬', title: 'Phim ảnh', ideas: [
      'Tắt bớt đèn, chọn một bộ phim để dành đã lâu.',
      'Xem lại bộ phim tuổi thơ mà bạn thích nhất.',
      'Rủ cả nhà làm một buổi chiếu phim có bắp rang.',
    ] },
    { icon: '🎵', title: 'Âm nhạc', ideas: [
      'Bật một playlist mới và để đầu óc nghỉ ngơi.',
      'Hát thật to một bài, không cần đúng nhịp.',
      'Thử nghe một thể loại bạn chưa từng nghe.',
    ] },
    { icon: '🎮', title: 'Game', ideas: [
      'Làm một ván rắn săn mồi ngay bên dưới.',
      'Thử phá kỷ lục của chính bạn.',
      'Rủ bạn bè thi xem ai được nhiều điểm hơn.',
    ] },
    { icon: '😂', title: 'Hài hước', ideas: [
      'Vì sao máy tính đi khám? Vì nó bị nhiễm virus.',
      'Cái gì càng lau càng ướt? Cái khăn.',
      'Cái gì của bạn mà người khác dùng nhiều hơn? Tên của bạn.',
    ] },
  ];
  const noise = $('#noise');
  const context = noise.getContext('2d');
  let current = 0;
  let idea = 0;
  let noiseTimer;

  function showNoise() {
    if (reduceMotion) return;
    clearInterval(noiseTimer);
    noise.classList.add('is-on');
    const image = context.createImageData(noise.width, noise.height);
    let frames = 0;
    noiseTimer = setInterval(() => {
      for (let i = 0; i < image.data.length; i += 4) {
        image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.random() * 255;
        image.data[i + 3] = 255;
      }
      context.putImageData(image, 0, 0);
      if (++frames === 7) {
        clearInterval(noiseTimer);
        noise.classList.remove('is-on');
      }
    }, 45);
  }

  function render() {
    const channel = channels[current];
    screen.dataset.channel = current;
    $('#tv-tag').textContent = `CH 0${current + 1}`;
    $('#tv-icon').textContent = channel.icon;
    $('#tv-title').textContent = channel.title;
    $('#tv-text').textContent = channel.ideas[idea];
    $$('.tv__keys button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.ch) === current)));
  }

  function tune(next) {
    current = next;
    idea = 0;
    showNoise();
    render();
  }

  $$('.tv__keys button').forEach((b) => b.addEventListener('click', () => tune(Number(b.dataset.ch))));
  $$('.guide button').forEach((b) => b.addEventListener('click', () => {
    tune(Number(b.dataset.ch));
    $('.tv').scrollIntoView({ block: 'center' });
  }));
  $('#idea').addEventListener('click', () => {
    idea = (idea + 1) % channels[current].ideas.length;
    render();
  });
}

/* ---------- Rắn săn mồi ---------- */
const canvas = $('#snake');
if (canvas) {
  const ctx = canvas.getContext('2d');
  const SIZE = 17;
  const CELL = canvas.width / SIZE;
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  // localStorage có thể bị chặn (chế độ riêng tư) nên bọc try/catch
  const storage = {
    get() { try { return Number(localStorage.getItem('kdd-best')) || 0; } catch { return 0; } },
    set(value) { try { localStorage.setItem('kdd-best', value); } catch { /* bỏ qua */ } },
  };
  const startButton = $('#start');
  let best = storage.get();
  let snake, food, dir, queue, points, timer;
  let state = 'idle'; // idle | running | paused

  function placeFood() {
    const free = [];
    for (let x = 0; x < SIZE; x++) {
      for (let y = 0; y < SIZE; y++) {
        if (!snake.some(([sx, sy]) => sx === x && sy === y)) free.push([x, y]);
      }
    }
    return free[Math.floor(Math.random() * free.length)];
  }

  function reset() {
    snake = [[5, 8], [4, 8], [3, 8]];
    dir = 'right';
    queue = [];
    points = 0;
    food = placeFood();
    draw();
    update();
  }

  function block([x, y], color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (food) block(food, '#ff6b4a');
    snake.forEach((part, i) => block(part, i ? '#4fd1c5' : '#ffc857'));
  }

  function update() {
    $('#points').textContent = points;
    $('#best').textContent = best;
  }

  function setState(next, message) {
    state = next;
    clearTimeout(timer);
    startButton.textContent = { idle: 'Chơi lại', running: 'Tạm dừng', paused: 'Tiếp tục' }[next];
    if (message) $('#status').textContent = message;
    if (next === 'running') schedule();
  }

  function schedule() {
    timer = setTimeout(step, Math.max(75, 160 - points * 4));
  }

  function step() {
    dir = queue.shift() || dir;
    const head = [snake[0][0] + DIRS[dir][0], snake[0][1] + DIRS[dir][1]];
    const eats = head[0] === food[0] && head[1] === food[1];
    // Khi không ăn mồi thì đuôi sẽ rời đi, nên không tính là va chạm
    const body = eats ? snake : snake.slice(0, -1);
    const hit = head.some((v) => v < 0 || v >= SIZE) || body.some(([x, y]) => x === head[0] && y === head[1]);
    if (hit) return setState('idle', `Va chạm rồi! Bạn được ${points} điểm.`);

    snake.unshift(head);
    if (eats) {
      points++;
      if (points > best) {
        best = points;
        storage.set(best);
      }
      food = placeFood();
      update();
    } else {
      snake.pop();
    }
    draw();
    if (!food) return setState('idle', 'Bạn đã lấp kín sân. Quá đỉnh!');
    schedule();
  }

  function turn(next) {
    if (state !== 'running' || queue.length > 1) return;
    const last = queue.at(-1) || dir;
    const reverse = DIRS[next][0] + DIRS[last][0] === 0 && DIRS[next][1] + DIRS[last][1] === 0;
    if (next !== last && !reverse) queue.push(next);
  }

  startButton.addEventListener('click', () => {
    if (state === 'running') return setState('paused', 'Đang tạm dừng.');
    if (state === 'idle') reset();
    setState('running', 'Đang chơi. Ăn ô màu cam nhé!');
  });

  addEventListener('keydown', (e) => {
    const next = KEYS[e.key] || KEYS[e.key.toLowerCase()];
    // Chỉ chặn cuộn trang khi đang chơi và không gõ trong form
    if (state !== 'running' || !next || e.target.closest('input, textarea')) return;
    e.preventDefault();
    turn(next);
  });
  $$('.dpad button').forEach((b) => b.addEventListener('click', () => turn(b.dataset.dir)));

  let origin;
  canvas.addEventListener('pointerdown', (e) => { origin = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!origin) return;
    const dx = e.clientX - origin[0];
    const dy = e.clientY - origin[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });

  // Tự tạm dừng khi rời tab hoặc cuộn khỏi sân chơi
  const pause = () => state === 'running' && setState('paused', 'Đã tạm dừng.');
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  new IntersectionObserver(([entry]) => !entry.isIntersecting && pause()).observe($('.console'));

  reset();
}

/* ---------- Sao chép email ---------- */
$$('button[data-copy]').forEach((button) => {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = 'Đã sao chép ✓';
    } catch {
      button.textContent = 'Không sao chép được';
    }
    setTimeout(() => { button.textContent = 'Sao chép'; }, 2000);
  });
});

/* ---------- Form liên hệ: mở ứng dụng email ---------- */
$('#contact-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const subject = encodeURIComponent(data.get('subject'));
  const body = encodeURIComponent(`${data.get('message')}\n\n${data.get('name')}`);
  location.href = `mailto:maingoclinh324@gmail.com?subject=${subject}&body=${body}`;
});

$('#year').textContent = new Date().getFullYear();
