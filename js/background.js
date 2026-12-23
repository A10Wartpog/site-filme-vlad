// Fundalul: un fascicul de proiector care se plimbă încet și praf auriu care strălucește în lumină.
// Totul stă într-un bloc { }, ca numele de aici să nu se încurce cu cele din app.js.
{
  const STRENGTH = 0.15;       // cât de puternică este lumina (0–1)
  const SWING_SECONDS = 40;    // cât durează o plimbare dus-întors
  const HALF_WIDTH = 0.28;     // jumătate din deschiderea fasciculului, în radiani
  const PIXELS_PER_SPECK = 9000; // un fir de praf la atâția pixeli de ecran

  const canvas = document.getElementById('background');
  const ctx = canvas.getContext('2d');
  const gold = getComputedStyle(document.documentElement).getPropertyValue('--bs-warning-rgb');
  const color = alpha => `rgba(${gold}, ${alpha})`;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const dust = [];
  let next;

  function resize() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    // Pe telefon, bara de adresă schimbă des înălțimea: păstrăm firele existente, ca să nu sară.
    const count = Math.round(canvas.width * canvas.height / PIXELS_PER_SPECK);
    dust.length = Math.min(dust.length, count);
    // Pozițiile sunt între 0 și 1; vitezele sunt în „ecrane pe secundă”.
    while (dust.length < count) dust.push({
      x: Math.random(), y: Math.random(), size: 0.6 + Math.random() * 1.2,
      dx: (Math.random() - 0.5) * 0.006, dy: (Math.random() - 0.5) * 0.006,
    });
    draw(performance.now());
  }

  function circle(x, y, radius, alpha) {
    ctx.fillStyle = color(alpha);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
  }

  function draw(time) {
    cancelAnimationFrame(next);
    const seconds = still.matches ? 0 : time / 1000;
    const { width, height } = canvas;
    // Lumina pornește de deasupra ecranului, din mijloc.
    const top = { x: width / 2, y: -height * 0.15 };
    const tilt = Math.sin(seconds * 2 * Math.PI / SWING_SECONDS) * Math.atan(width / 2 / height);
    const fade = y => 1 - 0.8 * y / height; // mai slabă spre partea de jos

    ctx.clearRect(0, 0, width, height);
    // Un gradient „în evantai” dă margini moi. Unghiul 0 este spre dreapta, deci π/2 este în jos.
    const beam = ctx.createConicGradient(Math.PI / 2 - tilt - HALF_WIDTH, top.x, top.y);
    beam.addColorStop(0, color(0));
    beam.addColorStop(HALF_WIDTH / (2 * Math.PI), color(STRENGTH));
    beam.addColorStop(HALF_WIDTH / Math.PI, color(0));
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, width, height);
    // Păstrăm din fascicul tot mai puțin cu cât coborâm.
    const down = ctx.createLinearGradient(0, 0, 0, height);
    down.addColorStop(0, '#000');
    down.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = down;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';

    for (const speck of dust) {
      // „% 1 + 1) % 1” aduce firul înapoi pe partea cealaltă când iese din ecran.
      const x = ((speck.x + speck.dx * seconds) % 1 + 1) % 1 * width;
      const y = ((speck.y + speck.dy * seconds) % 1 + 1) % 1 * height;
      const angle = Math.atan2(x - top.x, y - top.y);
      const light = Math.max(0, 1 - Math.abs(angle - tilt) / HALF_WIDTH) * fade(y);
      circle(x, y, speck.size, 0.12 + 0.85 * light);
      if (light) circle(x, y, speck.size * 4, 0.12 * light); // halou
    }

    if (!still.matches) next = requestAnimationFrame(draw);
  }

  addEventListener('resize', resize);
  still.addEventListener('change', () => draw(performance.now()));
  resize();
}
