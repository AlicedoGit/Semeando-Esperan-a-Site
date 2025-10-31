document.querySelectorAll("a[href^='#']").forEach(anchor => {
      anchor.addEventListener("click", function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute("href"));
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
    
 /*************CARROSSEL*************/

   // utilitárias
const lerp = (f0, f1, t) => (1 - t) * f0 + t * f1;
const clamp = (val, min, max) => Math.max(min, Math.min(val, max));

class DragScroll {
  constructor(opts) {
    this.$el = document.querySelector(opts.el);
    this.$wrap = this.$el.querySelector(opts.wrap);
    this.$items = this.$el.querySelectorAll(opts.item);
    this.$bar = this.$el.querySelector(opts.bar);
    this.init();
  }

  init() {
    // estado
    this.progress = 0;
    this.x = 0;
    this.oldX = 0;
    this.speed = 0;
    this.playrate = 0;
    this.dragging = false;
    this.pointerId = null;

    // desativar drag nativo das imagens (importante)
    this.$items.forEach(i => {
      const img = i.querySelector('img');
      if (img) img.setAttribute('draggable', 'false');
    });

    this.bind();
    this.calculate();
    this.addEvents();
    // start loop externo (faça requestAnimationFrame fora ou com função abaixo)
  }

  bind() {
    this.calculate = this.calculate.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.raf = this.raf.bind(this);
  }

  calculate() {
    const gap = parseFloat(getComputedStyle(this.$wrap).gap) || 0;
    const itemW = this.$items[0].clientWidth;
    this.wrapWidth = (itemW * this.$items.length) + gap * (this.$items.length - 1);
    this.$wrap.style.width = `${this.wrapWidth}px`;
    this.maxScroll = Math.max(0, this.wrapWidth - this.$el.clientWidth);
    // clamp progress so it's inside bounds after resize
    this.progress = clamp(this.progress, 0, this.maxScroll);
  }

  onWheel(e) {
    // permitir scroll horizontal via roda do mouse
    e.preventDefault();
    this.progress += e.deltaY;
    this.progress = clamp(this.progress, 0, this.maxScroll);
  }

  onPointerDown(e) {
    // aceita apenas botão esquerdo do mouse ou toque
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // somente iniciar drag se clicou numa .carousel--item (ou em img dentro)
    if (!e.target.closest('.carousel--item')) return;

    this.dragging = true;
    this.pointerId = e.pointerId;
    this.startX = e.clientX;
    this.startProgress = this.progress;
    this.$el.classList.add('dragging');

    // prevenir seleção de texto enquanto arrasta
    document.documentElement.style.userSelect = 'none';
    try { this.$el.setPointerCapture(e.pointerId); } catch (err) {}
  }

  onPointerMove(e) {
    if (!this.dragging || e.pointerId !== this.pointerId) return;
    const x = e.clientX;
    const delta = this.startX - x;
    // arrastar relativo ao início do drag (evita acumular erros)
    this.progress = clamp(this.startProgress + delta, 0, this.maxScroll);
  }

  onPointerUp(e) {
    if (!this.dragging) return;
    if (this.pointerId !== null && e.pointerId !== this.pointerId) return;
    this.dragging = false;
    this.pointerId = null;
    this.$el.classList.remove('dragging');
    document.documentElement.style.userSelect = ''; // restaura
    try { this.$el.releasePointerCapture(e.pointerId); } catch (err) {}
  }

  addEvents() {
    window.addEventListener('resize', this.calculate, { passive: true });
    this.$el.addEventListener('wheel', this.onWheel, { passive: false });

    // Pointer events: pointerdown no elemento; move/up na window (captura do pointer)
    this.$el.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('pointerup', this.onPointerUp, { passive: true });
    window.addEventListener('pointercancel', this.onPointerUp, { passive: true });
  }

  raf() {
    // suaviza a transição
    this.x = lerp(this.x, this.progress, 0.14);
    this.playrate = (this.maxScroll > 0) ? (this.x / this.maxScroll) : 0;

    // aplica transform
    this.$wrap.style.transform = `translateX(${-this.x}px)`;
    if (this.$bar) this.$bar.style.transform = `scaleX(${0.12 + this.playrate * 0.88})`;

    // efeito de velocidade (estético)
    this.speed = this.oldX - this.x;
    this.oldX = this.x;

    const s = 1 - Math.abs(this.speed) * 0.002;
    const sx = 1 + Math.abs(this.speed) * 0.004;
    this.$items.forEach(i => {
      i.style.transform = `scale(${s})`;
      const img = i.querySelector('img');
      if (img) img.style.transform = `scaleX(${sx})`;
    });
  }
}

/* ---------- iniciar ---------- */
const scroll = new DragScroll({
  el: '.carousel',
  wrap: '.carousel--wrap',
  item: '.carousel--item',
  bar: '.carousel--progress-bar'
});

// loop principal
(function loop(){
  requestAnimationFrame(loop);
  scroll.raf();
})();
